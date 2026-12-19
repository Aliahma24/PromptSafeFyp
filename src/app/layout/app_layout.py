"""Application layout shell & PromptSafeLogoMark SVG. Mirrors frontend/src/app/layout/AppLayout.tsx."""
from django.http import HttpResponse
from django.middleware.csrf import get_token
from django.utils.html import escape

from src.app.app_providers import build_app_context
from src.shared.components.particle_field_canvas import render_particle_canvas
from src.shared.components.toast_stack import render_toast_stack


def render_logo_mark(uid: str, class_name: str = "w-6 h-6") -> str:
    return (
        f'<svg class="{class_name}" viewBox="0 0 32 32" fill="none" aria-hidden="true">'
        f'<defs>'
        f'<clipPath id="ps-star-clip-{uid}">'
        f'<path d="M14.3 4.4C15.1 2.2 16.9 2.2 17.7 4.4C19.2 8.7 20.1 11.9 21.6 13.4C23.1 14.9 25.3 15.1 27.6 14.3C29.8 15.1 29.8 16.9 27.6 17.7C23.3 19.2 20.1 20.1 18.6 21.6C17.1 23.1 16.9 25.3 17.7 27.6C16.9 29.8 15.1 29.8 14.3 27.6C12.8 23.3 11.9 20.1 10.4 18.6C8.9 17.1 6.7 16.9 4.4 17.7C2.2 16.9 2.2 15.1 4.4 14.3C8.7 12.8 11.9 11.9 13.4 10.4C14.9 8.9 15.1 6.7 14.3 4.4Z" />'
        f'</clipPath>'
        f'<radialGradient id="ps-red-{uid}" cx="21" cy="7" r="14" gradientUnits="userSpaceOnUse">'
        f'<stop offset="0%" stop-color="#FA4D3D" stop-opacity="1" />'
        f'<stop offset="58%" stop-color="#F96332" stop-opacity="0.65" />'
        f'<stop offset="100%" stop-color="#FA4D3D" stop-opacity="0" />'
        f'</radialGradient>'
        f'<radialGradient id="ps-yellow-{uid}" cx="13" cy="5" r="12" gradientUnits="userSpaceOnUse">'
        f'<stop offset="0%" stop-color="#FACC15" stop-opacity="0.98" />'
        f'<stop offset="55%" stop-color="#FBBC05" stop-opacity="0.55" />'
        f'<stop offset="100%" stop-color="#FBBC05" stop-opacity="0" />'
        f'</radialGradient>'
        f'<radialGradient id="ps-green-{uid}" cx="6" cy="16" r="13.5" gradientUnits="userSpaceOnUse">'
        f'<stop offset="0%" stop-color="#34A853" stop-opacity="0.98" />'
        f'<stop offset="55%" stop-color="#4ADE80" stop-opacity="0.6" />'
        f'<stop offset="100%" stop-color="#34A853" stop-opacity="0" />'
        f'</radialGradient>'
        f'<radialGradient id="ps-blue-{uid}" cx="19" cy="24" r="17" gradientUnits="userSpaceOnUse">'
        f'<stop offset="0%" stop-color="#2563EB" stop-opacity="1" />'
        f'<stop offset="65%" stop-color="#4285F4" stop-opacity="0.82" />'
        f'<stop offset="100%" stop-color="#60A5FA" stop-opacity="0" />'
        f'</radialGradient>'
        f'</defs>'
        f'<g clip-path="url(#ps-star-clip-{uid})">'
        f'<rect x="0" y="0" width="32" height="32" fill="#3B82F6" />'
        f'<rect x="0" y="0" width="32" height="32" fill="url(#ps-green-{uid})" />'
        f'<rect x="0" y="0" width="32" height="32" fill="url(#ps-red-{uid})" />'
        f'<rect x="0" y="0" width="32" height="32" fill="url(#ps-yellow-{uid})" />'
        f'<rect x="0" y="0" width="32" height="32" fill="url(#ps-blue-{uid})" />'
        f'</g></svg>'
    )


def _nav_cls(active: bool) -> str:
    return (
        "text-iceText font-semibold bg-midnightPanel"
        if active
        else "text-iceMuted font-medium hover:text-iceText hover:bg-midnightPanel/60"
    )


def _mobile_nav_cls(active: bool) -> str:
    return (
        "bg-midnightPanel text-iceText font-semibold"
        if active
        else "text-iceMuted hover:bg-midnightPanel/60"
    )


