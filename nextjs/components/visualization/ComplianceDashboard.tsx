'use client'
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import type { ComplianceRecord } from '@/types'

const COLORS = { COMPLIANT: '#22c55e', NON_COMPLIANT: '#ef4444' }

interface ComplianceDashboardProps {
  records: ComplianceRecord[]
}

export default function ComplianceDashboard({ records }: ComplianceDashboardProps) {
  if (!records.length) return <p className="text-gray-500 text-sm">No compliance data loaded.</p>

  // Pie chart data
  const compliantCount = records.filter(r => r['Compliance Status'] === 'COMPLIANT').length
  const nonCompliantCount = records.length - compliantCount
  const pieData = [
    { name: 'Compliant', value: compliantCount },
    { name: 'Non-Compliant', value: nonCompliantCount },
  ]

  // Bar chart: compliance by resource type
  const byType: Record<string, { compliant: number; nonCompliant: number }> = {}
  for (const r of records) {
    const type = r['Resource Type']?.split('::').slice(-1)[0] ?? 'Unknown'
    if (!byType[type]) byType[type] = { compliant: 0, nonCompliant: 0 }
    if (r['Compliance Status'] === 'COMPLIANT') byType[type].compliant++
    else byType[type].nonCompliant++
  }
  const barData = Object.entries(byType).map(([type, counts]) => ({
    type,
    Compliant: counts.compliant,
    'Non-Compliant': counts.nonCompliant,
  }))

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Summary cards */}
        <div className="bg-gray-800 rounded-lg p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-green-900 flex items-center justify-center text-green-400 font-bold text-lg">
            {compliantCount}
          </div>
          <div>
            <p className="text-green-400 font-semibold">Compliant</p>
            <p className="text-gray-400 text-sm">{Math.round(compliantCount / records.length * 100)}% of resources</p>
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-red-900 flex items-center justify-center text-red-400 font-bold text-lg">
            {nonCompliantCount}
          </div>
          <div>
            <p className="text-red-400 font-semibold">Non-Compliant</p>
            <p className="text-gray-400 text-sm">{Math.round(nonCompliantCount / records.length * 100)}% of resources</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie chart */}
        <div className="bg-gray-800 rounded-lg p-4">
          <h4 className="text-sm font-medium text-gray-300 mb-4">Overall Compliance</h4>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                {pieData.map((entry, i) => (
                  <Cell key={i} fill={i === 0 ? COLORS.COMPLIANT : COLORS.NON_COMPLIANT} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Bar chart */}
        <div className="bg-gray-800 rounded-lg p-4">
          <h4 className="text-sm font-medium text-gray-300 mb-4">Compliance by Resource Type</h4>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={barData} layout="vertical" margin={{ left: 16 }}>
              <XAxis type="number" tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <YAxis type="category" dataKey="type" tick={{ fill: '#9ca3af', fontSize: 11 }} width={80} />
              <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }} />
              <Legend />
              <Bar dataKey="Compliant" stackId="a" fill={COLORS.COMPLIANT} />
              <Bar dataKey="Non-Compliant" stackId="a" fill={COLORS.NON_COMPLIANT} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
