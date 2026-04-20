'use client'
import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

interface ResourceTableProps {
  title: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any[]
  defaultExpanded?: boolean
}

export default function ResourceTable({ title, data, defaultExpanded = false }: ResourceTableProps) {
  const [expanded, setExpanded] = useState(defaultExpanded)

  if (!data.length) return null
  const columns = Object.keys(data[0])

  return (
    <div className="border border-gray-700 rounded-lg overflow-hidden mb-4">
      <button
        type="button"
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-800 text-sm font-medium text-gray-200 hover:bg-gray-750"
      >
        <span>{title} <span className="text-gray-400 font-normal">({data.length} rows)</span></span>
        {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {expanded && (
        <div className="overflow-x-auto max-h-72 overflow-y-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-gray-900 sticky top-0">
              <tr>
                {columns.map(col => (
                  <th key={col} className="px-3 py-2 text-gray-400 font-medium whitespace-nowrap border-b border-gray-700">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => {
                // Use a stable key: first column value + index to avoid collisions
                const stableKey = `${String(row[columns[0]] ?? '')}-${i}`
                return (
                <tr key={stableKey} className={i % 2 === 0 ? 'bg-gray-850' : 'bg-gray-800'}>
                  {columns.map(col => (
                    <td key={col} className="px-3 py-2 text-gray-300 border-b border-gray-700/50 max-w-xs truncate" title={String(row[col] ?? '')}>
                      {String(row[col] ?? '')}
                    </td>
                  ))}
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
