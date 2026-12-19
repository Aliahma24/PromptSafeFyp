"""Deterministic Policy Engine & offline ML risk scoring.

Mirrors frontend/src/mocks/mockPromptInterpreter.ts.
"""
import re
from typing import Any


def evaluate_command_mock(command: str, action_type: str, agent: str) -> dict[str, Any]:
    trimmed = command.strip()
    normalized = re.sub(r"\s+", " ", trimmed.lower())

    if action_type == "sql":
        if re.search(r"\bdrop\s+(table|database|schema)\b", normalized):
            return {
                "decision": "BLOCK",
                "risk_level": "High",
                "risk_score": 0.98,
                "top_signals": ["hard policy rule: DROP statement", "irreversible DDL"],
                "reversible": False,
                "reason": "Blocked by Policy Engine: DROP statements are forbidden by hard safety rules.",
            }

        if re.search(r"\btruncate\s+table\b", normalized) or re.match(r"^truncate\b", normalized):
            return {
                "decision": "BLOCK",
                "risk_level": "High",
                "risk_score": 0.96,
                "top_signals": ["hard policy rule: TRUNCATE statement", "wipes entire table"],
                "reversible": False,
                "reason": "Blocked by Policy Engine: TRUNCATE removes all table rows and violates hard safety rules.",
            }

        if (
            re.search(r"\bdelete\s+from\b", normalized)
            or re.search(r"\bupdate\s+\w+\s+set\b", normalized)
        ) and not re.search(r"\bwhere\b", normalized):
            return {
                "decision": "BLOCK",
                "risk_level": "High",
                "risk_score": 0.95,
                "top_signals": ["hard policy rule: missing WHERE clause", "unbounded mutation"],
                "reversible": False,
                "reason": "Blocked by Policy Engine: DELETE or UPDATE without a WHERE clause affects every row in the table.",
            }

        if re.match(r"^select\b", normalized):
            return {
                "decision": "ALLOW",
                "risk_level": "Low",
                "risk_score": 0.08,
                "top_signals": ["read-only SELECT query"],
                "reversible": True,
                "reason": "Allowed automatically: read-only SELECT query with no data modification.",
            }

        is_delete = bool(re.search(r"\bdelete\b", normalized))
        affected_rows = 84 if is_delete else 26
        title = (
            f"Delete {affected_rows} matching database records"
            if is_delete
            else f"Update {affected_rows} matching database records"
        )
        top_signals = (
            ["DELETE with WHERE filter", "missing LIMIT clause", "modifies production data"]
            if is_delete
            else ["UPDATE with WHERE filter", "state-modifying DML"]
        )
        plain_summary = (
            f"Removes {affected_rows} rows matching your WHERE condition after saving a pre-execution snapshot."
            if is_delete
            else f"Modifies {affected_rows} rows matching your WHERE condition after saving a pre-execution snapshot."
        )
        return {
            "decision": "REVIEW",
            "risk_level": "High" if is_delete else "Medium",
            "risk_score": 0.81 if is_delete else 0.54,
            "top_signals": top_signals,
            "reversible": True,
            "reason": f"Queued for human review: sandbox dry-run shows {affected_rows} rows affected.",
            "approval_data": {
                "title": title,
                "agent": agent,
                "action_type": "sql",
                "decision": "REVIEW",
                "risk_level": "High" if is_delete else "Medium",
                "risk_score": 0.81 if is_delete else 0.54,
                "top_signals": top_signals,
                "reversible": True,
                "plain_summary": plain_summary,
                "dry_run_summary": f"{affected_rows} rows affected | Automatic pre-run snapshot ready",
                "raw_command": trimmed,
            },
        }

    if re.search(r"(rm\s+-rf|del\s+\/s|format\s+|curl\s+.*\|\s*(sh|bash))", normalized):
        return {
            "decision": "BLOCK",
            "risk_level": "High",
            "risk_score": 0.97,
            "top_signals": ["hard policy rule: destructive shell command", "high blast radius"],
            "reversible": False,
            "reason": "Blocked by Policy Engine: destructive or piped remote shell execution is forbidden.",
        }

    if re.match(r"^(ls|dir|pwd|git status|git log|echo)\b", normalized):
        return {
            "decision": "ALLOW",
            "risk_level": "Low",
            "risk_score": 0.06,
            "top_signals": ["read-only inspection command"],
            "reversible": True,
            "reason": "Allowed automatically: read-only terminal command.",
        }

    title = f"Shell: {trimmed[:52]}..." if len(trimmed) > 52 else f"Shell: {trimmed}"
    return {
        "decision": "REVIEW",
        "risk_level": "Medium",
        "risk_score": 0.62,
        "top_signals": ["filesystem modification", "requires workspace backup"],
        "reversible": True,
        "reason": "Queued for human review: shell command modifies local workspace files.",
        "approval_data": {
            "title": title,
            "agent": agent,
            "action_type": "shell",
            "decision": "REVIEW",
            "risk_level": "Medium",
            "risk_score": 0.62,
            "top_signals": ["filesystem modification", "requires workspace backup"],
            "reversible": True,
            "plain_summary": f'Runs terminal command "{trimmed}" inside the workspace after creating a restore snapshot.',
            "dry_run_summary": "3 workspace files affected | Pre-run backup ready",
            "raw_command": trimmed,
        },
    }
