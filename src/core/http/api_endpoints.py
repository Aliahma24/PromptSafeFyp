"""REST API endpoint constants. Mirrors frontend/src/core/http/apiEndpoints.ts."""

API_ENDPOINTS = {
    "approvals": "/api/approvals/pending",
    "approve": lambda pk: f"/api/approvals/{pk}/approve",
    "reject": lambda pk: f"/api/approvals/{pk}/reject",
    "snapshots": "/api/snapshots",
    "restore_snapshot": lambda pk: f"/api/snapshots/{pk}/restore",
    "audit": "/api/audit",
    "verify": "/api/audit/verify",
    "evaluate_action": "/api/actions/evaluate",
    "runtime_mode": "/api/config/runtime",
}
