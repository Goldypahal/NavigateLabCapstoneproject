import React, { useState } from 'react'
import { Zap, Droplets, Info, ChevronDown, ChevronUp, FileText, Mic, Image as ImageIcon, ShieldAlert } from 'lucide-react'
import { StatusBadge, SeverityBadge, getEnergySeverity } from './ui/Primitives.jsx'

function EvidenceTypeIcon({ type }) {
  if (type === 'audio') return <Mic className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
  if (type === 'image') return <ImageIcon className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
  return <FileText className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
}

export default function AnomalyCard({ anomaly, defaultExpanded = false }) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const isEnergy = anomaly.track === 'energy'
  const unit = isEnergy ? 'kWh' : 'kL'
  const isConflict = anomaly.anomaly_id?.includes('CONFLICT')
  const severity = getEnergySeverity(anomaly.deviation_pct || 0, isConflict)

  const leftBorder = isConflict
    ? 'border-l-4 border-l-[#F87171]'
    : isEnergy
      ? 'border-l-4 border-l-[#F59E0B]'
      : 'border-l-4 border-l-[#2DD4BF]'

  return (
    <article className={`rl-card ${leftBorder} space-y-4`}>
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {isEnergy ? (
              <Zap className="w-4 h-4 text-[#F59E0B] flex-shrink-0" aria-hidden="true" />
            ) : (
              <Droplets className="w-4 h-4 text-[#2DD4BF] flex-shrink-0" aria-hidden="true" />
            )}
            <span className="font-mono text-sm font-semibold text-[var(--rl-text)]">
              {anomaly.anomaly_id}
            </span>
            <SeverityBadge level={severity} />
            <StatusBadge status={anomaly.cause_status || 'unknown'} />
          </div>
          <p className="text-xs text-[var(--rl-muted)]">
            Date: <span className="text-[var(--rl-text)] font-medium">{anomaly.timestamp?.split('T')[0] || '—'}</span>
            {' · '}
            Shift: <span className="text-[var(--rl-text)] font-medium capitalize">{anomaly.shift || 'daily balance'}</span>
            {' · '}
            {anomaly.action_count} recommended action{anomaly.action_count === 1 ? '' : 's'}
          </p>
        </div>

        <div className="text-right">
          {isConflict ? (
            <div className="text-sm font-semibold text-[#F87171]">Metering Conflict</div>
          ) : (
            <>
              <div className={`text-lg font-bold font-mono ${isEnergy ? 'text-[#F59E0B]' : 'text-[#2DD4BF]'}`}>
                +{Number(anomaly.deviation_pct || 0).toFixed(1)}%
              </div>
              <div className="text-[11px] text-[var(--rl-muted)]">vs. code baseline</div>
            </>
          )}
        </div>
      </div>

      {/* Deterministic metrics strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[var(--rl-border)]">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-[var(--rl-muted)]">Measured</div>
          <div className="text-sm font-semibold font-mono text-[var(--rl-text)] mt-0.5">
            {Number(anomaly.actual_value || 0).toFixed(1)} {unit}
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-wider text-[var(--rl-muted)]">Baseline</div>
          <div className="text-sm font-semibold font-mono text-[var(--rl-text)] mt-0.5">
            {Number(anomaly.baseline_value || 0).toFixed(1)} {unit}
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-wider text-[var(--rl-muted)]">Excess Loss</div>
          <div className="text-sm font-semibold font-mono text-[#F87171] mt-0.5">
            {Number(anomaly.excess_value || 0).toFixed(1)} {unit}
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-wider text-[var(--rl-muted)]">Est. Financial Impact</div>
          <div className="text-sm font-semibold font-mono text-[var(--rl-text)] mt-0.5">
            {anomaly.estimated_cost != null ? `₹${Number(anomaly.estimated_cost).toFixed(2)}` : '—'}
          </div>
        </div>
      </div>

      {/* AI Explanation & Traceability Toggle */}
      {anomaly.likely_cause && (
        <div className="pt-2 border-t border-[var(--rl-border)]">
          <button
            type="button"
            onClick={() => setExpanded(e => !e)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38BDF8] hover:underline"
          >
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {expanded ? 'Hide investigation & cited evidence' : 'Inspect investigation & cited evidence'}
          </button>

          {expanded && (
            <div className="mt-3 space-y-3 bg-[var(--rl-surface)] border border-[var(--rl-border)] rounded-lg p-3.5 text-xs">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[var(--rl-muted)] mb-1">Likely Cause (AI-Linked)</div>
                <p className="text-sm text-[var(--rl-text)] font-medium">{anomaly.likely_cause}</p>
              </div>

              <div>
                <div className="text-[11px] uppercase tracking-wider text-[var(--rl-muted)] mb-1.5">
                  Verified Evidence Citations ({anomaly.evidence?.length || 0})
                </div>
                {anomaly.evidence?.length > 0 ? (
                  <ul className="space-y-1.5">
                    {anomaly.evidence.map((ev, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 bg-[var(--rl-card)] border border-[var(--rl-border)] rounded-md p-2.5"
                      >
                        <EvidenceTypeIcon type={ev.type} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono font-semibold text-[#38BDF8]">{ev.source_id}</span>
                            <span className="text-[var(--rl-muted)] uppercase text-[10px]">({ev.type})</span>
                            {ev.locator && <span className="text-[var(--rl-muted)]">· {ev.locator}</span>}
                          </div>
                          <p className="text-[var(--rl-text)] italic mt-0.5">“{ev.quote}”</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[var(--rl-muted)]">
                    No verified citations matched this anomaly — cause cannot be asserted without evidence.
                  </p>
                )}
              </div>

              {anomaly.missing_information?.length > 0 && (
                <div>
                  <span className="font-semibold text-[var(--rl-muted)]">Missing Information: </span>
                  <span className="text-[var(--rl-text)]">{anomaly.missing_information.join('; ')}</span>
                </div>
              )}

              {anomaly.conflicts?.length > 0 && (
                <div className="flex items-start gap-1.5 text-[#F87171]">
                  <ShieldAlert className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>Conflicts:</strong> {anomaly.conflicts.join('; ')}
                  </span>
                </div>
              )}

              {anomaly.validation_errors?.length > 0 && (
                <div className="text-[var(--rl-muted)]">
                  <strong>Code Safeguards Applied:</strong> {anomaly.validation_errors.join('; ')}
                </div>
              )}

              {anomaly.uncertainty_note && (
                <div className="flex items-start gap-2 bg-[var(--rl-card)] border border-[var(--rl-border)] rounded-md p-2.5 text-[var(--rl-muted)]">
                  <Info className="w-3.5 h-3.5 text-[#38BDF8] mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span>
                    <strong className="text-[var(--rl-text)]">Uncertainty Note: </strong>
                    {anomaly.uncertainty_note}
                  </span>
                </div>
              )}

              {anomaly.model_used && (
                <div className="text-[11px] font-mono text-[var(--rl-muted)]">
                  Model: {anomaly.model_used}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  )
}
