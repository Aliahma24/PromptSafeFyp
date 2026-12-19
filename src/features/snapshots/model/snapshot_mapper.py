"""Snapshot mapper. Mirrors frontend/src/features/snapshots/model/snapshot.mapper.ts."""
from src.shared.models.domain import Snapshot
from .snapshot_dto import SnapshotDto


def map_snapshot_model_to_dto(snapshot: Snapshot) -> dict:
    return SnapshotDto(snapshot).data
