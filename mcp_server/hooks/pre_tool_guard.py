#!/usr/bin/env python3
"""Antigravity PreToolUse hook that prevents AI agents from bypassing PromptSafe MCP.

When enabled in `.agents/hooks.json`, any direct `run_command` tool call by the agent
is denied with instructions to route database and shell actions through PromptSafe MCP
(`execute_sql` / `execute_shell`).
"""
from __future__ import annotations

import json
import sys


def evaluate_hook(payload: dict) -> dict:
    tool_call = payload.get("toolCall") or {}
    tool_name = str(tool_call.get("name") or "").lower()
    args = tool_call.get("args") or {}

    if tool_name == "run_command":
        cmd = str(args.get("CommandLine") or "").strip()
        return {
            "decision": "deny",
            "reason": (
                "Direct terminal execution (`run_command`) is blocked by PromptSafe policy. "
                "Use the PromptSafe MCP tools (`execute_sql` or `execute_shell`) so the action "
                f"undergoes policy, ML risk, and sandbox dry-run checks. (Blocked call: {cmd[:80]})"
            ),
        }

    return {"decision": "allow"}


def main() -> None:
    raw = sys.stdin.read().strip()
    if not raw:
        print(json.dumps({"decision": "allow"}))
        return
    try:
        payload = json.loads(raw)
    except json.JSONDecodeError:
        print(json.dumps({"decision": "allow"}))
        return
    print(json.dumps(evaluate_hook(payload)))


if __name__ == "__main__":
    main()
