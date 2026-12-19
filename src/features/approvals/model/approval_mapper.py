"""Approval mapper. Mirrors frontend/src/features/approvals/model/approval.mapper.ts."""
from src.shared.models.domain import Approval
from .approval_dto import ApprovalDto


def map_approval_model_to_dto(approval: Approval) -> dict:
    return ApprovalDto(approval).data
