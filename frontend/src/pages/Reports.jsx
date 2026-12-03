import React, { useState, useEffect, useCallback } from 'react'
import { BarChart2, RefreshCw, Sliders, AlertTriangle } from 'lucide-react'
import { getUsageSummary, getUsageRecent, getThresholds } from '../api/client.js'
import { KpiCard } from '../components/ui/Primitives.jsx'

export default function ReportsPage() {
  const [summary, setSummary] = useState([])
  const [recent, setRecent] = useState([])
  const [thresholds, setThresholds] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [sumRes, recRes, thrRes] = await Promise.all([
        getUsageSummary(0),
        getUsageRecent(25),
        getThresholds(),
      ])
      setSummary(sumRes.rows || [])
      setRecent(recRes || [])
      setThresholds(thrRes || null)
    } catch (e) {
      setError(e.response?.data?.detail || e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const totalCalls = summary.reduce((s, r) => s + (r.calls || 0), 0)
  const totalInTokens = summary.reduce((s, r) => s + (r.input_tokens || 0), 0)
  const totalOutTokens = summary.reduce((s, r) => s + (r.output_tokens || 0), 0)
  const totalFailed = summary.reduce((s, r) => s + (r.failed_calls || 0), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--rl-text)] flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-[#38BDF8]" /> Nexus Usage Telemetry & Settings
          </h2>
          <p className="text-sm text-[var(--rl-muted)] mt-1">
            Live database telemetry from <code className="font-mono text-xs">/api/usage/*</code> and backend calculation thresholds.
          </p>
        </div>
        <button type="button" onClick={loadAll} className="rl-btn-secondary" disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 p-3.5 rounded-lg border border-[#F87171]/40 bg-[#F87171]/10 text-sm text-[#F87171]">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard loading={loading} label="Logged Nexus Calls" value={totalCalls} accent="cyan" />
        <KpiCard loading={loading} label="Input Tokens" value={totalInTokens.toLocaleString()} accent="cyan" />
        <KpiCard loading={loading} label="Output Tokens" value={totalOutTokens.toLocaleString()} accent="cyan" />
        <KpiCard loading={loading} label="Failed Calls" value={totalFailed} accent={totalFailed ? 'critical' : 'success'} />
      </div>

      {/* Backend Configuration Thresholds (Read-Only from /api/config/thresholds) */}
      {thresholds && (
        <section className="rl-card space-y-3">
          <h3 className="text-sm font-semibold text-[var(--rl-text)] flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#38BDF8]" /> Active Deterministic Calculation Settings
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            {[
              { k: 'Anomaly Threshold', v: `${thresholds.anomaly_threshold_pct}%` },
              { k: 'Sigma Hurdle', v: `${thresholds.anomaly_sigma}σ` },
              { k: 'Baseline Window', v: `${thresholds.baseline_weeks} weeks` },
              { k: 'Water Hurdle', v: `${thresholds.water_unaccounted_threshold_kl} kL/d` },
              { k: 'Energy Tariff (Base)', v: `₹${thresholds.energy_tariff_per_kwh}/kWh` },
              { k: 'Water Tariff', v: `₹${thresholds.water_tariff_per_kl}/kL` },
            ].map(({ k, v }) => (
              <div key={k} className="p-3 rounded-lg bg-[var(--rl-surface)] border border-[var(--rl-border)]">
                <div className="text-[var(--rl-muted)]">{k}</div>
                <div className="font-mono font-semibold text-[var(--rl-text)] text-sm mt-1">{v}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Usage Summary Table */}
      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-[var(--rl-text)]">Usage Summary by Task & Model</h3>
        <div className="rl-table-wrap">
          <table className="rl-table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Model</th>
                <th>Calls</th>
                <th>Input Tokens</th>
                <th>Output Tokens</th>
                <th>Avg Latency</th>
                <th>Failed</th>
              </tr>
            </thead>
            <tbody>
              {summary.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-sm text-[var(--rl-muted)] py-8">
                    No Nexus usage rows logged in the active database yet.
                  </td>
                </tr>
              ) : (
                summary.map((row, idx) => (
                  <tr key={idx}>
                    <td className="font-mono text-xs text-[#38BDF8]">{row.task}</td>
                    <td className="font-mono text-xs text-[var(--rl-text)]">
                      {row.model}
                      {row.is_offline_mock && (
                        <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-[#FBBF24]/15 text-[#FBBF24]">
                          offline-mock
                        </span>
                      )}
                    </td>
                    <td className="font-mono text-xs">{row.calls}</td>
                    <td className="font-mono text-xs">{row.input_tokens}</td>
                    <td className="font-mono text-xs">{row.output_tokens}</td>
                    <td className="font-mono text-xs">{row.avg_latency_ms} ms</td>
                    <td className={`font-mono text-xs ${row.failed_calls > 0 ? 'text-[#F87171]' : 'text-[#22C55E]'}`}>
                      {row.failed_calls}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent API Calls */}
      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-[var(--rl-text)]">Recent Nexus Calls (Latest 25)</h3>
        <div className="rl-table-wrap">
          <table className="rl-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Timestamp</th>
                <th>Task</th>
                <th>Model</th>
                <th>Tokens (In / Out)</th>
                <th>Latency</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-sm text-[var(--rl-muted)] py-8">
                    No recent calls recorded.
                  </td>
                </tr>
              ) : (
                recent.map(r => (
                  <tr key={r.id}>
                    <td className="font-mono text-xs text-[var(--rl-muted)]">#{r.id}</td>
                    <td className="font-mono text-xs text-[var(--rl-muted)]">{r.at?.replace('T', ' ').slice(0, 19) || '—'}</td>
                    <td className="font-mono text-xs text-[#38BDF8]">{r.task}</td>
                    <td className="font-mono text-xs">{r.model}</td>
                    <td className="font-mono text-xs">{r.input_tokens} / {r.output_tokens}</td>
                    <td className="font-mono text-xs">{r.latency_ms} ms</td>
                    <td className="text-xs">
                      {r.success ? (
                        <span className="text-[#22C55E] font-medium">OK</span>
                      ) : (
                        <span className="text-[#F87171]" title={r.error || ''}>FAIL</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
