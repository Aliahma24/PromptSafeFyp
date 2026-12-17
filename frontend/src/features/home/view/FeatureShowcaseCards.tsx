export function FeatureShowcaseCards() {
  return (
    <section aria-label="How It Works" className="space-y-8">
      <div className="max-w-2xl mx-auto text-center space-y-3">
        <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.03em] text-[#111318]">
          Built for safe agentic workflows
        </h2>
        <p className="text-xs sm:text-sm text-iceMuted leading-relaxed">
          Combine deterministic policy rules, offline ML risk scoring, isolated sandbox dry-runs,
          and tamper-evident SHA-256 audit trails before any command reaches your real system.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: Obsidian-Amber Hex Shield (Sandboxed Dry-Run Isolation) */}
        <article className="relative overflow-hidden rounded-3xl min-h-[340px] p-6 sm:p-7 flex flex-col justify-between bg-[#0E0D09] border border-[#2A2414] shadow-[0_12px_32px_rgba(15,23,42,0.14)] group transition-transform duration-300 hover:-translate-y-1">
          {/* Atmospheric gold radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 38% 28%, rgba(217, 160, 28, 0.22), rgba(14, 13, 9, 0.96) 72%)',
            }}
          />
          {/* Hex honeycomb + faint watermark shield SVG */}
          <svg
            aria-hidden="true"
            viewBox="0 0 360 260"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-90"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <pattern id="psHex" width="38" height="33" patternUnits="userSpaceOnUse">
                <polygon
                  points="19,1 36,10 36,24 19,32 2,24 2,10"
                  fill="none"
                  stroke="#EAB308"
                  strokeOpacity="0.22"
                  strokeWidth="1"
                />
                <circle cx="19" cy="16.5" r="1.6" fill="#FACC15" fillOpacity="0.32" />
              </pattern>
              <radialGradient id="psHexFade" cx="42%" cy="34%" r="55%">
                <stop offset="0%" stopColor="white" stopOpacity="1" />
                <stop offset="100%" stopColor="white" stopOpacity="0.06" />
              </radialGradient>
              <mask id="psHexMask">
                <rect width="360" height="260" fill="url(#psHexFade)" />
              </mask>
            </defs>
            <rect width="360" height="260" fill="url(#psHex)" mask="url(#psHexMask)" />
            {/* Watermark shield on top right */}
            <path
              d="M286 30L248 47v28c0 24 16 46 38 53 22-7 38-29 38-53V47L286 30z"
              fill="none"
              stroke="#EAB308"
              strokeOpacity="0.16"
              strokeWidth="4"
            />
            <path
              d="M286 34v89c19-7 33-26 33-48V50l-33-16z"
              fill="#EAB308"
              fillOpacity="0.06"
            />
          </svg>

          {/* Top-left frosted icon box */}
          <div className="relative z-10 w-11 h-11 rounded-xl bg-[#241E0D]/90 border border-[#5B491A]/80 flex items-center justify-center text-[#FACC15] shadow-inner">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3L5 6.2v5.4c0 4.6 3 8.8 7 10.2 4-1.4 7-5.6 7-10.2V6.2L12 3z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M12 4.5v15.8c3.2-1.3 5.5-4.7 5.5-8.7V7.2L12 4.5z"
                fill="currentColor"
                fillOpacity="0.85"
              />
            </svg>
          </div>

          {/* Bottom white text */}
          <div className="relative z-10 space-y-2 pt-20">
            <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-white">
              Sandboxed dry-run isolation
            </h3>
            <p className="text-[13px] leading-relaxed text-[#A8A29E]">
              Test suspicious SQL and shell actions inside isolated Docker or local SQLite
              sandboxes with configurable policy guardrails.
            </p>
          </div>
        </article>

        {/* Card 2: Deep Midnight-Violet (MCP Interception & ML Risk Scoring) */}
        <article className="relative overflow-hidden rounded-3xl min-h-[340px] p-6 sm:p-7 flex flex-col justify-between bg-[#0F0B19] border border-[#2C2046] shadow-[0_12px_32px_rgba(15,23,42,0.14)] group transition-transform duration-300 hover:-translate-y-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 55% 26%, rgba(139, 92, 246, 0.25), rgba(15, 11, 25, 0.96) 72%)',
            }}
          />
          {/* Floating directional agent cursors + subtle 4-point star watermark */}
          <svg
            aria-hidden="true"
            viewBox="0 0 360 260"
            className="pointer-events-none absolute inset-0 w-full h-full"
            preserveAspectRatio="xMidYMid slice"
          >
            {/* Soft watermark constellation on right */}
            <circle cx="255" cy="96" r="10" fill="#A78BFA" fillOpacity="0.1" />
            <circle cx="279" cy="118" r="10" fill="#A78BFA" fillOpacity="0.1" />
            <circle cx="231" cy="118" r="10" fill="#A78BFA" fillOpacity="0.1" />
            <circle cx="255" cy="140" r="10" fill="#A78BFA" fillOpacity="0.1" />
            <path
              d="M308 26l6 18 18 6-18 6-6 18-6-18-18-6 18-6 6-18z"
              fill="#C4B5FD"
              fillOpacity="0.12"
            />
            {/* Floating agent pointers */}
            <path d="M180 120l14-8-5 15-3-5-6-2z" fill="#E9D5FF" fillOpacity="0.72" />
            <path d="M222 152l14 6-14 5 4-5-4-6z" fill="#C4B5FD" fillOpacity="0.65" />
            <path d="M126 168l-10 11 4-14 2 4 4-1z" fill="#A78BFA" fillOpacity="0.45" />
            <path d="M214 54l10 11-12-3 4-3-2-5z" fill="#F472B6" fillOpacity="0.55" />
            <path d="M98 118l-11-6 12-4-3 4 2 6z" fill="#818CF8" fillOpacity="0.45" />
            <path d="M286 184l10 9-12-2 4-3-2-4z" fill="#F472B6" fillOpacity="0.4" />
          </svg>

          {/* Top-left frosted violet icon box */}
          <div className="relative z-10 w-11 h-11 rounded-xl bg-[#22183B]/90 border border-[#4E3880]/80 flex items-center justify-center text-[#E9D5FF]">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2l2.1 6.1L20 10.2l-5.9 2.1L12 18.4l-2.1-6.1L4 10.2l5.9-2.1L12 2z" />
              <circle cx="18.5" cy="5.5" r="1.3" />
              <circle cx="6" cy="18" r="1.1" />
            </svg>
          </div>

          <div className="relative z-10 space-y-2 pt-20">
            <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-white">
              MCP interception &amp; ML scoring
            </h3>
            <p className="text-[13px] leading-relaxed text-[#A6A0B8]">
              Intercept tool calls from Antigravity, Cursor, and Claude Code automatically using
              policy rules and an offline ML risk classifier.
            </p>
          </div>
        </article>

        {/* Card 3: Deep Midnight-Indigo Audit Grid (Snapshots & Verifiable Audit Artifacts) */}
        <article className="relative overflow-hidden rounded-3xl min-h-[340px] p-6 sm:p-7 flex flex-col justify-between bg-[#080E1D] border border-[#1B2A4A] shadow-[0_12px_32px_rgba(15,23,42,0.14)] group transition-transform duration-300 hover:-translate-y-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 60% 30%, rgba(59, 130, 246, 0.22), rgba(8, 14, 29, 0.96) 74%)',
            }}
          />
          {/* Coordinate grid + colored diff/trace lines + shield checkmark watermark */}
          <svg
            aria-hidden="true"
            viewBox="0 0 360 260"
            className="pointer-events-none absolute inset-0 w-full h-full"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <pattern id="psAuditGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                <path
                  d="M 32 0 L 0 0 0 32"
                  fill="none"
                  stroke="#60A5FA"
                  strokeOpacity="0.12"
                  strokeWidth="1"
                />
                <circle cx="0" cy="0" r="1.3" fill="#93C5FD" fillOpacity="0.22" />
              </pattern>
            </defs>
            <rect width="360" height="260" fill="url(#psAuditGrid)" />
            {/* Colored trace segments matching Antigravity right card */}
            <line x1="168" y1="8" x2="168" y2="112" stroke="#F43F5E" strokeOpacity="0.72" strokeWidth="1.8" />
            <line x1="168" y1="112" x2="176" y2="224" stroke="#FB7185" strokeOpacity="0.45" strokeWidth="1.5" />
            <line x1="212" y1="126" x2="218" y2="220" stroke="#FACC15" strokeOpacity="0.78" strokeWidth="1.8" />
            <line x1="296" y1="18" x2="296" y2="86" stroke="#FB7185" strokeOpacity="0.5" strokeWidth="1.5" />
            <line x1="78" y1="162" x2="214" y2="162" stroke="#818CF8" strokeOpacity="0.55" strokeWidth="1.5" />
            <line x1="146" y1="176" x2="224" y2="186" stroke="#38BDF8" strokeOpacity="0.75" strokeWidth="1.8" />
            <circle cx="168" cy="112" r="3" fill="#FB7185" />
            <circle cx="212" cy="126" r="3" fill="#FACC15" />
            <circle cx="224" cy="186" r="2.6" fill="#38BDF8" />
            {/* Faint shield checkmark watermark top-right */}
            <path
              d="M276 34L244 48v25c0 22 14 41 32 48 18-7 32-26 32-48V48L276 34z"
              fill="none"
              stroke="#60A5FA"
              strokeOpacity="0.16"
              strokeWidth="3.5"
            />
            <path
              d="M262 78l10 10 19-20"
              fill="none"
              stroke="#60A5FA"
              strokeOpacity="0.18"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {/* Top-left frosted indigo icon box */}
          <div className="relative z-10 w-11 h-11 rounded-xl bg-[#121D38]/90 border border-[#2B4374]/80 flex items-center justify-center text-[#93C5FD]">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path
                d="M12 3L5 6.2v5.4c0 4.6 3 8.8 7 10.2 4-1.4 7-5.6 7-10.2V6.2L12 3z"
                strokeLinejoin="round"
              />
              <path d="M9 12.2l2 2 4.2-4.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <div className="relative z-10 space-y-2 pt-20">
            <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-white">
              Verifiable audit &amp; snapshots
            </h3>
            <p className="text-[13px] leading-relaxed text-[#94A3B8]">
              Review plain-English impact summaries with automatic pre-execution backups, 1-click
              rollback, and SHA-256 hash-chained logs.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
