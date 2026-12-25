import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';

const pipelineSteps = [
  {
    step: '01',
    title: 'Remote MCP Interception',
    tag: 'GATEWAY',
    detail:
      'Every SQL query and Shell/PowerShell command proposed by Antigravity, Cursor, or Claude Code passes through PromptSafe MCP (/mcp). Coding agents never hold direct database or shell credentials.',
  },
  {
    step: '02',
    title: 'Deterministic Policy Rules',
    tag: 'HARD BLOCK',
    detail:
      'Parsed with sqlparse + shlex/regex (comments stripped). Immediately rejects DROP TABLE/COLUMN, TRUNCATE, GRANT/REVOKE, unbounded DELETE/UPDATE, WHERE 1=1, rm -rf, Remove-Item -Recurse -Force, irm | iex, and -EncodedCommand.',
  },
  {
    step: '03',
    title: 'Offline ML Risk Classifier',
    tag: '< 3 MS',
    detail:
      'A local scikit-learn pipeline (Word + Char TF-IDF + structural AST/shell/entropy features + LogisticRegression) scores unusual commands from 0.0 to 1.0 with explainable signals. Zero paid AI APIs and zero data leakage.',
  },
  {
    step: '04',
    title: 'Isolated Sandbox Dry-Run',
    tag: 'SIMULATION',
    detail:
      'Suspicious mutations run inside a rolled-back PostgreSQL transaction (or SQLite temp clone) to count exact affected rows. Shell/PowerShell actions run on an isolated workspace copy to diff created, modified, and deleted files.',
  },
  {
    step: '05',
    title: 'Human Review & Snapshot Rollback',
    tag: 'REVERSIBLE',
    detail:
      'Scoped mutations pause for plain-English approval via the Web Dashboard or in-chat MCP tools. On approval, PromptSafe creates a pre-execution backup (pg_dump / .db / .zip) and enables 1-Click Rollback if anything looks wrong.',
  },
  {
    step: '06',
    title: 'Tamper-Evident Audit Chain',
    tag: 'SHA-256',
    detail:
      'Every Allowed, Blocked, Pending, Approved, and Restored event is appended to a SHA-256 hash-chained ledger (hash_n = SHA256(prev_hash + entry_data)). One click verifies full chain integrity end-to-end.',
  },
];

const benefits = [
  {
    title: 'Stops Prompt Injection at Execution',
    desc: 'Even when hidden instructions inside an email or README trick an AI agent, PromptSafe stops the destructive SQL or shell action before it runs.',
  },
  {
    title: 'Zero External LLM API Cost',
    desc: 'Offline scikit-learn models run locally in ~2.3 ms per command with full privacy, no rate limits, and no per-token bills.',
  },
  {
    title: 'Plain-English Impact Before Approval',
    desc: 'Developers see exact affected rows, modified files, ML risk score, and reversibility instead of guessing from raw SQL alone.',
  },
  {
    title: 'SQL + Bash + Windows PowerShell',
    desc: 'Covers both database safety (PostgreSQL & SQLite) and terminal threats including modern Windows PowerShell attacks (irm | iex, -enc).',
  },
  {
    title: 'Pre-Execution Backups & 1-Click Undo',
    desc: 'Git tracks code files, not deleted database rows. Automatic pre-run snapshots restore modified state reliably in one click.',
  },
  {
    title: 'Works Directly Inside Your IDE',
    desc: 'Connect once via one HTTPS Remote MCP link across Antigravity, Cursor, and Claude Code with zero local backend or Docker setup needed.',
  },
];

