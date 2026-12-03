import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Zap,
  Droplets,
  AlertTriangle,
  IndianRupee,
  ClipboardCheck,
  ShieldCheck,
  Upload,
  ArrowRight,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts'
import { useSession } from '../context/SessionContext.jsx'
import { KpiCard, EmptyState, StatusBadge } from '../components/ui/Primitives.jsx'
import EnergyChart from '../components/EnergyChart.jsx'
import WaterChart from '../components/WaterChart.jsx'

const TOOLTIP_STYLE = {
  backgroundColor: '#151F30',
  border: '1px solid #293548',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
}

export default function OverviewPage() {
  const { uploadId, anomalies, actions, verifications, workspaceLoading, thresholds } = useSession()
  const [trackFilter, setTrackFilter] = useState('all')
  const [shiftFilter, setShiftFilter] = useState('all')

  const filteredAnomalies = anomalies.filter(a => {
    if (trackFilter !== 'all' && a.track !== trackFilter) return false
    if (shiftFilter !== 'all' && (a.shift || 'daily') !== shiftFilter) return false
    return true
  })

  const energyAnoms = filteredAnomalies.filter(a => a.track === 'energy')
  const waterAnoms = filteredAnomalies.filter(a => a.track === 'water' && !a.anomaly_id.includes('CONFLICT'))
  const totalEnergyActual = energyAnoms.reduce((s, a) => s + (a.actual_value || 0), 0)
  const totalEnergyExcess = energyAnoms.reduce((s, a) => s + (a.excess_value || 0), 0)
  const totalWaterExcess = waterAnoms.reduce((s, a) => s + (a.excess_value || 0), 0)
  const totalCost = filteredAnomalies
    .filter(a => !a.anomaly_id.includes('CONFLICT'))
    .reduce((s, a) => s + (a.estimated_cost || 0), 0)

  const pendingReviews = actions.filter(a => a.status === 'pending').length
  const improvedVerifications = verifications.filter(v => v.verdict === 'improved').length

  // Real cause_status distribution from loaded anomalies
  const statusCounts = [
    { name: 'Verified', key: 'supported', count: filteredAnomalies.filter(a => a.cause_status === 'supported').length, color: '#22C55E' },
    { name: 'Partial', key: 'partially_supported', count: filteredAnomalies.filter(a => a.cause_status === 'partially_supported').length, color: '#FBBF24' },
    { name: 'Conflicting', key: 'conflicting', count: filteredAnomalies.filter(a => a.cause_status === 'conflicting').length, color: '#F87171' },
    { name: 'Unknown', key: 'unknown', count: filteredAnomalies.filter(a => a.cause_status === 'unknown').length, color: '#94A3B8' },
  ]

  const lossBreakdownData = filteredAnomalies
    .filter(a => (a.estimated_cost || 0) > 0)
    .map(a => ({
      name: a.anomaly_id.slice(-16),
      cost: Number((a.estimated_cost || 0).toFixed(2)),
      track: a.track,
    }))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--rl-text)]">
            Resource Intelligence Overview
          </h2>
          <p className="text-sm text-[var(--rl-muted)] mt-1">
            Monitor resource consumption, investigate anomalies and track operational improvements.
          </p>
        </div>

        {/* Real filters over active session anomalies */}
        {anomalies.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by resource track"
              value={trackFilter}
              onChange={e => setTrackFilter(e.target.value)}
              className="rl-input text-xs py-1.5"
            >
              <option value="all">All Tracks</option>
              <option value="energy">Energy Only</option>
              <option value="water">Water Only</option>
            </select>
            <select
              aria-label="Filter by shift"
              value={shiftFilter}
              onChange={e => setShiftFilter(e.target.value)}
              className="rl-input text-xs py-1.5"
            >
              <option value="all">All Shifts</option>
              <option value="day">Day Shift</option>
              <option value="evening">Evening Shift</option>
              <option value="night">Night Shift</option>
              <option value="daily">Daily Balance</option>
            </select>
          </div>
        )}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <KpiCard
          loading={workspaceLoading}
          label="Flagged Energy Total"
          value={energyAnoms.length ? totalEnergyActual.toFixed(1) : '—'}
          unit={energyAnoms.length ? 'kWh' : ''}
          subtext={energyAnoms.length ? `${totalEnergyExcess.toFixed(1)} kWh excess over baseline` : 'No energy anomalies loaded'}
          icon={Zap}
          accent="amber"
        />
        <KpiCard
          loading={workspaceLoading}
          label="Water Unaccounted Loss"
          value={waterAnoms.length ? totalWaterExcess.toFixed(1) : '—'}
          unit={waterAnoms.length ? 'kL' : ''}
          subtext={waterAnoms.length ? `${waterAnoms.length} leak event(s) detected` : 'No water anomalies loaded'}
          icon={Droplets}
          accent="teal"
        />
        <KpiCard
          loading={workspaceLoading}
          label="Detected Anomalies"
          value={filteredAnomalies.length}
          unit={uploadId ? 'flagged' : ''}
          subtext={uploadId ? `Session ${uploadId.slice(0, 8)}…` : 'Upload meter data to start'}
          icon={AlertTriangle}
          accent="cyan"
        />
        <KpiCard
          loading={workspaceLoading}
          label="Estimated Resource Loss"
          value={filteredAnomalies.length ? `₹${totalCost.toFixed(0)}` : '—'}
          subtext={filteredAnomalies.length ? 'Computed by deterministic tariff rules' : 'Awaiting analysis run'}
          icon={IndianRupee}
          accent="critical"
        />
        <KpiCard
          loading={workspaceLoading}
          label="Pending Manager Reviews"
          value={pendingReviews}
          unit={actions.length ? `of ${actions.length}` : ''}
          subtext={pendingReviews > 0 ? 'Requires manager decision before briefing' : 'No pending actions'}
          icon={ClipboardCheck}
          accent="amber"
        />
        <KpiCard
          loading={workspaceLoading}
          label="Verified Improvements"
          value={improvedVerifications}
          unit={verifications.length ? `of ${verifications.length} checked` : ''}
          subtext={verifications.length ? 'Measured from post-fix CSV uploads' : 'Run post-fix verification after repairs'}
          icon={ShieldCheck}
          accent="success"
        />
      </div>

      {/* Empty state if no active session or no anomalies run */}
      {!uploadId ? (
        <EmptyState
          icon={Upload}
          title="No active investigation session"
          description="Upload electricity (15-min kWh) or water balance (daily kL) CSV files alongside shift evidence to compute baselines and investigate anomalies."
          actionLabel="Go to Data Ingestion"
          actionTo="/"
        />
      ) : anomalies.length === 0 && !workspaceLoading ? (
        <EmptyState
          icon={AlertTriangle}
          title="Meter CSV uploaded — analysis not yet run"
          description="Your session data is ready. Run the deterministic baseline calculation and Nexus AI evidence linking on the AI Investigation screen."
          actionLabel="Open AI Investigation"
          actionTo="/analysis"
        />
      ) : (
        <>
          {/* Track Charts */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {energyAnoms.length > 0 && (
              <EnergyChart anomalies={energyAnoms} thresholdPct={thresholds?.anomaly_threshold_pct || 20} />
            )}
            {filteredAnomalies.some(a => a.track === 'water') && (
              <WaterChart
                anomalies={filteredAnomalies.filter(a => a.track === 'water')}
                thresholdKl={thresholds?.water_unaccounted_threshold_kl || 5.0}
              />
            )}
          </div>

          {/* Analytical Breakdown Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rl-card space-y-3 border-t-2 border-t-[#38BDF8]">
              <div>
                <h3 className="text-sm font-semibold text-[var(--rl-text)]">Anomaly Evidence Distribution</h3>
                <p className="text-xs text-[var(--rl-muted)]">Count by verified cause status</p>
              </div>
              <div className="h-56 w-full" role="img" aria-label="Anomaly distribution by cause status">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statusCounts} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#293548" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} stroke="#293548" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} stroke="#293548" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="count" name="Anomalies" radius={[4, 4, 0, 0]} maxBarSize={56}>
                      {statusCounts.map(entry => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rl-card space-y-3 border-t-2 border-t-[#38BDF8]">
              <div>
                <h3 className="text-sm font-semibold text-[var(--rl-text)]">Financial Loss Breakdown (₹)</h3>
                <p className="text-xs text-[var(--rl-muted)]">Tariff-weighted excess loss per flagged period</p>
              </div>
              {lossBreakdownData.length > 0 ? (
                <div className="h-56 w-full" role="img" aria-label="Financial loss breakdown by anomaly">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={lossBreakdownData} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#293548" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94A3B8' }} stroke="#293548" />
                      <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} stroke="#293548" unit=" ₹" width={64} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`₹${v}`, 'Est. Loss']} />
                      <Bar dataKey="cost" name="Estimated Loss (₹)" radius={[4, 4, 0, 0]} maxBarSize={56}>
                        {lossBreakdownData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.track === 'energy' ? '#F59E0B' : '#2DD4BF'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-56 flex items-center justify-center text-sm text-[var(--rl-muted)]">
                  No costed loss anomalies in the current filter.
                </div>
              )}
            </div>
          </div>

          {/* Priority Actions Preview Table */}
          {actions.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--rl-text)]">Top Recommended Actions</h3>
                <Link to="/review" className="text-xs font-semibold text-[#38BDF8] hover:underline inline-flex items-center gap-1">
                  Open Manager Review <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="rl-table-wrap">
                <table className="rl-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Track</th>
                      <th>Recommended Action</th>
                      <th>Equipment</th>
                      <th>Est. Cost</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {actions.slice(0, 5).map(act => (
                      <tr key={act.id}>
                        <td className="font-mono text-xs text-[var(--rl-muted)]">#{act.priority_rank}</td>
                        <td className="uppercase text-xs font-mono">
                          <span className={act.track === 'energy' ? 'text-[#F59E0B]' : 'text-[#2DD4BF]'}>
                            {act.track}
                          </span>
                        </td>
                        <td className="text-[var(--rl-text)] font-medium">{act.action_text}</td>
                        <td className="text-[var(--rl-muted)] text-xs">{act.equipment || '—'}</td>
                        <td className="font-mono text-xs">
                          {act.estimated_cost != null ? `₹${Number(act.estimated_cost).toFixed(2)}` : '—'}
                        </td>
                        <td><StatusBadge status={act.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
