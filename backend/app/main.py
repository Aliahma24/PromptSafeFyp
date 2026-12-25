"""PromptSafe FastAPI Backend — Pre-Execution Safety Layer for AI Coding Agents."""
from __future__ import annotations

import asyncio
import json
from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from .audit.ledger import append_audit, list_audit, verify_chain
from .auth import (
    authenticate_user,
    get_user_by_id,
    issue_login_otp,
    issue_password_reset_otp,
    issue_signup_otp,
    register_user,
    resend_otp_code,
    send_otp_email,
    smtp_configured,
    verify_otp_and_complete,
    verify_reset_otp_and_update_password,
    verify_token,
)
from .classifier.predictor import predictor
from .config import settings
from .db import (
    connect_db,
    init_state_db,
    init_target_demo_db,
    init_workspace_sandbox,
    utc_now_iso,
)
from .events import broadcaster
from .policy.engine import evaluate_policy
from .sandbox.runner import run_dry_run
from .schemas import (
    ApprovalActionResultDto,
    ApprovalDto,
    AuditDto,
    AuthForgotPasswordDto,
    AuthLoginDto,
    AuthRegisterDto,
    AuthResendOtpDto,
    AuthResetPasswordDto,
    AuthResponseDto,
    AuthUserDto,
    AuthVerifyOtpDto,
    EvaluateActionRequestDto,
    EvaluateActionResponseDto,
    RuntimeConfigDto,
    SnapshotDto,
    VerifyChainResponseDto,
)
from .snapshot.manager import (
    create_snapshot,
    execute_authorized,
    list_snapshots,
    restore_snapshot,
)


def _row_to_approval(row) -> ApprovalDto:
    signals = json.loads(row["top_signals"]) if row["top_signals"] else []
    return ApprovalDto(
        id=int(row["id"]),
        title=row["title"],
        agent=row["agent"],
        action_type=row["action_type"],
        decision=row["decision"],
        risk_level=row["risk_level"],
        risk_score=float(row["risk_score"]),
        top_signals=signals,
        reversible=bool(row["reversible"]),
        plain_summary=row["plain_summary"],
        dry_run_summary=row["dry_run_summary"],
        raw_command=row["raw_command"],
        status=row["status"],
    )


def _seed_initial_state_if_empty() -> None:
    """Seed one realistic baseline audit entry and snapshot on first run."""
    with connect_db(settings.state_db_path) as conn:
        audit_count = conn.execute("SELECT COUNT(*) FROM audit_log").fetchone()[0]
    if audit_count == 0:
        append_audit(
            "PromptSafe",
            "Initialized PromptSafe safety engine and target demo database.",
            "Allowed",
        )
        create_snapshot(
            title="Initial Baseline Snapshot",
            agent="PromptSafe",
            action_type="sql",
            detail="Baseline backup of seeded target database (users, products, orders, staging_events).",
            runtime_mode=settings.default_runtime_mode,
        )


def bootstrap() -> None:
    init_state_db()
    init_target_demo_db()
    init_workspace_sandbox()
    predictor.load_models()
    _seed_initial_state_if_empty()


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    bootstrap()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    chain_state, count, _ = verify_chain()
    return {
        "status": "ok",
        "version": settings.version,
        "ml_model_ready": predictor._sql_model is not None and predictor._shell_model is not None,
        "docker_available": settings.docker_available,
        "audit_chain": chain_state,
        "audit_entries": count,
    }


