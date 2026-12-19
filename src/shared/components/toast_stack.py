"""Toast stack renderer component. Mirrors frontend/src/shared/components/ToastStack.tsx."""


def render_toast_stack() -> str:
    return (
        '<div id="toast-stack" '
        'class="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full '
        'pointer-events-none px-4 sm:px-0"></div>'
    )
