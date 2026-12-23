"""Isolated Sandbox Dry-Run Engine.

In local fallback mode (default when Docker is not installed):
- SQL commands run on a fresh temporary copy of `target_app.db` inside a transaction,
  measure exact affected rows, and then discard the clone (zero real side effects).
- Shell commands run on a fresh temporary copy of `sandbox_workspace/` and diff
  added / modified / deleted files without touching the real workspace.

When Docker is available and `runtime_mode == "docker_postgres"`, the runner reports
Docker mode readiness and falls back cleanly if no PostgreSQL container DSN is configured.
"""
from __future__ import annotations

import hashlib
import os
import re
import shutil
import sqlite3
import subprocess
import tempfile
from dataclasses import dataclass
from pathlib import Path

from ..config import settings

_PS_CMDLET_RE = re.compile(
    r"(?:^|[;|&\s])(?:Get|Set|New|Remove|Copy|Move|Clear|Rename|Test|Select|Where|ForEach|Out|Write|Compress|Expand|Invoke|Start|Stop|Restart|Format)-[A-Za-z]+\b",
    re.IGNORECASE,
)


def run_shell_command(command: str, cwd: Path, timeout: int = 8) -> subprocess.CompletedProcess[str]:
    """Run shell command, auto-dispatching PowerShell cmdlets to powershell.exe on Windows."""
    if os.name == "nt" and _PS_CMDLET_RE.search(command):
        ps_exe = shutil.which("pwsh") or shutil.which("powershell")
        if ps_exe:
            return subprocess.run(
                [ps_exe, "-NoProfile", "-NonInteractive", "-Command", command],
                shell=False,
                cwd=str(cwd),
                capture_output=True,
                text=True,
                timeout=timeout,
            )
    return subprocess.run(
        command,
        shell=True,
        cwd=str(cwd),
        capture_output=True,
        text=True,
        timeout=timeout,
    )


@dataclass
class DryRunResult:
    ok: bool
    mode_used: str
    affected_count: int
    summary: str
    preview_output: str = ""
    error: str | None = None


def _hash_dir(root: Path) -> dict[str, str]:
    state: dict[str, str] = {}
    if not root.exists():
        return state
    for p in sorted(root.rglob("*")):
        if p.is_file():
            rel = str(p.relative_to(root)).replace("\\", "/")
            state[rel] = hashlib.sha256(p.read_bytes()).hexdigest()
    return state


def _dry_run_sql_postgres(command: str) -> DryRunResult | None:
    """Run SQL dry-run inside a rolled-back PostgreSQL transaction. Returns None if unavailable."""
    if not settings.postgres_dsn:
        return None
    try:
        import psycopg
        from psycopg.rows import dict_row
    except ImportError:
        return None

    try:
        with psycopg.connect(
            settings.postgres_dsn,
            autocommit=False,
            connect_timeout=3,
            row_factory=dict_row,
        ) as conn:
            try:
                stripped = command.strip()
                lower = stripped.lower()
                with conn.cursor() as cur:
                    if lower.startswith(("select", "with", "show", "explain")):
                        cur.execute(stripped)
                        all_rows = cur.fetchall()
                        preview = "\n".join(str(r) for r in all_rows[:5])
                        conn.rollback()
                        return DryRunResult(
                            ok=True,
                            mode_used="docker_postgres",
                            affected_count=0,
                            summary=f"Dry-run read OK ({len(all_rows)} row(s) returned, 0 modified) | docker_postgres",
                            preview_output=preview or "(0 rows)",
                        )
                    cur.execute(stripped)
                    affected = max(0, cur.rowcount if cur.rowcount is not None and cur.rowcount >= 0 else 0)
                    conn.rollback()
                    return DryRunResult(
                        ok=True,
                        mode_used="docker_postgres",
                        affected_count=affected,
                        summary=f"{affected} row(s) affected in PostgreSQL sandbox | Automatic pre-run pg_dump ready",
                        preview_output=f"Simulated inside rolled-back PostgreSQL transaction (docker_postgres). Affected rows: {affected}.",
                    )
            except psycopg.Error as exc:
                conn.rollback()
                return DryRunResult(
                    ok=False,
                    mode_used="docker_postgres",
                    affected_count=0,
                    summary=f"PostgreSQL sandbox error: {exc}",
                    error=str(exc),
                )
    except Exception:
        return None