const comparisonRows = [
  {
    app: 'Text & Content Filters (Lakera, NeMo, Llama Guard)',
    structural: 'No',
    dryRun: 'No',
    backup: 'No',
    plainApproval: 'No',
  },
  {
    app: 'Tool-Call Guardrails (Invariant Labs, IDE Prompts)',
    structural: 'Partial',
    dryRun: 'No',
    backup: 'No',
    plainApproval: 'Raw code only',
  },
  {
    app: 'Version Control (Git / GitHub)',
    structural: 'No',
    dryRun: 'No',
    backup: 'Code files only',
    plainApproval: 'No',
  },
  {
    app: 'PromptSafe (This System)',
    structural: 'Yes (AST + ML)',
    dryRun: 'Yes (Isolated)',
    backup: 'Yes (1-Click)',
    plainApproval: 'Yes (Plain English)',
    highlight: true,
  },
];

const benchmarks = [
  { label: 'SQL Accuracy (5-fold CV)', value: '94.9%', sub: 'n = 138 | Macro F1: 0.950' },
  { label: 'PowerShell & Shell High Recall', value: '97.0%', sub: 'n = 162 | Accuracy: 89.5%' },
  { label: 'Avg ML Inference Latency', value: '2.3 ms', sub: 'Offline .joblib | 0 APIs' },
  { label: 'Automated Verification', value: '16 / 16', sub: '10 backend + 6 frontend tests' },
];

