from django.contrib import admin
from src.shared.models.domain import ActivityLog, Approval, RuntimeConfig, Snapshot


@admin.register(RuntimeConfig)
class RuntimeConfigAdmin(admin.ModelAdmin):
    list_display = ("key", "runtime_mode", "active_agent", "updated_at")


@admin.register(Approval)
class ApprovalAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "agent", "action_type", "risk_level", "risk_score", "status", "created_at")
    list_filter = ("status", "risk_level", "action_type", "agent")
    search_fields = ("title", "plain_summary", "raw_command")


@admin.register(Snapshot)
class SnapshotAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "target", "restored", "created_at")
    list_filter = ("restored",)
    search_fields = ("title", "target", "detail")


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ("id", "occurred_at", "agent", "status", "hash_short", "description")
    list_filter = ("status", "agent")
    search_fields = ("description", "hash_full", "hash_short")
