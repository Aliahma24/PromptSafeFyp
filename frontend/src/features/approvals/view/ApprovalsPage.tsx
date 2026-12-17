import { useNavigate } from 'react-router-dom';
import { useApprovalsViewModel } from '../viewmodel/useApprovalsViewModel';
import { StatusPill } from '@/shared/components/StatusPill';

export function ApprovalsPage() {
  const vm = useApprovalsViewModel();
  const navigate = useNavigate();

  return (
    <div className="space-y-10 animate-viewFadeIn">
      {/* Centered Antigravity-Style Section Header + Dual Pill CTAs */}
      <div className="max-w-2xl mx-auto text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1F3F4] border border-[#E8EAED] text-xs font-medium text-iceMuted">
          <span className="w-1.5 h-1.5 rounded-full bg-iceCyan" />
          <span>
            {vm.items.length} {vm.items.length === 1 ? 'action' : 'actions'} awaiting review
          </span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.035em] text-[#111318]">
          Pending Approvals
        </h2>
        <p className="text-xs sm:text-sm text-iceMuted leading-relaxed">
          Plain-English summary of intercepted SQL and shell actions waiting for your approval,
          backed by ML risk signals and automatic pre-execution snapshots.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={vm.goHome}
            className="btn-solid px-5 py-2.5 text-xs sm:text-sm"
          >
            Test in Simulator
          </button>
          <button
            type="button"
            onClick={() => navigate('/activity')}
            className="btn-outline px-5 py-2.5 text-xs sm:text-sm"
          >
            View Audit Log
          </button>
        </div>
      </div>

      {/* Cards Grid (Rich Dark Atmospheric Cards matching Antigravity Business Cards) */}
      {vm.items.length === 0 ? (
        <div className="midnight-card rounded-3xl p-12 text-center space-y-3 max-w-xl mx-auto">
          <div className="w-11 h-11 rounded-full bg-midnightPanel border border-midnightBorder mx-auto flex items-center justify-center text-iceCyan text-base">
            &#10003;
          </div>
          <h3 className="text-base font-semibold text-iceText">No pending approvals</h3>
          <p className="text-xs sm:text-sm text-iceMuted max-w-sm mx-auto">
            Actions intercepted from your IDE via PromptSafe MCP or tested in the simulator will
            appear here automatically.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={vm.goHome}
              className="btn-solid px-5 py-2.5 text-xs"
            >
              Back to Overview &amp; Simulator
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {vm.items.map((item) => {
            const isHigh = item.riskLevel === 'High';
            const isLow = item.riskLevel === 'Low';
            const cardBg = isHigh
              ? 'bg-[#0E0D09] border-[#2E2614]'
              : isLow
                ? 'bg-[#08130F] border-[#173329]'
                : 'bg-[#090F1E] border-[#1D2D4F]';
            const glowStyle = isHigh
              ? 'radial-gradient(circle at 22% 18%, rgba(234, 179, 8, 0.2), rgba(14, 13, 9, 0.96) 72%)'
              : isLow
                ? 'radial-gradient(circle at 22% 18%, rgba(52, 211, 153, 0.18), rgba(8, 19, 15, 0.96) 72%)'
                : 'radial-gradient(circle at 22% 18%, rgba(99, 102, 241, 0.24), rgba(9, 15, 30, 0.96) 72%)';
            const iconBoxClass = isHigh
              ? 'bg-[#261F0D] border-[#5C4918] text-[#FACC15]'
              : isLow
                ? 'bg-[#0F2A21] border-[#225744] text-[#6EE7B7]'
                : 'bg-[#151E3B] border-[#30457D] text-[#93C5FD]';

            return (
              <article
                key={item.id}
                className={`relative overflow-hidden rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5 border shadow-[0_12px_32px_rgba(15,23,42,0.14)] transition-transform duration-300 hover:-translate-y-0.5 ${cardBg} ${
                  vm.busy.includes(item.id) ? 'animate-cardDismiss' : ''
                }`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ background: glowStyle }}
                />

                {/* Top row: Frosted Icon + Badges */}
                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconBoxClass}`}
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path
                        d="M12 3L5 6.2v5.4c0 4.6 3 8.8 7 10.2 4-1.4 7-5.6 7-10.2V6.2L12 3z"
                        strokeLinejoin="round"
                      />
                      <path d="M12 8.5v4M12 15.8h.01" strokeLinecap="round" />
                    </svg>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-medium text-white/90">
                      {item.agent}
                    </span>
                    {item.decision && (
                      <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 font-mono text-[10px] text-white/80">
                        {item.decision}
                      </span>
                    )}
                    <StatusPill
                      tone={isHigh ? 'high' : isLow ? 'safe' : 'medium'}
                    >
                      {item.riskLevel} Risk
                      {typeof item.riskScore === 'number'
                        ? ` (${item.riskScore.toFixed(2)})`
                        : ''}
                    </StatusPill>
                  </div>
                </div>

                {/* Middle: Title + Plain-English Impact + Dry-Run + Signals */}
                <div className="relative z-10 min-w-0 space-y-3">
                  <h3 className="text-lg font-semibold tracking-[-0.02em] text-white">
                    {item.title}
                  </h3>
                  <p className="text-[13px] text-white/70 leading-relaxed">
                    {item.plainSummary}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.07] border border-white/10 text-xs text-white/90">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] shrink-0" />
                      <span>{item.dryRunSummary}</span>
                    </div>
                    <span className="px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-xs text-white/75">
                      Reversible: {item.reversible === false ? 'No' : 'Yes (Snapshot)'}
                    </span>
                  </div>

                  {item.topSignals && item.topSignals.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {item.topSignals.map((sig) => (
                        <span
                          key={sig}
                          className="px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 font-mono text-[10px] text-white/70"
                        >
                          {sig}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="pt-1">
                    <button
                      type="button"
                      aria-expanded={vm.expanded.includes(item.id)}
                      aria-controls={`command-${item.id}`}
                      onClick={() => vm.toggleCommand(item.id)}
                      className="text-xs text-white/70 hover:text-white flex items-center gap-1.5 transition-colors"
                    >
                      <svg
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          vm.expanded.includes(item.id) ? 'rotate-90' : ''
                        }`}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path
                          d="M9 18l6-6-6-6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      Inspect raw SQL / Shell command
                    </button>
                    <div
                      id={`command-${item.id}`}
                      className={`accordion-wrap ${vm.expanded.includes(item.id) ? 'open' : ''}`}
                    >
                      <div className="accordion-body">
                        <pre className="mt-3 p-3.5 rounded-2xl bg-black/50 border border-white/10 font-mono text-xs text-[#93C5FD] overflow-x-auto leading-relaxed">
                          <code>{item.rawCommand}</code>
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer: Snapshot Note + Pill Buttons */}
                <div className="relative z-10 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] text-white/55">
                    Automatic pre-execution snapshot
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={vm.busy.includes(item.id)}
                      onClick={() => vm.reject(item.id)}
                      className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-white transition-colors disabled:opacity-50"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={vm.busy.includes(item.id)}
                      onClick={() => vm.approve(item.id)}
                      className="px-4 py-2 rounded-full bg-white hover:bg-[#F1F3F4] text-xs font-semibold text-[#111318] transition-colors disabled:opacity-50"
                    >
                      Approve &amp; Backup
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