def render_page(request, *, page_key: str, is_home: bool, content_html: str) -> HttpResponse:
    ctx = build_app_context(page_key=page_key, is_home=is_home)
    csrf_token = get_token(request)
    app_count = ctx["nav_approvals_count"]
    snap_count = ctx["nav_snapshots_count"]
    app_hidden = " hidden" if app_count == 0 else ""
    snap_hidden = " hidden" if snap_count == 0 else ""

    ambient_html = (
        ""
        if is_home
        else f'<div class="fixed inset-0 z-0 pointer-events-none">{render_particle_canvas(mode="ambient", revealed=True)}</div>'
    )
    main_inner = (
        content_html
        if is_home
        else f'<div class="max-w-5xl mx-auto px-4 sm:px-8 py-10">{content_html}</div>'
    )

    document = f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/assets/favicon" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>PromptSafe — Pre-Execution Safety for AI Agents</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="/assets/styles" />
  </head>
  <body
    data-page="{escape(page_key)}"
    data-runtime-mode="{escape(ctx['runtime_mode'])}"
    data-active-agent="{escape(ctx['active_agent'])}"
    data-approvals-url="/approvals"
    data-backups-url="/backups"
    data-activity-url="/activity"
  >
    <input type="hidden" name="csrfmiddlewaretoken" value="{escape(csrf_token)}" />
    <div id="root">
      <div class="min-h-screen bg-white text-iceText relative flex flex-col">
        {ambient_html}
        <header class="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-midnightBorder">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div class="flex items-center gap-8">
              <a href="/" class="flex items-center gap-2.5 text-[16px] font-semibold tracking-[-0.02em] text-iceText">
                {render_logo_mark("header", "w-6 h-6")}
                <span>PromptSafe</span>
              </a>
              <nav class="hidden md:flex items-center gap-1" aria-label="Workspace Navigation">
                <a href="/" class="px-3.5 py-2 rounded-full text-[13.5px] transition-colors flex items-center gap-1.5 {_nav_cls(page_key == 'home')}">
                  <span>Overview</span>
                </a>
                <a href="/approvals" class="px-3.5 py-2 rounded-full text-[13.5px] transition-colors flex items-center gap-1.5 {_nav_cls(page_key == 'approvals')}">
                  <span>Approvals</span>
                  <span data-nav-approvals-badge class="px-1.5 py-0.2 rounded-full bg-[#111318] text-white font-mono text-[10px] font-semibold leading-4{app_hidden}">{app_count}</span>
                </a>
                <a href="/backups" class="px-3.5 py-2 rounded-full text-[13.5px] transition-colors flex items-center gap-1.5 {_nav_cls(page_key == 'backups')}">
                  <span>Backups &amp; Restore</span>
                  <span data-nav-snapshots-badge class="font-mono text-[11px] text-iceMuted{snap_hidden}">{snap_count}</span>
                </a>
                <a href="/activity" class="px-3.5 py-2 rounded-full text-[13.5px] transition-colors flex items-center gap-1.5 {_nav_cls(page_key == 'activity')}">
                  <span>Activity Log</span>
                </a>
              </nav>
            </div>
            <div class="flex items-center gap-2.5">
              <button
                type="button"
                data-runtime-toggle
                title="Switch between Docker + PostgreSQL and Local SQLite Fallback"
                class="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F1F3F4] hover:bg-[#E8EAED] text-[13px] font-medium text-iceText transition-colors"
              >
                <span class="relative flex w-1.5 h-1.5">
                  <span class="ping-dot relative inline-flex rounded-full h-1.5 w-1.5 bg-iceCyan"></span>
                </span>
                <span data-runtime-label>{escape(ctx['runtime_label'])}</span>
              </button>
              <a href="/approvals" class="btn-solid px-4 py-2 text-[13px] inline-flex items-center gap-2">
                <span>{escape(ctx['mcp_button_label'])}</span>
                <span data-cta-approvals-badge class="px-1.5 py-0.2 rounded-full bg-white/20 text-white font-mono text-[10px]{app_hidden}">{app_count}</span>
              </a>
              <button
                type="button"
                data-mobile-menu-toggle
                aria-label="Toggle navigation menu"
                aria-expanded="false"
                class="md:hidden p-2 rounded-full bg-[#F1F3F4] text-iceText"
              >
                <svg data-menu-icon="open" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M4 6h16M4 12h16M4 18h16" stroke-linecap="round" />
                </svg>
                <svg data-menu-icon="close" class="w-4 h-4 hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M18 6L6 18M6 6l12 12" stroke-linecap="round" />
                </svg>
              </button>
            </div>
          </div>
          <div data-announcement-bar class="border-t border-midnightBorder bg-[#F8F9FA] px-4 py-2">
            <div class="max-w-7xl mx-auto flex items-center justify-center gap-2.5 text-xs text-iceText relative pr-7">
              <span class="px-2 py-0.5 rounded-full bg-[#111318] text-white font-semibold text-[10px] tracking-wide">MCP</span>
              <span class="text-iceMuted sm:text-iceText truncate">Pre-execution safety layer for Antigravity, Cursor, and Claude Code with offline ML risk scoring</span>
              <a href="/approvals" class="hidden sm:inline-flex items-center gap-1 font-semibold text-iceText hover:text-iceCyan transition-colors shrink-0">
                <span>Review queue &rarr;</span>
              </a>
              <button type="button" data-announcement-dismiss aria-label="Dismiss announcement" class="absolute right-0 p-1 text-iceMuted hover:text-iceText">&times;</button>
            </div>
          </div>
          <div data-mobile-drawer class="hidden md:hidden border-t border-midnightBorder bg-white px-4 py-3 space-y-1.5">
            <a href="/" class="block px-4 py-2.5 rounded-xl text-sm font-medium {_mobile_nav_cls(page_key == 'home')}">Overview</a>
            <a href="/approvals" class="block px-4 py-2.5 rounded-xl text-sm font-medium {_mobile_nav_cls(page_key == 'approvals')}">Approvals</a>
            <a href="/backups" class="block px-4 py-2.5 rounded-xl text-sm font-medium {_mobile_nav_cls(page_key == 'backups')}">Backups &amp; Restore</a>
            <a href="/activity" class="block px-4 py-2.5 rounded-xl text-sm font-medium {_mobile_nav_cls(page_key == 'activity')}">Activity Log</a>
            <button type="button" data-runtime-toggle-mobile class="w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium text-iceText bg-[#F1F3F4]">
              Sandbox: <span data-runtime-label-mobile>{escape(ctx['runtime_label'])}</span>
            </button>
          </div>
        </header>
        <main class="flex-1 relative z-10 w-full">
          {main_inner}
        </main>
        {render_toast_stack()}
      </div>
    </div>
    <script src="/assets/particles"></script>
    <script src="/assets/feature-cards"></script>
    <script src="/assets/runtime"></script>
  </body>
</html>"""
    return HttpResponse(document, content_type="text/html; charset=utf-8")
