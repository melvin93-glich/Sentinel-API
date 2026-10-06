from services.security import (
    api_key_matches,
    find_payload_markers,
    hash_password,
    issue_api_key,
    parse_api_key,
    password_matches,
    validate_password,
)


def test_password_hashing():
    password = "SuperSecretPassword123!"
    hashed = hash_password(password)
    assert hashed != password
    assert password_matches(hashed, password) is True
    assert password_matches(hashed, "WrongPassword") is False


def test_api_key_lifecycle():
    pepper = "demo_pepper_salt_value"
    issued = issue_api_key(pepper)
    assert issued.raw_key.startswith(f"sk_live_{issued.key_prefix}_")

    parsed = parse_api_key(issued.raw_key)
    assert parsed is not None
    prefix, secret = parsed
    assert prefix == issued.key_prefix
    assert api_key_matches(issued.key_hash, secret, pepper) is True
    assert api_key_matches(issued.key_hash, "wrong_secret", pepper) is False
    assert api_key_matches(issued.key_hash, secret, "wrong_pepper") is False

    assert parse_api_key("invalid_key_format") is None


def test_find_payload_markers():
    sqli_sample = "SELECT * FROM users WHERE id = 1 OR 1=1"
    xss_sample = "<script>alert('xss')</script>"
    path_traversal_sample = "../../../etc/passwd"
    clean_sample = "Hello World normal text"

    assert "sql_injection" in find_payload_markers(sqli_sample)
    assert "xss_probe" in find_payload_markers(xss_sample)
    assert "path_traversal" in find_payload_markers(path_traversal_sample)
    assert "secret_probe" in find_payload_markers(path_traversal_sample)
    assert len(find_payload_markers(clean_sample)) == 0


def test_validate_password():
    assert validate_password("short") == "Password must contain at least 10 characters."
    assert validate_password("a" * 129) == "Password must be 128 characters or fewer."
    assert validate_password("validPassword123") is None
