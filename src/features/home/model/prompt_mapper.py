"""Mapper for Prompt evaluation responses. Mirrors frontend/src/features/home/model/prompt.mapper.ts."""
from typing import Any


def map_evaluation_outcome(result: dict[str, Any], approval_dto: dict[str, Any] | None = None) -> dict[str, Any]:
    payload = {
        "decision": result["decision"],
        "risk_level": result["risk_level"],
        "risk_score": result["risk_score"],
        "top_signals": result["top_signals"],
        "reversible": result["reversible"],
        "reason": result["reason"],
    }
    if approval_dto is not None:
        payload["approval"] = approval_dto
    return payload
