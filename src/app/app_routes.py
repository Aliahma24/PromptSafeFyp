"""Application route configuration. Mirrors frontend/src/app/AppRoutes.tsx."""
from django.urls import path

from src.app.session.app_session_provider import api_config_runtime
from src.core.config.favicon_asset import serve_favicon
from src.core.realtime.live_events_client import serve_runtime_script
from src.features.approvals.view.approvals_page import approvals_page
from src.features.approvals.viewmodel.approvals_vm import (
    api_approval_approve,
    api_approval_reject,
    api_approvals_pending,
)
from src.features.audit.view.activity_log_page import activity_page
from src.features.audit.viewmodel.activity_log_vm import api_audit
from src.features.audit.viewmodel.chain_verification_vm import api_audit_verify
from src.features.home.view.feature_showcase_cards import serve_feature_cards_script
from src.features.home.view.home_page import home_page
from src.features.home.viewmodel.prompt_composer_vm import api_actions_evaluate
from src.features.snapshots.view.backups_page import backups_page
from src.features.snapshots.viewmodel.backups_vm import api_snapshot_restore, api_snapshots
from src.shared.components.particle_field_canvas import serve_particles_script
from src.theme.globals_css import serve_styles

urlpatterns = [
    # Pure Python embedded assets (zero static/.css/.js/.svg files on disk)
    path("assets/styles", serve_styles, name="asset_styles"),
    path("assets/favicon", serve_favicon, name="asset_favicon"),
    path("assets/particles", serve_particles_script, name="asset_particles"),
    path("assets/feature-cards", serve_feature_cards_script, name="asset_feature_cards"),
    path("assets/runtime", serve_runtime_script, name="asset_runtime"),
    # Page routes (matching React Router paths)
    path("", home_page, name="home"),
    path("approvals", approvals_page, name="approvals"),
    path("approvals/", approvals_page),
    path("backups", backups_page, name="backups"),
    path("backups/", backups_page),
    path("activity", activity_page, name="activity"),
    path("activity/", activity_page),
    # REST API endpoints
    path("api/approvals/pending", api_approvals_pending, name="api_approvals_pending"),
    path("api/approvals/<int:pk>/approve", api_approval_approve, name="api_approval_approve"),
    path("api/approvals/<int:pk>/reject", api_approval_reject, name="api_approval_reject"),
    path("api/snapshots", api_snapshots, name="api_snapshots"),
    path("api/snapshots/<int:pk>/restore", api_snapshot_restore, name="api_snapshot_restore"),
    path("api/audit", api_audit, name="api_audit"),
    path("api/audit/verify", api_audit_verify, name="api_audit_verify"),
    path("api/actions/evaluate", api_actions_evaluate, name="api_actions_evaluate"),
    path("api/config/runtime", api_config_runtime, name="api_config_runtime"),
]
