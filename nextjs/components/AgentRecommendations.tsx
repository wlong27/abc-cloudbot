'use client'
import { useState } from 'react'
import { Play, ChevronDown, ChevronUp, CheckCircle, Loader2 } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import type { AgentEvent } from '@/types'

const AGENT_LABELS: Record<string, string> = {
  security_architect: '🔒 Security Architect',
  im8_auditor: '📋 IM8 Auditor',
  cloud_engineer: '🔧 Cloud Engineer',
}

interface AgentOutput {
  agent: string
  content: string
  done: boolean
}

interface AgentRecommendationsProps {
  apiKey: string
}

export default function AgentRecommendations({ apiKey }: AgentRecommendationsProps) {
  const [running, setRunning] = useState(false)
  const [outputs, setOutputs] = useState<AgentOutput[]>([])
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [currentAgent, setCurrentAgent] = useState<string | null>(null)

  async function run() {
    if (!apiKey) return
    setRunning(true)
    setOutputs([])
    setCurrentAgent(null)

    try {
      const res = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey }),
      })

      if (!res.ok) throw new Error(await res.text())
      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const event: AgentEvent = JSON.parse(line.slice(6))

          if (event.agent === 'done') {
            setCurrentAgent(null)
            continue
          }

          setCurrentAgent(event.agent)

          if (event.content === '') {
            // New agent starting
            setOutputs(prev => {
              if (prev.some(o => o.agent === event.agent)) return prev
              return [...prev, { agent: event.agent, content: '', done: false }]
            })
            setExpanded(prev => ({ ...prev, [event.agent]: true }))
          } else {
            setOutputs(prev => prev.map(o =>
              o.agent === event.agent ? { ...o, content: o.content + event.content } : o
            ))
          }
        }
      }

      setOutputs(prev => prev.map(o => ({ ...o, done: true })))
    } catch (e) {
      console.error(e)
    } finally {
      setRunning(false)
      setCurrentAgent(null)
    }
  }

  return (
    <div>
      <button
        onClick={run}
        disabled={running || !apiKey}
        className="flex items-center gap-2 bg-green-700 hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
      >
        {running ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
        {running ? 'Running agents...' : 'Get Security Recommendations'}
      </button>

      {outputs.length > 0 && (
        <div className="mt-4 space-y-3">
          {outputs.map(output => (
            <div key={output.agent} className="border border-gray-700 rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => setExpanded(prev => ({ ...prev, [output.agent]: !prev[output.agent] }))}
                className="w-full flex items-center justify-between px-4 py-3 bg-gray-800 text-sm font-medium text-gray-200 hover:bg-gray-750"
              >
                <span className="flex items-center gap-2">
                  {output.done
                    ? <CheckCircle size={16} className="text-green-500" />
                    : currentAgent === output.agent
                      ? <Loader2 size={16} className="animate-spin text-blue-400" />
                      : null
                  }
                  {AGENT_LABELS[output.agent] ?? output.agent}
                </span>
                {expanded[output.agent] ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {expanded[output.agent] && (
                <div className="px-4 py-3 bg-gray-900 text-sm text-gray-300 max-h-96 overflow-y-auto">
                  <div className="prose prose-invert prose-sm max-w-none">
                    <ReactMarkdown>{output.content || '▋'}</ReactMarkdown>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
