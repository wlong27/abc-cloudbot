'use client'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LabelList,
} from 'recharts'
import type { EC2Control } from '@/types'

const SEVERITY_COLORS: Record<string, string> = {
  Critical: '#ef4444',
  High: '#f97316',
  Medium: '#eab308',
  Low: '#22c55e',
  Informational: '#6b7280',
}

interface SeverityBreakdownProps {
  controls: EC2Control[]
}

export default function SeverityBreakdown({ controls }: SeverityBreakdownProps) {
  if (!controls.length) return <p className="text-gray-500 text-sm">No control data loaded.</p>

  const counts: Record<string, number> = {}
  for (const c of controls) {
    const sev = c.severity?.trim() || 'Unknown'
    counts[sev] = (counts[sev] ?? 0) + 1
  }

  const order = ['Critical', 'High', 'Medium', 'Low', 'Informational']
  const data = order
    .filter(s => counts[s])
    .map(s => ({ severity: s, count: counts[s] }))

  const unknownKeys = Object.keys(counts).filter(k => !order.includes(k))
  unknownKeys.forEach(k => data.push({ severity: k, count: counts[k] }))

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <h4 className="text-sm font-medium text-gray-300 mb-1">Security Controls by Severity</h4>
      <p className="text-xs text-gray-500 mb-4">{controls.length} total controls across {data.length} severity levels</p>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 40 }}>
          <XAxis type="number" tick={{ fill: '#9ca3af', fontSize: 11 }} />
          <YAxis type="category" dataKey="severity" tick={{ fill: '#9ca3af', fontSize: 12 }} width={100} />
          <Tooltip
            contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }}
            cursor={{ fill: 'rgba(255,255,255,0.05)' }}
          />
          <Bar dataKey="count" radius={[0, 4, 4, 0]}>
            <LabelList dataKey="count" position="right" style={{ fill: '#9ca3af', fontSize: 12 }} />
            {data.map((entry, i) => (
              <Cell key={i} fill={SEVERITY_COLORS[entry.severity] ?? '#6b7280'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
