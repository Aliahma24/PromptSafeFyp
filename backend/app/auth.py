"""Lightweight, zero-dependency user authentication with PBKDF2-SHA256, signed tokens & Email OTP."""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import smtplib
import ssl
import time
from email.message import EmailMessage
from pathlib import Path

from .config import DATA_DIR, settings
from .db import connect_db, utc_now_iso

_SECRET_CACHE: bytes | None = None
_TOKEN_TTL_SEC = 60 * 60 * 24 * 7  # 7 days
_OTP_TTL_SEC = 60 * 5  # 5 minutes
_OTP_MAX_ATTEMPTS = 5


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


def smtp_configured() -> bool:
    return bool(
        os.getenv("PROMPTSAFE_SMTP_HOST", "").strip()
        and os.getenv("PROMPTSAFE_SMTP_USER", "").strip()
        and os.getenv("PROMPTSAFE_SMTP_PASS", "").strip()
    )


def send_otp_email(to_email: str, code: str, purpose: str) -> None:
    host = os.getenv("PROMPTSAFE_SMTP_HOST", "").strip()
    port = int(os.getenv("PROMPTSAFE_SMTP_PORT", "465"))
    user = os.getenv("PROMPTSAFE_SMTP_USER", "").strip()
    password = os.getenv("PROMPTSAFE_SMTP_PASS", "").strip()
    from_addr = os.getenv("PROMPTSAFE_SMTP_FROM", user).strip() or user

    action_map = {
        "signup": "create your PromptSafe account",
        "login": "sign in to PromptSafe",
        "reset": "reset your PromptSafe password",
    }
    action_label = action_map.get(purpose, "verify your PromptSafe account")
    subject_prefix = "Password Reset OTP" if purpose == "reset" else "Your PromptSafe OTP Code"
    msg = EmailMessage()
    msg["Subject"] = f"{subject_prefix}: {code}"
    msg["From"] = f"PromptSafe <{from_addr}>"
    msg["To"] = to_email
    msg.set_content(
        f"Your 6-digit verification code to {action_label} is:\n\n"
        f"    {code}\n\n"
        f"This code expires in 5 minutes. If you did not request this, you can safely ignore this email."
    )
    msg.add_alternative(
        f"""<div style="font-family:Inter,Segoe UI,Arial,sans-serif;max-width:440px;margin:0 auto;padding:28px;border:1px solid #e5e7eb;border-radius:16px;color:#111318;">
          <h2 style="margin:0 0 8px;font-size:20px;font-weight:600;">PromptSafe Verification Code</h2>
          <p style="margin:0 0 20px;font-size:13px;color:#5f6368;">Use this 6-digit OTP to {action_label}. It expires in 5 minutes.</p>
          <div style="font-family:Consolas,monospace;font-size:32px;font-weight:700;letter-spacing:8px;text-align:center;padding:16px;background:#f8f9fa;border:1px solid #e5e7eb;border-radius:12px;">{code}</div>
          <p style="margin:20px 0 0;font-size:11px;color:#80868b;">If you did not request this code, ignore this message.</p>
        </div>""",
        subtype="html",
    )

    if port == 465:
        ctx = ssl.create_default_context()
        with smtplib.SMTP_SSL(host, port, timeout=15, context=ctx) as server:
            server.login(user, password)
            server.send_message(msg)
    else:
        with smtplib.SMTP(host, port, timeout=15) as server:
            server.starttls(context=ssl.create_default_context())
            server.login(user, password)
            server.send_message(msg)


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


def _create_otp_record(email: str, purpose: str, payload: dict | None = None) -> tuple[int, str]:
    code = f"{secrets.randbelow(1_000_000):06d}"
    otp_hash, salt = hash_password(code)
    expires_at = int(time.time()) + _OTP_TTL_SEC
    now = utc_now_iso()
    with connect_db(settings.state_db_path) as conn:
        conn.execute(
            "UPDATE auth_otps SET used = 1 WHERE email = ? AND purpose = ? AND used = 0",
            (email, purpose),
        )
        cur = conn.execute(
            """
            INSERT INTO auth_otps (email, purpose, otp_hash, salt, payload_json, attempts, expires_at, used, created_at)
            VALUES (?, ?, ?, ?, ?, 0, ?, 0, ?)
            """,
            (email, purpose, otp_hash, salt, json.dumps(payload) if payload else None, expires_at, now),
        )
        return int(cur.lastrowid), code


