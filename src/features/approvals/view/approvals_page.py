"""ApprovalsPage view renderer. Mirrors frontend/src/features/approvals/view/ApprovalsPage.tsx."""
from django.utils.html import escape
from src.app.layout.app_layout import render_page
from src.features.approvals.viewmodel.approvals_vm import get_approvals_view_state
from src.features.approvals.viewmodel.raw_command_vm import get_command_element_id
from src.shared.components.status_pill import render_status_pill


def _render_card(item) -> str:
    is_high = item.risk_level == "High"
    is_low = item.risk_level == "Low"
    card_bg = (
        "bg-[#0E0D09] border-[#2E2614]"
        if is_high
        else ("bg-[#08130F] border-[#173329]" if is_low else "bg-[#090F1E] border-[#1D2D4F]")
    )
    glow = (
        "radial-gradient(circle at 22% 18%, rgba(234, 179, 8, 0.2), rgba(14, 13, 9, 0.96) 72%)"
        if is_high
        else (
            "radial-gradient(circle at 22% 18%, rgba(52, 211, 153, 0.18), rgba(8, 19, 15, 0.96) 72%)"
            if is_low
            else "radial-gradient(circle at 22% 18%, rgba(99, 102, 241, 0.24), rgba(9, 15, 30, 0.96) 72%)"
        )
    )
    icon_box = (
        "bg-[#261F0D] border-[#5C4918] text-[#FACC15]"
        if is_high
        else (
            "bg-[#0F2A21] border-[#225744] text-[#6EE7B7]"
            if is_low
            else "bg-[#151E3B] border-[#30457D] text-[#93C5FD]"
        )
    )
    tone = "high" if is_high else ("safe" if is_low else "medium")
    decision_badge = (
        f'<span class="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 font-mono text-[10px] text-white/80">{escape(item.decision)}</span>'
        if item.decision
        else ""
    )
    signals_html = ""
    if item.top_signals:
        chips = "".join(
            f'<span class="px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 font-mono text-[10px] text-white/70">{escape(sig)}</span>'
            for sig in item.top_signals
        )
        signals_html = f'<div class="flex flex-wrap items-center gap-1.5 pt-1">{chips}</div>'

    cmd_id = get_command_element_id(item.id)
    reversible_label = "Yes (Snapshot)" if item.reversible else "No"

    return f"""
<article
  data-approval-card="{item.id}"
  data-approval-title="{escape(item.title)}"
  class="relative overflow-hidden rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5 border shadow-[0_12px_32px_rgba(15,23,42,0.14)] transition-transform duration-300 hover:-translate-y-0.5 {card_bg}"
>
  <div aria-hidden="true" class="pointer-events-none absolute inset-0" style="background: {glow};"></div>
  <div class="relative z-10 flex items-start justify-between gap-3">
    <div class="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 {icon_box}">
      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <path d="M12 3L5 6.2v5.4c0 4.6 3 8.8 7 10.2 4-1.4 7-5.6 7-10.2V6.2L12 3z" stroke-linejoin="round" />
        <path d="M12 8.5v4M12 15.8h.01" stroke-linecap="round" />
      </svg>
    </div>
    <div class="flex flex-wrap items-center justify-end gap-1.5">
      <span class="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-medium text-white/90">{escape(item.agent)}</span>
      {decision_badge}
      {render_status_pill(tone, f"{item.risk_level} Risk ({item.risk_score:.2f})")}
    </div>
  </div>
  <div class="relative z-10 min-w-0 space-y-3">
    <h3 class="text-lg font-semibold tracking-[-0.02em] text-white">{escape(item.title)}</h3>
    <p class="text-[13px] text-white/70 leading-relaxed">{escape(item.plain_summary)}</p>
    <div class="flex flex-wrap items-center gap-2 pt-1">
      <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.07] border border-white/10 text-xs text-white/90">
        <span class="w-1.5 h-1.5 rounded-full bg-[#38BDF8] shrink-0"></span>
        <span>{escape(item.dry_run_summary)}</span>
      </div>
      <span class="px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-xs text-white/75">Reversible: {reversible_label}</span>
    </div>
    {signals_html}
    <div class="pt-1">
      <button type="button" data-accordion-toggle="{item.id}" aria-expanded="false" aria-controls="{cmd_id}" class="text-xs text-white/70 hover:text-white flex items-center gap-1.5 transition-colors">
        <svg data-accordion-arrow="{item.id}" class="w-3.5 h-3.5 transition-transform duration-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 18l6-6-6-6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        Inspect raw SQL / Shell command
      </button>
      <div id="{cmd_id}" class="accordion-wrap">
        <div class="accordion-body">
          <pre class="mt-3 p-3.5 rounded-2xl bg-black/50 border border-white/10 font-mono text-xs text-[#93C5FD] overflow-x-auto leading-relaxed"><code>{escape(item.raw_command)}</code></pre>
        </div>
      </div>
    </div>
  </div>
  <div class="relative z-10 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
    <span class="text-[11px] text-white/55">Automatic pre-execution snapshot</span>
    <div class="flex items-center gap-2">
      <button type="button" data-approval-action="reject" data-approval-id="{item.id}" class="px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-white transition-colors disabled:opacity-50">Reject</button>
      <button type="button" data-approval-action="approve" data-approval-id="{item.id}" class="px-4 py-2 rounded-full bg-white hover:bg-[#F1F3F4] text-xs font-semibold text-[#111318] transition-colors disabled:opacity-50">Approve &amp; Backup</button>
    </div>
  </div>
</article>"""


