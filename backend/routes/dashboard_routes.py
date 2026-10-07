from datetime import datetime, timedelta, timezone

from bson import ObjectId
from flask import Blueprint, current_app, g, jsonify, request

from middleware import require_user
from models import serialize_document
from services.gateway import DEFAULT_ENDPOINT_COSTS, get_gateway


dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api")


def owner_filter() -> dict:
    return {"owner_id": str(g.user["_id"])}


def bounded_limit(default: int = 50, maximum: int = 200) -> int:
    try:
        return max(1, min(int(request.args.get("limit", default)), maximum))
    except ValueError:
        return default


@dashboard_bp.get("/dashboard/overview")
@require_user
def overview():
    mongo = current_app.extensions["mongo"].db
    since = datetime.now(timezone.utc) - timedelta(hours=1)
    query = {**owner_filter(), "timestamp": {"$gte": since}}
    requests_total = mongo.requests.count_documents(query)
    blocked = mongo.requests.count_documents({**query, "decision": "BLOCK"})
    limited = mongo.requests.count_documents({**query, "decision": {"$in": ["RATE_LIMIT", "THROTTLE_CHALLENGE"]}})
    threats = mongo.incidents.count_documents({**owner_filter(), "status": "open"})
    recent = list(mongo.incidents.find(owner_filter()).sort("created_at", -1).limit(5))
    timeline = list(mongo.requests.aggregate([
        {"$match": query},
        {"$group": {"_id": {"$dateTrunc": {"date": "$timestamp", "unit": "minute"}}, "requests": {"$sum": 1}, "blocked": {"$sum": {"$cond": [{"$eq": ["$decision", "BLOCK"]}, 1, 0]}}, "avg_risk": {"$avg": "$risk_score"}}},
        {"$sort": {"_id": 1}},
        {"$project": {"_id": 0, "timestamp": "$_id", "requests": 1, "blocked": 1, "avg_risk": {"$round": ["$avg_risk", 1]}}},
    ]))
    latest = mongo.requests.find_one(owner_filter(), sort=[("timestamp", -1)])

    clients = list(mongo.api_clients.find(owner_filter()))
    client_budgets = []
    redis_client = current_app.extensions.get("redis")
    for client in clients:
        c_id = str(client["_id"])
        capacity = int(client.get("rate_limit", {}).get("bucket_size", 120))
        refill_rate = int(client.get("rate_limit", {}).get("refill_rate", 2))
        tokens = capacity
        if redis_client:
            try:
                stored = redis_client.hgetall(f"sentinel:bucket:{c_id}")
                if stored and "tokens" in stored:
                    tokens = max(0, int(stored["tokens"]) // 1_000_000)
            except Exception:
                pass
        client_budgets.append({
            "client_id": c_id,
            "client_name": client.get("name", "Unknown Client"),
            "capacity": capacity,
            "remaining": tokens,
            "refill_rate": refill_rate,
            "percent": round((tokens / capacity) * 100, 1) if capacity > 0 else 100.0
        })

    return jsonify({
        "stats": {"requests_last_hour": requests_total, "requests_per_second": round(requests_total / 3600, 2), "blocked": blocked, "limited": limited, "active_threats": threats, "current_risk": latest.get("risk_level", "ALLOW") if latest else "ALLOW"},
        "timeline": [serialize_document(row) for row in timeline],
        "recent_incidents": [serialize_document(incident) for incident in recent],
        "client_budgets": client_budgets,
    })


@dashboard_bp.get("/requests")
@require_user
def request_logs():
    import math
    mongo = current_app.extensions["mongo"].db
    query = owner_filter()
    for field in ("client_id", "endpoint", "decision", "risk_level"):
        value = request.args.get(field)
        if value:
            query[field] = value
    limit = bounded_limit()
    try:
        page = max(1, int(request.args.get("page", 1)))
    except ValueError:
        page = 1
    skip = (page - 1) * limit
    total = mongo.requests.count_documents(query)
    records = list(mongo.requests.find(query).sort("timestamp", -1).skip(skip).limit(limit))
    return jsonify({
        "requests": [serialize_document(record) for record in records],
        "pagination": {
            "total": total,
            "page": page,
            "limit": limit,
            "pages": math.ceil(total / limit) if limit > 0 else 1
        }
    })



@dashboard_bp.get("/incidents")
@require_user
def incidents():
    records = current_app.extensions["mongo"].db.incidents.find(owner_filter()).sort("created_at", -1).limit(bounded_limit())
    return jsonify({"incidents": [serialize_document(record) for record in records]})


@dashboard_bp.patch("/incidents/<incident_id>")
@require_user
def update_incident(incident_id: str):
    if not ObjectId.is_valid(incident_id):
        return jsonify({"error": "incident_not_found"}), 404
    status = (request.get_json(silent=True) or {}).get("status")
    if status not in {"open", "acknowledged", "resolved"}:
        return jsonify({"error": "invalid_status"}), 400
    result = current_app.extensions["mongo"].db.incidents.update_one({"_id": ObjectId(incident_id), **owner_filter()}, {"$set": {"status": status, "updated_at": datetime.now(timezone.utc)}})
    if not result.matched_count:
        return jsonify({"error": "incident_not_found"}), 404
    get_gateway().log_audit(str(g.user["_id"]), "incident.updated", incident_id, {"status": status})
    return jsonify({"status": status})


@dashboard_bp.post("/incidents/<incident_id>/investigate")
@require_user
def investigate_incident(incident_id: str):
    if not ObjectId.is_valid(incident_id):
        return jsonify({"error": "incident_not_found"}), 404
    mongo = current_app.extensions["mongo"].db
    incident = mongo.incidents.find_one({"_id": ObjectId(incident_id), **owner_filter()})
    if not incident:
        return jsonify({"error": "incident_not_found"}), 404

    from services.gemini_agent import GeminiAgent
    api_key = current_app.extensions["sentinel_config"].gemini_api_key
    agent = GeminiAgent(api_key=api_key)

    client_id = incident.get("client_id")
    related = list(mongo.requests.find({"client_id": client_id, **owner_filter()}).sort("timestamp", -1).limit(15)) if client_id else []

    investigation = agent.investigate(serialize_document(incident), [serialize_document(r) for r in related])
    mongo.incidents.update_one(
        {"_id": ObjectId(incident_id)},
        {"$set": {"investigation": investigation, "updated_at": datetime.now(timezone.utc)}}
    )
    get_gateway().log_audit(str(g.user["_id"]), "incident.investigated", incident_id, {"model": investigation.get("model")})
    return jsonify({"incident_id": incident_id, "investigation": investigation}), 200


@dashboard_bp.get("/threat-analysis")

@require_user
def threat_analysis():
    mongo = current_app.extensions["mongo"].db
    base = owner_filter()
    distribution = list(mongo.requests.aggregate([
        {"$match": base}, {"$group": {"_id": "$risk_level", "count": {"$sum": 1}}}, {"$project": {"_id": 0, "level": "$_id", "count": 1}},
    ]))
    types = list(mongo.requests.aggregate([
        {"$match": base}, {"$unwind": "$breakdown"}, {"$group": {"_id": "$breakdown.signal", "count": {"$sum": 1}}}, {"$sort": {"count": -1}}, {"$limit": 8}, {"$project": {"_id": 0, "type": "$_id", "count": 1}},
    ]))
    clients = list(mongo.requests.aggregate([
        {"$match": base}, {"$group": {"_id": "$client_id", "client_name": {"$first": "$client_name"}, "avg_risk": {"$avg": "$risk_score"}, "blocked": {"$sum": {"$cond": [{"$eq": ["$decision", "BLOCK"]}, 1, 0]}}, "requests": {"$sum": 1}}}, {"$sort": {"avg_risk": -1}}, {"$limit": 10}, {"$project": {"_id": 0, "client_id": "$_id", "client_name": 1, "avg_risk": {"$round": ["$avg_risk", 1]}, "blocked": 1, "requests": 1}},
    ]))
    honeypots = list(mongo.honeypot_events.find(base).sort("timestamp", -1).limit(30))
    graph_events = list(mongo.requests.find({**base, "risk_score": {"$gte": 61}}, {"client_id": 1, "client_name": 1, "endpoint": 1, "risk_level": 1, "timestamp": 1}).sort("timestamp", -1).limit(25))
    return jsonify({"distribution": distribution, "attack_types": types, "suspicious_clients": clients, "honeypots": [serialize_document(event) for event in honeypots], "graph_events": [serialize_document(event) for event in graph_events]})


@dashboard_bp.get("/settings")
@require_user
def settings():
    config = current_app.extensions["sentinel_config"]
    return jsonify({
        "thresholds": [{"label": "Allow", "range": "0–30", "action": "Allow"}, {"label": "Rate limit", "range": "31–60", "action": "Rate limit"}, {"label": "Challenge", "range": "61–80", "action": "Throttle + challenge"}, {"label": "Block", "range": "81–100", "action": "Block"}],
        "honeypots": [{"path": "/api/honeypot/admin", "enabled": True}, {"path": "/api/honeypot/debug", "enabled": True}],
        "token_budget": {"bucket_size": config.default_bucket_size, "refill_rate": config.default_refill_rate, "endpoint_costs": DEFAULT_ENDPOINT_COSTS},
        "ai_provider": {"status": "awaiting_configuration", "message": "Gemini integration is intentionally disabled until a model and API key are approved."},
    })


@dashboard_bp.post("/assistant/chat")
@require_user
def assistant_chat():
    data = request.get_json(silent=True) or {}
    message = data.get("message", "").strip()
    if not message:
        return jsonify({"error": "message_required"}), 400

    history = data.get("history", [])

    from services.gemini_agent import GeminiAgent
    api_key = current_app.extensions["sentinel_config"].gemini_api_key
    agent = GeminiAgent(api_key=api_key)

    res = agent.help_assistant(message, history)
    return jsonify(res), 200

