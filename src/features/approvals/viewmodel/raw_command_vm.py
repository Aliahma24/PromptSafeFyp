"""Raw command accordion ViewModel helper. Mirrors frontend/src/features/approvals/viewmodel/useRawCommandViewModel.ts."""


def get_command_element_id(approval_id: int) -> str:
    return f"command-{approval_id}"
