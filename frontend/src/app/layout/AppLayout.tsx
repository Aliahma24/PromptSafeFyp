import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAppSession } from '../session/AppSessionProvider';
import { useToast } from '@/shared/hooks/useToast';
import { db } from '@/mocks/mockDatabase';
import { ToastStack } from '@/shared/components/ToastStack';
import { useDbRefresh } from '@/shared/components/useDbRefresh';

const links = [
  { to: '/', label: 'Home & Prompt', icon: 'home' },
  { to: '/approvals', label: 'Approvals', icon: 'approvals' },
  { to: '/backups', label: 'Backups & Restore', icon: 'backups' },
  { to: '/activity', label: 'Activity Log', icon: 'activity' },
];
const pageTitles: Record<string, string> = {
  '/': 'Home & Prompt',
  '/approvals': 'Approvals',
  '/backups': 'Backups & Restore',
  '/activity': 'Activity Log',
};

function NavIcon({ name, active }: { name: string; active: boolean }) {
  const common = { className: `w-3.5 h-3.5 shrink-0 ${active ? 'text-iceCyan' : ''}`, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8 };
  if (name === 'home') return <svg {...common}><path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5z" strokeLinejoin="round" /></svg>;
  if (name === 'approvals') return <svg {...common}><path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round"/><rect x="3" y="4" width="18" height="16" rx="3" /></svg>;
  if (name === 'backups') return <svg {...common}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" strokeLinecap="round" strokeLinejoin="round"/><path d="M3 3v5h5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
  return <svg {...common}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>;
}

