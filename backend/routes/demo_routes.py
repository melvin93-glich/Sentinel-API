import time
from functools import wraps
from typing import Callable

from flask import Blueprint, current_app, g, jsonify, make_response, request

from controllers import DemoController
from middleware import require_api_client
from services.gateway import get_gateway
from services.security import find_payload_markers, hash_pii

demo_bp = Blueprint("demo", __name__, url_prefix="/api")


def source_ip_hash() -> str:
    config = current_app.extensions["sentinel_config"]
    source_ip = request.remote_addr or "unknown"
    if request.headers.get("X-Sentinel-Simulator") == config.simulator_shared_secret:
        source_ip = request.headers.get("X-Forwarded-For", source_ip).split(",", 1)[0].strip()
    return hash_pii(source_ip, config.pii_hash_salt)


def rate_headers(response, result):
    response.headers["X-RateLimit-Limit"] = str(result.limit)
    response.headers["X-RateLimit-Remaining"] = str(result.remaining)
    if not result.allowed:
        response.headers["Retry-After"] = str(result.retry_after_seconds)
    return response


def secure_demo(endpoint: str, honeypot: bool = False):
    def decorator(function: Callable):
        @wraps(function)
        @require_api_client
        def wrapped(*args, **kwargs):
            gateway = get_gateway()
            client = g.api_client
            started = time.perf_counter()
            body = request.get_data(cache=True, as_text=True)
            markers = find_payload_markers(f"{request.path}?{request.query_string.decode(errors='ignore')}\n{body}")
            limit, _cost = gateway.preflight(client, endpoint)
            features, ml_result, assessment = gateway.assess_before_execution(
                client=client,
                endpoint=endpoint,
                payload_markers=markers,
                rate_limited=not limit.allowed,
                honeypot_hit=honeypot,
            )
            if not limit.allowed:
                gateway.score_request(
                    client=client, endpoint=endpoint, method=request.method, status_code=429,
                    response_time_ms=(time.perf_counter() - started) * 1000, ip_hash=source_ip_hash(),
                    payload_markers=markers, rate_limited=True, honeypot_hit=honeypot,
                    simulation_id=request.headers.get("X-Sentinel-Simulation-Id"),
                    features=features, ml_result=ml_result, assessment=assessment,
                )
                return rate_headers(make_response(jsonify({"error": "rate_limited", "message": "Token bucket capacity exhausted."}), 429), limit)

            if not honeypot and assessment.action != "ALLOW":
                status_code = 429 if assessment.action == "RATE_LIMIT" else 403
                outcome = gateway.score_request(
                    client=client, endpoint=endpoint, method=request.method, status_code=status_code,
                    response_time_ms=(time.perf_counter() - started) * 1000, ip_hash=source_ip_hash(),
                    payload_markers=markers, honeypot_hit=False,
                    simulation_id=request.headers.get("X-Sentinel-Simulation-Id"),
                    features=features, ml_result=ml_result, assessment=assessment,
                )
                messages = {
                    "RATE_LIMIT": ("risk_rate_limited", "Request was limited by the active risk policy."),
                    "THROTTLE_CHALLENGE": ("challenge_required", "Additional verification is required before retrying."),
                    "BLOCK": ("request_blocked", "Sentinel policy blocked this request."),
                }
                error, message = messages[assessment.action]
                response = make_response(jsonify({"error": error, "message": message, "request_id": outcome["request_id"]}), status_code)
                if assessment.action == "RATE_LIMIT":
                    response.headers["Retry-After"] = "1"
                response.headers["X-Sentinel-Risk"] = str(assessment.score)
                response.headers["X-Sentinel-Action"] = assessment.action
                return rate_headers(response, limit)

            response = make_response(function(*args, **kwargs))
            outcome = gateway.score_request(
                client=client, endpoint=endpoint, method=request.method, status_code=response.status_code,
                response_time_ms=(time.perf_counter() - started) * 1000, ip_hash=source_ip_hash(),
                payload_markers=markers, honeypot_hit=honeypot,
                simulation_id=request.headers.get("X-Sentinel-Simulation-Id"),
                features=features, ml_result=ml_result, assessment=assessment,
            )
            assessment = outcome["assessment"]
            response.headers["X-Sentinel-Risk"] = str(assessment.score)
            response.headers["X-Sentinel-Action"] = assessment.action
            return rate_headers(response, limit)
        return wrapped
    return decorator


@demo_bp.post("/login")
@secure_demo("login")
def demo_login():
    DemoController.latency()
    return DemoController.login(request.get_json(silent=True) or {})


@demo_bp.get("/profile")
@secure_demo("profile")
def profile():
    DemoController.latency()
    return DemoController.profile()


@demo_bp.get("/data")
@secure_demo("data")
def data():
    DemoController.latency()
    return DemoController.data()


@demo_bp.post("/transfer")
@secure_demo("transfer")
def transfer():
    DemoController.latency()
    return DemoController.transfer(request.get_json(silent=True) or {})


@demo_bp.route("/honeypot/admin", methods=["GET", "POST", "PUT", "DELETE"])
@secure_demo("honeypot", honeypot=True)
def honeypot_admin():
    return {"error": "not_found"}, 404


@demo_bp.route("/honeypot/debug", methods=["GET", "POST", "PUT", "DELETE"])
@secure_demo("honeypot", honeypot=True)
def honeypot_debug():
    return {"error": "not_found"}, 404
