import os
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Config:
    secret_key: str
    jwt_secret_key: str
    mongo_uri: str
    mongo_db_name: str
    redis_url: str
    cors_origins: list[str]
    api_key_pepper: str
    pii_hash_salt: str
    default_bucket_size: int
    default_refill_rate: int
    simulator_target_base_url: str
    simulator_shared_secret: str
    simulator_allow_remote_target: bool
    request_latency_min_ms: int
    request_latency_max_ms: int
    model_dir: Path
    gemini_api_key: str

    @classmethod
    def from_env(cls) -> "Config":
        root = Path(__file__).resolve().parent
        environment = os.getenv("FLASK_ENV", "development").lower()
        required_secrets = ("SECRET_KEY", "JWT_SECRET_KEY", "API_KEY_PEPPER", "PII_HASH_SALT", "SIMULATOR_SHARED_SECRET")
        if environment != "development":
            invalid = [name for name in required_secrets if not os.getenv(name) or os.getenv(name, "").startswith("replace-with-")]
            if invalid:
                raise RuntimeError(f"Missing secure production configuration: {', '.join(invalid)}")
        return cls(
            secret_key=os.getenv("SECRET_KEY", "sentinel-local-development-secret"),
            jwt_secret_key=os.getenv("JWT_SECRET_KEY", "sentinel-local-jwt-secret"),
            mongo_uri=os.getenv("MONGO_URI", "mongodb://localhost:27018"),
            mongo_db_name=os.getenv("MONGO_DB_NAME", "sentinel_api"),
            redis_url=os.getenv("REDIS_URL", "redis://localhost:6379/0"),
            cors_origins=[origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if origin.strip()],
            api_key_pepper=os.getenv("API_KEY_PEPPER", "sentinel-local-api-key-pepper"),
            pii_hash_salt=os.getenv("PII_HASH_SALT", "sentinel-local-pii-salt"),
            default_bucket_size=int(os.getenv("DEFAULT_BUCKET_SIZE", "120")),
            default_refill_rate=int(os.getenv("DEFAULT_REFILL_RATE", "2")),
            simulator_target_base_url=os.getenv("SIMULATOR_TARGET_BASE_URL", "http://127.0.0.1:5000").rstrip("/"),
            simulator_shared_secret=os.getenv("SIMULATOR_SHARED_SECRET", "sentinel-local-simulator-secret"),
            simulator_allow_remote_target=os.getenv("SIMULATOR_ALLOW_REMOTE_TARGET", "false").lower() in {"1", "true", "yes"},
            request_latency_min_ms=int(os.getenv("REQUEST_LATENCY_MIN_MS", "40")),
            request_latency_max_ms=int(os.getenv("REQUEST_LATENCY_MAX_MS", "110")),
            model_dir=Path(os.getenv("MODEL_DIR", root / "instance" / "models")),
            gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
        )