def approvals_page(request):
    vm = get_approvals_view_state()
    count = vm["pending_count"]
    noun = "action" if count == 1 else "actions"
    empty_hidden = " hidden" if count > 0 else ""
    grid_html = (
        f'<div id="approvals-grid" class="grid grid-cols-1 md:grid-cols-2 gap-6">{"".join(_render_card(i) for i in vm["items"])}</div>'
        if count > 0
        else ""
    )

    content = f"""
<div class="space-y-10 animate-viewFadeIn">
  <div class="max-w-2xl mx-auto text-center space-y-4">
    <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1F3F4] border border-[#E8EAED] text-xs font-medium text-iceMuted">
      <span class="w-1.5 h-1.5 rounded-full bg-iceCyan"></span>
      <span id="approvals-count-label">{count} {noun} awaiting review</span>
    </div>
    <h2 class="text-3xl sm:text-4xl font-medium tracking-[-0.035em] text-[#111318]">Pending Approvals</h2>
    <p class="text-xs sm:text-sm text-iceMuted leading-relaxed">
      Plain-English summary of intercepted SQL and shell actions waiting for your approval,
      backed by ML risk signals and automatic pre-execution snapshots.
    </p>
    <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
      <a href="/" class="btn-solid px-5 py-2.5 text-xs sm:text-sm">Test in Simulator</a>
      <a href="/activity" class="btn-outline px-5 py-2.5 text-xs sm:text-sm">View Audit Log</a>
    </div>
  </div>

  <div id="approvals-empty-state" class="midnight-card rounded-3xl p-12 text-center space-y-3 max-w-xl mx-auto{empty_hidden}">
    <div class="w-11 h-11 rounded-full bg-midnightPanel border border-midnightBorder mx-auto flex items-center justify-center text-iceCyan text-base">&#10003;</div>
    <h3 class="text-base font-semibold text-iceText">No pending approvals</h3>
    <p class="text-xs sm:text-sm text-iceMuted max-w-sm mx-auto">
      Actions intercepted from your IDE via PromptSafe MCP or tested in the simulator will
      appear here automatically.
    </p>
    <div class="pt-2">
      <a href="/" class="btn-solid inline-block px-5 py-2.5 text-xs">Back to Overview &amp; Simulator</a>
    </div>
  </div>

  {grid_html}
</div>"""
    return render_page(request, page_key="approvals", is_home=False, content_html=content)
