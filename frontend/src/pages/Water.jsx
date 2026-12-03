import React from 'react'
import { Droplets, IndianRupee, AlertOctagon, Activity } from 'lucide-react'
import { useSession } from '../context/SessionContext.jsx'
import { KpiCard, EmptyState, StatusBadge } from '../components/ui/Primitives.jsx'
import WaterChart from '../components/WaterChart.jsx'
import AnomalyCard from '../components/AnomalyCard.jsx'

export default function WaterPage() {
  const { uploadId, anomalies, actions, thresholds, workspaceLoading } = useSession()

  const waterAnoms = anomalies.filter(a => a.track === 'water')
  const leaks = waterAnoms.filter(a => !a.anomaly_id.includes('CONFLICT'))
  const conflicts = waterAnoms.filter(a => a.anomaly_id.includes('CONFLICT'))
  const waterActions = actions.filter(a => a.track === 'water')

  const totalLossKl = leaks.reduce((s, a) => s + (a.excess_value || 0), 0)
  const totalCost = leaks.reduce((s, a) => s + (a.estimated_cost || 0), 0)
  const avgDailyUnaccounted = leaks.length
    ? leaks.reduce((s, a) => s + (a.actual_value || 0), 0) / leaks.length
    : 0

  if (!uploadId || waterAnoms.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--rl-text)] flex items-center gap-2">
            <Droplets className="w-5 h-5 text-[#2DD4BF]" /> Water Intelligence
          </h2>
          <p className="text-sm text-[var(--rl-muted)] mt-1">
            Daily water mass balance (intake − process − discharge), leak runs, and metering conflict detection.
          </p>
        </div>
        <EmptyState
          icon={Droplets}
          title={uploadId ? 'No flagged water anomalies in this session' : 'No water telemetry uploaded'}
          description={
            uploadId
              ? 'Upload a water balance CSV and run AI Investigation to analyze unaccounted water and meter conflicts.'
              : 'Upload a daily water balance CSV on the Data Ingestion screen to begin.'
          }
          actionLabel={uploadId ? 'Go to AI Investigation' : 'Upload Water CSV'}
          actionTo={uploadId ? '/analysis' : '/'}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--rl-text)] flex items-center gap-2">
          <Droplets className="w-5 h-5 text-[#2DD4BF]" /> Water Intelligence
        </h2>
        <p className="text-sm text-[var(--rl-muted)] mt-1">
          Mass balance: Unaccounted = Intake − Process − Discharge · Hurdle {thresholds?.water_unaccounted_threshold_kl || 5.0} kL/day
        </p>
      </div>

      {conflicts.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-xl border border-[#F87171]/40 bg-[#F87171]/10 text-sm"
        >
          <AlertOctagon className="w-5 h-5 text-[#F87171] mt-0.5 flex-shrink-0" />
          <div>
            <div className="font-semibold text-[#F87171]">
              {conflicts.length} Metering Conflict{conflicts.length > 1 ? 's' : ''} Detected
            </div>
            <p className="text-xs text-[var(--rl-muted)] mt-0.5">
              Recorded discharge exceeded intake (physically impossible). Inspect and recalibrate meters before hunting for leaks.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          loading={workspaceLoading}
          label="Avg Daily Unaccounted"
          value={leaks.length ? avgDailyUnaccounted.toFixed(1) : '—'}
          unit={leaks.length ? 'kL/day' : ''}
          subtext="Across flagged leak runs"
          icon={Activity}
          accent="teal"
        />
        <KpiCard
          loading={workspaceLoading}
          label="Total Water Lost"
          value={totalLossKl.toFixed(1)}
          unit="kL"
          subtext={`${leaks.length} leak event(s) above baseline`}
          icon={Droplets}
          accent="teal"
        />
        <KpiCard
          loading={workspaceLoading}
          label="Estimated Financial Loss"
          value={`₹${totalCost.toFixed(0)}`}
          subtext={`At ₹${thresholds?.water_tariff_per_kl || 45}/kL tariff`}
          icon={IndianRupee}
          accent="critical"
        />
        <KpiCard
          loading={workspaceLoading}
          label="Metering Conflicts"
          value={conflicts.length}
          unit="day(s)"
          subtext={conflicts.length ? 'Discharge > intake' : 'No metering conflicts'}
          icon={AlertOctagon}
          accent={conflicts.length ? 'critical' : 'success'}
        />
      </div>

      <WaterChart anomalies={waterAnoms} thresholdKl={thresholds?.water_unaccounted_threshold_kl || 5.0} />

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[var(--rl-text)]">
          Water Anomalies & Conflicts ({waterAnoms.length})
        </h3>
        <div className="space-y-3">
          {waterAnoms.map(a => (
            <AnomalyCard key={a.anomaly_id} anomaly={a} defaultExpanded />
          ))}
        </div>
      </div>

      {waterActions.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-[var(--rl-text)]">Water Corrective Actions</h3>
          <div className="rl-table-wrap">
            <table className="rl-table">
              <thead>
                <tr>
                  <th>Priority</th>
                  <th>Action</th>
                  <th>Equipment</th>
                  <th>Loss</th>
                  <th>Est. Cost</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {waterActions.map(act => (
                  <tr key={act.id}>
                    <td className="font-mono text-xs">#{act.priority_rank}</td>
                    <td className="font-medium text-[var(--rl-text)]">{act.action_text}</td>
                    <td className="text-xs text-[var(--rl-muted)]">{act.equipment || '—'}</td>
                    <td className="font-mono text-xs">{Number(act.estimated_loss || 0).toFixed(1)} kL</td>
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
