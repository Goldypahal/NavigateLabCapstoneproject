import React, { useState } from 'react'
import { FileSearch, CheckCircle2, AlertTriangle, AlertOctagon, HelpCircle, FileText, Image as ImageIcon, Mic } from 'lucide-react'
import { useSession } from '../context/SessionContext.jsx'
import { EmptyState, StatusBadge } from '../components/ui/Primitives.jsx'

function SourceIcon({ type }) {
  if (type === 'audio') return <Mic className="w-4 h-4 text-[#38BDF8]" />
  if (type === 'image') return <ImageIcon className="w-4 h-4 text-[#38BDF8]" />
  return <FileText className="w-4 h-4 text-[#38BDF8]" />
}

export default function EvidencePage() {
  const { uploadId, evidenceLog, anomalies } = useSession()
  const [filter, setFilter] = useState('all')

  // Build verifiable traceability items from backend anomaly responses + uploaded session logs
  const citedItems = anomalies.flatMap(a =>
    (a.evidence || []).map(ev => ({
      kind: 'verified',
      anomaly_id: a.anomaly_id,
      track: a.track,
      source_id: ev.source_id,
      type: ev.type,
      locator: ev.locator,
      quote: ev.quote,
      cause_status: a.cause_status,
      timestamp: a.timestamp?.split('T')[0],
      shift: a.shift,
    }))
  )

  const conflictItems = anomalies
    .filter(a => a.cause_status === 'conflicting' || (a.conflicts && a.conflicts.length > 0))
    .map(a => ({
      kind: 'conflicting',
      anomaly_id: a.anomaly_id,
      track: a.track,
      conflicts: a.conflicts?.length ? a.conflicts : ['Source data or meter readings conflict.'],
      timestamp: a.timestamp?.split('T')[0],
      shift: a.shift,
    }))

  const missingItems = anomalies
    .filter(a => a.cause_status === 'unknown' || (a.missing_information && a.missing_information.length > 0))
    .map(a => ({
      kind: 'missing',
      anomaly_id: a.anomaly_id,
      track: a.track,
      missing: a.missing_information?.length ? a.missing_information : ['No corroborating shift/equipment evidence linked.'],
      timestamp: a.timestamp?.split('T')[0],
      shift: a.shift,
    }))

  const unverifiedUploads = evidenceLog.filter(
    e => (e.low_confidence_fields && e.low_confidence_fields.length > 0) || /failed|manually|offline/i.test(e.message || '')
  )

  if (!uploadId) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--rl-text)]">Evidence Explorer</h2>
          <p className="text-sm text-[var(--rl-muted)] mt-1">
            Inspect extracted field observations, verified AI citations, unverified low-confidence fields, conflicts, and evidence gaps.
          </p>
        </div>
        <EmptyState
          icon={FileSearch}
          title="No session evidence loaded"
          description="Upload inspection sheets, voice recordings, or shift notes on the Data Ingestion screen to inspect evidence traceability."
          actionLabel="Go to Data Ingestion"
          actionTo="/"
        />
      </div>
    )
  }

  const tabs = [
    { id: 'all', label: `Uploaded Evidence (${evidenceLog.length})` },
    { id: 'verified', label: `Verified Citations (${citedItems.length})` },
    { id: 'unverified', label: `Unverified / Low Confidence (${unverifiedUploads.length})` },
    { id: 'conflicting', label: `Conflicting (${conflictItems.length})` },
    { id: 'missing', label: `Missing Information (${missingItems.length})` },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--rl-text)]">Evidence Explorer</h2>
        <p className="text-sm text-[var(--rl-muted)] mt-1">
          Full traceability from raw shop-floor evidence to verified anomaly citations.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Evidence categories">
        {tabs.map(t => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={filter === t.id}
            onClick={() => setFilter(t.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              filter === t.id
                ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                : 'border-[var(--rl-border)] bg-[var(--rl-card)] text-[var(--rl-muted)] hover:text-[var(--rl-text)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Uploaded Evidence Table */}
      {(filter === 'all' || filter === 'unverified') && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[var(--rl-text)]">
            {filter === 'unverified' ? 'Unverified / Low-Confidence Extractions' : 'Uploaded Session Evidence'}
          </h3>
          {(filter === 'unverified' ? unverifiedUploads : evidenceLog).length === 0 ? (
            <div className="rl-card text-sm text-[var(--rl-muted)]">
              {filter === 'unverified'
                ? 'No low-confidence or failed extractions recorded in this session.'
                : 'No evidence files or notes uploaded in this browser session yet.'}
            </div>
          ) : (
            <div className="rl-table-wrap">
              <table className="rl-table">
                <thead>
                  <tr>
                    <th>Source ID</th>
                    <th>Type</th>
                    <th>Date & Shift</th>
                    <th>Equipment</th>
                    <th>Extraction / Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(filter === 'unverified' ? unverifiedUploads : evidenceLog).map((ev, idx) => {
                    const isLow = ev.low_confidence_fields?.length > 0
                    return (
                      <tr key={idx}>
                        <td className="font-mono text-xs font-semibold text-[#38BDF8]">{ev.source_id}</td>
                        <td>
                          <span className="inline-flex items-center gap-1.5 text-xs capitalize">
                            <SourceIcon type={ev.evidence_type} />
                            {ev.evidence_type}
                          </span>
                        </td>
                        <td className="text-xs text-[var(--rl-muted)]">
                          {ev.date || '—'} · {ev.shift || 'any'}
                        </td>
                        <td className="text-xs text-[var(--rl-text)]">{ev.equipment || '—'}</td>
                        <td className="text-xs space-y-1">
                          <div className="text-[var(--rl-text)]">{ev.text || ev.message}</div>
                          {isLow && (
                            <div className="inline-flex items-center gap-1 text-[#FBBF24]">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>Low-confidence fields withheld: {ev.low_confidence_fields.join(', ')}</span>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Verified Citations */}
      {(filter === 'all' || filter === 'verified') && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[var(--rl-text)] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#22C55E]" /> Verified Anomaly Citations ({citedItems.length})
          </h3>
          {citedItems.length === 0 ? (
            <div className="rl-card text-sm text-[var(--rl-muted)]">
              No verified citations yet. Run AI Investigation after uploading evidence.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {citedItems.map((c, idx) => (
                <div key={idx} className="rl-card space-y-2 border-l-4 border-l-[#22C55E]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#38BDF8]">
                      {c.source_id} → {c.anomaly_id}
                    </span>
                    <StatusBadge status={c.cause_status} />
                  </div>
                  <p className="text-xs text-[var(--rl-muted)]">
                    {c.timestamp} · {c.shift || 'daily'} · {c.type} {c.locator ? `(${c.locator})` : ''}
                  </p>
                  <blockquote className="text-sm italic text-[var(--rl-text)] bg-[var(--rl-surface)] p-2.5 rounded border border-[var(--rl-border)]">
                    “{c.quote}”
                  </blockquote>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Conflicting Evidence */}
      {(filter === 'all' || filter === 'conflicting') && conflictItems.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[var(--rl-text)] flex items-center gap-2">
            <AlertOctagon className="w-4 h-4 text-[#F87171]" /> Conflicting Observations ({conflictItems.length})
          </h3>
          <div className="space-y-2">
            {conflictItems.map((c, idx) => (
              <div key={idx} className="rl-card border-l-4 border-l-[#F87171] space-y-1">
                <div className="font-mono text-xs font-semibold text-[#F87171]">{c.anomaly_id}</div>
                <p className="text-sm text-[var(--rl-text)]">{c.conflicts.join('; ')}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Missing Evidence */}
      {(filter === 'all' || filter === 'missing') && missingItems.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[var(--rl-text)] flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[var(--rl-muted)]" /> Missing Information & Unexplained Anomalies ({missingItems.length})
          </h3>
          <div className="space-y-2">
            {missingItems.map((m, idx) => (
              <div key={idx} className="rl-card space-y-1">
                <div className="font-mono text-xs font-semibold text-[var(--rl-muted)]">
                  {m.anomaly_id} · {m.timestamp} ({m.shift || 'daily'})
                </div>
                <p className="text-sm text-[var(--rl-text)]">{m.missing.join('; ')}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
