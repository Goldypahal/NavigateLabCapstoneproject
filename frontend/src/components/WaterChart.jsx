import React from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts'

const TOOLTIP_STYLE = {
  backgroundColor: '#151F30',
  border: '1px solid #293548',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
}

export default function WaterChart({ anomalies = [], thresholdKl = 5.0 }) {
  if (!anomalies || anomalies.length === 0) {
    return (
      <div className="rl-card text-center py-10 text-sm text-[var(--rl-muted)]">
        No flagged water balance anomalies in this upload to plot.
      </div>
    )
  }

  const data = [...anomalies]
    .sort((a, b) => (a.timestamp || '').localeCompare(b.timestamp || ''))
    .map(a => ({
      name: a.timestamp ? a.timestamp.split('T')[0] : a.anomaly_id,
      unaccounted: Number((a.actual_value || 0).toFixed(1)),
      baseline: Number((a.baseline_value || 0).toFixed(1)),
      excess: Number((a.excess_value || 0).toFixed(1)),
    }))

  return (
    <div className="rl-card space-y-3 border-t-2 border-t-[#2DD4BF]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--rl-text)]">
            Water Balance & Unaccounted Loss Events
          </h3>
          <p className="text-xs text-[var(--rl-muted)]">
            Unaccounted = Intake − Process − Discharge (kL) · Negative values indicate metering conflicts
          </p>
        </div>
        <span className="rl-badge bg-[#2DD4BF]/15 text-[#2DD4BF] border-[#2DD4BF]/35 font-mono">
          {thresholdKl} kL/day hurdle
        </span>
      </div>

      <div className="h-72 w-full" role="img" aria-label="Water unaccounted versus excess loss bar chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 16, bottom: 8, left: 4 }} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="#293548" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} stroke="#293548" />
            <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} stroke="#293548" unit=" kL" width={68} />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v, n) => [`${v} kL`, n]} />
            <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: '12px', color: '#94A3B8' }} />
            <ReferenceLine y={0} stroke="#475569" />
            <ReferenceLine
              y={thresholdKl}
              stroke="#F87171"
              strokeDasharray="4 4"
              label={{ value: `${thresholdKl} kL/d threshold`, fill: '#F87171', fontSize: 10, position: 'insideTopRight' }}
            />
            <Bar dataKey="baseline" name="Normal Baseline Loss (kL/d)" fill="#64748B" radius={[4, 4, 0, 0]} />
            <Bar dataKey="unaccounted" name="Daily Unaccounted (kL/d)" fill="#2DD4BF" radius={[4, 4, 0, 0]} />
            <Bar dataKey="excess" name="Total Run Loss (kL)" fill="#38BDF8" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
