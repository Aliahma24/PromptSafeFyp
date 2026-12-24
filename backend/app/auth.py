"""Lightweight, zero-dependency user authentication using PBKDF2-HMAC-SHA256 & signed tokens."""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from pathlib import Path

from .config import DATA_DIR, settings
from .db import connect_db, utc_now_iso

_SECRET_CACHE: bytes | None = None
_TOKEN_TTL_SEC = 60 * 60 * 24 * 7  # 7 days


def _get_secret() -> bytes:
    global _SECRET_CACHE
    env_secret = os.getenv("PROMPTSAFE_AUTH_SECRET", "").strip()
    if env_secret:
        return env_secret.encode("utf-8")
    if _SECRET_CACHE is not None:
        return _SECRET_CACHE
    secret_file: Path = DATA_DIR / ".auth_secret"
    secret_file.parent.mkdir(parents=True, exist_ok=True)
    if secret_file.exists():
        raw = secret_file.read_text(encoding="utf-8").strip()
        if raw:
            _SECRET_CACHE = raw.encode("utf-8")
            return _SECRET_CACHE
    generated = secrets.token_hex(32)
    secret_file.write_text(generated, encoding="utf-8")
    _SECRET_CACHE = generated.encode("utf-8")
    return _SECRET_CACHE


def _b64u_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64u_decode(data: str) -> bytes:
    pad = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode((data + pad).encode("ascii"))


def hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    used_salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        used_salt.encode("utf-8"),
        120_000,
    ).hex()
    return digest, used_salt


def create_token(user: dict) -> str:
    payload = {
        "sub": int(user["id"]),
        "email": user["email"],
        "name": user["full_name"],
        "role": user["role"],
        "exp": int(time.time()) + _TOKEN_TTL_SEC,
    }
    body = _b64u_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = _b64u_encode(hmac.new(_get_secret(), body.encode("ascii"), hashlib.sha256).digest())
    return f"{body}.{sig}"


def verify_token(token: str) -> dict | None:
    try:
        body, sig = token.split(".", 1)
    except ValueError:
        return None
    expected = _b64u_encode(hmac.new(_get_secret(), body.encode("ascii"), hashlib.sha256).digest())
    if not hmac.compare_digest(sig, expected):
        return None
    try:
        payload = json.loads(_b64u_decode(body).decode("utf-8"))
    except Exception:
        return None
    if int(payload.get("exp", 0)) < int(time.time()):
        return None
    return payload


def _row_to_user(row) -> dict:
    return {
        "id": int(row["id"]),
        "full_name": row["full_name"],
        "email": row["email"],
        "role": row["role"],
        "created_at": row["created_at"],
    }


def register_user(full_name: str, email: str, password: str) -> tuple[dict, str]:
    clean_name = full_name.strip()
    clean_email = email.strip().lower()
    if len(clean_name) < 2:
        raise ValueError("Please enter your full name (at least 2 characters).")
    if "@" not in clean_email or "." not in clean_email.split("@")[-1]:
        raise ValueError("Please enter a valid email address.")
    if len(password) < 6:
        raise ValueError("Password must be at least 6 characters long.")

    pw_hash, salt = hash_password(password)
    now = utc_now_iso()
    with connect_db(settings.state_db_path) as conn:
        existing = conn.execute("SELECT id FROM auth_users WHERE email = ?", (clean_email,)).fetchone()
        if existing is not None:
            raise FileExistsError("An account with this email already exists.")
        cur = conn.execute(
            """
            INSERT INTO auth_users (full_name, email, password_hash, salt, role, created_at)
            VALUES (?, ?, ?, ?, 'Developer', ?)
            """,
            (clean_name, clean_email, pw_hash, salt, now),
        )
        row = conn.execute("SELECT * FROM auth_users WHERE id = ?", (int(cur.lastrowid),)).fetchone()
    user = _row_to_user(row)
    return user, create_token(user)


def authenticate_user(email: str, password: str) -> tuple[dict, str]:
    clean_email = email.strip().lower()
    with connect_db(settings.state_db_path) as conn:
        row = conn.execute("SELECT * FROM auth_users WHERE email = ?", (clean_email,)).fetchone()
    if row is None:
        raise PermissionError("Invalid email or password.")
    computed, _ = hash_password(password, salt=row["salt"])
    if not hmac.compare_digest(computed, row["password_hash"]):
        raise PermissionError("Invalid email or password.")
    user = _row_to_user(row)
    return user, create_token(user)


def get_user_by_id(user_id: int) -> dict | None:
    with connect_db(settings.state_db_path) as conn:
        row = conn.execute("SELECT * FROM auth_users WHERE id = ?", (user_id,)).fetchone()
    return _row_to_user(row) if row is not None else None
