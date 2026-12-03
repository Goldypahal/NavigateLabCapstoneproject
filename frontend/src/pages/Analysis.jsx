import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, AlertTriangle, Cpu, ArrowRight, ShieldAlert, CheckCircle2 } from 'lucide-react'
import EnergyChart from '../components/EnergyChart.jsx'
import WaterChart from '../components/WaterChart.jsx'
import AnomalyCard from '../components/AnomalyCard.jsx'
import { KpiCard, EmptyState } from '../components/ui/Primitives.jsx'
import { runAnalysis } from '../api/client.js'
import { useSession } from '../context/SessionContext.jsx'
import { useToast } from '../components/ui/Toast.jsx'

export default function AnalysisPage() {
  const navigate = useNavigate()
  const { addToast } = useToast()
  const {
    uploadId,
    track,
    anomalies,
    runInfo,
    setRunInfo,
    refreshWorkspace,
    workspaceLoading,
  } = useSession()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [model, setModel] = useState('a')
  const [thresholdPct, setThresholdPct] = useState(20)

  async function handleRun() {
    if (!uploadId) {
      setError('No active upload session. Ingest a meter CSV first.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const info = await runAnalysis({
        uploadId,
        track: track || 'energy',
        model,
        thresholdPct,
      })
      setRunInfo(info)
      await refreshWorkspace(uploadId)
      addToast(`Analysis complete: ${info.anomalies} anomaly(ies) evaluated.`, info.ai_errors?.length ? 'info' : 'success')
    } catch (e) {
      const msg = e.response?.data?.detail || e.message
      setError(msg)
      addToast(msg, 'error')
    } finally {
      setLoading(false)
    }
  }

  const losses = anomalies.filter(a => !a.anomaly_id.includes('CONFLICT'))
  const totalKwh = losses.filter(a => a.track === 'energy').reduce((s, a) => s + (a.excess_value || 0), 0)
  const totalKl = losses.filter(a => a.track === 'water').reduce((s, a) => s + (a.excess_value || 0), 0)
  const totalCost = losses.reduce((s, a) => s + (a.estimated_cost || 0), 0)
  const linkedCount = anomalies.filter(a => ['supported', 'partially_supported'].includes(a.cause_status)).length
  const excessLabel =
    [totalKwh ? `${totalKwh.toFixed(1)} kWh` : null, totalKl ? `${totalKl.toFixed(1)} kL` : null]
      .filter(Boolean)
      .join(' + ') || '0'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--rl-text)]">
            AI Anomaly Investigation Workspace
          </h2>
          <p className="text-sm text-[var(--rl-muted)] mt-1">
            Baselines and losses are computed in deterministic Python; Nexus AI links cited evidence only.
          </p>
        </div>
        {uploadId && (
          <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-[var(--rl-elevated)] border border-[var(--rl-border)] text-[var(--rl-muted)]">
            Session: {uploadId.slice(0, 8)}…
          </span>
        )}
      </div>

      {/* Controls */}
      <section className="rl-card flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="threshold-pct" className="block text-xs font-medium text-[var(--rl-muted)] mb-1">
            Anomaly Threshold %
          </label>
          <input
            id="threshold-pct"
            type="number"
            value={thresholdPct}
            onChange={e => setThresholdPct(Number(e.target.value))}
            className="rl-input w-28 font-mono"
            min={5}
            max={100}
          />
        </div>

        <div>
          <label htmlFor="llm-model" className="block text-xs font-medium text-[var(--rl-muted)] mb-1">
            Nexus Explanation Model
          </label>
          <select
            id="llm-model"
            value={model}
            onChange={e => setModel(e.target.value)}
            className="rl-input min-w-[210px]"
          >
            <option value="a">Model A (NEXUS_LLM_A)</option>
            <option value="b">Model B (NEXUS_LLM_B)</option>
          </select>
        </div>

        <button type="button" className="rl-btn-primary" onClick={handleRun} disabled={loading || !uploadId}>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Running Investigation…
            </>
          ) : (
            '▶ Run Analysis'
          )}
        </button>

        {anomalies.length > 0 && (
          <button
            type="button"
            className="rl-btn-secondary ml-auto"
            onClick={() => navigate('/review')}
          >
            Review Actions <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </section>

      {error && (
        <div role="alert" className="flex items-center gap-2.5 p-3.5 rounded-lg border border-[#F87171]/40 bg-[#F87171]/10 text-sm text-[#F87171]">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {runInfo && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-lg border text-xs ${
            runInfo.ai_errors?.length
              ? 'border-[#FBBF24]/40 bg-[#FBBF24]/10 text-[#FBBF24]'
              : 'border-[#38BDF8]/35 bg-[#38BDF8]/10 text-[var(--rl-text)]'
          }`}
        >
          {runInfo.ai_errors?.length ? (
            <div className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>
                AI explanation unavailable ({runInfo.ai_errors[0]}). Deterministic code figures below remain valid; causes require manual review.
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#38BDF8]">
                <CheckCircle2 className="w-4 h-4" /> Nexus Batched Execution
              </span>
              <span className="font-mono text-[var(--rl-muted)]">
                {runInfo.llm_calls} LLM call(s) · {runInfo.input_tokens} in / {runInfo.output_tokens} out tokens
              </span>
              {runInfo.injections_neutralised > 0 && (
                <span className="rl-badge bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/35">
                  {runInfo.injections_neutralised} instruction phrase(s) quarantined
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {!uploadId ? (
        <EmptyState
          icon={Cpu}
          title="No meter session loaded"
          description="Upload a meter CSV and field evidence on Data Ingestion before running AI Investigation."
          actionLabel="Go to Data Ingestion"
          actionTo="/"
        />
      ) : anomalies.length === 0 && !loading && !workspaceLoading ? (
        <EmptyState
          icon={Cpu}
          title="Ready to investigate"
          description="Click Run Analysis above to compute shift/daily baselines and run batched Nexus evidence linking."
        />
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              loading={loading || workspaceLoading}
              label="Anomalies Flagged"
              value={anomalies.length}
              subtext="Computed by code"
              icon={AlertTriangle}
              accent="cyan"
            />
            <KpiCard
              loading={loading || workspaceLoading}
              label="Avoidable Consumption"
              value={excessLabel}
              subtext="Excess above baseline"
              accent="amber"
            />
            <KpiCard
              loading={loading || workspaceLoading}
              label="Estimated Cost"
              value={`₹${totalCost.toFixed(0)}`}
              subtext="Tariff × excess"
              accent="critical"
            />
            <KpiCard
              loading={loading || workspaceLoading}
              label="Evidence Linked"
              value={`${linkedCount}/${anomalies.length}`}
              subtext="Verified source citations"
              accent="success"
            />
          </div>

          {/* Charts */}
          <div className="space-y-4">
            {anomalies.some(a => a.track === 'energy') && (
              <EnergyChart anomalies={anomalies.filter(a => a.track === 'energy')} thresholdPct={thresholdPct} />
            )}
            {anomalies.some(a => a.track === 'water') && (
              <WaterChart anomalies={anomalies.filter(a => a.track === 'water')} />
            )}
          </div>

          {/* Anomaly Investigation Cards */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--rl-text)]">
              Flagged Anomalies ({anomalies.length})
            </h3>
            <div className="space-y-3">
              {anomalies.map(a => (
                <AnomalyCard key={a.anomaly_id} anomaly={a} defaultExpanded />
              ))}
            </div>
          </section>

          <div className="flex justify-end">
            <button type="button" className="rl-btn-primary" onClick={() => navigate('/review')}>
              Review Actions <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </>
      )}
    </div>
  )
}
