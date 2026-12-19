"""DTOs for Prompt evaluation. Mirrors frontend/src/features/home/model/prompt.dto.ts."""
from dataclasses import dataclass
from typing import Optional
from src.features.approvals.model.approval_dto import ApprovalDto


@dataclass(frozen=True)
class EvaluateActionRequestDto:
    command: str
    action_type: str
    agent: str
    runtime_mode: str


@dataclass(frozen=True)
class EvaluateActionResponseDto:
    decision: str
    risk_level: str
    risk_score: float
    top_signals: list[str]
    reversible: bool
    reason: str
    approval: Optional[ApprovalDto] = None