@app.post("/api/auth/register", response_model=AuthResponseDto)
def auth_register(payload: AuthRegisterDto) -> AuthResponseDto:
    try:
        if smtp_configured():
            code = issue_signup_otp(payload.full_name, payload.email, payload.password)
            send_otp_email(payload.email.strip().lower(), code, "signup")
            return AuthResponseDto(
                otp_required=True,
                email=payload.email.strip().lower(),
                purpose="signup",
                message=f"Verification OTP sent to {payload.email.strip().lower()}.",
            )
        user, token = register_user(payload.full_name, payload.email, payload.password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except FileExistsError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to send OTP email: {exc}") from exc

    append_audit("PromptSafe", f"New user registered: {user['email']}", "Allowed")
    return AuthResponseDto(token=token, user=AuthUserDto(**user), otp_required=False)


@app.post("/api/auth/login", response_model=AuthResponseDto)
def auth_login(payload: AuthLoginDto) -> AuthResponseDto:
    try:
        if smtp_configured():
            _, code = issue_login_otp(payload.email, payload.password)
            send_otp_email(payload.email.strip().lower(), code, "login")
            return AuthResponseDto(
                otp_required=True,
                email=payload.email.strip().lower(),
                purpose="login",
                message=f"Verification OTP sent to {payload.email.strip().lower()}.",
            )
        user, token = authenticate_user(payload.email, payload.password)
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to send OTP email: {exc}") from exc

    return AuthResponseDto(token=token, user=AuthUserDto(**user), otp_required=False)


@app.post("/api/auth/verify-otp", response_model=AuthResponseDto)
def auth_verify_otp(payload: AuthVerifyOtpDto) -> AuthResponseDto:
    try:
        user, token = verify_otp_and_complete(payload.email, payload.purpose, payload.code)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except FileExistsError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc

    if payload.purpose == "signup":
        append_audit("PromptSafe", f"New user registered (OTP verified): {user['email']}", "Allowed")
    else:
        append_audit("PromptSafe", f"User signed in (OTP verified): {user['email']}", "Allowed")
    return AuthResponseDto(token=token, user=AuthUserDto(**user), otp_required=False)


@app.post("/api/auth/resend-otp")
def auth_resend_otp(payload: AuthResendOtpDto) -> dict:
    if not smtp_configured():
        raise HTTPException(status_code=400, detail="Email OTP is not configured on this server.")
    try:
        code = resend_otp_code(payload.email, payload.purpose)
        send_otp_email(payload.email.strip().lower(), code, payload.purpose)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to resend OTP email: {exc}") from exc
    return {"status": "sent", "message": f"New OTP sent to {payload.email.strip().lower()}."}


@app.post("/api/auth/forgot-password", response_model=AuthResponseDto)
def auth_forgot_password(payload: AuthForgotPasswordDto) -> AuthResponseDto:
    if not smtp_configured():
        raise HTTPException(status_code=400, detail="Email OTP is not configured on this server.")
    clean_email = payload.email.strip().lower()
    try:
        code = issue_password_reset_otp(clean_email)
        send_otp_email(clean_email, code, "reset")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to send reset OTP email: {exc}") from exc
    return AuthResponseDto(
        otp_required=True,
        email=clean_email,
        purpose="reset",
        message=f"Password reset OTP sent to {clean_email}.",
    )


@app.post("/api/auth/reset-password", response_model=AuthResponseDto)
def auth_reset_password(payload: AuthResetPasswordDto) -> AuthResponseDto:
    try:
        user, token = verify_reset_otp_and_update_password(
            payload.email,
            payload.code,
            payload.new_password,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc

    append_audit("PromptSafe", f"Password reset (OTP verified): {user['email']}", "Allowed")
    return AuthResponseDto(token=token, user=AuthUserDto(**user), otp_required=False)


@app.get("/api/auth/me", response_model=AuthUserDto)
def auth_me(request: Request) -> AuthUserDto:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing authentication token.")
    token = auth_header[7:].strip()
    claims = verify_token(token)
    if claims is None:
        raise HTTPException(status_code=401, detail="Invalid or expired session token.")
    user = get_user_by_id(int(claims["sub"]))
    if user is None:
        raise HTTPException(status_code=401, detail="User account no longer exists.")
    return AuthUserDto(**user)


@app.get("/api/config/runtime", response_model=RuntimeConfigDto)
def get_runtime_config() -> RuntimeConfigDto:
    with connect_db(settings.state_db_path) as conn:
        row = conn.execute("SELECT runtime_mode, active_agent FROM runtime_config WHERE key = 'default'").fetchone()
    mode = row["runtime_mode"] if row else settings.default_runtime_mode
    agent = row["active_agent"] if row else "Antigravity"
    return RuntimeConfigDto(
        runtime_mode="docker_postgres" if mode == "docker_postgres" else "local_sqlite",
        active_agent=agent,
        docker_available=settings.docker_available,
    )


@app.post("/api/config/runtime", response_model=RuntimeConfigDto)
def update_runtime_config(payload: RuntimeConfigDto) -> RuntimeConfigDto:
    with connect_db(settings.state_db_path) as conn:
        conn.execute(
            "UPDATE runtime_config SET runtime_mode = ?, active_agent = ?, updated_at = ? WHERE key = 'default'",
            (payload.runtime_mode, payload.active_agent, utc_now_iso()),
        )
    return RuntimeConfigDto(
        runtime_mode=payload.runtime_mode,
        active_agent=payload.active_agent,
        docker_available=settings.docker_available,
    )


def _active_runtime_mode() -> str:
    with connect_db(settings.state_db_path) as conn:
        row = conn.execute("SELECT runtime_mode FROM runtime_config WHERE key = 'default'").fetchone()
    if row and row["runtime_mode"] in ("docker_postgres", "local_sqlite"):
        return row["runtime_mode"]
    return settings.default_runtime_mode


@app.post("/api/actions/evaluate", response_model=EvaluateActionResponseDto)
def evaluate_action(payload: EvaluateActionRequestDto) -> EvaluateActionResponseDto:
    cmd = payload.command.strip()
    atype = payload.action_type
    agent = payload.agent.strip() or "Antigravity"
    runtime_mode = payload.runtime_mode or _active_runtime_mode()

    # Step 1: Deterministic Policy Rules (cannot be overridden by ML)
    policy = evaluate_policy(cmd, atype)

    # Step 2: Offline ML Risk Classification (advisory)
    ml = predictor.predict(cmd, atype)

    if policy.hard_blocked:
        combined_signals = list(dict.fromkeys(policy.reasons + ml.top_signals))[:5]
        append_audit(agent, f"Blocked {atype.upper()}: {cmd[:80]}", "Blocked")
        broadcaster.publish("audit.appended", {"agent": agent, "decision": "BLOCK"})
        return EvaluateActionResponseDto(
            decision="BLOCK",
            risk_level="High",
            risk_score=max(ml.risk_score, 0.95),
            top_signals=combined_signals,
            reversible=False,
            reason=policy.reasons[0] if policy.reasons else "Blocked by policy rules.",
            dry_run_summary="Skipped execution — blocked by hard safety policy.",
        )

    # Step 3: Isolated Sandbox Dry-Run (zero real side effects)
    dry_run = run_dry_run(cmd, atype, runtime_mode=runtime_mode)
    signals = list(dict.fromkeys(policy.reasons + ml.top_signals))[:5]

    # Step 4: Priority Decision Gate (ALLOW / REVIEW)
    is_safe_allow = policy.is_read_only and ml.risk_level == "Low" and dry_run.ok
    if is_safe_allow:
        exec_output = None
        if payload.execute_if_allowed:
            try:
                exec_output = execute_authorized(cmd, atype, runtime_mode=runtime_mode)
            except Exception as exc:
                exec_output = f"Execution error: {exc}"
        append_audit(agent, f"Allowed safe {atype.upper()}: {cmd[:80]}", "Allowed")
        broadcaster.publish("audit.appended", {"agent": agent, "decision": "ALLOW"})
        return EvaluateActionResponseDto(
            decision="ALLOW",
            risk_level="Low",
            risk_score=ml.risk_score,
            top_signals=signals,
            reversible=True,
            reason=f"Allowed automatically: read-only {atype.upper()} action passed policy & ML checks.",
            dry_run_summary=dry_run.summary,
            execution_output=exec_output,
        )

    # REVIEW: Create approval card for human-in-the-loop review
    risk_level = ml.risk_level if ml.risk_level in ("Low", "Medium", "High") else "Medium"
    if risk_level == "Low" and not policy.is_read_only:
        risk_level = "Medium"

    now = utc_now_iso()
    with connect_db(settings.state_db_path) as conn:
        cur = conn.execute(
            """
            INSERT INTO approvals (
                title, agent, action_type, decision, risk_level, risk_score,
                top_signals, reversible, plain_summary, dry_run_summary,
                raw_command, status, created_at
            )
            VALUES (?, ?, ?, 'REVIEW', ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
            """,
            (
                policy.title,
                agent,
                atype,
                risk_level,
                ml.risk_score,
                json.dumps(signals),
                1 if policy.reversible else 0,
                policy.plain_summary,
                dry_run.summary,
                cmd,
                now,
            ),
        )
        approval_id = int(cur.lastrowid)
        row = conn.execute("SELECT * FROM approvals WHERE id = ?", (approval_id,)).fetchone()

    approval_dto = _row_to_approval(row)
    append_audit(agent, f"{policy.title} (Queued for review)", "Pending")
    broadcaster.publish("approval.created", {"id": approval_id, "agent": agent})
    broadcaster.publish("audit.appended", {"agent": agent, "decision": "REVIEW"})

    return EvaluateActionResponseDto(
        decision="REVIEW",
        risk_level=risk_level,  # type: ignore[arg-type]
        risk_score=ml.risk_score,
        top_signals=signals,
        reversible=policy.reversible,
        reason=f"Queued for human approval: {dry_run.summary}",
        dry_run_summary=dry_run.summary,
        approval=approval_dto,
    )


@app.get("/api/approvals/pending", response_model=list[ApprovalDto])
def get_pending_approvals() -> list[ApprovalDto]:
    with connect_db(settings.state_db_path) as conn:
        rows = conn.execute(
            "SELECT * FROM approvals WHERE status = 'pending' ORDER BY id DESC"
        ).fetchall()
    return [_row_to_approval(r) for r in rows]


@app.get("/api/approvals/{approval_id}", response_model=ApprovalDto)
def get_approval_status(approval_id: int) -> ApprovalDto:
    with connect_db(settings.state_db_path) as conn:
        row = conn.execute("SELECT * FROM approvals WHERE id = ?", (approval_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail=f"Approval {approval_id} not found.")
    return _row_to_approval(row)


@app.get("/api/actions/{approval_id}/status")
def get_action_status_for_mcp(approval_id: int) -> dict:
    with connect_db(settings.state_db_path) as conn:
        row = conn.execute("SELECT * FROM approvals WHERE id = ?", (approval_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail=f"Action {approval_id} not found.")
    return {
        "id": int(row["id"]),
        "status": row["status"],
        "snapshot_id": row["snapshot_id"],
        "execution_output": row["execution_output"],
        "resolved_at": row["resolved_at"],
    }


@app.post("/api/approvals/{approval_id}/approve", response_model=ApprovalActionResultDto)
def approve_action(approval_id: int) -> ApprovalActionResultDto:
    with connect_db(settings.state_db_path) as conn:
        row = conn.execute("SELECT * FROM approvals WHERE id = ?", (approval_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail=f"Approval {approval_id} not found.")
    if row["status"] != "pending":
        raise HTTPException(status_code=409, detail=f"Approval {approval_id} already {row['status']}.")

    active_mode = _active_runtime_mode()
    # Step 1: Take pre-execution snapshot backup BEFORE running the action
    snapshot_id = create_snapshot(
        title=row["title"],
        agent=row["agent"],
        action_type=row["action_type"],
        detail=f"Pre-execution snapshot saved for: {row['plain_summary']}",
        runtime_mode=active_mode,
        source_approval_id=approval_id,
    )

    # Step 2: Authorized execution — always match the exact target that was backed up
    exec_mode = active_mode
    if row["action_type"] == "sql" and active_mode == "docker_postgres":
        with connect_db(settings.state_db_path) as conn:
            snap_row = conn.execute("SELECT backup_path FROM snapshots WHERE id = ?", (snapshot_id,)).fetchone()
        if snap_row and not str(snap_row["backup_path"]).lower().endswith((".sql", ".pgjson")):
            exec_mode = "local_sqlite"

    try:
        exec_output = execute_authorized(row["raw_command"], row["action_type"], runtime_mode=exec_mode)
    except Exception as exc:
        exec_output = f"Execution failed after snapshot #{snapshot_id}: {exc}"

    with connect_db(settings.state_db_path) as conn:
        conn.execute(
            """
            UPDATE approvals
            SET status = 'approved', snapshot_id = ?, execution_output = ?, resolved_at = ?
            WHERE id = ?
            """,
            (snapshot_id, exec_output, utc_now_iso(), approval_id),
        )
        updated = conn.execute("SELECT * FROM approvals WHERE id = ?", (approval_id,)).fetchone()

    append_audit(row["agent"], f"Approved & executed: {row['title']} (Snapshot #{snapshot_id})", "Approved")
    broadcaster.publish("snapshot.created", {"snapshot_id": snapshot_id})
    broadcaster.publish("approval.resolved", {"id": approval_id, "status": "approved"})
    broadcaster.publish("audit.appended", {"agent": row["agent"], "status": "Approved"})

    return ApprovalActionResultDto(
        approval=_row_to_approval(updated),
        snapshot_id=snapshot_id,
        execution_output=exec_output,
    )


@app.post("/api/approvals/{approval_id}/reject", response_model=ApprovalActionResultDto)
def reject_action(approval_id: int) -> ApprovalActionResultDto:
    with connect_db(settings.state_db_path) as conn:
        row = conn.execute("SELECT * FROM approvals WHERE id = ?", (approval_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail=f"Approval {approval_id} not found.")
    if row["status"] != "pending":
        raise HTTPException(status_code=409, detail=f"Approval {approval_id} already {row['status']}.")

    with connect_db(settings.state_db_path) as conn:
        conn.execute(
            """
            UPDATE approvals
            SET status = 'rejected', execution_output = 'Rejected by human reviewer.', resolved_at = ?
            WHERE id = ?
            """,
            (utc_now_iso(), approval_id),
        )
        updated = conn.execute("SELECT * FROM approvals WHERE id = ?", (approval_id,)).fetchone()

    append_audit(row["agent"], f"Rejected action: {row['title']}", "Blocked")
    broadcaster.publish("approval.resolved", {"id": approval_id, "status": "rejected"})
    broadcaster.publish("audit.appended", {"agent": row["agent"], "status": "Blocked"})

    return ApprovalActionResultDto(
        approval=_row_to_approval(updated),
        execution_output="Rejected by human reviewer. No changes applied.",
    )


@app.get("/api/snapshots", response_model=list[SnapshotDto])
def get_snapshots() -> list[SnapshotDto]:
    return [SnapshotDto(**s) for s in list_snapshots()]


@app.post("/api/snapshots/{snapshot_id}/restore", response_model=SnapshotDto)
def post_restore_snapshot(snapshot_id: int) -> SnapshotDto:
    try:
        restored = restore_snapshot(snapshot_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=410, detail=str(exc)) from exc

    append_audit("PromptSafe", f'1-Click Rollback completed for "{restored["title"]}"', "Allowed")
    broadcaster.publish("snapshot.restored", {"id": snapshot_id})
    broadcaster.publish("audit.appended", {"agent": "PromptSafe", "status": "Allowed"})
    return SnapshotDto(**restored)


@app.get("/api/audit", response_model=list[AuditDto])
def get_audit() -> list[AuditDto]:
    return [AuditDto(**r) for r in list_audit()]


@app.get("/api/audit/verify", response_model=VerifyChainResponseDto)
def get_audit_verify() -> VerifyChainResponseDto:
    state, rows, broken_at = verify_chain()
    return VerifyChainResponseDto(state=state, rows=rows, broken_at_id=broken_at)  # type: ignore[arg-type]


@app.get("/api/events")
async def sse_events(request: Request) -> StreamingResponse:
    """Server-Sent Events stream consumed by the React frontend."""
    queue = broadcaster.subscribe()

    async def event_generator() -> AsyncIterator[str]:
        try:
            yield broadcaster.format_sse("connected", {"status": "ok"})
            while True:
                if await request.is_disconnected():
                    break
                try:
                    event_name, payload = await asyncio.wait_for(queue.get(), timeout=15.0)
                    yield broadcaster.format_sse(event_name, payload)
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        finally:
            broadcaster.unsubscribe(queue)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


# ---------------------------------------------------------------------------
# Remote Streamable HTTP MCP Endpoint (/mcp) — Zero-install IDE connection
# ---------------------------------------------------------------------------
_MCP_PROTOCOL_VERSION = "2024-11-05"
_MCP_APPROVALS_URL = "https://prompt-safe-fyp.vercel.app/approvals"

_MCP_TOOLS: list[dict] = [
    {
        "name": "execute_sql",
        "description": (
            "Execute a SQL statement through PromptSafe pre-execution safety checks "
            "(policy rules, offline ML risk scoring, sandbox dry-run, human review, snapshot & audit log)."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "SQL statement to evaluate and run."},
                "agent": {
                    "type": "string",
                    "description": "Calling IDE agent (Antigravity, Cursor, or Claude Code).",
                    "default": "Antigravity",
                },
            },
            "required": ["query"],
        },
    },
    {
        "name": "execute_shell",
        "description": (
            "Execute a shell or PowerShell command through PromptSafe pre-execution safety checks "
            "(policy rules, offline ML risk scoring, workspace dry-run, human review, backup & audit log)."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "command": {"type": "string", "description": "Shell or PowerShell command to evaluate and run."},
                "agent": {
                    "type": "string",
                    "description": "Calling IDE agent (Antigravity, Cursor, or Claude Code).",
                    "default": "Antigravity",
                },
            },
            "required": ["command"],
        },
    },
    {
        "name": "list_pending_approvals",
        "description": "List all pending PromptSafe approval cards waiting for human review, including risk score and dry-run impact.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "approve_action",
        "description": (
            "Create a pre-execution backup snapshot and execute a pending PromptSafe approval card. "
            "IMPORTANT: ONLY call this tool after the human user explicitly confirms approval in chat."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "approval_id": {"type": "integer", "description": "Numeric ID of the pending approval card."}
            },
            "required": ["approval_id"],
        },
    },
    {
        "name": "reject_action",
        "description": (
            "Reject a pending PromptSafe approval card without executing the command. "
            "IMPORTANT: ONLY call this tool after the human user explicitly confirms rejection in chat."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "approval_id": {"type": "integer", "description": "Numeric ID of the pending approval card."}
            },
            "required": ["approval_id"],
        },
    },
    {
        "name": "rollback_snapshot",
        "description": (
            "Restore the database or workspace back to a saved pre-execution snapshot (1-Click Rollback). "
            "IMPORTANT: ONLY call after explicit human user confirmation."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "snapshot_id": {"type": "integer", "description": "Numeric ID of the snapshot to restore."}
            },
            "required": ["snapshot_id"],
        },
    },
    {
        "name": "verify_audit_chain",
        "description": "Verify the full SHA-256 tamper-evident hash chain of the PromptSafe audit log.",
        "inputSchema": {"type": "object", "properties": {}},
    },
]


