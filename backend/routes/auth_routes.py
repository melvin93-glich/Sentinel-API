import re
from datetime import datetime, timezone

from flask import Blueprint, current_app, g, jsonify, request
from flask_jwt_extended import create_access_token
from pymongo.errors import DuplicateKeyError

from middleware import require_user
from models import serialize_document
from services.security import hash_password, password_matches, validate_password

EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
auth_bp = Blueprint("auth", __name__, url_prefix="/auth")


def public_user(user: dict) -> dict:
    document = serialize_document(user)
    document.pop("password_hash", None)
    return document


@auth_bp.post("/signup")
def signup():
    payload = request.get_json(silent=True) or {}
    email = str(payload.get("email", "")).strip().lower()
    password = str(payload.get("password", ""))
    if not EMAIL_PATTERN.fullmatch(email):
        return jsonify({"error": "invalid_email", "message": "Provide a valid email address."}), 400
    password_error = validate_password(password)
    if password_error:
        return jsonify({"error": "invalid_password", "message": password_error}), 400
    user = {"email": email, "password_hash": hash_password(password), "created_at": datetime.now(timezone.utc)}
    try:
        inserted = current_app.extensions["mongo"].db.users.insert_one(user)
    except DuplicateKeyError:
        return jsonify({"error": "email_in_use", "message": "An account already exists for this email."}), 409
    user["_id"] = inserted.inserted_id
    token = create_access_token(identity=str(inserted.inserted_id), additional_claims={"email": email})
    return jsonify({"access_token": token, "user": public_user(user)}), 201


@auth_bp.post("/login")
def login():
    payload = request.get_json(silent=True) or {}
    email = str(payload.get("email", "")).strip().lower()
    password = str(payload.get("password", ""))

    redis_client = current_app.extensions.get("redis")
    ip = request.remote_addr or "127.0.0.1"
    rate_limit_key = f"sentinel:login_attempts:{ip}:{email}"

    if redis_client:
        try:
            attempts = int(redis_client.get(rate_limit_key) or 0)
            if attempts >= 5:
                return jsonify({
                    "error": "too_many_attempts",
                    "message": "Too many failed login attempts. Please try again in 15 minutes."
                }), 429
        except Exception:
            pass

    user = current_app.extensions["mongo"].db.users.find_one({"email": email})
    if user is None or not password_matches(user["password_hash"], password):
        if redis_client:
            try:
                count = redis_client.incr(rate_limit_key)
                if count == 1:
                    redis_client.expire(rate_limit_key, 900)
            except Exception:
                pass
        return jsonify({"error": "invalid_credentials", "message": "Email or password is incorrect."}), 401

    if redis_client:
        try:
            redis_client.delete(rate_limit_key)
        except Exception:
            pass

    token = create_access_token(identity=str(user["_id"]), additional_claims={"email": user["email"]})
    return jsonify({"access_token": token, "user": public_user(user)})



@auth_bp.get("/me")
@require_user
def me():
    return jsonify({"user": public_user(g.user)})


@auth_bp.post("/forgot-password")
def forgot_password():
    import secrets
    from datetime import timedelta
    payload = request.get_json(silent=True) or {}
    email = str(payload.get("email", "")).strip().lower()
    user = current_app.extensions["mongo"].db.users.find_one({"email": email})
    if not user:
        return jsonify({"message": "If that email exists, a password reset token has been generated.", "reset_token": None}), 200

    reset_token = secrets.token_hex(16)
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)
    current_app.extensions["mongo"].db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"reset_token": reset_token, "reset_token_expires_at": expires_at}}
    )
    return jsonify({
        "message": "Password reset token generated.",
        "reset_token": reset_token
    }), 200


@auth_bp.post("/reset-password")
def reset_password():
    payload = request.get_json(silent=True) or {}
    reset_token = str(payload.get("reset_token", "")).strip()
    new_password = str(payload.get("new_password", ""))

    if not reset_token:
        return jsonify({"error": "invalid_token", "message": "Reset token is required."}), 400

    password_error = validate_password(new_password)
    if password_error:
        return jsonify({"error": "invalid_password", "message": password_error}), 400

    now = datetime.now(timezone.utc)
    user = current_app.extensions["mongo"].db.users.find_one({
        "reset_token": reset_token,
        "reset_token_expires_at": {"$gte": now}
    })
    if not user:
        return jsonify({"error": "invalid_token", "message": "Reset token is invalid or has expired."}), 400

    new_hash = hash_password(new_password)
    current_app.extensions["mongo"].db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"password_hash": new_hash}, "$unset": {"reset_token": "", "reset_token_expires_at": ""}}
    )
    return jsonify({"message": "Password reset successful. You may now sign in."}), 200

