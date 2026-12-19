"""Audit DTO serializer. Mirrors frontend/src/features/audit/model/audit.dto.ts."""
from rest_framework import serializers
from src.shared.models.domain import ActivityLog


class AuditDto(serializers.ModelSerializer):
    class Meta:
        model = ActivityLog
        fields = ["id", "occurred_at", "agent", "description", "hash_short", "status"]
