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
    user = current_app.extensions["mongo"].db.users.find_one({"email": email})
    if user is None or not password_matches(user["password_hash"], password):
        return jsonify({"error": "invalid_credentials", "message": "Email or password is incorrect."}), 401
    token = create_access_token(identity=str(user["_id"]), additional_claims={"email": user["email"]})
    return jsonify({"access_token": token, "user": public_user(user)})


@auth_bp.get("/me")
@require_user
def me():
    return jsonify({"user": public_user(g.user)})