def issue_signup_otp(full_name: str, email: str, password: str) -> str:
    clean_name = full_name.strip()
    clean_email = email.strip().lower()
    if len(clean_name) < 2:
        raise ValueError("Please enter your full name (at least 2 characters).")
    if "@" not in clean_email or "." not in clean_email.split("@")[-1]:
        raise ValueError("Please enter a valid email address.")
    if len(password) < 6:
        raise ValueError("Password must be at least 6 characters long.")
    with connect_db(settings.state_db_path) as conn:
        existing = conn.execute("SELECT id FROM auth_users WHERE email = ?", (clean_email,)).fetchone()
        if existing is not None:
            raise FileExistsError("An account with this email already exists.")
    pw_hash, pw_salt = hash_password(password)
    _, code = _create_otp_record(
        clean_email,
        "signup",
        {"full_name": clean_name, "email": clean_email, "password_hash": pw_hash, "salt": pw_salt},
    )
    return code


def issue_login_otp(email: str, password: str) -> tuple[dict, str]:
    clean_email = email.strip().lower()
    with connect_db(settings.state_db_path) as conn:
        row = conn.execute("SELECT * FROM auth_users WHERE email = ?", (clean_email,)).fetchone()
    if row is None:
        raise PermissionError("Invalid email or password.")
    computed, _ = hash_password(password, salt=row["salt"])
    if not hmac.compare_digest(computed, row["password_hash"]):
        raise PermissionError("Invalid email or password.")
    user = _row_to_user(row)
    _, code = _create_otp_record(clean_email, "login", None)
    return user, code


def resend_otp_code(email: str, purpose: str) -> str:
    clean_email = email.strip().lower()
    if purpose not in ("signup", "login", "reset"):
        raise ValueError("Invalid OTP purpose.")
    with connect_db(settings.state_db_path) as conn:
        last = conn.execute(
            "SELECT * FROM auth_otps WHERE email = ? AND purpose = ? ORDER BY id DESC LIMIT 1",
            (clean_email, purpose),
        ).fetchone()
    if last is None:
        raise LookupError("No active verification request found. Please submit the form again.")
    payload = json.loads(last["payload_json"]) if last["payload_json"] else None
    _, code = _create_otp_record(clean_email, purpose, payload)
    return code


