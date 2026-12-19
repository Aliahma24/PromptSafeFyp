"""Approval DTO serializer. Mirrors frontend/src/features/approvals/model/approval.dto.ts."""
from rest_framework import serializers
from src.shared.models.domain import Approval


class ApprovalDto(serializers.ModelSerializer):
    class Meta:
        model = Approval
        fields = [
            "id",
            "title",
            "agent",
            "action_type",
            "decision",
            "risk_level",
            "risk_score",
            "top_signals",
            "reversible",
            "plain_summary",
            "dry_run_summary",
            "raw_command",
        ]