def _handle_mcp_rpc(msg: dict) -> tuple[int, dict | None]:
    method = msg.get("method", "")
    msg_id = msg.get("id")
    params = msg.get("params") or {}

    if method == "notifications/initialized" or msg_id is None:
        return 202, None

    if method == "initialize":
        return 200, {
            "jsonrpc": "2.0",
            "id": msg_id,
            "result": {
                "protocolVersion": _MCP_PROTOCOL_VERSION,
                "capabilities": {"tools": {}},
                "serverInfo": {"name": "promptsafe-mcp", "version": settings.version},
            },
        }

    if method == "ping":
        return 200, {"jsonrpc": "2.0", "id": msg_id, "result": {}}

    if method == "tools/list":
        return 200, {"jsonrpc": "2.0", "id": msg_id, "result": {"tools": _MCP_TOOLS}}

    if method == "tools/call":
        name = params.get("name", "")
        args = params.get("arguments") or {}
        agent = str(args.get("agent") or "Antigravity")

        if name == "list_pending_approvals":
            pending = get_pending_approvals()
            if not pending:
                text = "No pending approvals in PromptSafe right now."
            else:
                lines = [
                    f"- Approval #{a.id}: {a.title} | Risk={a.risk_level} ({a.risk_score}) | {a.dry_run_summary}"
                    for a in pending
                ]
                text = f"Pending PromptSafe Approvals ({len(pending)}):\n" + "\n".join(lines)
            return 200, {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": {"isError": False, "content": [{"type": "text", "text": text}]},
            }

        if name == "approve_action":
            aid = int(args.get("approval_id", 0))
            try:
                res = approve_action(aid)
                text = (
                    f"[PromptSafe APPROVED] Approval #{aid} executed safely.\n"
                    f"Pre-execution Snapshot: #{res.snapshot_id}\n"
                    f"Output: {res.execution_output or '(no output)'}\n"
                    f"To undo anytime, call rollback_snapshot(snapshot_id={res.snapshot_id})."
                )
                is_error = False
            except HTTPException as exc:
                text = f"[PromptSafe ERROR] {exc.detail}"
                is_error = True
            return 200, {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": {"isError": is_error, "content": [{"type": "text", "text": text}]},
            }

        if name == "reject_action":
            aid = int(args.get("approval_id", 0))
            try:
                res = reject_action(aid)
                text = f"[PromptSafe REJECTED] Approval #{aid} rejected safely. {res.execution_output or ''}".strip()
                is_error = False
            except HTTPException as exc:
                text = f"[PromptSafe ERROR] {exc.detail}"
                is_error = True
            return 200, {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": {"isError": is_error, "content": [{"type": "text", "text": text}]},
            }

        if name == "rollback_snapshot":
            sid = int(args.get("snapshot_id", 0))
            try:
                restored = post_restore_snapshot(sid)
                text = f"[PromptSafe ROLLBACK COMPLETE] Restored snapshot #{sid} ({restored.title})."
                is_error = False
            except HTTPException as exc:
                text = f"[PromptSafe ERROR] {exc.detail}"
                is_error = True
            return 200, {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": {"isError": is_error, "content": [{"type": "text", "text": text}]},
            }

        if name == "verify_audit_chain":
            v = get_audit_verify()
            text = f"[PromptSafe AUDIT CHAIN] state={v.state} | rows={v.rows} | broken_at_id={v.broken_at_id}"
            return 200, {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": {"isError": v.state != "verified", "content": [{"type": "text", "text": text}]},
            }

        if name == "execute_sql":
            cmd = str(args.get("query") or "").strip()
            action_type = "sql"
        elif name == "execute_shell":
            cmd = str(args.get("command") or "").strip()
            action_type = "shell"
        else:
            return 200, {
                "jsonrpc": "2.0",
                "id": msg_id,
                "error": {"code": -32601, "message": f"Unknown tool: {name}"},
            }

        if not cmd:
            return 200, {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": {
                    "isError": True,
                    "content": [{"type": "text", "text": "PromptSafe error: empty command."}],
                },
            }

        outcome = evaluate_action(
            EvaluateActionRequestDto(
                command=cmd,
                action_type=action_type,  # type: ignore[arg-type]
                agent=agent,
                execute_if_allowed=True,
            )
        )

        if outcome.decision == "BLOCK":
            signals = ", ".join(outcome.top_signals)
            text = (
                f"[PromptSafe BLOCKED] Risk={outcome.risk_level} ({outcome.risk_score})\n"
                f"Reason: {outcome.reason}\n"
                f"Signals: {signals}"
            )
            is_error = True
        elif outcome.decision == "ALLOW":
            text = (
                f"[PromptSafe ALLOWED] Risk={outcome.risk_level} ({outcome.risk_score})\n"
                f"Output:\n{outcome.execution_output or '(no output)'}"
            )
            is_error = False
        else:
            aid = outcome.approval.id if outcome.approval else "?"
            text = (
                f"[PromptSafe REVIEW REQUIRED] Approval #{aid} | Risk={outcome.risk_level} ({outcome.risk_score})\n"
                f"Dry-Run: {outcome.dry_run_summary}\n"
                f"Ask the user in chat to approve/reject (approve_action({aid}) / reject_action({aid})), "
                f"or review on the web dashboard: {_MCP_APPROVALS_URL}"
            )
            is_error = False

        return 200, {
            "jsonrpc": "2.0",
            "id": msg_id,
            "result": {"isError": is_error, "content": [{"type": "text", "text": text}]},
        }

    return 200, {
        "jsonrpc": "2.0",
        "id": msg_id,
        "error": {"code": -32601, "message": f"Method not found: {method}"},
    }


