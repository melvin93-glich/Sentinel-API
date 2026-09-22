from functools import wraps

from bson import ObjectId
from flask import current_app, g, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from services.security import api_key_matches, parse_api_key


def current_user() -> dict:
    user_id = get_jwt_identity()
    user = current_app.extensions["mongo"].db.users.find_one({"_id": ObjectId(user_id)}, {"password_hash": 0})
    if user is None:
        raise LookupError("User does not exist.")
    return user


def require_user(function):
    @wraps(function)
    @jwt_required()
    def wrapped(*args, **kwargs):
        try:
            g.user = current_user()
        except (LookupError, ValueError):
            return jsonify({"error": "user_not_found"}), 401
        return function(*args, **kwargs)
    return wrapped


def require_api_client(function):
    @wraps(function)
    def wrapped(*args, **kwargs):
        raw_key = request.headers.get("X-API-Key", "")
        parsed = parse_api_key(raw_key)
        if parsed is None:
            return jsonify({"error": "api_key_required", "message": "Provide a valid X-API-Key header."}), 401
        prefix, secret = parsed
        client = current_app.extensions["mongo"].db.api_clients.find_one({"key_prefix": prefix, "status": "active"})
        config = current_app.extensions["sentinel_config"]
        if client is None or not api_key_matches(client["key_hash"], secret, config.api_key_pepper):
            return jsonify({"error": "invalid_api_key"}), 401
        g.api_client = client
        return function(*args, **kwargs)
    return wrapped
