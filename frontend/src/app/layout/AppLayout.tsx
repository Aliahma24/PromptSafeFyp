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
import { ParticleFieldCanvas } from '@/shared/components/ParticleFieldCanvas';
import { useDbRefresh } from '@/shared/components/useDbRefresh';

const links = [
  { to: '/', label: 'Overview' },
  { to: '/approvals', label: 'Approvals' },
  { to: '/backups', label: 'Backups & Restore' },
  { to: '/activity', label: 'Activity Log' },
];

export function PromptSafeLogoMark({ className = 'w-6 h-6' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const clipId = `ps-star-clip-${uid}`;
  const gRed = `ps-red-${uid}`;
  const gYellow = `ps-yellow-${uid}`;
  const gGreen = `ps-green-${uid}`;
  const gBlue = `ps-blue-${uid}`;

  const starPath =
    'M14.3 4.4C15.1 2.2 16.9 2.2 17.7 4.4C19.2 8.7 20.1 11.9 21.6 13.4C23.1 14.9 25.3 15.1 27.6 14.3C29.8 15.1 29.8 16.9 27.6 17.7C23.3 19.2 20.1 20.1 18.6 21.6C17.1 23.1 16.9 25.3 17.7 27.6C16.9 29.8 15.1 29.8 14.3 27.6C12.8 23.3 11.9 20.1 10.4 18.6C8.9 17.1 6.7 16.9 4.4 17.7C2.2 16.9 2.2 15.1 4.4 14.3C8.7 12.8 11.9 11.9 13.4 10.4C14.9 8.9 15.1 6.7 14.3 4.4Z';

  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <path d={starPath} />
        </clipPath>
        <radialGradient id={gRed} cx="21" cy="7" r="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FA4D3D" stopOpacity="1" />
          <stop offset="58%" stopColor="#F96332" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#FA4D3D" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={gYellow} cx="13" cy="5" r="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FACC15" stopOpacity="0.98" />
          <stop offset="55%" stopColor="#FBBC05" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FBBC05" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={gGreen} cx="6" cy="16" r="13.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34A853" stopOpacity="0.98" />
          <stop offset="55%" stopColor="#4ADE80" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#34A853" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={gBlue} cx="19" cy="24" r="17" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" stopOpacity="1" />
          <stop offset="65%" stopColor="#4285F4" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#60A5FA" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="32" height="32" fill="#3B82F6" />
        <rect x="0" y="0" width="32" height="32" fill={`url(#${gGreen})`} />
        <rect x="0" y="0" width="32" height="32" fill={`url(#${gRed})`} />
        <rect x="0" y="0" width="32" height="32" fill={`url(#${gYellow})`} />
        <rect x="0" y="0" width="32" height="32" fill={`url(#${gBlue})`} />
      </g>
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

  const runtimeLabel =
    runtime === 'docker_postgres' ? 'Docker + PostgreSQL' : 'Local SQLite';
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
    <div className="min-h-screen bg-white text-iceText relative flex flex-col">
      {!isHome && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          <ParticleFieldCanvas mode="ambient" className="w-full h-full" />
        </div>
      )}

      {/* Top Navigation Bar (Antigravity Style) */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-midnightBorder">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <NavLink
              to="/"
              className="flex items-center gap-2.5 text-[16px] font-semibold tracking-[-0.02em] text-iceText"
            >
              <PromptSafeLogoMark className="w-6 h-6" />
              <span>PromptSafe</span>
            </NavLink>

            {isAuthenticated && (
              <nav className="hidden md:flex items-center gap-1" aria-label="Workspace Navigation">
                {links.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.to === '/'}
                    className={({ isActive }) =>
                      `px-3.5 py-2 rounded-full text-[13.5px] transition-colors flex items-center gap-1.5 ${
                        isActive
                          ? 'text-iceText font-semibold bg-midnightPanel'
                          : 'text-iceMuted font-medium hover:text-iceText hover:bg-midnightPanel/60'
                      }`
                    }
                  >
                    <span>{link.label}</span>
                    {link.to === '/approvals' && counts.approvals > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-[#111318] text-white font-mono text-[10px] font-semibold leading-4">
                        {counts.approvals}
                      </span>
                    )}
                    {link.to === '/backups' && counts.snapshots > 0 && (
                      <span className="font-mono text-[11px] text-iceMuted">
                        {counts.snapshots}
                      </span>
                    )}
                  </NavLink>
                ))}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={switchRuntime}
                  title="Switch between Docker + PostgreSQL and Local SQLite Fallback"
                  className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F1F3F4] hover:bg-[#E8EAED] text-[13px] font-medium text-iceText transition-colors"
                >
                  <span className="relative flex w-1.5 h-1.5">
                    <span className="ping-dot relative inline-flex rounded-full h-1.5 w-1.5 bg-iceCyan" />
                  </span>
                  <span>{runtimeLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/approvals')}
                  className="hidden lg:inline-flex btn-solid px-4 py-2 text-[13px] items-center gap-2"
                >
                  <span>{env.useMocks ? 'MCP Demo' : 'MCP Live'}</span>
                  {counts.approvals > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-white font-mono text-[10px]">
                      {counts.approvals}
                    </span>
                  )}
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
                    className="px-3 py-1.5 rounded-full text-xs font-medium text-iceMuted hover:text-[#111318] hover:bg-midnightPanel transition-colors"
                  >
                    Sign out
                  </button>
                </div>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-2.5">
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
              className="md:hidden p-2 rounded-full bg-[#F1F3F4] text-iceText"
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

        {/* Slim Announcement Bar (Antigravity Style) */}
        {bannerOpen && (
          <div className="border-t border-midnightBorder bg-[#F8F9FA] px-4 py-2">
            <div className="max-w-7xl mx-auto flex items-center justify-center gap-2.5 text-xs text-iceText relative pr-7">
              <span className="px-2 py-0.5 rounded-full bg-[#111318] text-white font-semibold text-[10px] tracking-wide">
                MCP
              </span>
              <span className="text-iceMuted sm:text-iceText truncate">
                Pre-execution safety layer for Antigravity, Cursor, and Claude Code with offline ML risk scoring
              </span>
              <button
                type="button"
                onClick={() => navigate('/approvals')}
                className="hidden sm:inline-flex items-center gap-1 font-semibold text-iceText hover:text-iceCyan transition-colors shrink-0"
              >
                <span>Review queue &rarr;</span>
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

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-midnightBorder bg-white px-4 py-3 space-y-1.5">
            {isAuthenticated ? (
              <>
                {links.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `block px-4 py-2.5 rounded-xl text-sm font-medium ${
                        isActive
                          ? 'bg-midnightPanel text-iceText font-semibold'
                          : 'text-iceMuted hover:bg-midnightPanel/60'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    switchRuntime();
                    setMobileOpen(false);
                  }}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium text-iceText bg-[#F1F3F4]"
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
              <>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/login');
                    setMobileOpen(false);
                  }}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium text-iceText hover:bg-midnightPanel"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/signup');
                    setMobileOpen(false);
                  }}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#111318] text-white"
                >
                  Create Account
                </button>
              </>
            )}
          </div>
        )}
      </header>

      <main className="flex-1 relative z-10 w-full">
        {isHome ? (
          <Outlet />
        ) : (
          <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10">
            <Outlet />
          </div>
        )}
      </main>

      <footer className="relative z-10 border-t border-midnightBorder bg-white/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-iceMuted">
          <div className="flex items-center gap-2">
            <PromptSafeLogoMark className="w-4 h-4" />
            <span>
              Developed by <strong className="font-medium text-iceText">Ayesha Sohail</strong>,{' '}
              <strong className="font-medium text-iceText">Minahil Ayaz</strong> &amp;{' '}
              <strong className="font-medium text-iceText">Warisha Mateen</strong>
            </span>
          </div>
          <span>Supervised by Dr. Aqsa Aslam &middot; PromptSafe FYP</span>
        </div>
      </footer>

      <ToastStack />
    </div>
  );
}
