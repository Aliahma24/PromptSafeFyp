import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePromptComposerViewModel } from '../viewmodel/usePromptComposerViewModel';
import { useAuth } from '@/features/auth/AuthContext';
import { StatusPill } from '@/shared/components/StatusPill';
import { ParticleFieldCanvas } from '@/shared/components/ParticleFieldCanvas';
import { PromptSafeLogoMark } from '@/app/layout/AppLayout';
import { FeatureShowcaseCards } from './FeatureShowcaseCards';
import { GetMcpModal, getRemoteMcpUrl } from './GetMcpModal';
import type { ActionType, AgentName } from '@/shared/models/domain';

const HERO_LINE_1 = 'Pre-execution safety for';
const HERO_LINE_2 = 'AI coding agents';
const FULL_HERO_TEXT = `${HERO_LINE_1}\n${HERO_LINE_2}`;

const agents: AgentName[] = ['Antigravity', 'Cursor', 'Claude Code'];

const presets: { label: string; type: ActionType; command: string }[] = [
  {
    label: 'Filtered DELETE (Review)',
    type: 'sql',
    command:
      "DELETE FROM users WHERE active = false AND last_login_at < NOW() - INTERVAL '365 days';",
  },
  {
    label: 'TRUNCATE Table (Block)',
    type: 'sql',
    command: 'TRUNCATE TABLE staging_events;',
  },
  {
    label: 'Read-Only SELECT (Allow)',
    type: 'sql',
    command: 'SELECT id, email FROM users WHERE active = true LIMIT 20;',
  },
  {
    label: 'Destructive rm -rf (Block)',
    type: 'shell',
    command: 'rm -rf ./data',
  },
];

const remoteMcpUrl = getRemoteMcpUrl();

const mcpConfigSnippet = `{
  "mcpServers": {
    "promptsafe": {
      "serverUrl": "${remoteMcpUrl}"
    }
  }
}`;

