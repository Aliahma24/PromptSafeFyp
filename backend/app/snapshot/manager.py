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
        backup_path = _create_db_snapshot(settings.snapshot_dir, settings.target_db_path)
        db_name = "PostgreSQL" if runtime_mode == "docker_postgres" else "SQLite"
        target_label = f"{db_name} | {agent}"

    with connect_db(settings.state_db_path) as conn:
        cur = conn.execute(
            """
            INSERT INTO snapshots (title, target, action_type, backup_path, created_at, detail, restored, source_approval_id)
            VALUES (?, ?, ?, ?, ?, ?, 0, ?)
            """,
            (title, target_label, action_type, str(backup_path), utc_now_iso(), detail, source_approval_id),
        )
        return int(cur.lastrowid)


def execute_authorized(command: str, action_type: str) -> str:
    """Execute an ALLOWed or human-approved command against the real target."""
    if action_type == "shell":
        settings.workspace_dir.mkdir(parents=True, exist_ok=True)
        proc = subprocess.run(
            command,
            shell=True,
            cwd=str(settings.workspace_dir),
            capture_output=True,
            text=True,
            timeout=15,
        )
        out = ((proc.stdout or "") + (proc.stderr or "")).strip()
        if proc.returncode != 0:
            return f"Exit code {proc.returncode}: {out}"
        return out or "Command executed successfully."

    # SQL execution on target database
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
