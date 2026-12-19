"""Toast message descriptor helper. Mirrors frontend/src/shared/hooks/useToast.ts."""
from dataclasses import dataclass
from typing import Optional


@dataclass(frozen=True)
class ToastMessage:
    message: str
    action_label: Optional[str] = None
    action_url: Optional[str] = None
