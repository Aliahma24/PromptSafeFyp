"""ActivityLogPage view renderer. Mirrors frontend/src/features/audit/view/ActivityLogPage.tsx."""
from django.utils.html import escape
from src.app.layout.app_layout import render_page
from src.features.audit.viewmodel.activity_log_vm import get_activity_log_view_state
from src.shared.components.status_pill import render_status_pill


def _tone(status: str) -> str:
    if status == "Blocked":
        return "blocked"
    if status == "Pending":
        return "high"
    return "safe"


def activity_page(request):
    vm = get_activity_log_view_state()
    desktop_rows = "".join(
        f'<tr data-audit-row data-audit-index="{idx}" class="border-b border-midnightBorder last:border-0 hover:bg-midnightPanel/70 transition-colors">'
        f'<td class="py-3.5 px-5 text-iceMuted whitespace-nowrap" data-iso-time="{escape(row["occurred_at"])}">{escape(row["time"])}</td>'
        f'<td class="py-3.5 px-5 font-medium text-iceText whitespace-nowrap">{escape(row["agent"])}</td>'
        f'<td class="py-3.5 px-5 text-iceText">{escape(row["description"])}</td>'
        f'<td class="py-3.5 px-5 whitespace-nowrap"><span class="px-2.5 py-0.5 rounded-full bg-midnightPanel border border-midnightBorder font-mono text-[11px] text-iceMuted">{escape(row["hash_short"])}</span></td>'
        f'<td class="py-3.5 px-5 text-right whitespace-nowrap">{render_status_pill(_tone(row["status"]), row["status"])}</td>'
        f'</tr>'
        for idx, row in enumerate(vm["items"])
    )
    mobile_cards = "".join(
        f'<article data-audit-row-mobile data-audit-index="{idx}" class="midnight-card rounded-2xl p-4 space-y-2.5">'
        f'<div class="flex items-center justify-between gap-2">'
        f'<span class="text-xs font-semibold text-iceText">{escape(row["agent"])}</span>'
        f'{render_status_pill(_tone(row["status"]), row["status"])}'
        f'</div>'
        f'<p class="text-xs text-iceText leading-relaxed">{escape(row["description"])}</p>'
        f'<div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-iceMuted">'
        f'<span data-iso-time="{escape(row["occurred_at"])}">{escape(row["time"])}</span>'
        f'<span class="px-2 py-0.5 rounded-full bg-midnightPanel border border-midnightBorder font-mono">{escape(row["hash_short"])}</span>'
        f'</div></article>'
        for idx, row in enumerate(vm["items"])
    )

    content = f"""
<div class="space-y-10 animate-viewFadeIn">
  <div class="max-w-2xl mx-auto text-center space-y-4">
    <div class="flex justify-center">
      <span id="chain-status-pill" class="pill-safe px-2.5 py-0.5 rounded-full text-[11px] font-medium">Chain verified &amp; intact</span>
    </div>
    <h2 class="text-3xl sm:text-4xl font-medium tracking-[-0.035em] text-[#111318]">SHA-256 Activity Log</h2>
    <p class="text-xs sm:text-sm text-iceMuted leading-relaxed">
      Tamper-evident SHA-256 hash chain recording every intercepted, blocked, approved, and
      executed agent action.
    </p>
    <div class="pt-1">
      <button type="button" id="verify-chain-btn" class="btn-solid px-5 py-2.5 text-xs sm:text-sm disabled:opacity-60">Verify Chain Integrity</button>
    </div>
  </div>
  <div class="hidden md:block midnight-card rounded-3xl overflow-hidden">
    <div class="overflow-x-auto">
      <table class="w-full text-xs text-left">
        <thead class="bg-midnightPanel border-b border-midnightBorder">
          <tr class="text-iceMuted">
            <th class="py-3.5 px-5 font-medium">Time</th>
            <th class="py-3.5 px-5 font-medium">Agent</th>
            <th class="py-3.5 px-5 font-medium">Action</th>
            <th class="py-3.5 px-5 font-medium">SHA-256 Hash</th>
            <th class="py-3.5 px-5 font-medium text-right">Status</th>
          </tr>
        </thead>
        <tbody>{desktop_rows}</tbody>
      </table>
    </div>
  </div>
  <div class="md:hidden space-y-3">{mobile_cards}</div>
</div>"""
    return render_page(request, page_key="activity", is_home=False, content_html=content)