export function HowItWorksPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <div className="animate-viewFadeIn space-y-16 sm:space-y-20">
      {/* Header */}
      <section className="text-center max-w-3xl mx-auto space-y-5 pt-4">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1F3F4] border border-[#E8EAED] font-mono text-[11px] font-medium text-[#111318]">
          ARCHITECTURE &amp; BENEFITS
        </span>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.1] text-[#111318]">
          How PromptSafe protects every AI agent action
        </h1>
        <p className="text-sm sm:text-base text-iceMuted leading-relaxed">
          PromptSafe does not rely on trusting the AI prompt. It enforces an independent,
          six-stage safety boundary between coding agents and your real database or terminal.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(isAuthenticated ? '/' : '/signup')}
            className="btn-solid px-6 py-2.5 text-sm"
          >
            {isAuthenticated ? 'Open Live Simulator' : 'Create Free Account'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/case-studies')}
            className="btn-outline px-6 py-2.5 text-sm"
          >
            Read Case Studies &rarr;
          </button>
        </div>
      </section>

      {/* Benchmarks Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {benchmarks.map((b) => (
          <div key={b.label} className="midnight-card rounded-2xl p-5 space-y-1">
            <div className="font-display text-3xl font-bold tracking-[-0.03em] text-[#111318]">
              {b.value}
            </div>
            <div className="text-xs font-semibold text-[#111318]">{b.label}</div>
            <div className="text-[11px] font-mono text-iceMuted">{b.sub}</div>
          </div>
        ))}
      </section>

      {/* 6-Stage Architecture */}
      <section className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111318]">
            Six-stage pre-execution pipeline
          </h2>
          <p className="text-sm text-iceMuted">
            Every SQL query and terminal command follows this deterministic sequence before touching real data.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {pipelineSteps.map((item) => (
            <article key={item.step} className="midnight-card rounded-2xl p-6 space-y-3 flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#2563EB]">
                  STEP {item.step}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F1F3F4] border border-[#E8EAED] font-mono text-[10px] font-medium text-[#111318]">
                  {item.tag}
                </span>
              </div>
              <h3 className="font-display text-lg font-semibold tracking-[-0.015em] text-[#111318]">
                {item.title}
              </h3>
              <p className="text-xs sm:text-[13px] text-iceMuted leading-relaxed">
                {item.detail}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Key Benefits */}
      <section className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111318]">
            Why teams &amp; vibe coders need it
          </h2>
          <p className="text-sm text-iceMuted">
            Built for speed without sacrificing recoverability or visibility.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {benefits.map((item) => (
            <div key={item.title} className="rounded-2xl bg-[#F8F9FA] border border-[#E8EAED] p-5 space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111318]">{item.title}</h3>
              <p className="text-xs sm:text-[13px] text-iceMuted leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Existing Solutions Comparison */}
      <section className="space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111318]">
            How PromptSafe compares to existing tools
          </h2>
          <p className="text-sm text-iceMuted">
            Summary adapted from our research review comparing content filters, permission guardrails, and version control.
          </p>
        </div>

        {/* Desktop table */}
        <div className="hidden md:block midnight-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8F9FA] border-b border-[#E8EAED] text-[11px] font-semibold uppercase tracking-wide text-iceMuted">
                  <th className="px-5 py-3.5">Approach</th>
                  <th className="px-4 py-3.5">Command Analysis</th>
                  <th className="px-4 py-3.5">Sandbox Dry-Run</th>
                  <th className="px-4 py-3.5">Pre-Run Backup</th>
                  <th className="px-4 py-3.5">Plain-English Approval</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EAED] text-sm">
                {comparisonRows.map((row) => (
                  <tr
                    key={row.app}
                    className={row.highlight ? 'bg-[#111318]/[0.03] font-medium' : 'bg-white'}
                  >
                    <td className="px-5 py-4 text-[#111318] font-medium">{row.app}</td>
                    <td className={`px-4 py-4 ${row.highlight ? 'text-[#137333] font-semibold' : 'text-iceMuted'}`}>
                      {row.structural}
                    </td>
                    <td className={`px-4 py-4 ${row.highlight ? 'text-[#137333] font-semibold' : 'text-iceMuted'}`}>
                      {row.dryRun}
                    </td>
                    <td className={`px-4 py-4 ${row.highlight ? 'text-[#137333] font-semibold' : 'text-iceMuted'}`}>
                      {row.backup}
                    </td>
                    <td className={`px-4 py-4 ${row.highlight ? 'text-[#137333] font-semibold' : 'text-iceMuted'}`}>
                      {row.plainApproval}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile stacked cards */}
        <div className="md:hidden space-y-3">
          {comparisonRows.map((row) => (
            <div
              key={row.app}
              className={`rounded-2xl border p-4 space-y-2 ${
                row.highlight
                  ? 'bg-[#111318] text-white border-[#111318]'
                  : 'bg-white border-[#E8EAED] text-[#111318]'
              }`}
            >
              <div className="font-display text-sm font-semibold">{row.app}</div>
              <div className={`grid grid-cols-2 gap-2 text-xs ${row.highlight ? 'text-white/85' : 'text-iceMuted'}`}>
                <div>Analysis: <strong className={row.highlight ? 'text-white' : 'text-[#111318]'}>{row.structural}</strong></div>
                <div>Dry-Run: <strong className={row.highlight ? 'text-white' : 'text-[#111318]'}>{row.dryRun}</strong></div>
                <div>Backup: <strong className={row.highlight ? 'text-white' : 'text-[#111318]'}>{row.backup}</strong></div>
                <div>Approval: <strong className={row.highlight ? 'text-white' : 'text-[#111318]'}>{row.plainApproval}</strong></div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="rounded-3xl bg-[#111318] text-white p-8 sm:p-10 text-center space-y-4">
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em]">
          Ready to test it live with your coding agent?
        </h2>
        <p className="max-w-xl mx-auto text-xs sm:text-sm text-white/75 leading-relaxed">
          Sign in to access the Command Simulator, connect Remote MCP in one click, and inspect real
          audit entries and rollbacks.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => navigate(isAuthenticated ? '/' : '/signup')}
            className="px-6 py-2.5 rounded-full bg-white text-[#111318] text-sm font-semibold hover:bg-white/90 transition-colors"
          >
            {isAuthenticated ? 'Go to Simulator' : 'Create Free Account'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/case-studies')}
            className="px-6 py-2.5 rounded-full border border-white/25 text-white text-sm font-medium hover:bg-white/10 transition-colors"
          >
            Explore Case Studies
          </button>
        </div>
      </section>
    </div>
  );
}