def verify_otp_and_complete(email: str, purpose: str, code: str) -> tuple[dict, str]:
    clean_email = email.strip().lower()
    clean_code = code.strip()
    if not clean_code.isdigit() or len(clean_code) != 6:
        raise ValueError("Please enter the 6-digit OTP code.")

    with connect_db(settings.state_db_path) as conn:
        row = conn.execute(
            "SELECT * FROM auth_otps WHERE email = ? AND purpose = ? AND used = 0 ORDER BY id DESC LIMIT 1",
            (clean_email, purpose),
        ).fetchone()
        if row is None:
            raise PermissionError("No active OTP found. Please request a new code.")
        if int(row["expires_at"]) < int(time.time()):
            conn.execute("UPDATE auth_otps SET used = 1 WHERE id = ?", (int(row["id"]),))
            raise PermissionError("OTP code has expired. Please request a new code.")
        if int(row["attempts"]) >= _OTP_MAX_ATTEMPTS:
            conn.execute("UPDATE auth_otps SET used = 1 WHERE id = ?", (int(row["id"]),))
            raise PermissionError("Too many invalid attempts. Please request a new code.")

        computed, _ = hash_password(clean_code, salt=row["salt"])
        if not hmac.compare_digest(computed, row["otp_hash"]):
            conn.execute("UPDATE auth_otps SET attempts = attempts + 1 WHERE id = ?", (int(row["id"]),))
            raise PermissionError("Invalid OTP code. Please try again.")

        conn.execute("UPDATE auth_otps SET used = 1 WHERE id = ?", (int(row["id"]),))

        if purpose == "signup":
            data = json.loads(row["payload_json"] or "{}")
            existing = conn.execute("SELECT id FROM auth_users WHERE email = ?", (clean_email,)).fetchone()
            if existing is not None:
                raise FileExistsError("An account with this email already exists.")
            cur = conn.execute(
                """
                INSERT INTO auth_users (full_name, email, password_hash, salt, role, created_at)
                VALUES (?, ?, ?, ?, 'Developer', ?)
                """,
                (data["full_name"], clean_email, data["password_hash"], data["salt"], utc_now_iso()),
            )
            user_row = conn.execute("SELECT * FROM auth_users WHERE id = ?", (int(cur.lastrowid),)).fetchone()
        else:
            user_row = conn.execute("SELECT * FROM auth_users WHERE email = ?", (clean_email,)).fetchone()
            if user_row is None:
                raise PermissionError("User account not found.")

    user = _row_to_user(user_row)
    return user, create_token(user)


def issue_password_reset_otp(email: str) -> str:
    clean_email = email.strip().lower()
    if "@" not in clean_email or "." not in clean_email.split("@")[-1]:
        raise ValueError("Please enter a valid email address.")
    with connect_db(settings.state_db_path) as conn:
        row = conn.execute("SELECT id FROM auth_users WHERE email = ?", (clean_email,)).fetchone()
    if row is None:
        raise LookupError("No account found with this email address.")
    _, code = _create_otp_record(clean_email, "reset", None)
    return code


def verify_reset_otp_and_update_password(email: str, code: str, new_password: str) -> tuple[dict, str]:
    clean_email = email.strip().lower()
    clean_code = code.strip()
    if not clean_code.isdigit() or len(clean_code) != 6:
        raise ValueError("Please enter the 6-digit OTP code.")
    if len(new_password) < 6:
        raise ValueError("New password must be at least 6 characters long.")

    with connect_db(settings.state_db_path) as conn:
        row = conn.execute(
            "SELECT * FROM auth_otps WHERE email = ? AND purpose = 'reset' AND used = 0 ORDER BY id DESC LIMIT 1",
            (clean_email,),
        ).fetchone()
        if row is None:
            raise PermissionError("No active password reset OTP found. Please request a new code.")
        if int(row["expires_at"]) < int(time.time()):
            conn.execute("UPDATE auth_otps SET used = 1 WHERE id = ?", (int(row["id"]),))
            raise PermissionError("OTP code has expired. Please request a new code.")
        if int(row["attempts"]) >= _OTP_MAX_ATTEMPTS:
            conn.execute("UPDATE auth_otps SET used = 1 WHERE id = ?", (int(row["id"]),))
            raise PermissionError("Too many invalid attempts. Please request a new code.")

        computed, _ = hash_password(clean_code, salt=row["salt"])
        if not hmac.compare_digest(computed, row["otp_hash"]):
            conn.execute("UPDATE auth_otps SET attempts = attempts + 1 WHERE id = ?", (int(row["id"]),))
            raise PermissionError("Invalid OTP code. Please try again.")

        conn.execute("UPDATE auth_otps SET used = 1 WHERE id = ?", (int(row["id"]),))
        pw_hash, pw_salt = hash_password(new_password)
        conn.execute(
            "UPDATE auth_users SET password_hash = ?, salt = ? WHERE email = ?",
            (pw_hash, pw_salt, clean_email),
        )
        user_row = conn.execute("SELECT * FROM auth_users WHERE email = ?", (clean_email,)).fetchone()
        if user_row is None:
            raise LookupError("User account not found.")

    user = _row_to_user(user_row)
    return user, create_token(user)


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
