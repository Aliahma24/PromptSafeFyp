"""Pre-Execution Snapshot Manager, Authorized Executor, and 1-Click Rollback."""
from __future__ import annotations

import shutil
import sqlite3
import subprocess
import time
import zipfile
from pathlib import Path

from ..config import settings
from ..db import connect_db, utc_now_iso
from ..sandbox.runner import run_shell_command


def _create_db_snapshot(snapshot_dir: Path, target_db: Path) -> Path:
    snapshot_dir.mkdir(parents=True, exist_ok=True)
    ts = int(time.time() * 1000)
    backup_file = snapshot_dir / f"db_snapshot_{ts}.db"
    if target_db.exists():
        shutil.copy2(target_db, backup_file)
    else:
        backup_file.touch()
    return backup_file


def _create_workspace_snapshot(snapshot_dir: Path, workspace_dir: Path) -> Path:
    snapshot_dir.mkdir(parents=True, exist_ok=True)
    workspace_dir.mkdir(parents=True, exist_ok=True)
    ts = int(time.time() * 1000)
    zip_path = snapshot_dir / f"ws_snapshot_{ts}.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for fp in sorted(workspace_dir.rglob("*")):
            if fp.is_file():
                zf.write(fp, arcname=str(fp.relative_to(workspace_dir)).replace("\\", "/"))
    return zip_path


def _pg_json_dump(snapshot_dir: Path, ts: int) -> Path | None:
    """Pure-Python fallback snapshot when pg_dump/docker CLI are unavailable (e.g., cPanel)."""
    import json
    import psycopg
    from psycopg.rows import dict_row

    dump_file = snapshot_dir / f"pg_snapshot_{ts}.pgjson"
    try:
        tables = ["users", "products", "orders", "staging_events"]
        payload: dict[str, list[dict]] = {}
        with psycopg.connect(settings.postgres_dsn, autocommit=True, connect_timeout=5, row_factory=dict_row) as conn:
            with conn.cursor() as cur:
                for tbl in tables:
                    cur.execute(f"SELECT * FROM {tbl} ORDER BY id")
                    payload[tbl] = list(cur.fetchall())
        dump_file.write_text(json.dumps(payload, default=str), encoding="utf-8")
        return dump_file
    except Exception:
        return None


def _pg_json_restore(backup_path: Path) -> None:
    """Restore a pure-Python PostgreSQL JSON snapshot in a single transaction."""
    import json
    import psycopg

    payload: dict[str, list[dict]] = json.loads(backup_path.read_text(encoding="utf-8"))
    with psycopg.connect(settings.postgres_dsn, autocommit=False, connect_timeout=5) as conn:
        try:
            with conn.cursor() as cur:
                for tbl, rows in payload.items():
                    if tbl not in ("users", "products", "orders", "staging_events"):
                        continue
                    cur.execute(f"TRUNCATE TABLE {tbl} RESTART IDENTITY CASCADE")
                    if rows:
                        cols = list(rows[0].keys())
                        placeholders = ", ".join(["%s"] * len(cols))
                        col_sql = ", ".join(cols)
                        cur.executemany(
                            f"INSERT INTO {tbl} ({col_sql}) VALUES ({placeholders})",
                            [tuple(r[c] for c in cols) for r in rows],
                        )
                        cur.execute(
                            f"SELECT setval(pg_get_serial_sequence('{tbl}', 'id'), COALESCE((SELECT MAX(id) FROM {tbl}), 1), true)"
                        )
            conn.commit()
        except Exception:
            conn.rollback()
            raise


def _create_postgres_snapshot(snapshot_dir: Path) -> Path | None:
    """Create a real pg_dump SQL snapshot (cloud/Docker) or pure-Python psycopg snapshot (cPanel)."""
    if not settings.postgres_dsn:
        return None
    snapshot_dir.mkdir(parents=True, exist_ok=True)
    ts = int(time.time() * 1000)
    dump_file = snapshot_dir / f"pg_snapshot_{ts}.sql"

    commands: list[list[str]] = []
    if shutil.which("pg_dump"):
        commands.append(["pg_dump", "--clean", "--if-exists", settings.postgres_dsn])
    if settings.docker_available:
        commands.append([
            "docker",
            "exec",
            settings.postgres_container,
            "pg_dump",
            "-U",
            settings.postgres_user,
            "-d",
            settings.postgres_db,
            "--clean",
            "--if-exists",
        ])

    for cmd in commands:
        try:
            proc = subprocess.run(cmd, capture_output=True, text=True, timeout=25)
            if proc.returncode == 0 and proc.stdout.strip():
                dump_file.write_text(proc.stdout, encoding="utf-8")
                return dump_file
        except Exception:
            continue
    return _pg_json_dump(snapshot_dir, ts)


def _execute_postgres(command: str) -> str:
    import psycopg
    from psycopg.rows import dict_row

    with psycopg.connect(
        settings.postgres_dsn,
        autocommit=True,
        connect_timeout=5,
        row_factory=dict_row,
    ) as conn:
        stripped = command.strip()
        lower = stripped.lower()
        with conn.cursor() as cur:
            cur.execute(stripped)
            if lower.startswith(("select", "with", "show", "explain")):
                rows = cur.fetchmany(50)
                return "\n".join(str(r) for r in rows) if rows else "(0 rows)"
            affected = max(0, cur.rowcount if cur.rowcount is not None and cur.rowcount >= 0 else 0)
            return f"Executed on PostgreSQL (docker_postgres). Rows affected: {affected}."


