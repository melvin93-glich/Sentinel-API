import logging
import os

from dotenv import load_dotenv

from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import get_jwt_identity
from redis import Redis

from config import Config
from extensions import jwt, socketio
from models import MongoStore
from routes import register_blueprints
from sockets.events import register_socket_events

load_dotenv()


def create_app() -> Flask:
    config = Config.from_env()
    config.model_dir.mkdir(parents=True, exist_ok=True)

    app = Flask(__name__)
    app.config.update(
        SECRET_KEY=config.secret_key,
        JWT_SECRET_KEY=config.jwt_secret_key,
        JWT_TOKEN_LOCATION=["headers"],
        MAX_CONTENT_LENGTH=64 * 1024,
        JSON_SORT_KEYS=False,
    )
    CORS(app, resources={r"/api/*": {"origins": config.cors_origins}, r"/auth/*": {"origins": config.cors_origins}})
    jwt.init_app(app)
    socketio.init_app(app, cors_allowed_origins=config.cors_origins)

    app.extensions["socketio"] = socketio
    app.extensions["sentinel_config"] = config
    app.extensions["mongo"] = MongoStore(config.mongo_uri, config.mongo_db_name)
    app.extensions["mongo"].ensure_indexes()
    try:
        r = Redis.from_url(config.redis_url, decode_responses=True, socket_connect_timeout=1.5, socket_timeout=1.5)
        r.ping()
        app.extensions["redis"] = r
    except Exception:
        import fakeredis
        logging.warning("Native Redis server not reachable. Using in-memory FakeRedis fallback.")
        app.extensions["redis"] = fakeredis.FakeRedis(decode_responses=True)

    register_blueprints(app)
    register_socket_events(socketio)

    @app.get("/health")
    def health():
        services = {"mongo": "unavailable", "redis": "unavailable"}
        try:
            app.extensions["mongo"].ping()
            services["mongo"] = "ok"
        except Exception:
            pass
        try:
            app.extensions["redis"].ping()
            services["redis"] = "ok"
        except Exception:
            pass
        healthy = all(state == "ok" for state in services.values())
        return jsonify({"status": "ok" if healthy else "degraded", "services": services}), 200 if healthy else 503

    @app.errorhandler(413)
    def request_too_large(_error):
        return jsonify({"error": "request_too_large", "message": "Request body must be 64KB or smaller."}), 413

    @jwt.unauthorized_loader
    def missing_jwt(reason: str):
        return jsonify({"error": "authentication_required", "message": reason}), 401

    @jwt.invalid_token_loader
    def invalid_jwt(reason: str):
        return jsonify({"error": "invalid_token", "message": reason}), 422

    @jwt.expired_token_loader
    def expired_jwt(jwt_header, jwt_payload):
        return jsonify({"error": "token_expired", "message": "The token has expired. Please sign in again."}), 401

    logging.getLogger("werkzeug").setLevel(logging.INFO)
    return app


app = create_app()

if __name__ == "__main__":
    debug_mode = os.getenv("FLASK_ENV") == "development"
    socketio.run(app, host="127.0.0.1", port=5000, debug=debug_mode, allow_unsafe_werkzeug=True)


