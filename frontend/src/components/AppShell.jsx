import React, { useState } from 'react'
import { NavLink, useLocation, Link } from 'react-router-dom'
import {
  LayoutDashboard,
  Upload,
  Zap,
  Droplets,
  Cpu,
  FileSearch,
  ClipboardCheck,
  ShieldCheck,
  BarChart2,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Sun,
  Moon,
  UserCheck,
  RotateCcw,
} from 'lucide-react'
import clsx from 'clsx'
import { useSession } from '../context/SessionContext.jsx'

const ROUTE_META = {
  '/overview': { title: 'Resource Intelligence Overview', crumb: 'Overview' },
  '/': { title: 'Data Ingestion', crumb: 'Data Ingestion' },
  '/energy': { title: 'Energy Intelligence', crumb: 'Energy Intelligence' },
  '/water': { title: 'Water Intelligence', crumb: 'Water Intelligence' },
  '/analysis': { title: 'AI Investigation', crumb: 'AI Investigation' },
  '/evidence': { title: 'Evidence Explorer', crumb: 'Evidence Explorer' },
  '/review': { title: 'Manager Review & Recommendations', crumb: 'Manager Review' },
  '/verify': { title: 'Post-Fix Verification', crumb: 'Verification' },
  '/reports': { title: 'Usage Telemetry & Thresholds', crumb: 'Reports & Settings' },
}