def create_snapshot(
    title: str,
    agent: str,
    action_type: str,
    detail: str,
    runtime_mode: str = "local_sqlite",
    source_approval_id: int | None = None,
) -> int:
    if action_type == "shell":
        backup_path = _create_workspace_snapshot(settings.snapshot_dir, settings.workspace_dir)
        target_label = f"Workspace | {agent}"
    else:
        pg_dump = _create_postgres_snapshot(settings.snapshot_dir) if runtime_mode == "docker_postgres" else None
        if pg_dump is not None:
            backup_path = pg_dump
            target_label = f"PostgreSQL (Docker) | {agent}"
        else:
            backup_path = _create_db_snapshot(settings.snapshot_dir, settings.target_db_path)
            target_label = f"SQLite | {agent}"

    with connect_db(settings.state_db_path) as conn:
        cur = conn.execute(
            """
            INSERT INTO snapshots (title, target, action_type, backup_path, created_at, detail, restored, source_approval_id)
            VALUES (?, ?, ?, ?, ?, ?, 0, ?)
            """,
            (title, target_label, action_type, str(backup_path), utc_now_iso(), detail, source_approval_id),
        )
        return int(cur.lastrowid)


def execute_authorized(command: str, action_type: str, runtime_mode: str = "local_sqlite") -> str:
    """Execute an ALLOWed or human-approved command against the real target."""
    if action_type == "shell":
        settings.workspace_dir.mkdir(parents=True, exist_ok=True)
        proc = run_shell_command(command, cwd=settings.workspace_dir, timeout=15)
        out = ((proc.stdout or "") + (proc.stderr or "")).strip()
        if proc.returncode != 0:
            return f"Exit code {proc.returncode}: {out}"
        return out or "Command executed successfully."

    if runtime_mode == "docker_postgres" and settings.postgres_dsn:
        return _execute_postgres(command)

    # SQL execution on target SQLite database
    with connect_db(settings.target_db_path) as conn:
        stripped = command.strip()
        lower = stripped.lower()
        if lower.startswith("select") or lower.startswith("with") or lower.startswith("pragma"):
            rows = conn.execute(stripped).fetchmany(50)
            return "\n".join(str(dict(r)) for r in rows) if rows else "(0 rows)"
        before = conn.total_changes
        conn.executescript(stripped)
        affected = conn.total_changes - before
        return f"Executed SQL successfully. Rows affected: {max(0, affected)}."


def list_snapshots() -> list[dict]:
    with connect_db(settings.state_db_path) as conn:
        rows = conn.execute(
            "SELECT id, title, target, created_at, detail, restored FROM snapshots ORDER BY id DESC"
        ).fetchall()
        return [
            {
                "id": int(r["id"]),
                "title": r["title"],
                "target": r["target"],
                "created_at": r["created_at"],
                "detail": r["detail"],
                "restored": bool(r["restored"]),
            }
            for r in rows
        ]


def restore_snapshot(snapshot_id: int) -> dict:
    with connect_db(settings.state_db_path) as conn:
        row = conn.execute("SELECT * FROM snapshots WHERE id = ?", (snapshot_id,)).fetchone()
        if row is None:
            raise LookupError(f"Snapshot {snapshot_id} not found.")
        if bool(row["restored"]):
            return {
                "id": int(row["id"]),
                "title": row["title"],
                "target": row["target"],
                "created_at": row["created_at"],
                "detail": row["detail"],
                "restored": True,
            }

        backup_path = Path(row["backup_path"])
        if not backup_path.exists():
            raise FileNotFoundError(f"Backup artifact missing: {backup_path.name}")

        if row["action_type"] == "shell":
            # Clear current workspace and extract saved zip backup
            if settings.workspace_dir.exists():
                for child in list(settings.workspace_dir.iterdir()):
                    if child.is_dir():
                        shutil.rmtree(child)
                    else:
                        child.unlink()
            settings.workspace_dir.mkdir(parents=True, exist_ok=True)
            with zipfile.ZipFile(backup_path, "r") as zf:
                zf.extractall(settings.workspace_dir)
        elif backup_path.suffix.lower() == ".pgjson":
            _pg_json_restore(backup_path)
        elif backup_path.suffix.lower() == ".sql":
            sql_dump = backup_path.read_text(encoding="utf-8")
            if shutil.which("psql") and settings.postgres_dsn:
                restore_cmd = ["psql", "-v", "ON_ERROR_STOP=1", settings.postgres_dsn]
            else:
                restore_cmd = [
                    "docker",
                    "exec",
                    "-i",
                    settings.postgres_container,
                    "psql",
                    "-v",
                    "ON_ERROR_STOP=1",
                    "-U",
                    settings.postgres_user,
                    "-d",
                    settings.postgres_db,
                ]
            proc = subprocess.run(
                restore_cmd,
                input=sql_dump,
                capture_output=True,
                text=True,
                timeout=30,
            )
            if proc.returncode != 0:
                raise RuntimeError(f"PostgreSQL restore failed: {proc.stderr.strip()[:300]}")
        else:
            # Replace target SQLite DB with saved pre-execution snapshot
            # Close any lingering temp connections safely via file copy
            tmp_restore = settings.target_db_path.with_suffix(".restore_tmp")
            shutil.copy2(backup_path, tmp_restore)
            tmp_restore.replace(settings.target_db_path)
            # Sanity check restored SQLite DB
            check = sqlite3.connect(str(settings.target_db_path))
            check.execute("PRAGMA integrity_check").fetchone()
            check.close()

        conn.execute(
            "UPDATE snapshots SET restored = 1, restored_at = ? WHERE id = ?",
            (utc_now_iso(), snapshot_id),
        )
        return {
            "id": int(row["id"]),
            "title": row["title"],
            "target": row["target"],
            "created_at": row["created_at"],
            "detail": row["detail"],
            "restored": True,
        }