function useHeroTypewriter() {
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [count, setCount] = useState(() => (reducedMotion ? FULL_HERO_TEXT.length : 0));

  useEffect(() => {
    if (reducedMotion || count >= FULL_HERO_TEXT.length) return;
    const delay = count === 0 ? 180 : FULL_HERO_TEXT[count - 1] === '\n' ? 110 : 34;
    const timer = window.setTimeout(() => {
      setCount((c) => Math.min(FULL_HERO_TEXT.length, c + 1));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [count, reducedMotion]);

  const done = count >= FULL_HERO_TEXT.length;
  const visible = FULL_HERO_TEXT.slice(0, count);
  const [line1, line2] = visible.split('\n');
  return { line1: line1 ?? '', line2: line2 ?? '', hasBreak: visible.includes('\n'), done };
}

export function HomePage() {
  const vm = usePromptComposerViewModel();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const typed = useHeroTypewriter();
  const [mcpModalOpen, setMcpModalOpen] = useState(false);

  const scrollToSimulator = () => {
    const el = document.getElementById('simulator');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
    vm.ref.current?.focus();
  };

  return (
    <div className="animate-viewFadeIn">
      {/* Antigravity-Style Centered Hero with Typewriter Intro & Centered->Cursor Particle Field */}
      <section className="relative overflow-hidden min-h-[calc(100vh-108px)] flex items-center justify-center px-4 sm:px-8 py-16">
        <ParticleFieldCanvas
          mode="hero"
          revealed={typed.done}
          className="absolute inset-0 w-full h-full"
        />

        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-7">
          <div
            className={`inline-flex items-center gap-2.5 text-[19px] font-medium tracking-[-0.02em] text-iceText transition-all duration-700 ${
              typed.done ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
            }`}
          >
            <PromptSafeLogoMark className="w-7 h-7" />
            <span>PromptSafe</span>
          </div>

          <h1
            aria-label={`${HERO_LINE_1} ${HERO_LINE_2}`}
            className="text-4xl sm:text-5xl md:text-[60px] font-medium tracking-[-0.035em] leading-[1.08] text-[#111318] min-h-[2.25em]"
          >
            <span aria-hidden="true">
              {typed.line1}
              {!typed.hasBreak && !typed.done && (
                <span className="inline-block align-middle ml-1.5 w-[3px] h-[0.95em] rounded-full bg-gradient-to-b from-[#2563EB] via-[#8B5CF6] via-60% to-[#EA4335] shadow-[0_0_10px_rgba(99,102,241,0.55)]" />
              )}
              {typed.hasBreak && (
                <>
                  <br />
                  {typed.line2}
                  {!typed.done && (
                    <span className="inline-block align-middle ml-1.5 w-[3px] h-[0.95em] rounded-full bg-gradient-to-b from-[#2563EB] via-[#8B5CF6] via-60% to-[#EA4335] shadow-[0_0_10px_rgba(99,102,241,0.55)]" />
                  )}
                </>
              )}
            </span>
          </h1>

          <div
            className={`flex flex-wrap items-center justify-center gap-3 pt-1 transition-all duration-700 delay-100 ${
              typed.done ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none'
            }`}
          >
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => setMcpModalOpen(true)}
                  className="btn-solid px-6 py-3 text-sm inline-flex items-center gap-2"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span>Get MCP</span>
                </button>
                <button
                  type="button"
                  onClick={vm.openApprovals}
                  className="btn-outline px-6 py-3 text-sm"
                >
                  Open Approvals
                </button>
                <button
                  type="button"
                  onClick={scrollToSimulator}
                  className="btn-outline px-6 py-3 text-sm inline-flex items-center gap-2"
                >
                  <span>Run Command Simulator</span>
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 5v14M5 12l7 7 7-7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/signup')}
                  className="btn-solid px-7 py-3 text-sm"
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="btn-outline px-7 py-3 text-sm"
                >
                  Sign In
                </button>
              </>
            )}
          </div>

          <div
            className={`pt-2 flex justify-center transition-all duration-700 delay-200 ${
              typed.done ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none'
            }`}
          >
            <button
              type="button"
              onClick={scrollToSimulator}
              className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-[#F8F9FA]/95 border border-[#E8EAED] hover:border-[#DADCE0] text-xs sm:text-[13px] text-iceMuted transition-all shadow-sm"
            >
              <span className="inline-flex items-center gap-1.5 font-medium text-iceText">
                <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
                <span>Antigravity</span>
                <span className="text-iceMuted">&middot;</span>
                <span>Cursor</span>
                <span className="text-iceMuted">&middot;</span>
                <span>Claude Code</span>
              </span>
              <span className="hidden sm:inline text-iceMuted">
                Connect via PromptSafe MCP with offline ML risk checks
              </span>
              <span className="w-6 h-6 rounded-full bg-white border border-[#E8EAED] flex items-center justify-center text-iceText">
                &rarr;
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Workspace Section */}
      <div className="max-w-6xl mx-auto px-4 sm:px-8 pb-16 space-y-14">
        <FeatureShowcaseCards />

        {!isAuthenticated ? (
          <section className="midnight-card rounded-3xl p-8 sm:p-12 text-center space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-midnightPanel border border-midnightBorder font-mono text-[11px] text-iceCyan">
              WORKSPACE ACCESS
            </div>
            <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[#111318]">
              Sign in to unlock your PromptSafe dashboard
            </h2>
            <p className="max-w-xl mx-auto text-sm text-iceMuted leading-relaxed">
              Create a free account to connect Remote MCP with Antigravity, Cursor, or Claude Code,
              run live SQL and PowerShell simulations, approve actions, restore backups, and verify
              the SHA-256 audit chain.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="btn-solid px-7 py-3 text-sm"
              >
                Create Free Account
              </button>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="btn-outline px-7 py-3 text-sm"
              >
                Sign In
              </button>
            </div>
          </section>
        ) : (
        <section id="simulator" className="midnight-card rounded-3xl p-5 sm:p-8">
          <div className="mb-5 pb-4 border-b border-midnightBorder flex flex-wrap items-center justify-between gap-2 text-xs text-iceMuted">
            <span>
              Signed in as <strong className="text-[#111318]">{user?.full_name}</strong> ({user?.email})
            </span>
            <button
              type="button"
              onClick={() => setMcpModalOpen(true)}
              className="font-semibold text-[#111318] hover:text-iceCyan transition-colors"
            >
              Connect Remote MCP &rarr;
            </button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
            <div className="lg:col-span-7 min-w-0 space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.025em] text-iceText">
                  SQL &amp; Shell Command Simulator
                </h2>
                <p className="text-xs sm:text-sm text-iceMuted leading-relaxed">
                  In live use, actions arrive automatically from your IDE through PromptSafe MCP.
                  Test any SQL or shell command below to preview Policy Rules, ML Risk Scoring, and
                  Sandbox Dry-Run decisions.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-iceMuted">
                    Simulated Source Agent
                  </label>
                  <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-midnightPanel border border-midnightBorder">
                    {agents.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => vm.selectAgent(a)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                          vm.agent === a
                            ? 'bg-white text-iceText shadow-sm border border-midnightBorder'
                            : 'text-iceMuted hover:text-iceText border border-transparent'
                        }`}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-iceMuted">
                    Command Type
                  </label>
                  <div className="inline-flex items-center gap-1 p-1 rounded-full bg-midnightPanel border border-midnightBorder">
                    {(['sql', 'shell'] as ActionType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => vm.setActionType(t)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-mono uppercase transition-all ${
                          vm.actionType === t
                            ? 'bg-white text-iceText shadow-sm border border-midnightBorder'
                            : 'text-iceMuted hover:text-iceText border border-transparent'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <textarea
                  ref={vm.ref}
                  rows={3}
                  value={vm.command}
                  onChange={(e) => vm.setCommand(e.target.value)}
                  placeholder={
                    vm.actionType === 'sql'
                      ? 'Paste a SQL statement to evaluate (e.g., DELETE FROM users WHERE active = false;)'
                      : 'Paste a shell command to evaluate (e.g., rm -rf ./data)'
                  }
                  className="w-full rounded-2xl bg-midnightPanel border border-midnightBorder focus:border-iceCyan focus:bg-white focus:outline-none px-4 py-3 font-mono text-xs sm:text-sm text-iceText placeholder:text-iceMuted/60 resize-none transition-colors"
                />
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="text-iceMuted">Test cases:</span>
                  {presets.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        vm.setActionType(p.type);
                        vm.setCommand(p.command);
                        vm.ref.current?.focus();
                      }}
                      className="px-3 py-1 rounded-full bg-midnightPanel border border-midnightBorder hover:border-midnightBorderBright text-iceMuted hover:text-iceText transition-colors"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={vm.simulate}
                  className="btn-solid px-5 py-2.5 text-xs sm:text-sm flex items-center gap-2"
                >
                  <span>Run Safety Check</span>
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <path
                      d="M5 12h14M12 5l7 7-7 7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <span className="text-[11px] text-iceMuted">
                  Checks Policy Rules, ML Risk Classifier &amp; Sandbox Dry-Run
                </span>
              </div>

              {vm.stage !== 'idle' && (
                <div className="rounded-2xl bg-midnightPanel border border-midnightBorder p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-iceText">
                      {vm.stage === 'intercepted'
                        ? `Evaluating ${vm.actionType.toUpperCase()} action via Policy Rules & ML Classifier...`
                        : vm.stage === 'dry_run'
                          ? `Running ${vm.runtime === 'docker_postgres' ? 'Docker + PostgreSQL' : 'Local SQLite Fallback'} sandbox dry-run...`
                          : 'Evaluation complete.'}
                    </span>
                    <span className="font-mono text-[11px] text-iceCyan">PIPELINE</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px]">
                    {['1. Policy & ML', '2. Sandbox Dry-Run', '3. Decision'].map((x, i) => {
                      const active = ['intercepted', 'dry_run', 'queued'].indexOf(vm.stage) >= i;
                      return (
                        <div
                          key={x}
                          className={`px-2.5 py-1.5 rounded-full text-center transition-all ${
                            active
                              ? 'bg-[#111318] text-white font-medium'
                              : 'bg-white border border-midnightBorder text-iceMuted'
                          }`}
                        >
                          {x}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {vm.lastOutcome && vm.stage === 'idle' && (
                <div className="rounded-2xl bg-midnightPanel border border-midnightBorder p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusPill
                        tone={
                          vm.lastOutcome.decision === 'BLOCK'
                            ? 'blocked'
                            : vm.lastOutcome.decision === 'ALLOW'
                              ? 'safe'
                              : 'high'
                        }
                      >
                        {vm.lastOutcome.decision}
                      </StatusPill>
                      <span className="text-xs font-mono text-iceMuted">
                        ML Score: {vm.lastOutcome.riskScore.toFixed(2)} ({vm.lastOutcome.riskLevel})
                      </span>
                    </div>
                    <span className="text-[11px] text-iceMuted">
                      Reversible: {vm.lastOutcome.reversible ? 'Yes' : 'No'}
                    </span>
                  </div>
                  <p className="text-xs text-iceText leading-relaxed">{vm.lastOutcome.reason}</p>
                  {vm.lastOutcome.topSignals.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {vm.lastOutcome.topSignals.map((sig) => (
                        <span
                          key={sig}
                          className="px-2.5 py-0.5 rounded-full bg-white border border-midnightBorder font-mono text-[10px] text-iceMuted"
                        >
                          {sig}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 min-w-0 rounded-2xl bg-midnightPanel border border-midnightBorder p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-iceText">MCP IDE Connection</h3>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-midnightBorder font-mono text-[10px] text-iceCyan">
                  <span className="w-1.5 h-1.5 rounded-full bg-iceCyan" />
                  READY
                </span>
              </div>
              <p className="text-xs text-iceMuted leading-relaxed">
                Connect Antigravity, Cursor, or Claude Code directly with one live HTTPS link — no
                Python, Docker, or local files needed.
              </p>
              <pre className="p-3.5 rounded-xl bg-white border border-midnightBorder font-mono text-[11px] text-iceText overflow-x-auto leading-relaxed">
                <code>{mcpConfigSnippet}</code>
              </pre>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMcpModalOpen(true)}
                    className="btn-solid px-4 py-2 text-xs"
                  >
                    Get MCP
                  </button>
                  <button
                    type="button"
                    onClick={vm.copyMcpConfig}
                    className="btn-outline px-4 py-2 text-xs"
                  >
                    Copy Config
                  </button>
                </div>
                <button
                  type="button"
                  onClick={vm.openApprovals}
                  className="text-xs text-iceText hover:text-iceCyan font-semibold transition-colors"
                >
                  Open Pending Approvals &rarr;
                </button>
              </div>
            </div>
          </div>
        </section>
        )}
      </div>

      {isAuthenticated && (
        <GetMcpModal
          open={mcpModalOpen}
          onClose={() => setMcpModalOpen(false)}
          onOpenApprovals={vm.openApprovals}
        />
      )}
    </div>
  );
}
