from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from pymongo import ASCENDING, DESCENDING, MongoClient


class MongoStore:
    def __init__(self, uri: str, database_name: str):
        self.client = MongoClient(uri, serverSelectionTimeoutMS=1800, tz_aware=True)
        self.db = self.client[database_name]

    def ensure_indexes(self) -> None:
        self.db.users.create_index([("email", ASCENDING)], unique=True)
        self.db.api_clients.create_index([("owner_id", ASCENDING), ("created_at", DESCENDING)])
        self.db.api_clients.create_index([("key_prefix", ASCENDING)], unique=True)
        self.db.requests.create_index([("owner_id", ASCENDING), ("timestamp", DESCENDING)])
        self.db.requests.create_index([("client_id", ASCENDING), ("timestamp", DESCENDING)])
        self.db.security_events.create_index([("owner_id", ASCENDING), ("timestamp", DESCENDING)])
        self.db.incidents.create_index([("owner_id", ASCENDING), ("created_at", DESCENDING)])
        self.db.risk_scores.create_index([("client_id", ASCENDING), ("timestamp", DESCENDING)])
        self.db.honeypot_events.create_index([("owner_id", ASCENDING), ("timestamp", DESCENDING)])
        self.db.audit_logs.create_index([("owner_id", ASCENDING), ("timestamp", DESCENDING)])
        self.db.ml_models.create_index([("created_at", DESCENDING)])

    def ping(self) -> bool:
        self.client.admin.command("ping")
        return True


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def to_object_id(value: str | ObjectId) -> ObjectId:
    return value if isinstance(value, ObjectId) else ObjectId(value)


def serialize_document(document: dict[str, Any] | None) -> dict[str, Any] | None:
    if document is None:
        return None

    serialized: dict[str, Any] = {}
    for key, value in document.items():
        if key == "_id":
            serialized["id"] = str(value)
        elif isinstance(value, ObjectId):
            serialized[key] = str(value)
        elif isinstance(value, datetime):
            serialized[key] = value.isoformat()
        elif isinstance(value, list):
            serialized[key] = [serialize_document(item) if isinstance(item, dict) else item for item in value]
        elif isinstance(value, dict):
            serialized[key] = serialize_document(value)
        else:
            serialized[key] = value
    return serialized