export default function AppShell({ children }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const { uploadId, track, anomalies, actions, managerName, theme, toggleTheme, resetSession } = useSession()

  const pendingCount = actions.filter(a => a.status === 'pending').length
  const meta = ROUTE_META[location.pathname] || { title: 'ResourceLens', crumb: 'Workspace' }

  const navItems = [
    { to: '/overview', label: 'Overview', icon: LayoutDashboard },
    { to: '/', label: 'Data Ingestion', icon: Upload, end: true },
    { to: '/energy', label: 'Energy Intelligence', icon: Zap, accent: 'text-[#F59E0B]' },
    { to: '/water', label: 'Water Intelligence', icon: Droplets, accent: 'text-[#2DD4BF]' },
    {
      to: '/analysis',
      label: 'AI Investigation',
      icon: Cpu,
      badge: anomalies.length > 0 ? anomalies.length : null,
    },
    { to: '/evidence', label: 'Evidence Explorer', icon: FileSearch },
    {
      to: '/review',
      label: 'Manager Review',
      icon: ClipboardCheck,
      badge: pendingCount > 0 ? pendingCount : null,
      badgeTone: 'bg-[#F59E0B]/20 text-[#FBBF24]',
    },
    { to: '/verify', label: 'Verification', icon: ShieldCheck },
    { to: '/reports', label: 'Usage & Settings', icon: BarChart2 },
  ]

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full bg-[var(--rl-surface)] border-r border-[var(--rl-border)]">
      {/* Brand header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--rl-border)] flex-shrink-0">
        <Link to="/overview" className="flex items-center gap-2.5 min-w-0" onClick={() => setMobileOpen(false)}>
          <div className="w-8 h-8 rounded-lg bg-[#38BDF8]/15 border border-[#38BDF8]/40 flex items-center justify-center text-[#38BDF8] flex-shrink-0">
            <Cpu className="w-4 h-4" aria-hidden="true" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-tight text-[var(--rl-text)] truncate">ResourceLens</span>
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#38BDF8]/15 text-[#38BDF8]">
                  PS-22
                </span>
              </div>
              <p className="text-[11px] text-[var(--rl-muted)] truncate">Industrial Intelligence</p>
            </div>
          )}
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-[var(--rl-muted)] hover:text-[var(--rl-text)]"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed(c => !c)}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-[var(--rl-muted)] hover:text-[var(--rl-text)] hover:bg-[var(--rl-elevated)]"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto p-2.5 space-y-1">
        {navItems.map(({ to, label, icon: Icon, end, accent, badge, badgeTone }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMobileOpen(false)}
            title={collapsed && !isMobile ? label : undefined}
            className={({ isActive }) =>
              clsx(
                'group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150',
                isActive
                  ? 'bg-[var(--rl-elevated)] text-[var(--rl-text)] border border-[#38BDF8]/35'
                  : 'text-[var(--rl-muted)] hover:text-[var(--rl-text)] hover:bg-[var(--rl-elevated)]/60 border border-transparent'
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={clsx(
                    'w-4 h-4 flex-shrink-0',
                    isActive ? accent || 'text-[#38BDF8]' : 'text-[var(--rl-muted)] group-hover:text-[var(--rl-text)]'
                  )}
                  aria-hidden="true"
                />
                {(!collapsed || isMobile) && (
                  <span className="flex-1 truncate">{label}</span>
                )}
                {(!collapsed || isMobile) && badge != null && (
                  <span
                    className={clsx(
                      'text-[11px] font-mono px-1.5 py-0.5 rounded',
                      badgeTone || 'bg-[#38BDF8]/15 text-[#38BDF8]'
                    )}
                  >
                    {badge}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Session status footer */}
      <div className="p-3 border-t border-[var(--rl-border)] space-y-2 text-xs">
        {(!collapsed || isMobile) ? (
          <>
            <div className="flex items-center justify-between text-[var(--rl-muted)]">
              <span>Active Session</span>
              <span className="font-mono text-[var(--rl-text)]">
                {uploadId ? `${uploadId.slice(0, 8)}…` : 'None'}
              </span>
            </div>
            {uploadId && (
              <button
                type="button"
                onClick={resetSession}
                className="w-full rl-btn-secondary py-1.5 text-xs justify-center"
              >
                <RotateCcw className="w-3.5 h-3.5" /> New Investigation
              </button>
            )}
          </>
        ) : (
          uploadId && (
            <button
              type="button"
              onClick={resetSession}
              title="New Investigation"
              aria-label="New Investigation"
              className="w-full p-2 rounded-lg text-[var(--rl-muted)] hover:text-[var(--rl-text)] hover:bg-[var(--rl-elevated)] flex justify-center"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )
        )}
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[var(--rl-bg)] text-[var(--rl-text)]">
      {/* Desktop Sidebar */}
      <aside
        className={clsx(
          'hidden lg:block flex-shrink-0 sticky top-0 h-screen transition-[width] duration-200',
          collapsed ? 'w-[68px]' : 'w-[248px]'
        )}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 max-w-[80vw] h-full z-10">
            <SidebarContent isMobile />
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 sticky top-0 z-30 bg-[var(--rl-surface)]/95 backdrop-blur-sm border-b border-[var(--rl-border)] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[var(--rl-muted)] hover:text-[var(--rl-text)] hover:bg-[var(--rl-elevated)]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-[var(--rl-muted)]">
                <span>ResourceLens</span>
                <span>/</span>
                <span className="text-[var(--rl-text)] font-medium truncate">{meta.crumb}</span>
              </div>
              <h1 className="text-sm sm:text-base font-semibold text-[var(--rl-text)] truncate">{meta.title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            {uploadId && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-[var(--rl-elevated)] border border-[var(--rl-border)] text-[var(--rl-muted)]">
                Track: <strong className="text-[var(--rl-text)] uppercase">{track}</strong>
              </span>
            )}

            <div
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs bg-[var(--rl-elevated)] border border-[var(--rl-border)] text-[var(--rl-muted)]"
              title="Typed session operator name (unauthenticated)"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
              <span className="truncate max-w-[160px]">
                {managerName?.trim() ? `${managerName.trim()} (unverified)` : 'Operator: Not set'}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-[var(--rl-elevated)] border border-[var(--rl-border)] text-[var(--rl-muted)] hover:text-[var(--rl-text)] transition-colors"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
