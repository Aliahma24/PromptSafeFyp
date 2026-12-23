#!/usr/bin/env python3
"""PromptSafe Universal MCP Server (Zero external dependency stdio JSON-RPC 2.0).

Exposes two guarded tools to Antigravity, Cursor, and Claude Code:
  - execute_sql(query, agent="Antigravity")
  - execute_shell(command, agent="Antigravity")

Every call is sent to the PromptSafe FastAPI backend (`/api/actions/evaluate`).
  - BLOCK  -> Rejected immediately with policy/ML reason.
  - ALLOW  -> Executed safely and output returned.
  - REVIEW -> Waits for human Approve/Reject click in the PromptSafe Web App.
"""
from __future__ import annotations

import json
import os
import sys
import time
import urllib.error
import urllib.request
from typing import Any

BACKEND_URL = os.getenv("PROMPTSAFE_BACKEND_URL", "http://127.0.0.1:8000").rstrip("/")
REVIEW_TIMEOUT_SEC = int(os.getenv("PROMPTSAFE_REVIEW_TIMEOUT_SEC", "120"))
POLL_INTERVAL_SEC = 1.5
PROTOCOL_VERSION = "2024-11-05"

TOOLS: list[dict[str, Any]] = [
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
                    "description": "Name of the calling IDE agent (e.g., Antigravity, Cursor, Claude Code).",
                    "default": "Antigravity",
                },
            },
            "required": ["query"],
        },
    },
    {
        "name": "execute_shell",
        "description": (
            "Execute a shell command through PromptSafe pre-execution safety checks "
            "(policy rules, offline ML risk scoring, workspace dry-run, human review, backup & audit log)."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "command": {"type": "string", "description": "Shell command to evaluate and run."},
                "agent": {
                    "type": "string",
                    "description": "Name of the calling IDE agent (e.g., Antigravity, Cursor, Claude Code).",
                    "default": "Antigravity",
                },
            },
            "required": ["command"],
        },
    },
]


def _http_json(method: str, path: str, body: dict[str, Any] | None = None) -> dict[str, Any]:
    url = f"{BACKEND_URL}{path}"
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(
        url,
        data=data,
        method=method,
        headers={"Content-Type": "application/json", "Accept": "application/json"},
    )
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with opener.open(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _evaluate_and_wait(command: str, action_type: str, agent: str) -> tuple[bool, str]:
    payload: dict[str, Any] = {
        "command": command,
        "action_type": action_type,
        "agent": agent,
        "execute_if_allowed": True,
    }
    env_mode = os.getenv("PROMPTSAFE_RUNTIME_MODE", "").strip()
    if env_mode:
        payload["runtime_mode"] = env_mode
    try:
        res = _http_json(
            "POST",
            "/api/actions/evaluate",
            payload,
        )
    except urllib.error.URLError as exc:
        return True, (
            f"PromptSafe BLOCKED (fail-safe): Backend unreachable at {BACKEND_URL}. "
            f"Start the PromptSafe backend first. Details: {exc}"
        )

    decision = res.get("decision")
    if decision == "BLOCK":
        signals = ", ".join(res.get("top_signals", []))
        return True, (
            f"[PromptSafe BLOCKED] Risk={res.get('risk_level')} ({res.get('risk_score')})\n"
            f"Reason: {res.get('reason')}\n"
            f"Signals: {signals}"
        )

    if decision == "ALLOW":
        return False, (
            f"[PromptSafe ALLOWED] Risk={res.get('risk_level')} ({res.get('risk_score')})\n"
            f"Output:\n{res.get('execution_output') or '(no output)'}"
        )

    # REVIEW: Wait for human approval on the PromptSafe Web App
    approval = res.get("approval") or {}
    approval_id = approval.get("id")
    if not approval_id:
        return True, "[PromptSafe BLOCKED] Approval queue error: missing approval ID."

    deadline = time.time() + REVIEW_TIMEOUT_SEC
    while time.time() < deadline:
        time.sleep(POLL_INTERVAL_SEC)
        try:
            st = _http_json("GET", f"/api/actions/{approval_id}/status")
        except Exception:
            continue
        status = st.get("status")
        if status == "approved":
            return False, (
                f"[PromptSafe APPROVED] Snapshot #{st.get('snapshot_id')} saved before execution.\n"
                f"Output:\n{st.get('execution_output') or '(no output)'}"
            )
        if status == "rejected":
            return True, "[PromptSafe REJECTED] Human reviewer denied this action. Nothing was executed."

    return True, (
        f"[PromptSafe TIMEOUT] Approval #{approval_id} waited {REVIEW_TIMEOUT_SEC}s without human review. "
        f"Action NOT executed (fail-safe default)."
    )


def _send(msg: dict[str, Any]) -> None:
    sys.stdout.write(json.dumps(msg) + "\n")
    sys.stdout.flush()


def handle_message(msg: dict[str, Any]) -> None:
    msg_id = msg.get("id")
    method = msg.get("method")
    params = msg.get("params") or {}

    if method == "initialize":
        _send(
            {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": {
                    "protocolVersion": PROTOCOL_VERSION,
                    "capabilities": {"tools": {}},
                    "serverInfo": {"name": "promptsafe-mcp", "version": "1.0.0"},
                },
            }
        )
        return

    if method in ("notifications/initialized", "notifications/cancelled"):
        return

    if method == "ping":
        _send({"jsonrpc": "2.0", "id": msg_id, "result": {}})
        return

    if method == "tools/list":
        _send({"jsonrpc": "2.0", "id": msg_id, "result": {"tools": TOOLS}})
        return

    if method == "tools/call":
        name = params.get("name")
        args = params.get("arguments") or {}
        agent = str(args.get("agent") or "Antigravity")
        if name == "execute_sql":
            is_err, text = _evaluate_and_wait(str(args.get("query") or ""), "sql", agent)
        elif name == "execute_shell":
            is_err, text = _evaluate_and_wait(str(args.get("command") or ""), "shell", agent)
        else:
            _send(
                {
                    "jsonrpc": "2.0",
                    "id": msg_id,
                    "error": {"code": -32601, "message": f"Unknown tool: {name}"},
                }
            )
            return

        _send(
            {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": {"content": [{"type": "text", "text": text}], "isError": is_err},
            }
        )
        return

    if msg_id is not None:
        _send(
            {
                "jsonrpc": "2.0",
                "id": msg_id,
                "error": {"code": -32601, "message": f"Method not found: {method}"},
            }
        )


def main() -> None:
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError:
            continue
        handle_message(msg)


if __name__ == "__main__":
    main()
