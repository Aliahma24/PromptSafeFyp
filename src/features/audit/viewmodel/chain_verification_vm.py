"""Chain Verification ViewModel. Mirrors frontend/src/features/audit/viewmodel/useChainVerificationViewModel.ts."""
from rest_framework.decorators import api_view
from src.core.http.http_client import json_ok
from src.features.audit.model.audit_repository import verify_audit_chain


@api_view(["GET"])
def api_audit_verify(request):
    return json_ok(verify_audit_chain())