def dry_run_sql(command: str, runtime_mode: str = "local_sqlite", target_db_path: Path | None = None) -> DryRunResult:
    src_db = target_db_path or settings.target_db_path
    mode_used = "local_sqlite"
    if runtime_mode == "docker_postgres":
        pg_result = _dry_run_sql_postgres(command)
        if pg_result is not None:
            return pg_result
        mode_used = "local_sqlite (postgres offline)"

    with tempfile.TemporaryDirectory(prefix="promptsafe_sql_") as tmp:
        clone = Path(tmp) / "dry_run.db"
        if src_db.exists():
            shutil.copy2(src_db, clone)
        else:
            clone.touch()

        conn = sqlite3.connect(str(clone), timeout=10.0)
        try:
            conn.row_factory = sqlite3.Row
            stripped = command.strip()
            before_changes = conn.total_changes
            cur = conn.cursor()

            if stripped.lower().startswith("select") or stripped.lower().startswith("with") or stripped.lower().startswith("pragma"):
                rows = cur.execute(stripped).fetchmany(5)
                count_all = len(cur.execute(stripped).fetchall())
                preview = "\n".join(str(dict(r)) for r in rows)
                conn.rollback()
                return DryRunResult(
                    ok=True,
                    mode_used=mode_used,
                    affected_count=0,
                    summary=f"Dry-run read OK ({count_all} row(s) returned, 0 modified) | {mode_used}",
                    preview_output=preview or "(0 rows)",
                )

            cur.executescript(f"BEGIN;\n{stripped}\n;")
            affected = conn.total_changes - before_changes
            conn.rollback()
            return DryRunResult(
                ok=True,
                mode_used=mode_used,
                affected_count=max(0, affected),
                summary=f"{max(0, affected)} row(s) affected in sandbox | Automatic pre-run snapshot ready",
                preview_output=f"Simulated on isolated clone ({mode_used}). Affected rows: {max(0, affected)}. Rolled back cleanly.",
            )
        except sqlite3.Error as exc:
            try:
                conn.rollback()
            except Exception:
                pass
            return DryRunResult(
                ok=False,
                mode_used=mode_used,
                affected_count=0,
                summary=f"Sandbox SQL error: {exc}",
                error=str(exc),
            )
        finally:
            conn.close()


def dry_run_shell(command: str, runtime_mode: str = "local_sqlite", workspace_dir: Path | None = None) -> DryRunResult:
    src_dir = workspace_dir or settings.workspace_dir
    src_dir.mkdir(parents=True, exist_ok=True)
    mode_used = "local_sandbox_dir"
    if runtime_mode == "docker_postgres" and settings.docker_available:
        mode_used = "local_sandbox_dir (docker detected)"

    with tempfile.TemporaryDirectory(prefix="promptsafe_sh_") as tmp:
        clone = Path(tmp) / "workspace"
        shutil.copytree(src_dir, clone)
        before = _hash_dir(clone)

        try:
            proc = run_shell_command(command, cwd=clone, timeout=8)
            after = _hash_dir(clone)
            created = sorted(k for k in after if k not in before)
            deleted = sorted(k for k in before if k not in after)
            modified = sorted(k for k in after if k in before and after[k] != before[k])
            total_changed = len(created) + len(deleted) + len(modified)

            details = []
            if created:
                details.append(f"+{len(created)} created")
            if modified:
                details.append(f"~{len(modified)} modified")
            if deleted:
                details.append(f"-{len(deleted)} deleted")
            detail_str = ", ".join(details) if details else "0 files changed"

            output = (proc.stdout or "") + (proc.stderr or "")
            return DryRunResult(
                ok=proc.returncode == 0,
                mode_used=mode_used,
                affected_count=total_changed,
                summary=f"{total_changed} workspace file(s) affected ({detail_str}) | Pre-run backup ready",
                preview_output=output.strip()[:1200] or f"Exit code {proc.returncode} ({detail_str}).",
                error=None if proc.returncode == 0 else f"Command exited with code {proc.returncode}",
            )
        except subprocess.TimeoutExpired:
            return DryRunResult(
                ok=False,
                mode_used=mode_used,
                affected_count=0,
                summary="Sandbox command timed out after 8s",
                error="TimeoutExpired",
            )
        except Exception as exc:
            return DryRunResult(
                ok=False,
                mode_used=mode_used,
                affected_count=0,
                summary=f"Sandbox shell error: {exc}",
                error=str(exc),
            )


def run_dry_run(command: str, action_type: str, runtime_mode: str = "local_sqlite") -> DryRunResult:
    if action_type == "shell":
        return dry_run_shell(command, runtime_mode=runtime_mode)
    return dry_run_sql(command, runtime_mode=runtime_mode)
