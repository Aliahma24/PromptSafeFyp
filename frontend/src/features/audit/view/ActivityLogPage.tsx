import { useActivityLogViewModel } from '../viewmodel/useActivityLogViewModel';
import { useChainVerificationViewModel } from '../viewmodel/useChainVerificationViewModel';
import { StatusPill } from '@/shared/components/StatusPill';

export function ActivityLogPage() {
  const vm = useActivityLogViewModel();
  const verify = useChainVerificationViewModel();

  return (
    <div className="space-y-10 animate-viewFadeIn">
      {/* Centered Antigravity-Style Header */}
      <div className="max-w-2xl mx-auto text-center space-y-4">
        <div className="flex justify-center">
          <StatusPill
            tone={
              verify.status === 'verified'
                ? 'safe'
                : verify.status === 'broken'
                  ? 'blocked'
                  : 'medium'
            }
          >
            {verify.status === 'verified'
              ? 'Chain verified & intact'
              : verify.status === 'broken'
                ? 'Chain integrity broken'
                : 'Verifying SHA-256 chain...'}
          </StatusPill>
        </div>
        <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.035em] text-[#111318]">
          SHA-256 Activity Log
        </h2>
        <p className="text-xs sm:text-sm text-iceMuted leading-relaxed">
          Tamper-evident SHA-256 hash chain recording every intercepted, blocked, approved, and
          executed agent action.
        </p>
        <div className="pt-1">
          <button
            type="button"
            onClick={verify.run}
            disabled={verify.status === 'verifying'}
            className="btn-solid px-5 py-2.5 text-xs sm:text-sm disabled:opacity-60"
          >
            {verify.status === 'verifying' ? 'Verifying Chain...' : 'Verify Chain Integrity'}
          </button>
        </div>
      </div>

      {/* Desktop Table View (md and up) */}
      <div className="hidden md:block midnight-card rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-midnightPanel border-b border-midnightBorder">
              <tr className="text-iceMuted">
                <th className="py-3.5 px-5 font-medium">Time</th>
                <th className="py-3.5 px-5 font-medium">Agent</th>
                <th className="py-3.5 px-5 font-medium">Action</th>
                <th className="py-3.5 px-5 font-medium">SHA-256 Hash</th>
                <th className="py-3.5 px-5 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {vm.items.map((row, index) => (
                <tr
                  key={row.id}
                  style={verify.flash ? { animationDelay: `${index * 100}ms` } : undefined}
                  className={`border-b border-midnightBorder last:border-0 hover:bg-midnightPanel/70 transition-colors ${
                    verify.flash ? 'animate-rowHighlight' : ''
                  }`}
                >
                  <td className="py-3.5 px-5 text-iceMuted whitespace-nowrap">{row.time}</td>
                  <td className="py-3.5 px-5 font-medium text-iceText whitespace-nowrap">
                    {row.agent}
                  </td>
                  <td className="py-3.5 px-5 text-iceText">{row.description}</td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-midnightPanel border border-midnightBorder font-mono text-[11px] text-iceMuted">
                      {row.hashShort}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <StatusPill
                      tone={
                        row.status === 'Blocked'
                          ? 'blocked'
                          : row.status === 'Pending'
                            ? 'high'
                            : 'safe'
                      }
                    >
                      {row.status}
                    </StatusPill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Stacked Card View (zero horizontal scrolling on phones) */}
      <div className="md:hidden space-y-3">
        {vm.items.map((row, index) => (
          <article
            key={row.id}
            style={verify.flash ? { animationDelay: `${index * 100}ms` } : undefined}
            className={`midnight-card rounded-2xl p-4 space-y-2.5 ${
              verify.flash ? 'animate-rowHighlight' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-iceText">{row.agent}</span>
              <StatusPill
                tone={
                  row.status === 'Blocked'
                    ? 'blocked'
                    : row.status === 'Pending'
                      ? 'high'
                      : 'safe'
                }
              >
                {row.status}
              </StatusPill>
            </div>
            <p className="text-xs text-iceText leading-relaxed">{row.description}</p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-iceMuted">
              <span>{row.time}</span>
              <span className="px-2 py-0.5 rounded-full bg-midnightPanel border border-midnightBorder font-mono">
                {row.hashShort}
              </span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
