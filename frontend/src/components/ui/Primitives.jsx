import React, { useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  HelpCircle,
  Clock,
  XCircle,
  Edit3,
  ArrowRight,
  X,
} from 'lucide-react'

const STATUS_MAP = {
  supported: {
    label: 'Verified Evidence',
    cls: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/35',
    Icon: CheckCircle2,
  },
  partially_supported: {
    label: 'Partial Evidence',
    cls: 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/35',
    Icon: AlertTriangle,
  },
  conflicting: {
    label: 'Conflicting',
    cls: 'bg-[#F87171]/15 text-[#F87171] border-[#F87171]/35',
    Icon: AlertOctagon,
  },
  unknown: {
    label: 'Cause Unknown',
    cls: 'bg-[#94A3B8]/15 text-[#94A3B8] border-[#94A3B8]/35',
    Icon: HelpCircle,
  },
  pending: {
    label: 'Pending Review',
    cls: 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/35',
    Icon: Clock,
  },
  approved: {
    label: 'Approved',
    cls: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/35',
    Icon: CheckCircle2,
  },
  edited: {
    label: 'Edited & Approved',
    cls: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/35',
    Icon: Edit3,
  },
  rejected: {
    label: 'Rejected',
    cls: 'bg-[#F87171]/15 text-[#F87171] border-[#F87171]/35',
    Icon: XCircle,
  },
  improved: {
    label: 'Verified Improved',
    cls: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/35',
    Icon: CheckCircle2,
  },
  worsened: {
    label: 'Worsened',
    cls: 'bg-[#F87171]/15 text-[#F87171] border-[#F87171]/35',
    Icon: AlertOctagon,
  },
  no_change: {
    label: 'No Significant Change',
    cls: 'bg-[#94A3B8]/15 text-[#94A3B8] border-[#94A3B8]/35',
    Icon: HelpCircle,
  },
}

export function StatusBadge({ status, labelOverride }) {
  const meta = STATUS_MAP[status] || STATUS_MAP.unknown
  const Icon = meta.Icon
  return (
    <span className={`rl-badge ${meta.cls}`}>
      <Icon className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
      <span>{labelOverride || meta.label}</span>
    </span>
  )
}

export function getEnergySeverity(deviationPct, isConflict = false) {
  if (isConflict) return 'critical'
  if (deviationPct >= 50) return 'critical'
  if (deviationPct >= 30) return 'high'
  if (deviationPct >= 20) return 'medium'
  return 'low'
}

const SEVERITY_MAP = {
  critical: { label: 'Critical', cls: 'bg-[#F87171]/15 text-[#F87171] border-[#F87171]/40', Icon: AlertOctagon },
  high: { label: 'High', cls: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/40', Icon: AlertTriangle },
  medium: { label: 'Medium', cls: 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/35', Icon: AlertTriangle },
  low: { label: 'Low', cls: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/35', Icon: HelpCircle },
}

export function SeverityBadge({ level }) {
  const meta = SEVERITY_MAP[level] || SEVERITY_MAP.medium
  const Icon = meta.Icon
  return (
    <span className={`rl-badge ${meta.cls}`}>
      <Icon className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  )
}

const ACCENT_BORDER = {
  cyan: 'border-t-2 border-t-[#38BDF8]',
  amber: 'border-t-2 border-t-[#F59E0B]',
  teal: 'border-t-2 border-t-[#2DD4BF]',
  success: 'border-t-2 border-t-[#22C55E]',
  critical: 'border-t-2 border-t-[#F87171]',
  neutral: '',
}

export function KpiCard({ label, value, unit, subtext, icon: Icon, accent = 'cyan', loading = false }) {
  if (loading) {
    return (
      <div className="rl-card animate-pulse space-y-3">
        <div className="h-3 w-24 bg-[var(--rl-elevated)] rounded" />
        <div className="h-7 w-32 bg-[var(--rl-elevated)] rounded" />
        <div className="h-3 w-28 bg-[var(--rl-elevated)] rounded" />
      </div>
    )
  }

  const iconColor =
    accent === 'amber'
      ? 'text-[#F59E0B]'
      : accent === 'teal'
        ? 'text-[#2DD4BF]'
        : accent === 'success'
          ? 'text-[#22C55E]'
          : accent === 'critical'
            ? 'text-[#F87171]'
            : 'text-[#38BDF8]'

  return (
    <div className={`rl-card ${ACCENT_BORDER[accent] || ''}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-[var(--rl-muted)]">{label}</span>
        {Icon && <Icon className={`w-4 h-4 ${iconColor}`} aria-hidden="true" />}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-2xl font-bold tracking-tight text-[var(--rl-text)] font-mono">{value}</span>
        {unit && <span className="text-xs font-medium text-[var(--rl-muted)]">{unit}</span>}
      </div>
      {subtext && <p className="mt-1.5 text-xs text-[var(--rl-muted)]">{subtext}</p>}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, actionLabel, actionTo, onAction }) {
  return (
    <div className="rl-card text-center py-12 px-6">
      {Icon && (
        <div className="w-11 h-11 rounded-xl bg-[var(--rl-elevated)] border border-[var(--rl-border)] flex items-center justify-center mx-auto mb-3 text-[#38BDF8]">
          <Icon className="w-5 h-5" aria-hidden="true" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[var(--rl-text)]">{title}</h3>
      <p className="text-sm text-[var(--rl-muted)] mt-1 max-w-md mx-auto">{description}</p>
      {actionLabel && actionTo && (
        <div className="mt-5">
          <Link to={actionTo} className="rl-btn-primary">
            {actionLabel} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
      {actionLabel && onAction && (
        <div className="mt-5">
          <button type="button" onClick={onAction} className="rl-btn-primary">
            {actionLabel} <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  )
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Confirm', tone = 'primary', busy = false, onConfirm, onCancel, children }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, busy, onCancel])

  if (!open) return null

  const confirmCls =
    tone === 'danger'
      ? 'rl-btn-danger px-4 py-2 text-sm'
      : tone === 'success'
        ? 'rl-btn-success px-4 py-2 text-sm'
        : 'rl-btn-primary'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rl-modal-title"
    >
      <div className="rl-card-elevated max-w-lg w-full shadow-panel space-y-4">
        <div className="flex items-start justify-between gap-3">
          <h2 id="rl-modal-title" className="text-base font-semibold text-[var(--rl-text)]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="text-[var(--rl-muted)] hover:text-[var(--rl-text)]"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {message && <p className="text-sm text-[var(--rl-muted)] leading-relaxed">{message}</p>}
        {children}
        <div className="flex justify-end gap-2.5 pt-2 border-t border-[var(--rl-border)]">
          <button type="button" className="rl-btn-secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="button" className={confirmCls} onClick={onConfirm} disabled={busy}>
            {busy ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
