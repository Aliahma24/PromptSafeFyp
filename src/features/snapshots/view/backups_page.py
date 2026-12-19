"""BackupsPage view renderer. Mirrors frontend/src/features/snapshots/view/BackupsPage.tsx."""
from django.utils.html import escape
from src.app.layout.app_layout import render_page
from src.features.snapshots.viewmodel.backups_vm import get_backups_view_state


def _render_snapshot_card(s: dict) -> str:
    action_html = (
        '<span class="pill-safe w-full sm:w-auto justify-center px-4 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5">'
        '<span>&#10003;</span><span>Restored</span></span>'
        if s["restored"]
        else f'<button type="button" data-restore-btn="{s["id"]}" data-snapshot-title="{escape(s["title"])}" '
             f'class="btn-solid w-full sm:w-auto px-5 py-2.5 text-xs disabled:opacity-60">1-Click Rollback</button>'
    )
    return f"""
<div data-snapshot-card="{s['id']}" class="midnight-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
  <div class="space-y-1.5 min-w-0">
    <div class="flex flex-wrap items-center gap-2">
      <h3 class="text-sm sm:text-base font-semibold text-iceText">{escape(s['title'])}</h3>
      <span class="px-2.5 py-0.5 rounded-full bg-midnightPanel border border-midnightBorder font-mono text-[11px] text-iceMuted">{escape(s['target'])}</span>
      <span class="text-xs text-iceMuted" data-iso-time="{escape(s['created_at'])}">{escape(s['timestamp'])}</span>
    </div>
    <p class="text-xs sm:text-sm text-iceMuted leading-relaxed">{escape(s['detail'])}</p>
  </div>
  <div class="shrink-0 w-full sm:w-auto" data-snapshot-action-wrap="{s['id']}">{action_html}</div>
</div>"""


def backups_page(request):
    vm = get_backups_view_state()
    cards = "".join(_render_snapshot_card(s) for s in vm["items"])
    content = f"""
<div class="space-y-10 animate-viewFadeIn">
  <div class="max-w-2xl mx-auto text-center space-y-4">
    <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1F3F4] border border-[#E8EAED] font-mono text-[11px] font-medium text-iceCyan">
      <span class="w-1.5 h-1.5 rounded-full bg-iceCyan"></span>
      <span>AUTO-SNAPSHOT ACTIVE</span>
    </div>
    <h2 class="text-3xl sm:text-4xl font-medium tracking-[-0.035em] text-[#111318]">Backups &amp; 1-Click Restore</h2>
    <p class="text-xs sm:text-sm text-iceMuted leading-relaxed">
      Pre-execution snapshots are saved automatically before every approved change runs so you
      can roll back cleanly anytime.
    </p>
  </div>
  <div class="space-y-4">{cards}</div>
</div>"""
    return render_page(request, page_key="backups", is_home=False, content_html=content)
