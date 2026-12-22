"""Tamper-Evident SHA-256 Hash-Chained Audit Ledger."""
from __future__ import annotations

import hashlib

from ..config import settings
from ..db import connect_db, utc_now_iso

GENESIS_HASH = "0" * 64


def _compute_hash(prev_hash: str, occurred_at: str, agent: str, description: str, status: str) -> str:
    payload = "|".join([prev_hash, occurred_at, agent, description, status])
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def append_audit(agent: str, description: str, status: str, occurred_at: str | None = None) -> dict:
    ts = occurred_at or utc_now_iso()
    with connect_db(settings.state_db_path) as conn:
        last = conn.execute("SELECT hash_full FROM audit_log ORDER BY id DESC LIMIT 1").fetchone()
        prev_hash = last["hash_full"] if last else GENESIS_HASH
        digest = _compute_hash(prev_hash, ts, agent, description, status)
        short = f"{digest[:8]}...{digest[-4:]}"
        cur = conn.execute(
            """
            INSERT INTO audit_log (occurred_at, agent, description, status, prev_hash, hash_full, hash_short)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (ts, agent, description, status, prev_hash, digest, short),
        )
        return {
            "id": int(cur.lastrowid),
            "occurred_at": ts,
            "agent": agent,
            "description": description,
            "hash_short": short,
            "status": status,
        }


def list_audit() -> list[dict]:
    with connect_db(settings.state_db_path) as conn:
        rows = conn.execute(
            "SELECT id, occurred_at, agent, description, hash_short, status FROM audit_log ORDER BY id DESC"
        ).fetchall()
        return [
            {
                "id": int(r["id"]),
                "occurred_at": r["occurred_at"],
                "agent": r["agent"],
                "description": r["description"],
                "hash_short": r["hash_short"],
                "status": r["status"],
            }
            for r in rows
        ]


def verify_chain() -> tuple[str, int, int | None]:
    """O(n) full verification from genesis to latest audit log entry."""
    with connect_db(settings.state_db_path) as conn:
        rows = conn.execute(
            "SELECT id, occurred_at, agent, description, status, prev_hash, hash_full FROM audit_log ORDER BY id ASC"
        ).fetchall()

    expected_prev = GENESIS_HASH
    for r in rows:
        if r["prev_hash"] != expected_prev:
            return ("broken", len(rows), int(r["id"]))
        recomputed = _compute_hash(
            r["prev_hash"], r["occurred_at"], r["agent"], r["description"], r["status"]
        )
        if r["hash_full"] != recomputed:
            return ("broken", len(rows), int(r["id"]))
        expected_prev = r["hash_full"]

    return ("verified", len(rows), None)
