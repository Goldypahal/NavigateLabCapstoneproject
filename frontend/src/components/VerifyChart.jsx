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

export default function VerifyChart({ result }) {
  if (!result) return null
  const unit = result.track === 'water' ? 'kL' : 'kWh'
  const postColor =
    result.verdict === 'improved' ? '#22C55E' : result.verdict === 'worsened' ? '#F87171' : '#38BDF8'

  const data = [
    {
      name: `Action #${result.action_id}`,
      baseline: Number((result.baseline_avg || 0).toFixed(2)),
      postfix: Number((result.postfix_avg || 0).toFixed(2)),
    },
  ]

  return (
    <div className="rl-card space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[var(--rl-text)]">
          Before vs. After Period Comparison ({unit})
        </h3>
        <span className="text-xs font-mono text-[var(--rl-muted)]">Deterministic code comparison</span>
      </div>
      <div className="h-56 w-full" role="img" aria-label="Before and after verification comparison chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 20, bottom: 8, left: 4 }} barGap={12}>
            <CartesianGrid strokeDasharray="3 3" stroke="#293548" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94A3B8' }} stroke="#293548" />
            <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} stroke="#293548" unit={` ${unit}`} width={76} />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v, n) => [`${v} ${unit}`, n]} />
            <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: '12px', color: '#94A3B8' }} />
            <Bar dataKey="baseline" name={`Baseline Avg (${unit})`} fill="#64748B" radius={[4, 4, 0, 0]} maxBarSize={72} />
            <Bar dataKey="postfix" name={`Post-Fix Avg (${unit})`} fill={postColor} radius={[4, 4, 0, 0]} maxBarSize={72} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
