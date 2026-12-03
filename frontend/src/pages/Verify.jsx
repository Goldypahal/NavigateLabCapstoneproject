import React, { useState } from 'react'
import { TrendingDown, TrendingUp, Minus, Loader2, AlertTriangle, ShieldCheck } from 'lucide-react'
import { verifyFix } from '../api/client.js'
import { useSession } from '../context/SessionContext.jsx'
import { useToast } from '../components/ui/Toast.jsx'
import { StatusBadge, KpiCard } from '../components/ui/Primitives.jsx'
import VerifyChart from '../components/VerifyChart.jsx'

export default function VerifyPage() {
  const { addToast } = useToast()
  const { track, actions, verifications, setVerifications } = useSession()

  const approvedActions = actions.filter(a => ['approved', 'edited'].includes(a.status))
  const [actionId, setActionId] = useState(approvedActions[0]?.id ? String(approvedActions[0].id) : '')
  const [selectedTrack, setSelectedTrack] = useState(
    approvedActions[0]?.track || (track === 'water' ? 'water' : 'energy')
  )
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  function handleSelectAction(idStr) {
    setActionId(idStr)
    const found = approvedActions.find(a => String(a.id) === idStr)
    if (found) setSelectedTrack(found.track)
  }

  async function handleVerify() {
    if (!actionId || !file) {
      setError('Select or enter an approved Action ID and choose a post-fix CSV.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const targetTrack = selectedTrack === 'water' ? 'water' : 'energy'
      const data = await verifyFix(targetTrack, Number(actionId), file)
      setResult(data)
      setVerifications(prev => [data, ...prev])
      addToast(`Verification complete: ${data.verdict}.`, data.verdict === 'improved' ? 'success' : 'info')
    } catch (e) {
      const msg = e.response?.data?.detail || e.message
      setError(msg)
      addToast(msg, 'error')
    } finally {
      setLoading(false)
    }
  }

  const unit = (result?.track || selectedTrack) === 'water' ? 'kL' : 'kWh'
  const VerdictIcon =
    result?.verdict === 'improved' ? TrendingDown : result?.verdict === 'worsened' ? TrendingUp : Minus

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--rl-text)] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#22C55E]" /> Post-Fix Verification
        </h2>
        <p className="text-sm text-[var(--rl-muted)] mt-1">
          Compare post-fix readings against the original baseline using deterministic Python calculations.
        </p>
      </div>

      <section className="rl-card space-y-4 max-w-3xl">
        {approvedActions.length > 0 && (
          <div>
            <label htmlFor="approved-action-select" className="block text-xs font-medium text-[var(--rl-muted)] mb-1">
              Approved Action from Current Session
            </label>
            <select
              id="approved-action-select"
              value={actionId}
              onChange={e => handleSelectAction(e.target.value)}
              className="rl-input w-full"
            >
              <option value="">Select an approved action…</option>
              {approvedActions.map(a => (
                <option key={a.id} value={String(a.id)}>
                  #{a.id} [{a.track.toUpperCase()}] — {a.edited_text || a.action_text}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="verify-action-id" className="block text-xs font-medium text-[var(--rl-muted)] mb-1">
              Action ID
            </label>
            <input
              id="verify-action-id"
              type="number"
              value={actionId}
              onChange={e => setActionId(e.target.value)}
              placeholder="e.g. 1"
              className="rl-input w-full font-mono"
            />
          </div>
          <div>
            <label htmlFor="verify-track" className="block text-xs font-medium text-[var(--rl-muted)] mb-1">
              Track
            </label>
            <select
              id="verify-track"
              value={selectedTrack}
              onChange={e => setSelectedTrack(e.target.value)}
              className="rl-input w-full"
            >
              <option value="energy">Energy (kWh)</option>
              <option value="water">Water (kL)</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="verify-csv" className="block text-xs font-medium text-[var(--rl-muted)] mb-1">
            Post-Fix Meter CSV
          </label>
          <input
            id="verify-csv"
            type="file"
            accept=".csv,text/csv"
            onChange={e => setFile(e.target.files?.[0] || null)}
            className="rl-input w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-[#38BDF8]/15 file:text-[#38BDF8] file:font-semibold"
          />
          <p className="text-[11px] text-[var(--rl-muted)] mt-1">
            Must match the track schema and belong to an approved/edited action.
          </p>
        </div>

        <button type="button" className="rl-btn-primary" onClick={handleVerify} disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Verifying Savings…
            </>
          ) : (
            'Verify Savings'
          )}
        </button>

        {error && (
          <div role="alert" className="flex items-center gap-2 p-3 rounded-lg border border-[#F87171]/40 bg-[#F87171]/10 text-xs text-[#F87171]">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {result && (
        <div className="space-y-4">
          <div className="rl-card flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <VerdictIcon
                className={`w-6 h-6 ${
                  result.verdict === 'improved'
                    ? 'text-[#22C55E]'
                    : result.verdict === 'worsened'
                      ? 'text-[#F87171]'
                      : 'text-[var(--rl-muted)]'
                }`}
              />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-[var(--rl-text)]">Action #{result.action_id}</h3>
                  <StatusBadge status={result.verdict} />
                </div>
                <p className="text-xs text-[var(--rl-muted)] mt-0.5">{result.note}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <KpiCard label="Baseline Avg" value={result.baseline_avg.toFixed(2)} unit={unit} accent="neutral" />
            <KpiCard label="Post-Fix Avg" value={result.postfix_avg.toFixed(2)} unit={unit} accent="cyan" />
            <KpiCard
              label="Change"
              value={`${result.pct_change >= 0 ? '+' : ''}${result.pct_change.toFixed(1)}%`}
              accent={result.pct_change < 0 ? 'success' : 'critical'}
            />
            <KpiCard label="Saved" value={result.value_saved.toFixed(2)} unit={unit} accent="success" />
            <KpiCard label="Cost Saved" value={`₹${result.cost_saved.toFixed(2)}`} accent="success" />
          </div>

          <VerifyChart result={result} />
        </div>
      )}

      {verifications.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-[var(--rl-text)]">Session Verification History</h3>
          <div className="rl-table-wrap">
            <table className="rl-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Track</th>
                  <th>Baseline</th>
                  <th>Post-Fix</th>
                  <th>Change</th>
                  <th>Saved</th>
                  <th>Verdict</th>
                </tr>
              </thead>
              <tbody>
                {verifications.map((v, i) => {
                  const u = v.track === 'water' ? 'kL' : 'kWh'
                  return (
                    <tr key={i}>
                      <td className="font-mono text-xs">#{v.action_id}</td>
                      <td className="uppercase font-mono text-xs">{v.track}</td>
                      <td className="font-mono text-xs">{v.baseline_avg.toFixed(2)} {u}</td>
                      <td className="font-mono text-xs">{v.postfix_avg.toFixed(2)} {u}</td>
                      <td className="font-mono text-xs">{v.pct_change >= 0 ? '+' : ''}{v.pct_change.toFixed(1)}%</td>
                      <td className="font-mono text-xs">₹{v.cost_saved.toFixed(2)}</td>
                      <td><StatusBadge status={v.verdict} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
