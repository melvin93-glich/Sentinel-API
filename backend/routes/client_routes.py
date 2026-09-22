from datetime import datetime, timezone
from urllib.parse import urlparse

from bson import ObjectId
from flask import Blueprint, current_app, g, jsonify, request

from middleware import require_user
from models import serialize_document
from services.gateway import DEFAULT_ENDPOINT_COSTS, get_gateway
from services.security import issue_api_key, redact_client

clients_bp = Blueprint("clients", __name__, url_prefix="/api/clients")


def owner_id() -> str:
    return str(g.user["_id"])


def load_client(client_id: str) -> dict | None:
    if not ObjectId.is_valid(client_id):
        return None
    return current_app.extensions["mongo"].db.api_clients.find_one({"_id": ObjectId(client_id), "owner_id": owner_id()})


def validate_client_payload(payload: dict, partial: bool = False) -> tuple[dict, str | None]:
    changes: dict = {}
    if "name" in payload or not partial:
        name = str(payload.get("name", "")).strip()
        if not 2 <= len(name) <= 64:
            return {}, "API name must contain 2 to 64 characters."
        changes["name"] = name
    if "base_url" in payload or not partial:
        base_url = str(payload.get("base_url", "")).strip().rstrip("/")
        if base_url:
            parsed = urlparse(base_url)
            if parsed.scheme not in {"http", "https"} or not parsed.netloc:
                return {}, "Base URL must be a complete http or https URL."
        changes["base_url"] = base_url
    if "rate_limit" in payload:
        rate_limit = payload["rate_limit"]
        if not isinstance(rate_limit, dict):
            return {}, "Rate limit must be an object."
        bucket_size = rate_limit.get("bucket_size")
        refill_rate = rate_limit.get("refill_rate")
        if not isinstance(bucket_size, int) or not 10 <= bucket_size <= 10_000 or not isinstance(refill_rate, int) or not 0 <= refill_rate <= 1_000:
            return {}, "Bucket size must be 10-10000 and refill rate must be 0-1000."
        changes["rate_limit"] = {"bucket_size": bucket_size, "refill_rate": refill_rate}
    if "endpoint_costs" in payload:
        costs = payload["endpoint_costs"]
        if not isinstance(costs, dict) or set(costs) - set(DEFAULT_ENDPOINT_COSTS):
            return {}, "Endpoint costs contain an unsupported endpoint."
        merged = dict(DEFAULT_ENDPOINT_COSTS)
        for endpoint, cost in costs.items():
            if not isinstance(cost, int) or not 1 <= cost <= 100:
                return {}, "Endpoint costs must be integers from 1 to 100."
            merged[endpoint] = cost
        changes["endpoint_costs"] = merged
    return changes, None


@clients_bp.get("")
@require_user
def list_clients():
    clients = current_app.extensions["mongo"].db.api_clients.find({"owner_id": owner_id()}).sort("created_at", -1)
    return jsonify({"clients": [redact_client(serialize_document(client)) for client in clients]})


@clients_bp.post("")
@require_user
def create_client():
    payload = request.get_json(silent=True) or {}
    changes, error = validate_client_payload(payload)
    if error:
        return jsonify({"error": "invalid_client", "message": error}), 400
    config = current_app.extensions["sentinel_config"]
    issued = issue_api_key(config.api_key_pepper)
    client = {
        **changes,
        "owner_id": owner_id(),
        "key_prefix": issued.key_prefix,
        "key_hash": issued.key_hash,
        "status": "active",
        "rate_limit": changes.get("rate_limit", {"bucket_size": config.default_bucket_size, "refill_rate": config.default_refill_rate}),
        "endpoint_costs": changes.get("endpoint_costs", dict(DEFAULT_ENDPOINT_COSTS)),
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
    }
    result = current_app.extensions["mongo"].db.api_clients.insert_one(client)
    client["_id"] = result.inserted_id
    get_gateway().log_audit(owner_id(), "api_client.created", str(result.inserted_id), {"name": client["name"]})
    return jsonify({"client": redact_client(serialize_document(client)), "api_key": issued.raw_key, "message": "Copy this API key now. It cannot be retrieved again."}), 201


@clients_bp.patch("/<client_id>")
@require_user
def update_client(client_id: str):
    client = load_client(client_id)
    if client is None:
        return jsonify({"error": "client_not_found"}), 404
    payload = request.get_json(silent=True) or {}
    changes, error = validate_client_payload(payload, partial=True)
    if error or not changes:
        return jsonify({"error": "invalid_client", "message": error or "No editable fields were supplied."}), 400
    changes["updated_at"] = datetime.now(timezone.utc)
    current_app.extensions["mongo"].db.api_clients.update_one({"_id": client["_id"]}, {"$set": changes})
    updated = current_app.extensions["mongo"].db.api_clients.find_one({"_id": client["_id"]})
    get_gateway().log_audit(owner_id(), "api_client.updated", client_id, {"fields": sorted(set(changes) - {"updated_at"})})
    return jsonify({"client": redact_client(serialize_document(updated))})


@clients_bp.post("/<client_id>/rotate")
@require_user
def rotate_client_key(client_id: str):
    client = load_client(client_id)
    if client is None:
        return jsonify({"error": "client_not_found"}), 404
    issued = issue_api_key(current_app.extensions["sentinel_config"].api_key_pepper)
    current_app.extensions["mongo"].db.api_clients.update_one({"_id": client["_id"]}, {"$set": {"key_prefix": issued.key_prefix, "key_hash": issued.key_hash, "updated_at": datetime.now(timezone.utc)}})
    get_gateway().log_audit(owner_id(), "api_client.key_rotated", client_id)
    return jsonify({"api_key": issued.raw_key, "message": "Copy this rotated API key now. It cannot be retrieved again."})


@clients_bp.delete("/<client_id>")
@require_user
def revoke_client(client_id: str):
    client = load_client(client_id)
    if client is None:
        return jsonify({"error": "client_not_found"}), 404
    current_app.extensions["mongo"].db.api_clients.update_one({"_id": client["_id"]}, {"$set": {"status": "revoked", "updated_at": datetime.now(timezone.utc)}})
    get_gateway().log_audit(owner_id(), "api_client.revoked", client_id)
    return "", 204
