import React from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'

// One group per flagged shift: code baseline, +threshold line value, actual. Sorted by date.
export default function EnergyChart({ anomalies = [], thresholdPct = 20 }) {
  if (!anomalies || anomalies.length === 0) {
    return <div className="card text-center text-gray-400 py-12">No energy anomaly data available to plot.</div>
  }

  const data = [...anomalies]
    .sort((a, b) => (a.timestamp || '').localeCompare(b.timestamp || ''))
    .map(a => ({
      name: `${(a.timestamp || '').split('T')[0]} ${a.shift || ''}`,
      baseline: Number((a.baseline_value || 0).toFixed(1)),
      threshold: Number(((a.baseline_value || 0) * (1 + thresholdPct / 100)).toFixed(1)),
      actual: Number((a.actual_value || 0).toFixed(1)),
    }))

  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-800">Flagged shifts: actual vs. 4-week same-shift baseline</h3>
        <span className="text-xs text-gray-500">kWh per shift · computed by code</span>
      </div>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 20, bottom: 10, left: 10 }} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v, n) => [`${v} kWh`, n]} />
            <Legend verticalAlign="top" height={30} wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="baseline" name="Baseline" fill="#9ca3af" radius={[3, 3, 0, 0]} />
            <Bar dataKey="threshold" name={`Flag threshold (+${thresholdPct}%)`} fill="#fbbf24" radius={[3, 3, 0, 0]} />
            <Bar dataKey="actual" name="Actual" fill="#0f766e" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-gray-500">
        A shift is flagged when its actual use is at least {thresholdPct}% above the average of the same shift on the
        same weekday over the previous 4 weeks.
      </p>
    </div>
  )
}
