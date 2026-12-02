import time
import uuid
from dataclasses import asdict
from datetime import datetime, timezone
from typing import Any

from flask import current_app

from services.behavior import BehaviorTracker
from services.ml_service import MLService
from services.rate_limiter import RateLimitResult, RedisTokenBucket
from services.risk_engine import RiskAssessment, RiskEngine
from sockets.events import emit_owner_event


class SecurityGateway:
    def __init__(self, mongo, redis_client, config):
        self.mongo = mongo
        self.redis = redis_client
        self.config = config
        self.limiter = RedisTokenBucket(redis_client)
        self.behavior = BehaviorTracker(redis_client)
        self.ml = MLService(mongo, config.model_dir)

    def preflight(self, client: dict[str, Any], endpoint: str) -> tuple[RateLimitResult, int]:
        limits = client.get("rate_limit", {})
        capacity = int(limits.get("bucket_size", self.config.default_bucket_size))
        refill_rate = int(limits.get("refill_rate", self.config.default_refill_rate))
        cost = int(client.get("endpoint_costs", {}).get(endpoint, DEFAULT_ENDPOINT_COSTS[endpoint]))
        return self.limiter.consume(str(client["_id"]), capacity, refill_rate, cost), cost

    def assess_before_execution(
        self,
        *,
        client: dict[str, Any],
        endpoint: str,
        payload_markers: list[str],
        rate_limited: bool = False,
        honeypot_hit: bool = False,
    ) -> tuple[dict[str, Any], dict[str, Any], RiskAssessment]:
        """Record the request's behavioural signal before invoking a protected handler."""
        features = self.behavior.observe(
            str(client["_id"]), endpoint, 0, rate_limited, honeypot_hit
        )
        features["suspicious_markers"] = len(payload_markers)
        ml_result = self.ml.predict(client["owner_id"], features)
        features["ml_anomaly"] = ml_result["anomaly"]
        return features, ml_result, RiskEngine.assess(features)

    def score_request(
        self,
        *,
        client: dict[str, Any],
        endpoint: str,
        method: str,
        status_code: int,
        response_time_ms: float,
        ip_hash: str,
        payload_markers: list[str],
        rate_limited: bool = False,
        honeypot_hit: bool = False,
        simulation_id: str | None = None,
        features: dict[str, Any] | None = None,
        ml_result: dict[str, Any] | None = None,
        assessment: RiskAssessment | None = None,
    ) -> dict[str, Any]:
        client_id = str(client["_id"])
        if features is None or ml_result is None or assessment is None:
            features, ml_result, assessment = self.assess_before_execution(
                client=client,
                endpoint=endpoint,
                payload_markers=payload_markers,
                rate_limited=rate_limited,
                honeypot_hit=honeypot_hit,
            )
        timestamp = datetime.now(timezone.utc)
        request_event = {
            "request_id": str(uuid.uuid4()),
            "owner_id": client["owner_id"],
            "client_id": client_id,
            "client_name": client["name"],
            "endpoint": endpoint,
            "method": method,
            "status_code": status_code,
            "decision": assessment.action,
            "risk_score": assessment.score,
            "risk_level": assessment.level,
            "breakdown": assessment.breakdown,
            "features": features,
            "ml": ml_result,
            "payload_markers": payload_markers,
            "ip_hash": ip_hash,
            "response_time_ms": round(response_time_ms, 2),
            "simulation_id": simulation_id,
            "timestamp": timestamp,
        }
        inserted = self.mongo.db.requests.insert_one(request_event)
        request_event_id = str(inserted.inserted_id)
        self.mongo.db.risk_scores.insert_one({
            "request_id": request_event_id,
            "client_id": client_id,
            "owner_id": client["owner_id"],
            "score": assessment.score,
            "level": assessment.level,
            "action": assessment.action,
            "breakdown": assessment.breakdown,
            "model_score": ml_result["score"],
            "timestamp": timestamp,
        })

        incident_id = None
        if assessment.score >= 31:
            self.mongo.db.security_events.insert_one({
                "request_id": request_event_id,
                "owner_id": client["owner_id"],
                "client_id": client_id,
                "severity": assessment.level,
                "action": assessment.action,
                "breakdown": assessment.breakdown,
                "timestamp": timestamp,
            })
        if assessment.score >= 61:
            incident = {
                "owner_id": client["owner_id"],
                "client_id": client_id,
                "client_name": client["name"],
                "request_id": request_event_id,
                "title": self._incident_title(assessment, endpoint),
                "severity": assessment.level,
                "status": "open",
                "risk_score": assessment.score,
                "breakdown": assessment.breakdown,
                "created_at": timestamp,
                "updated_at": timestamp,
            }
            incident_id = str(self.mongo.db.incidents.insert_one(incident).inserted_id)
        if honeypot_hit:
            self.mongo.db.honeypot_events.insert_one({
                "owner_id": client["owner_id"],
                "client_id": client_id,
                "request_id": request_event_id,
                "endpoint": endpoint,
                "timestamp": timestamp,
            })

        payload = self._event_payload(request_event, request_event_id, incident_id)
        emit_owner_event("request_scored", payload, client["owner_id"])
        if incident_id:
            emit_owner_event("incident_created", {"incident_id": incident_id, **payload}, client["owner_id"])
        if honeypot_hit:
            emit_owner_event("honeypot_triggered", payload, client["owner_id"])
        self._emit_level_change(client, assessment, payload)
        return {"request_id": request_event_id, "incident_id": incident_id, "assessment": assessment, "event": payload}

    def log_audit(self, owner_id: str, action: str, resource: str, metadata: dict[str, Any] | None = None) -> None:
        self.mongo.db.audit_logs.insert_one({
            "owner_id": owner_id,
            "action": action,
            "resource": resource,
            "metadata": metadata or {},
            "timestamp": datetime.now(timezone.utc),
        })

    def _emit_level_change(self, client: dict[str, Any], assessment: RiskAssessment, payload: dict[str, Any]) -> None:
        key = f"sentinel:risk-level:{client['_id']}"
        previous = self.redis.get(key)
        self.redis.setex(key, 3600, assessment.level)
        if previous and previous != assessment.level:
            emit_owner_event("risk_level_changed", {"previous": previous, "current": assessment.level, **payload}, client["owner_id"])

    @staticmethod
    def _incident_title(assessment: RiskAssessment, endpoint: str) -> str:
        primary = assessment.breakdown[0]["signal"].replace("_", " ") if assessment.breakdown else "suspicious activity"
        return f"{primary.title()} detected on {endpoint}"

    @staticmethod
    def _event_payload(event: dict[str, Any], event_id: str, incident_id: str | None) -> dict[str, Any]:
        return {
            "id": event_id,
            "request_id": event["request_id"],
            "incident_id": incident_id,
            "endpoint": event["endpoint"],
            "method": event["method"],
            "client_id": event["client_id"],
            "client_name": event["client_name"],
            "status_code": event["status_code"],
            "risk_score": event["risk_score"],
            "risk_level": event["risk_level"],
            "decision": event["decision"],
            "breakdown": event["breakdown"],
            "timestamp": event["timestamp"].isoformat(),
        }


DEFAULT_ENDPOINT_COSTS = {"login": 10, "profile": 1, "data": 5, "transfer": 50, "honeypot": 1}


def get_gateway() -> SecurityGateway:
    gateway = current_app.extensions.get("gateway")
    if gateway is None:
        gateway = SecurityGateway(
            current_app.extensions["mongo"],
            current_app.extensions["redis"],
            current_app.extensions["sentinel_config"],
        )
        current_app.extensions["gateway"] = gateway
    return gateway