function SidebarBrandHeader({ collapsed, onCollapse, onClose }: { collapsed: boolean; onCollapse: () => void; onClose: () => void }) {
  return <div className="flex items-center justify-between gap-2">
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="w-8 h-8 rounded-lg bg-midnightCard border border-midnightBorderBright flex items-center justify-center shrink-0 text-iceCyan">
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2L4 6v6c0 5.25 3.4 10.15 8 11.5 4.6-1.35 8-6.25 8-11.5V6l-8-4z"/><circle cx="12" cy="11.5" r="2.5"/></svg>
      </div>
      {!collapsed && <div className="min-w-0"><div className="text-sm font-semibold tracking-tight text-iceText leading-none">PromptSafe</div><div className="flex items-center gap-1.5 mt-1.5"><span className="relative flex w-1.5 h-1.5"><span className="ping-dot relative inline-flex rounded-full h-1.5 w-1.5 bg-iceCyan"/></span><span className="text-[11px] text-iceMuted font-medium">MCP Active</span></div></div>}
    </div>
    <button type="button" onClick={onCollapse} title="Collapse sidebar" aria-label="Collapse sidebar" className="hidden lg:flex p-1.5 rounded-lg text-iceMuted hover:text-iceText hover:bg-midnightCard border border-transparent hover:border-midnightBorder transition-colors cursor-pointer shrink-0"><svg className={`w-4 h-4 transition-transform duration-200 ${collapsed ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
    <button type="button" onClick={onClose} aria-label="Close sidebar" className="lg:hidden p-1.5 rounded-lg text-iceMuted hover:text-iceText"><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" strokeLinecap="round"/></svg></button>
  </div>;
}

function SidebarNavItem({ to, label, icon, collapsed, closeMobile }: { to: string; label: string; icon: string; collapsed: boolean; closeMobile: () => void }) {
  const location = useLocation();
  return <NavLink to={to} title={label} onClick={closeMobile} className={({ isActive }) => `w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium border transition-all ${isActive ? 'bg-midnightElevated border-midnightBorderBright text-iceText' : 'text-iceMuted hover:text-iceText hover:bg-midnightCard border-transparent'}`}>
    {({ isActive }) => <><span className="flex items-center gap-2.5 min-w-0"><NavIcon name={icon} active={isActive}/>{!collapsed && <span className="truncate">{label}</span>}</span>{!collapsed && to === '/approvals' && db.approvals.length > 0 && <span className="px-2 py-0.5 rounded-full bg-iceCyan text-midnightBg font-mono text-[10px] font-semibold">{db.approvals.length}</span>}{!collapsed && to === '/backups' && <span className="font-mono text-[10px] text-iceMuted">{db.snapshots.length}</span>}{collapsed && location.pathname === to && <span className="sr-only">Current page</span>}</>}
  </NavLink>;
}

export function AppLayout() {
  useDbRefresh();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { agent, runtime, toggleRuntime } = useAppSession();
  const { show } = useToast();
  const location = useLocation();
  const runtimeLabel = runtime === 'docker_postgres' ? 'Docker + PostgreSQL' : 'Local SQLite Fallback';
  const switchRuntime = () => {
    toggleRuntime();
    show(`Switched sandbox target to ${runtime === 'docker_postgres' ? 'Local SQLite Fallback' : 'Docker + PostgreSQL'}`);
  };

  return <div className="min-h-screen flex">
    <div onClick={() => setMobileOpen(false)} className={`fixed inset-0 bg-midnightBg/80 z-40 lg:hidden ${mobileOpen ? '' : 'hidden'}`} />
    <aside className={`fixed lg:sticky top-0 left-0 z-50 h-screen ${collapsed ? 'w-[72px]' : 'w-[236px]'} shrink-0 bg-midnightPanel border-r border-midnightBorder flex flex-col justify-between transition-all duration-300 ease-out ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
      <div className="p-4 space-y-7"><SidebarBrandHeader collapsed={collapsed} onCollapse={() => setCollapsed(v => !v)} onClose={() => setMobileOpen(false)}/>
        <nav className="space-y-1.5" aria-label="Workspace Navigation">{!collapsed && <div className="px-2.5 pb-1 text-[10px] font-mono uppercase tracking-widest text-iceMuted">Workspace</div>}{links.map(link => <SidebarNavItem key={link.to} {...link} collapsed={collapsed} closeMobile={() => setMobileOpen(false)}/>)}</nav>
      </div>
      <div className="p-3.5 border-t border-midnightBorder space-y-2"><div className="sidebar-label px-1 text-[10px] font-mono uppercase tracking-wider text-iceMuted">{collapsed ? 'Sandbox' : 'Sandbox & DB Target'}</div><button type="button" onClick={switchRuntime} title="Switch between Docker + PostgreSQL and Local SQLite Fallback" className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-midnightCard border border-midnightBorder hover:border-midnightBorderBright text-xs text-iceText transition-colors cursor-pointer"><span className="flex items-center gap-2 min-w-0"><span className="w-1.5 h-1.5 rounded-full bg-iceCyan shrink-0"/>{!collapsed && <span className="truncate font-medium">{runtimeLabel}</span>}</span>{!collapsed && <svg className="w-3.5 h-3.5 text-iceMuted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" strokeLinecap="round" strokeLinejoin="round"/></svg>}</button></div>
    </aside>
    <div className="flex-1 flex flex-col min-w-0"><header className="sticky top-0 z-30 h-14 px-5 sm:px-8 bg-midnightBg border-b border-midnightBorder flex items-center justify-between"><div className="flex items-center gap-3"><button type="button" onClick={() => setMobileOpen(true)} aria-label="Open menu" className="lg:hidden p-2 rounded-lg bg-midnightCard border border-midnightBorder text-iceText"><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round"/></svg></button><h1 className="text-xs sm:text-sm font-medium text-iceText">{pageTitles[location.pathname] ?? 'Home & Prompt'}</h1></div><div className="flex items-center gap-2.5 text-xs"><span className="hidden md:inline-block px-2.5 py-1 rounded-md bg-midnightPanel border border-midnightBorder font-mono text-[11px] text-iceMuted">{runtimeLabel}</span><span className="text-iceMuted hidden sm:inline">Agent:</span><span className="px-2.5 py-1 rounded-md bg-midnightCard border border-midnightBorder text-iceCyanBright font-medium">{agent}</span></div></header><main className="flex-1 max-w-5xl w-full mx-auto px-5 sm:px-8 py-8"><Outlet/></main><ToastStack/></div>
  </div>;
}
