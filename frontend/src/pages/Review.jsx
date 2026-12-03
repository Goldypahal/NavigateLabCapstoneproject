import React, { useState, useEffect } from 'react'
import {
  CheckCircle2,
  XCircle,
  Edit3,
  Volume2,
  Loader2,
  AlertTriangle,
  Info,
  Shield,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
} from 'lucide-react'
import AudioPlayer from '../components/AudioPlayer.jsx'
import { StatusBadge, SeverityBadge, ConfirmModal, EmptyState } from '../components/ui/Primitives.jsx'
import { getActions, decideAction, generateBriefing, getBriefingAudioUrl, getBriefingText } from '../api/client.js'
import { useSession } from '../context/SessionContext.jsx'
import { useToast } from '../components/ui/Toast.jsx'

function ActionCard({ action, onRequestDecision }) {
  const [editing, setEditing] = useState(false)
  const [editText, setEditText] = useState(action.action_text)
  const [expanded, setExpanded] = useState(false)

  const displayText = action.status === 'edited' ? (action.edited_text || action.action_text) : action.action_text
  const isEnergy = action.track === 'energy'

  return (
    <article className="rl-card space-y-3">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-[var(--rl-elevated)] text-[var(--rl-text)] border border-[var(--rl-border)]">
              Rank #{action.priority_rank}
            </span>
            <SeverityBadge level={action.urgency} />
            <StatusBadge status={action.status} />
            <span className={`text-xs font-mono uppercase ${isEnergy ? 'text-[#F59E0B]' : 'text-[#2DD4BF]'}`}>
              {action.track}
            </span>
            <span className="text-xs font-mono text-[var(--rl-muted)]">ID #{action.id}</span>
          </div>

          {editing ? (
            <div className="space-y-2">
              <label htmlFor={`edit-${action.id}`} className="block text-xs text-[var(--rl-muted)]">
                Edit action instruction before approval:
              </label>
              <textarea
                id={`edit-${action.id}`}
                value={editText}
                onChange={e => setEditText(e.target.value)}
                className="rl-input w-full resize-none"
                rows={3}
              />
            </div>
          ) : (
            <p className="text-sm font-medium text-[var(--rl-text)] leading-relaxed">{displayText}</p>
          )}

          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--rl-muted)]">
            <span>
              Equipment: <strong className="text-[var(--rl-text)]">{action.equipment || 'Not specified'}</strong>
            </span>
            {action.estimated_loss != null && (
              <span className="font-mono">
                Loss: <strong className="text-[var(--rl-text)]">{Number(action.estimated_loss).toFixed(1)} {isEnergy ? 'kWh' : 'kL'}</strong>
              </span>
            )}
            {action.estimated_cost != null && (
              <span className="font-mono">
                Cost: <strong className="text-[#F87171]">₹{Number(action.estimated_cost).toFixed(2)}</strong>
              </span>
            )}
            <span className="font-mono">Anomaly: {action.anomaly_id}</span>
          </div>
        </div>

        {/* Review Controls */}
        {action.status === 'pending' && (
          <div className="flex flex-row md:flex-col gap-2 flex-shrink-0">
            <button
              type="button"
              className="rl-btn-success"
              onClick={() => onRequestDecision(action, 'approved')}
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
            </button>

            <button
              type="button"
              className="rl-btn-secondary py-1.5 px-3 text-xs"
              onClick={() => setEditing(e => !e)}
            >
              <Edit3 className="w-3.5 h-3.5" /> {editing ? 'Cancel' : 'Edit'}
            </button>

            {editing && (
              <button
                type="button"
                className="rl-btn-primary py-1.5 px-3 text-xs"
                onClick={() => {
                  setEditing(false)
                  onRequestDecision(action, 'edited', editText)
                }}
              >
                Save Edit
              </button>
            )}

            <button
              type="button"
              className="rl-btn-danger"
              onClick={() => onRequestDecision(action, 'rejected')}
            >
              <XCircle className="w-3.5 h-3.5" /> Reject
            </button>
          </div>
        )}
      </div>

      {/* Expandable Evidence & AI Context */}
      {action.cause_status && (
        <div className="pt-2 border-t border-[var(--rl-border)]">
          <button
            type="button"
            onClick={() => setExpanded(e => !e)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38BDF8] hover:underline"
          >
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            Evidence & explanation
          </button>

          {expanded && (
            <div className="mt-2.5 space-y-2 bg-[var(--rl-surface)] border border-[var(--rl-border)] rounded-lg p-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[var(--rl-muted)]">Cause confidence:</span>
                <StatusBadge status={action.cause_status} />
              </div>
              {action.uncertainty_note && (
                <div className="flex items-start gap-1.5 text-[var(--rl-muted)]">
                  <Info className="w-3.5 h-3.5 text-[#38BDF8] mt-0.5 flex-shrink-0" />
                  <span>{action.uncertainty_note}</span>
                </div>
              )}
              {action.evidence_source_ids?.length > 0 && (
                <div className="font-mono text-[var(--rl-text)]">
                  Sources: {action.evidence_source_ids.join(', ')}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  )
}

export default function ReviewPage() {
  const { addToast } = useToast()
  const { uploadId, actions, setActions, managerName, setManagerName, refreshWorkspace } = useSession()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [language, setLanguage] = useState('en')
  const [briefingLoading, setBriefingLoading] = useState(false)
  const [briefingUrl, setBriefingUrl] = useState(null)
  const [briefingText, setBriefingText] = useState('')

  // Confirmation modal state
  const [pendingDecision, setPendingDecision] = useState(null) // { action, decision, editedText }
  const [decisionBusy, setDecisionBusy] = useState(false)

  useEffect(() => {
    if (!uploadId) return
    setLoading(true)
    getActions(uploadId)
      .then(data => {
        setActions(data)
        setError(null)
      })
      .catch(e => setError(e.response?.data?.detail || e.message))
      .finally(() => setLoading(false))
  }, [uploadId, setActions])

  function requestDecision(action, decision, editedText) {
    if (!managerName.trim()) {
      setError('Enter the reviewing manager name before recording a decision.')
      addToast('Enter your manager name first.', 'error')
      return
    }
    setError(null)
    setPendingDecision({ action, decision, editedText })
  }

  async function confirmDecision() {
    if (!pendingDecision) return
    setDecisionBusy(true)
    try {
      await decideAction({
        actionId: pendingDecision.action.id,
        decision: pendingDecision.decision,
        managerName: managerName.trim(),
        editedText: pendingDecision.editedText,
      })
      await refreshWorkspace(uploadId)
      addToast(`Action #${pendingDecision.action.id} marked ${pendingDecision.decision}.`, 'success')
      setPendingDecision(null)
    } catch (e) {
      const msg = e.response?.data?.detail || e.message
      setError(msg)
      addToast(msg, 'error')
    } finally {
      setDecisionBusy(false)
    }
  }

  async function handleBriefing() {
    setBriefingLoading(true)
    setError(null)
    try {
      await generateBriefing(uploadId, language)
      const { text } = await getBriefingText(uploadId)
      setBriefingText(text)
      setBriefingUrl(getBriefingAudioUrl(uploadId))
      addToast('Shift audio briefing generated from approved actions.', 'success')
    } catch (e) {
      const msg = e.response?.data?.detail || e.message
      setError(msg)
      addToast(msg, 'error')
    } finally {
      setBriefingLoading(false)
    }
  }

  const pending = actions.filter(a => a.status === 'pending').length
  const approved = actions.filter(a => ['approved', 'edited'].includes(a.status)).length
  const filteredActions = actions.filter(a => statusFilter === 'all' || a.status === statusFilter)

  if (!uploadId) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--rl-text)]">Manager Review</h2>
          <p className="text-sm text-[var(--rl-muted)] mt-1">
            Review AI-recommended actions. Only manager-approved actions are included in the shift audio briefing.
          </p>
        </div>
        <EmptyState
          icon={ClipboardCheck}
          title="No actions awaiting review"
          description="Upload meter data and run AI Investigation to generate prioritized action recommendations."
          actionLabel="Go to Data Ingestion"
          actionTo="/"
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--rl-text)]">
            Manager Review & Action Approval
          </h2>
          <p className="text-sm text-[var(--rl-muted)] mt-1">
            Every recommendation starts pending. Approve, edit, or reject actions before generating the shift briefing.
          </p>
        </div>
        <div className="text-xs font-mono text-[var(--rl-muted)] bg-[var(--rl-card)] border border-[var(--rl-border)] px-3 py-1.5 rounded-lg">
          {pending} pending · {approved} approved
        </div>
      </div>

      {/* Operator / Manager Identity (explicitly unauthenticated) */}
      <section className="rl-card flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="w-10 h-10 rounded-lg bg-[#38BDF8]/15 border border-[#38BDF8]/35 flex items-center justify-center text-[#38BDF8] flex-shrink-0">
          <Shield className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="flex-1">
          <label htmlFor="manager-name" className="block text-xs font-semibold text-[var(--rl-text)] mb-1">
            Reviewing Manager Name (Audit Log Label — Unauthenticated)
          </label>
          <input
            id="manager-name"
            type="text"
            value={managerName}
            onChange={e => setManagerName(e.target.value)}
            placeholder="e.g. Ramesh Kumar, Plant Manager"
            className="rl-input w-full max-w-md"
          />
          <p className="text-[11px] text-[var(--rl-muted)] mt-1">
            Recorded alongside UTC timestamp in the backend approvals table. Typed name is not backed by user login.
          </p>
        </div>
      </section>

      {/* Filter bar */}
      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {['all', 'pending', 'approved', 'edited', 'rejected'].map(st => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border transition-colors ${
                statusFilter === st
                  ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                  : 'border-[var(--rl-border)] bg-[var(--rl-card)] text-[var(--rl-muted)] hover:text-[var(--rl-text)]'
              }`}
            >
              {st === 'all' ? `All Actions (${actions.length})` : st}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-center gap-2 p-3.5 rounded-lg border border-[#F87171]/40 bg-[#F87171]/10 text-sm text-[#F87171]">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="flex items-center gap-2 text-sm text-[#38BDF8]">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading action recommendations…
        </div>
      )}

      <div className="space-y-3">
        {filteredActions.map(action => (
          <ActionCard key={action.id} action={action} onRequestDecision={requestDecision} />
        ))}
      </div>

      {/* Shift Audio Briefing (TTS) */}
      {approved > 0 && (
        <section className="rl-card border-t-2 border-t-[#38BDF8] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[var(--rl-text)] flex items-center gap-2">
                <Volume2 className="w-5 h-5 text-[#38BDF8]" /> Shift Audio Briefing
              </h3>
              <p className="text-xs text-[var(--rl-muted)] mt-0.5">
                Synthesized by Nexus TTS strictly from the {approved} approved/edited action{approved === 1 ? '' : 's'} of this upload.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Briefing audio language"
                value={language}
                onChange={e => setLanguage(e.target.value)}
                className="rl-input text-xs py-1.5"
              >
                <option value="en">English (Aditi)</option>
                <option value="hi">Hindi</option>
              </select>
              <button
                type="button"
                className="rl-btn-primary"
                onClick={handleBriefing}
                disabled={briefingLoading}
              >
                {briefingLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Generating…
                  </>
                ) : (
                  '🔊 Generate Audio Briefing'
                )}
              </button>
            </div>
          </div>

          {briefingUrl && (
            <div className="space-y-3">
              <AudioPlayer audioUrl={briefingUrl} />
              {briefingText && (
                <details className="bg-[var(--rl-surface)] border border-[var(--rl-border)] rounded-lg p-3">
                  <summary className="text-xs font-medium text-[#38BDF8] cursor-pointer">
                    View briefing text
                  </summary>
                  <pre className="text-xs text-[var(--rl-text)] mt-2 whitespace-pre-wrap font-mono leading-relaxed">
                    {briefingText}
                  </pre>
                </details>
              )}
            </div>
          )}
        </section>
      )}

      {/* Confirmation Dialog */}
      <ConfirmModal
        open={Boolean(pendingDecision)}
        title={`Confirm Action ${pendingDecision?.decision?.toUpperCase() || ''}`}
        message={`Record "${pendingDecision?.decision}" decision for Action #${pendingDecision?.action?.id} under operator "${managerName}"?`}
        confirmLabel={`Confirm ${pendingDecision?.decision || ''}`}
        tone={
          pendingDecision?.decision === 'rejected'
            ? 'danger'
            : pendingDecision?.decision === 'approved'
              ? 'success'
              : 'primary'
        }
        busy={decisionBusy}
        onConfirm={confirmDecision}
        onCancel={() => setPendingDecision(null)}
      >
        {pendingDecision?.editedText && (
          <div className="p-3 rounded-lg bg-[var(--rl-surface)] border border-[var(--rl-border)] text-xs text-[var(--rl-text)]">
            <div className="text-[var(--rl-muted)] mb-1">Edited Instruction:</div>
            <div>{pendingDecision.editedText}</div>
          </div>
        )}
      </ConfirmModal>
    </div>
  )
}
