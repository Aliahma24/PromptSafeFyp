import { useBackupsViewModel } from '../viewmodel/useBackupsViewModel';

export function BackupsPage() {
  const vm = useBackupsViewModel();

  return (
    <div className="space-y-10 animate-viewFadeIn">
      {/* Centered Antigravity-Style Header */}
      <div className="max-w-2xl mx-auto text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1F3F4] border border-[#E8EAED] font-mono text-[11px] font-medium text-iceCyan">
          <span className="w-1.5 h-1.5 rounded-full bg-iceCyan" />
          <span>AUTO-SNAPSHOT ACTIVE</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.035em] text-[#111318]">
          Backups &amp; 1-Click Restore
        </h2>
        <p className="text-xs sm:text-sm text-iceMuted leading-relaxed">
          Pre-execution snapshots are saved automatically before every approved change runs so you
          can roll back cleanly anytime.
        </p>
      </div>

      {/* Responsive Snapshot Cards */}
      <div className="space-y-4">
        {vm.items.map((s) => (
          <div
            key={s.id}
            className="midnight-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-semibold text-iceText">{s.title}</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-midnightPanel border border-midnightBorder font-mono text-[11px] text-iceMuted">
                  {s.target}
                </span>
                <span className="text-xs text-iceMuted">{s.timestamp}</span>
              </div>
              <p className="text-xs sm:text-sm text-iceMuted leading-relaxed">{s.detail}</p>
            </div>
            <div className="shrink-0 w-full sm:w-auto">
              {s.restored ? (
                <span className="pill-safe w-full sm:w-auto justify-center px-4 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5">
                  <span>&#10003;</span>
                  <span>Restored</span>
                </span>
              ) : (
                <button
                  type="button"
                  disabled={vm.busy.includes(s.id)}
                  onClick={() => vm.restore(s.id)}
                  className="btn-solid w-full sm:w-auto px-5 py-2.5 text-xs disabled:opacity-60"
                >
                  {vm.busy.includes(s.id) ? 'Restoring...' : '1-Click Rollback'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
