import { useEffect, useState } from 'react';
import { useToast } from '@/shared/hooks/useToast';

const DEFAULT_API_BASE = 'https://promptsafe-api.freeads.pk';

export function getRemoteMcpUrl(): string {
  const envBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  const base = (envBase || DEFAULT_API_BASE).replace(/\/+$/, '');
  return `${base}/mcp`;
}

export function buildCursorDeepLink(mcpUrl: string): string {
  const cfg = JSON.stringify({ url: mcpUrl });
  const encoded = typeof btoa === 'function' ? btoa(cfg) : '';
  return `cursor://anysphere.cursor-deeplink/mcp/install?name=promptsafe&config=${encodeURIComponent(encoded)}`;
}

type TabId = 'antigravity' | 'cursor' | 'claude' | 'local';

interface GetMcpModalProps {
  open: boolean;
  onClose: () => void;
  onOpenApprovals: () => void;
}

export function GetMcpModal({ open, onClose, onOpenApprovals }: GetMcpModalProps) {
  const [tab, setTab] = useState<TabId>('antigravity');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const { show } = useToast();

  const mcpUrl = getRemoteMcpUrl();
  const cursorDeepLink = buildCursorDeepLink(mcpUrl);

  const antigravityJson = JSON.stringify(
    {
      mcpServers: {
        promptsafe: {
          serverUrl: mcpUrl,
        },
      },
    },
    null,
    2,
  );

  const antigravityPsOneLiner = `$p="$env:USERPROFILE\\.gemini\\antigravity\\mcp_config.json"; New-Item -ItemType Directory -Force (Split-Path $p) | Out-Null; $j=if(Test-Path $p){Get-Content $p -Raw | ConvertFrom-Json}else{[pscustomobject]@{}}; if(-not $j.mcpServers){$j | Add-Member -NotePropertyName mcpServers -NotePropertyValue ([pscustomobject]@{}) -Force}; $j.mcpServers | Add-Member -NotePropertyName promptsafe -NotePropertyValue ([pscustomobject]@{serverUrl='${mcpUrl}'}) -Force; $j | ConvertTo-Json -Depth 10 | Set-Content $p -Encoding UTF8; Write-Host "PromptSafe MCP connected! Restart Antigravity." -ForegroundColor Green`;

  const cursorJson = JSON.stringify(
    {
      mcpServers: {
        promptsafe: {
          url: mcpUrl,
        },
      },
    },
    null,
    2,
  );

  const claudeCmd = `claude mcp add --transport http promptsafe ${mcpUrl}`;

  const localStdioJson = JSON.stringify(
    {
      mcpServers: {
        promptsafe: {
          command: 'python',
          args: ['mcp_server/server.py'],
          env: {
            PROMPTSAFE_BACKEND_URL: mcpUrl.replace(/\/mcp$/, ''),
            PROMPTSAFE_REVIEW_TIMEOUT_SEC: '120',
          },
        },
      },
    },
    null,
    2,
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const copy = (text: string, key: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedKey(key);
    show(`Copied ${label}.`);
    window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800);
  };

  const tabs: { id: TabId; label: string }[] = [
    { id: 'antigravity', label: 'Antigravity' },
    { id: 'cursor', label: 'Cursor' },
    { id: 'claude', label: 'Claude Code' },
    { id: 'local', label: 'Local (stdio)' },
  ];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 backdrop-blur-sm p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="get-mcp-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-midnightBorder shadow-2xl p-6 sm:p-7 space-y-5 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-midnightPanel border border-midnightBorder font-mono text-[10px] text-iceCyan">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              REMOTE MCP &middot; ZERO INSTALL
            </div>
            <h2 id="get-mcp-title" className="text-xl sm:text-2xl font-medium tracking-[-0.02em] text-[#111318]">
              Connect PromptSafe MCP
            </h2>
            <p className="text-xs sm:text-sm text-iceMuted leading-relaxed">
              Guard SQL, Shell, and PowerShell actions in any AI coding IDE using one live HTTPS
              endpoint. No Python or Docker required on your laptop.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Get MCP dialog"
            className="shrink-0 w-9 h-9 rounded-full border border-midnightBorder text-iceMuted hover:text-[#111318] hover:bg-midnightPanel transition-colors flex items-center justify-center"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Direct Remote MCP URL */}
        <div className="rounded-2xl bg-midnightPanel border border-midnightBorder p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-iceMuted">
              Live Remote MCP URL
            </span>
            <span className="text-[11px] font-mono text-emerald-600">HTTPS &middot; 24/7</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <code className="flex-1 px-3 py-2 rounded-xl bg-white border border-midnightBorder font-mono text-xs text-[#111318] truncate">
              {mcpUrl}
            </code>
            <button
              type="button"
              onClick={() => copy(mcpUrl, 'url', 'MCP URL')}
              className="btn-solid px-4 py-2 text-xs shrink-0"
            >
              {copiedKey === 'url' ? 'Copied!' : 'Copy URL'}
            </button>
          </div>
        </div>

        {/* IDE Tabs */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5 border-b border-midnightBorder pb-2.5">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                  tab === t.id
                    ? 'bg-[#111318] text-white'
                    : 'bg-midnightPanel text-iceMuted hover:text-[#111318]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'antigravity' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-midnightPanel border border-midnightBorder p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111318]">
                    Option 1: 1-Line PowerShell Auto-Connect
                  </span>
                  <button
                    type="button"
                    onClick={() => copy(antigravityPsOneLiner, 'ag-ps', 'Antigravity 1-line setup')}
                    className="btn-solid px-3.5 py-1.5 text-[11px]"
                  >
                    {copiedKey === 'ag-ps' ? 'Copied!' : 'Copy Command'}
                  </button>
                </div>
                <p className="text-[11px] text-iceMuted">
                  Paste in Windows PowerShell to safely add PromptSafe to{' '}
                  <code className="font-mono text-[#111318]">mcp_config.json</code> without removing
                  other servers, then restart Antigravity.
                </p>
                <pre className="p-2.5 rounded-xl bg-white border border-midnightBorder font-mono text-[10px] text-iceText overflow-x-auto max-h-20">
                  <code>{antigravityPsOneLiner}</code>
                </pre>
              </div>

              <div className="rounded-2xl bg-midnightPanel border border-midnightBorder p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111318]">
                    Option 2: Manual JSON Config (Ctrl+Shift+P &rarr; Manage MCP Servers)
                  </span>
                  <button
                    type="button"
                    onClick={() => copy(antigravityJson, 'ag-json', 'Antigravity JSON')}
                    className="btn-outline px-3.5 py-1.5 text-[11px]"
                  >
                    {copiedKey === 'ag-json' ? 'Copied!' : 'Copy JSON'}
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-white border border-midnightBorder font-mono text-[11px] text-iceText overflow-x-auto">
                  <code>{antigravityJson}</code>
                </pre>
              </div>
            </div>
          )}

          {tab === 'cursor' && (
            <div className="rounded-2xl bg-midnightPanel border border-midnightBorder p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#111318]">Direct 1-Click Install</p>
                  <p className="text-[11px] text-iceMuted">
                    Opens Cursor and registers PromptSafe Remote MCP automatically.
                  </p>
                </div>
                <a
                  href={cursorDeepLink}
                  className="btn-solid px-4 py-2 text-xs inline-flex items-center gap-1.5"
                >
                  <span>Add to Cursor</span>
                  <span aria-hidden="true">&rarr;</span>
                </a>
              </div>
              <pre className="p-3 rounded-xl bg-white border border-midnightBorder font-mono text-[11px] text-iceText overflow-x-auto">
                <code>{cursorJson}</code>
              </pre>
              <button
                type="button"
                onClick={() => copy(cursorJson, 'cursor-json', 'Cursor JSON')}
                className="btn-outline px-3.5 py-1.5 text-[11px]"
              >
                {copiedKey === 'cursor-json' ? 'Copied!' : 'Copy .cursor/mcp.json'}
              </button>
            </div>
          )}

          {tab === 'claude' && (
            <div className="rounded-2xl bg-midnightPanel border border-midnightBorder p-4 space-y-3">
              <p className="text-xs text-iceMuted">
                Run this single command in your terminal to connect Claude Code directly:
              </p>
              <pre className="p-3 rounded-xl bg-white border border-midnightBorder font-mono text-[11px] text-iceText overflow-x-auto">
                <code>{claudeCmd}</code>
              </pre>
              <button
                type="button"
                onClick={() => copy(claudeCmd, 'claude-cmd', 'Claude Code command')}
                className="btn-solid px-4 py-2 text-xs"
              >
                {copiedKey === 'claude-cmd' ? 'Copied!' : 'Copy Command'}
              </button>
            </div>
          )}

          {tab === 'local' && (
            <div className="rounded-2xl bg-midnightPanel border border-midnightBorder p-4 space-y-3">
              <p className="text-xs text-iceMuted">
                Offline fallback using the local zero-dependency <code className="font-mono text-[#111318]">mcp_server/server.py</code> script:
              </p>
              <pre className="p-3 rounded-xl bg-white border border-midnightBorder font-mono text-[11px] text-iceText overflow-x-auto">
                <code>{localStdioJson}</code>
              </pre>
              <button
                type="button"
                onClick={() => copy(localStdioJson, 'local-json', 'Local stdio JSON')}
                className="btn-outline px-4 py-2 text-xs"
              >
                {copiedKey === 'local-json' ? 'Copied!' : 'Copy Local Config'}
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-midnightBorder text-xs">
          <span className="text-iceMuted">
            Tools exposed: <code className="font-mono text-[#111318]">execute_sql</code> &middot;{' '}
            <code className="font-mono text-[#111318]">execute_shell</code>
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenApprovals();
            }}
            className="font-semibold text-[#111318] hover:text-iceCyan transition-colors"
          >
            Open Pending Approvals &rarr;
          </button>
        </div>
      </div>
    </div>
  );
}
