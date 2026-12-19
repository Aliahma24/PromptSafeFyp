"""Audit mapper. Mirrors frontend/src/features/audit/model/audit.mapper.ts."""
from src.shared.models.domain import ActivityLog
from .audit_dto import AuditDto


def map_audit_model_to_dto(entry: ActivityLog) -> dict:
    return AuditDto(entry).data
