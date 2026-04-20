'use client'
import { useState } from 'react'
import { Play, ChevronDown, ChevronUp, CheckCircle, Loader2, Download, AlertCircle } from 'lucide-react'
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
  const [error, setError] = useState<string | null>(null)

  async function run() {
    if (!apiKey) return
    setRunning(true)
    setOutputs([])
    setCurrentAgent(null)
    setError(null)

    try {
      const res = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey }),
      })

      if (!res.ok) {
        const body = await res.text()
        throw new Error(body || `Server error ${res.status}`)
      }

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
          let event: AgentEvent
          try {
            event = JSON.parse(line.slice(6)) as AgentEvent
          } catch {
            continue // skip malformed SSE lines
          }

          if (event.agent === 'done') {
            setCurrentAgent(null)
            continue
          }

          setCurrentAgent(event.agent)

          if (event.content === '') {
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
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setRunning(false)
      setCurrentAgent(null)
    }
  }

  function downloadReport() {
    const engineer = outputs.find(o => o.agent === 'cloud_engineer')
    if (!engineer?.content) return
    const blob = new Blob([engineer.content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `security_recommendations_${new Date().toISOString().slice(0, 10)}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const allDone = outputs.length > 0 && outputs.every(o => o.done)

  return (
    <div>
      <div className="flex items-center gap-3">
        <button
          onClick={run}
          disabled={running || !apiKey}
          className="flex items-center gap-2 bg-green-700 hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          {running ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
          {running ? 'Running agents...' : 'Get Security Recommendations'}
        </button>

        {allDone && (
          <button
            onClick={downloadReport}
            className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Download size={16} />
            Download Report
          </button>
        )}
      </div>

      {!apiKey && (
        <p className="mt-2 text-xs text-yellow-500">Add your OpenAI API key in the sidebar to run the agents.</p>
      )}

      {error && (
        <div className="mt-3 flex items-start gap-2 text-sm text-red-400 bg-red-950/30 border border-red-800/50 rounded-lg px-3 py-2">
          <AlertCircle size={15} className="mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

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