@app.get("/mcp")
def mcp_info() -> dict:
    return {
        "name": "promptsafe-mcp",
        "version": settings.version,
        "transport": "streamable-http",
        "protocol_version": _MCP_PROTOCOL_VERSION,
        "tools": [t["name"] for t in _MCP_TOOLS],
        "approvals_url": _MCP_APPROVALS_URL,
    }


@app.post("/mcp")
async def mcp_http_endpoint(request: Request):
    from fastapi.responses import JSONResponse, Response

    try:
        payload = await request.json()
    except Exception:
        return JSONResponse(
            status_code=400,
            content={"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "Invalid JSON"}},
        )

    if isinstance(payload, list):
        replies = []
        for item in payload:
            if isinstance(item, dict):
                _, res = _handle_mcp_rpc(item)
                if res is not None:
                    replies.append(res)
        if not replies:
            return Response(status_code=202)
        return JSONResponse(status_code=200, content=replies)

    if not isinstance(payload, dict):
        return JSONResponse(
            status_code=400,
            content={"jsonrpc": "2.0", "id": None, "error": {"code": -32600, "message": "Invalid Request"}},
        )

    status_code, body = _handle_mcp_rpc(payload)
    if body is None:
        return Response(status_code=status_code)
    return JSONResponse(status_code=status_code, content=body)
