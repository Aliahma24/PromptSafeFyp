"""Snapshot DTO serializer. Mirrors frontend/src/features/snapshots/model/snapshot.dto.ts."""
from rest_framework import serializers
from src.shared.models.domain import Snapshot


class SnapshotDto(serializers.ModelSerializer):
    class Meta:
        model = Snapshot
        fields = ["id", "title", "target", "created_at", "detail", "restored"]
