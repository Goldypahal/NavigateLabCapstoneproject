import React, { useState } from 'react'
import { Zap, IndianRupee, AlertTriangle, TrendingUp } from 'lucide-react'
import { useSession } from '../context/SessionContext.jsx'
import { KpiCard, EmptyState, StatusBadge } from '../components/ui/Primitives.jsx'
import EnergyChart from '../components/EnergyChart.jsx'
import AnomalyCard from '../components/AnomalyCard.jsx'

export default function EnergyPage() {
  const { uploadId, anomalies, actions, thresholds, workspaceLoading } = useSession()
  const [shiftFilter, setShiftFilter] = useState('all')

  const energyAnoms = anomalies.filter(a => a.track === 'energy')
  const visible = energyAnoms.filter(a => shiftFilter === 'all' || a.shift === shiftFilter)
  const energyActions = actions.filter(a => a.track === 'energy')

  const totalActual = visible.reduce((s, a) => s + (a.actual_value || 0), 0)
  const totalBaseline = visible.reduce((s, a) => s + (a.baseline_value || 0), 0)
  const totalExcess = visible.reduce((s, a) => s + (a.excess_value || 0), 0)
  const totalCost = visible.reduce((s, a) => s + (a.estimated_cost || 0), 0)

  if (!uploadId || energyAnoms.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--rl-text)] flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#F59E0B]" /> Energy Intelligence
          </h2>
          <p className="text-sm text-[var(--rl-muted)] mt-1">
            Shift-level electricity baselines, time-of-day tariff impact, and equipment fault attribution.
          </p>
        </div>
        <EmptyState
          icon={Zap}
          title={uploadId ? 'No flagged energy anomalies in this session' : 'No energy telemetry uploaded'}
          description={
            uploadId
              ? 'Upload an energy CSV and run AI Investigation, or inspect the Analysis tab if you have only run the water track.'
              : 'Upload a 15-minute kWh CSV on the Data Ingestion screen to compute 4-week same-shift baselines.'
          }
          actionLabel={uploadId ? 'Go to AI Investigation' : 'Upload Energy CSV'}
          actionTo={uploadId ? '/analysis' : '/'}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--rl-text)] flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#F59E0B]" /> Energy Intelligence
          </h2>
          <p className="text-sm text-[var(--rl-muted)] mt-1">
            4-week same-shift, same-weekday baseline comparison · Threshold +{thresholds?.anomaly_threshold_pct || 20}%
          </p>
        </div>
        <select
          aria-label="Filter energy anomalies by shift"
          value={shiftFilter}
          onChange={e => setShiftFilter(e.target.value)}
          className="rl-input text-xs py-1.5"
        >
          <option value="all">All Shifts ({energyAnoms.length})</option>
          <option value="day">Day Shift</option>
          <option value="evening">Evening Shift</option>
          <option value="night">Night Shift</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          loading={workspaceLoading}
          label="Flagged Shift Usage"
          value={totalActual.toFixed(1)}
          unit="kWh"
          subtext={`vs ${totalBaseline.toFixed(1)} kWh baseline`}
          icon={Zap}
          accent="amber"
        />
        <KpiCard
          loading={workspaceLoading}
          label="Avoidable Excess"
          value={totalExcess.toFixed(1)}
          unit="kWh"
          subtext="Σ(actual − baseline) in code"
          icon={TrendingUp}
          accent="critical"
        />
        <KpiCard
          loading={workspaceLoading}
          label="Time-of-Day Loss"
          value={`₹${totalCost.toFixed(0)}`}
          subtext="Peak/off-peak blended shift rate"
          icon={IndianRupee}
          accent="amber"
        />
        <KpiCard
          loading={workspaceLoading}
          label="Flagged Shifts"
          value={visible.length}
          unit="shifts"
          subtext={`${energyActions.length} corrective action(s)`}
          icon={AlertTriangle}
          accent="cyan"
        />
      </div>

      <EnergyChart anomalies={visible} thresholdPct={thresholds?.anomaly_threshold_pct || 20} />

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[var(--rl-text)]">
          Detected Energy Abnormalities ({visible.length})
        </h3>
        <div className="space-y-3">
          {visible.map(a => (
            <AnomalyCard key={a.anomaly_id} anomaly={a} defaultExpanded />
          ))}
        </div>
      </div>

      {energyActions.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-[var(--rl-text)]">Energy Corrective Actions</h3>
          <div className="rl-table-wrap">
            <table className="rl-table">
              <thead>
                <tr>
                  <th>Priority</th>
                  <th>Action</th>
                  <th>Equipment</th>
                  <th>Excess</th>
                  <th>Est. Cost</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {energyActions.map(act => (
                  <tr key={act.id}>
                    <td className="font-mono text-xs">#{act.priority_rank}</td>
                    <td className="font-medium text-[var(--rl-text)]">{act.action_text}</td>
                    <td className="text-xs text-[var(--rl-muted)]">{act.equipment || '—'}</td>
                    <td className="font-mono text-xs">{Number(act.estimated_loss || 0).toFixed(1)} kWh</td>
                    <td className="font-mono text-xs">₹{Number(act.estimated_cost || 0).toFixed(2)}</td>
                    <td><StatusBadge status={act.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
