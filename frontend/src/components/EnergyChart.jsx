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
} from 'recharts'

const TOOLTIP_STYLE = {
  backgroundColor: '#151F30',
  border: '1px solid #293548',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
}

export default function EnergyChart({ anomalies = [], thresholdPct = 20 }) {
  if (!anomalies || anomalies.length === 0) {
    return (
      <div className="rl-card text-center py-10 text-sm text-[var(--rl-muted)]">
        No flagged energy shifts in this upload to plot.
      </div>
    )
  }

  const data = [...anomalies]
    .sort((a, b) => (a.timestamp || '').localeCompare(b.timestamp || ''))
    .map(a => ({
      name: `${(a.timestamp || '').split('T')[0]} ${a.shift || ''}`.trim(),
      baseline: Number((a.baseline_value || 0).toFixed(1)),
      threshold: Number(((a.baseline_value || 0) * (1 + thresholdPct / 100)).toFixed(1)),
      actual: Number((a.actual_value || 0).toFixed(1)),
    }))

  return (
    <div className="rl-card space-y-3 border-t-2 border-t-[#F59E0B]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--rl-text)]">
            Flagged Shifts: Actual vs. 4-Week Same-Shift Baseline
          </h3>
          <p className="text-xs text-[var(--rl-muted)]">
            Deterministic shift totals (kWh) · Night shift 22:00–06:00 kept whole
          </p>
        </div>
        <span className="rl-badge bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/35 font-mono">
          +{thresholdPct}% threshold
        </span>
      </div>

      <div className="h-72 w-full" role="img" aria-label="Energy shift actual versus baseline bar chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 16, bottom: 8, left: 4 }} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="#293548" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} stroke="#293548" />
            <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} stroke="#293548" unit=" kWh" width={72} />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v, n) => [`${v} kWh`, n]} />
            <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: '12px', color: '#94A3B8' }} />
            <Bar dataKey="baseline" name="4-Week Baseline" fill="#64748B" radius={[4, 4, 0, 0]} />
            <Bar dataKey="threshold" name={`Flag Threshold (+${thresholdPct}%)`} fill="#FBBF24" radius={[4, 4, 0, 0]} />
            <Bar dataKey="actual" name="Actual Consumption" fill="#F59E0B" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
