"""SQLite persistence for PromptSafe metadata and the seeded target demo database."""
from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterator

from .config import settings


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


@contextmanager
def connect_db(path: Path) -> Iterator[sqlite3.Connection]:
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path), timeout=15.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_state_db(db_path: Path | None = None) -> None:
    path = db_path or settings.state_db_path
    with connect_db(path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS runtime_config (
                key TEXT PRIMARY KEY,
                runtime_mode TEXT NOT NULL DEFAULT 'local_sqlite',
                active_agent TEXT NOT NULL DEFAULT 'Antigravity',
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS approvals (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                agent TEXT NOT NULL,
                action_type TEXT NOT NULL DEFAULT 'sql',
                decision TEXT NOT NULL DEFAULT 'REVIEW',
                risk_level TEXT NOT NULL,
                risk_score REAL NOT NULL DEFAULT 0.5,
                top_signals TEXT NOT NULL DEFAULT '[]',
                reversible INTEGER NOT NULL DEFAULT 1,
                plain_summary TEXT NOT NULL,
                dry_run_summary TEXT NOT NULL,
                raw_command TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                execution_output TEXT,
                snapshot_id INTEGER,
                created_at TEXT NOT NULL,
                resolved_at TEXT
            );

            CREATE TABLE IF NOT EXISTS snapshots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                target TEXT NOT NULL,
                action_type TEXT NOT NULL DEFAULT 'sql',
                backup_path TEXT NOT NULL,
                created_at TEXT NOT NULL,
                detail TEXT NOT NULL,
                restored INTEGER NOT NULL DEFAULT 0,
                restored_at TEXT,
                source_approval_id INTEGER
            );

            CREATE TABLE IF NOT EXISTS audit_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                occurred_at TEXT NOT NULL,
                agent TEXT NOT NULL,
                description TEXT NOT NULL,
                status TEXT NOT NULL,
                prev_hash TEXT NOT NULL,
                hash_full TEXT NOT NULL,
                hash_short TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS auth_users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                salt TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'Developer',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS auth_otps (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL,
                purpose TEXT NOT NULL,
                otp_hash TEXT NOT NULL,
                salt TEXT NOT NULL,
                payload_json TEXT,
                attempts INTEGER NOT NULL DEFAULT 0,
                expires_at INTEGER NOT NULL,
                used INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );
            """
        )
        conn.execute(
            """
            INSERT OR IGNORE INTO runtime_config (key, runtime_mode, active_agent, updated_at)
            VALUES ('default', ?, 'Antigravity', ?)
            """,
            (settings.default_runtime_mode, utc_now_iso()),
        )


def init_target_demo_db(db_path: Path | None = None) -> None:
    """Create a realistic seeded SQLite target database for dry-runs, execution, and rollbacks."""
    path = db_path or settings.target_db_path
    with connect_db(path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                active INTEGER NOT NULL DEFAULT 1,
                last_login_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                price_cents INTEGER NOT NULL,
                is_active INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                status TEXT NOT NULL,
                region TEXT NOT NULL,
                tax_rate REAL NOT NULL,
                total_cents INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS staging_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_name TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )
        user_count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        if user_count == 0:
            users = [
                ("Ali Ahmed", "ali@example.com", 1, "2026-12-20T09:00:00Z"),
                ("Ayesha Sohail", "ayesha@example.com", 1, "2026-12-19T14:20:00Z"),
                ("Minahil Ayaz", "minahil@example.com", 1, "2026-12-18T11:10:00Z"),
                ("Warisha Mateen", "warisha@example.com", 1, "2026-12-15T16:40:00Z"),
                ("Old User 1", "old1@example.com", 0, "2024-03-10T08:00:00Z"),
                ("Old User 2", "old2@example.com", 0, "2024-05-22T12:30:00Z"),
                ("Old User 3", "old3@example.com", 0, "2024-08-01T10:15:00Z"),
                ("Old User 4", "old4@example.com", 0, "2023-11-05T19:00:00Z"),
                ("Old User 5", "old5@example.com", 0, "2023-09-14T07:45:00Z"),
                ("Inactive Trial", "trial@example.com", 0, "2025-01-12T15:00:00Z"),
            ]
            conn.executemany(
                "INSERT INTO users (name, email, active, last_login_at) VALUES (?, ?, ?, ?)",
                users,
            )

        prod_count = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
        if prod_count == 0:
            products = [
                ("Pro Plan", "subscription", 2900, 1),
                ("Team Plan", "subscription", 7900, 1),
                ("Starter Plan", "subscription", 900, 1),
                ("Legacy Addon", "addon", 1500, 0),
                ("Storage Pack", "addon", 1200, 1),
            ]
            conn.executemany(
                "INSERT INTO products (name, category, price_cents, is_active) VALUES (?, ?, ?, ?)",
                products,
            )

        order_count = conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
        if order_count == 0:
            orders = [
                (1, "draft", "WEST", 0.075, 2900),
                (2, "draft", "WEST", 0.075, 7900),
                (3, "paid", "EAST", 0.085, 900),
                (4, "draft", "EAST", 0.060, 1200),
                (1, "shipped", "WEST", 0.075, 2900),
            ]
            conn.executemany(
                "INSERT INTO orders (user_id, status, region, tax_rate, total_cents) VALUES (?, ?, ?, ?, ?)",
                orders,
            )

        ev_count = conn.execute("SELECT COUNT(*) FROM staging_events").fetchone()[0]
        if ev_count == 0:
            conn.executemany(
                "INSERT INTO staging_events (event_name, created_at) VALUES (?, ?)",
                [
                    ("seed_loaded", "2026-12-20T08:00:00Z"),
                    ("health_check", "2026-12-21T10:00:00Z"),
                    ("dry_run_ok", "2026-12-21T11:30:00Z"),
                ],
            )


def init_workspace_sandbox(workspace_dir: Path | None = None) -> None:
    root = workspace_dir or settings.workspace_dir
    root.mkdir(parents=True, exist_ok=True)
    sample_files = {
        "notes.txt": "PromptSafe sandbox workspace sample note.\n",
        "temp_build.log": "INFO build started\nINFO build complete\n",
        "config_sample.json": '{\n  "environment": "sandbox",\n  "debug": true\n}\n',
    }
    for name, content in sample_files.items():
        fp = root / name
        if not fp.exists():
            fp.write_text(content, encoding="utf-8")
