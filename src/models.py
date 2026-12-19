"""Django model discovery entrypoint re-exporting MVVM shared domain models."""
from src.shared.models.domain import ActivityLog, Approval, RuntimeConfig, Snapshot

__all__ = ["RuntimeConfig", "Approval", "Snapshot", "ActivityLog"]
