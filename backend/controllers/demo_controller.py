import random
import time
from typing import Any

from flask import current_app


class DemoController:
    @staticmethod
    def latency() -> None:
        config = current_app.extensions["sentinel_config"]
        time.sleep(random.uniform(config.request_latency_min_ms, config.request_latency_max_ms) / 1000)

    @staticmethod
    def login(payload: dict[str, Any]) -> tuple[dict[str, Any], int]:
        username = str(payload.get("username", ""))
        password = str(payload.get("password", ""))
        if username in {"admin", "root", "demo"} and password != "sentinel-demo-password":
            return {"error": "invalid_credentials", "message": "The supplied credentials were not accepted."}, 401
        return {"access_token": "demo_session_redacted", "user": {"id": "usr_demo_01", "email": f"{username or 'demo'}@example.com"}}, 200

    @staticmethod
    def profile() -> tuple[dict[str, Any], int]:
        return {"id": "usr_demo_01", "name": "Maya Chen", "email": "maya@example.com", "plan": "Growth", "mfa_enabled": True}, 200

    @staticmethod
    def data() -> tuple[dict[str, Any], int]:
        return {"dataset": "usage_analytics", "period": "2026-09", "records": 24, "items": [{"metric": "api_calls", "value": 18432}, {"metric": "blocked_requests", "value": 38}]}, 200

    @staticmethod
    def transfer(payload: dict[str, Any]) -> tuple[dict[str, Any], int]:
        amount = payload.get("amount")
        destination = payload.get("destination")
        if not isinstance(amount, (int, float)) or amount <= 0 or not isinstance(destination, str) or not destination:
            return {"error": "invalid_transfer", "message": "A positive amount and destination are required."}, 400
        return {"transfer_id": "tr_demo_8f93c", "status": "pending_review", "amount": amount, "destination": destination}, 202
