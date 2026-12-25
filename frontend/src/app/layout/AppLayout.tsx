import { useEffect, useId, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAppSession } from '../session/AppSessionProvider';
import { useAuth } from '@/features/auth/AuthContext';
import { useToast } from '@/shared/hooks/useToast';
import { env } from '@/core/config/env';
import { db } from '@/mocks/mockDatabase';
import { approvalRepository } from '@/features/approvals/model/approval.repository';
import { snapshotRepository } from '@/features/snapshots/model/snapshot.repository';
import { liveEventsClient } from '@/core/realtime/liveEventsClient';
import { ToastStack } from '@/shared/components/ToastStack';
import { useDbRefresh } from '@/shared/components/useDbRefresh';

const publicLinks = [
  { to: '/', label: 'Overview' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/case-studies', label: 'Case Studies' },
];

const workspaceLinks = [
  { to: '/approvals', label: 'Approvals' },
  { to: '/backups', label: 'Backups' },
  { to: '/activity', label: 'Activity Log' },
];

export function PromptSafeLogoMark({ className = 'h-8 w-auto' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const maskId = `psm-logo-mask-${uid}`;

  return (
    <svg
      className={className}
      viewBox="10 10 108 80"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="128" height="100" fill="black" />
          <g fill="none" strokeLinecap="butt" strokeLinejoin="round">
            {/* Base weave: P upper arch, U bottom bowl, M right arch */}
            <path
              d="M 17.5 56 V 33 A 15.5 15.5 0 0 1 48.5 33"
              stroke="white"
              strokeWidth="11.8"
            />
            <path
              d="M 48.5 46 V 67 A 15.5 15.5 0 0 0 79.5 67"
              stroke="white"
              strokeWidth="11.8"
            />
            <path
              d="M 79.5 53 V 33 A 15.5 15.5 0 0 1 110.5 33 V 87.75"
              stroke="white"
              strokeWidth="11.8"
            />

            {/* Mid weave: P lower flowing waist */}
            <path
              d="M 17.5 69 C 17.5 56, 25 49, 34.5 49 C 41.5 49, 46 47.5, 50.5 42"
              stroke="black"
              strokeWidth="17.8"
              strokeLinecap="round"
            />
            <path
              d="M 17.5 87.75 V 69 C 17.5 56, 25 49, 34.5 49 C 41.5 49, 46 47.5, 50.5 42"
              stroke="white"
              strokeWidth="11.8"
            />

            {/* Top weave: S centerpiece ribbon */}
            <path
              d="M 55 19 A 15.5 15.5 0 0 0 48.5 33 C 48.5 48, 79.5 51, 79.5 67"
              stroke="black"
              strokeWidth="17.8"
              strokeLinecap="butt"
            />
            <path
              d="M 79.5 33 A 15.5 15.5 0 0 0 48.5 33 C 48.5 48, 79.5 51, 79.5 67"
              stroke="white"
              strokeWidth="11.8"
            />
          </g>
        </mask>
      </defs>
      <rect x="0" y="0" width="128" height="100" fill="currentColor" mask={`url(#${maskId})`} />
    </svg>
  );
}

export function AppLayout() {
  const refresh = useDbRefresh();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bannerOpen, setBannerOpen] = useState(true);
  const [counts, setCounts] = useState(() => ({
    approvals: env.useMocks ? db.approvals.length : 0,
    snapshots: env.useMocks ? db.snapshots.length : 0,
  }));
  const { runtime, toggleRuntime } = useAppSession();
  const { user, isAuthenticated, logout } = useAuth();
  const { show } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const visibleLinks = isAuthenticated ? [...publicLinks, ...workspaceLinks] : publicLinks;

  const initials = (user?.full_name || user?.email || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const handleLogout = () => {
    logout();
    show('Signed out of PromptSafe.');
    navigate('/');
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    const disconnect = liveEventsClient.connect();
    return () => disconnect();
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    void Promise.all([approvalRepository.list(), snapshotRepository.list()])
      .then(([approvals, snapshots]) => {
        if (active) {
          setCounts({ approvals: approvals.length, snapshots: snapshots.length });
        }
      })
      .catch(() => {
        /* keep previous counts if backend is temporarily unreachable */
      });
    return () => {
      active = false;
    };
  }, [refresh, isAuthenticated]);

  const runtimeLabel = runtime === 'docker_postgres' ? 'Docker + PG' : 'SQLite';
  const switchRuntime = () => {
    toggleRuntime();
    show(
      `Switched sandbox target to ${
        runtime === 'docker_postgres' ? 'Local SQLite Fallback' : 'Docker + PostgreSQL'
      }`,
    );
  };

  const isHome = location.pathname === '/';

  return (
    <div className={`min-h-screen text-iceText relative flex flex-col ${isHome ? 'bg-white' : 'page-subtle-bg'}`}>
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/92 backdrop-blur-md border-b border-midnightBorder">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-5 lg:gap-7 min-w-0">
            <NavLink
              to="/"
              className="flex items-center gap-2.5 text-[#111318] shrink-0"
            >
              <PromptSafeLogoMark className="h-7 sm:h-8 w-auto text-[#111318] shrink-0" />
              <span className="font-display text-[19px] sm:text-[21px] tracking-[-0.035em] leading-none">
                <span className="font-bold text-[#111318]">Prompt</span>
                <span className="font-normal text-[#5F6368]">Safe</span>
              </span>
              <span className="hidden sm:inline-flex font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#F1F3F4] border border-[#E8EAED] text-[#4A505C]">
                MCP
              </span>
            </NavLink>

            <nav className="hidden lg:flex items-center gap-0.5" aria-label="Primary Navigation">
              {visibleLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-full text-[13px] whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                      isActive
                        ? 'text-[#111318] font-semibold bg-midnightPanel'
                        : 'text-iceMuted font-medium hover:text-[#111318] hover:bg-midnightPanel/60'
                    }`
                  }
                >
                  <span>{link.label}</span>
                  {link.to === '/approvals' && counts.approvals > 0 && (
                    <span className="px-1.5 rounded-full bg-[#111318] text-white font-mono text-[10px] font-semibold leading-4">
                      {counts.approvals}
                    </span>
                  )}
                  {link.to === '/backups' && counts.snapshots > 0 && (
                    <span className="font-mono text-[11px] text-iceMuted">{counts.snapshots}</span>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={switchRuntime}
                  title="Switch between Docker + PostgreSQL and Local SQLite Fallback"
                  className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F1F3F4] hover:bg-[#E8EAED] text-[12.5px] font-medium text-iceText transition-colors whitespace-nowrap"
                >
                  <span className="relative flex w-1.5 h-1.5">
                    <span className="ping-dot relative inline-flex rounded-full h-1.5 w-1.5 bg-iceCyan" />
                  </span>
                  <span>{runtimeLabel}</span>
                </button>

                <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-midnightBorder">
                  <span
                    title={user?.email}
                    className="w-8 h-8 rounded-full bg-[#111318] text-white text-xs font-semibold flex items-center justify-center"
                  >
                    {initials}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-3 py-1.5 rounded-full text-xs font-medium text-iceMuted hover:text-[#111318] hover:bg-midnightPanel transition-colors whitespace-nowrap"
                  >
                    Sign out
                  </button>
                </div>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="btn-outline px-4 py-2 text-[13px] whitespace-nowrap"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/signup')}
                  className="btn-solid px-4 py-2 text-[13px] whitespace-nowrap"
                >
                  Create Account
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-full bg-[#F1F3F4] text-iceText"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {mobileOpen ? (
                  <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
                ) : (
                  <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Slim Announcement Bar */}
        {bannerOpen && (
          <div className="border-t border-midnightBorder bg-[#F8F9FA] px-4 py-2">
            <div className="max-w-7xl mx-auto flex items-center justify-center gap-2.5 text-xs text-iceText relative pr-7">
              <span className="px-2 py-0.5 rounded-full bg-[#111318] text-white font-semibold text-[10px] tracking-wide shrink-0">
                MCP
              </span>
              <span className="text-iceMuted sm:text-iceText truncate">
                Pre-execution safety layer for Antigravity, Cursor, and Claude Code with offline ML risk scoring
              </span>
              <button
                type="button"
                onClick={() => navigate(isAuthenticated ? '/approvals' : '/how-it-works')}
                className="hidden sm:inline-flex items-center gap-1 font-semibold text-[#111318] hover:text-iceCyan transition-colors shrink-0"
              >
                <span>{isAuthenticated ? 'Review queue' : 'How it works'} &rarr;</span>
              </button>
              <button
                type="button"
                onClick={() => setBannerOpen(false)}
                aria-label="Dismiss announcement"
                className="absolute right-0 p-1 text-iceMuted hover:text-iceText"
              >
                &times;
              </button>
            </div>
          </div>
        )}

        {/* Responsive Mobile / Tablet Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-midnightBorder bg-white px-4 py-3 space-y-1.5 shadow-lg">
            {visibleLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium ${
                    isActive
                      ? 'bg-midnightPanel text-[#111318] font-semibold'
                      : 'text-iceMuted hover:bg-midnightPanel/60'
                  }`
                }
              >
                <span>{link.label}</span>
                {link.to === '/approvals' && counts.approvals > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#111318] text-white font-mono text-[10px]">
                    {counts.approvals}
                  </span>
                )}
              </NavLink>
            ))}

            <div className="pt-2 border-t border-midnightBorder space-y-1.5">
              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      switchRuntime();
                      setMobileOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium text-[#111318] bg-[#F1F3F4]"
                  >
                    Sandbox: {runtimeLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleLogout();
                      setMobileOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    Sign out ({user?.email})
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/login');
                      setMobileOpen(false);
                    }}
                    className="btn-outline py-2.5 text-sm"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/signup');
                      setMobileOpen(false);
                    }}
                    className="btn-solid py-2.5 text-sm"
                  >
                    Create Account
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 relative z-10 w-full">
        {isHome ? (
          <Outlet />
        ) : (
          <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 sm:py-12">
            <Outlet />
          </div>
        )}
      </main>

      <footer className="relative z-10 border-t border-midnightBorder bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-iceMuted text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <PromptSafeLogoMark className="h-5 w-auto shrink-0 text-[#111318]" />
            <span>
              Developed by <strong className="font-medium text-[#111318]">Ayesha Sohail</strong>,{' '}
              <strong className="font-medium text-[#111318]">Minahil Ayaz</strong> &amp;{' '}
              <strong className="font-medium text-[#111318]">Warisha Mateen</strong>
            </span>
          </div>
          <span>Supervised by Dr. Aqsa Aslam &middot; PromptSafe FYP</span>
        </div>
      </footer>

      <ToastStack />
    </div>
  );
}
