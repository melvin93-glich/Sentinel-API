import hashlib
import re
import secrets
from dataclasses import dataclass
from typing import Any

from werkzeug.security import check_password_hash, generate_password_hash

API_KEY_PATTERN = re.compile(r"^sk_live_([a-f0-9]{12})_([a-f0-9]{48})$")
SUSPICIOUS_PATTERNS = {
    "path_traversal": re.compile(r"(?:\.\./|%2e%2e%2f)", re.IGNORECASE),
    "sql_injection": re.compile(r"(?:\bunion\s+select\b|\bdrop\s+table\b|\bor\s+1\s*=\s*1)", re.IGNORECASE),
    "xss_probe": re.compile(r"(?:<script|javascript:|onerror\s*=)", re.IGNORECASE),
    "secret_probe": re.compile(r"(?:\.env|id_rsa|/etc/passwd)", re.IGNORECASE),
}


@dataclass(frozen=True)
class IssuedApiKey:
    raw_key: str
    key_prefix: str
    key_hash: str


def hash_password(password: str) -> str:
    return generate_password_hash(password)


def password_matches(password_hash: str, password: str) -> bool:
    return check_password_hash(password_hash, password)


def issue_api_key(pepper: str) -> IssuedApiKey:
    prefix = secrets.token_hex(6)
    secret = secrets.token_hex(24)
    raw_key = f"sk_live_{prefix}_{secret}"
    return IssuedApiKey(raw_key=raw_key, key_prefix=prefix, key_hash=generate_password_hash(f"{secret}:{pepper}"))


def parse_api_key(raw_key: str) -> tuple[str, str] | None:
    match = API_KEY_PATTERN.fullmatch(raw_key.strip())
    return (match.group(1), match.group(2)) if match else None


def api_key_matches(key_hash: str, secret: str, pepper: str) -> bool:
    return check_password_hash(key_hash, f"{secret}:{pepper}")


def redact_client(document: dict[str, Any]) -> dict[str, Any]:
    result = {key: value for key, value in document.items() if key not in {"key_hash", "owner_id"}}
    result["key_preview"] = f"sk_live_{document['key_prefix']}_••••••••"
    return result


def validate_password(password: str) -> str | None:
    if len(password) < 10:
        return "Password must contain at least 10 characters."
    if len(password) > 128:
        return "Password must be 128 characters or fewer."
    return None


def find_payload_markers(value: str) -> list[str]:
    snippet = value[:8192]
    return [name for name, pattern in SUSPICIOUS_PATTERNS.items() if pattern.search(snippet)]


def hash_pii(value: str, salt: str) -> str:
    return hashlib.sha256(f"{salt}:{value}".encode()).hexdigest()
