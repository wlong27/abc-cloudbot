'use client'
import { useState } from 'react'
import { CheckCircle, Loader2, Upload } from 'lucide-react'
import ResourceTable from './ResourceTable'
import type { EC2Control, ComplianceRecord, AWSEnvironmentRecord, AWSCredentials } from '@/types'

interface DataSourceSelectorProps {
  apiKey: string
  awsCreds: AWSCredentials
  onDataLoaded: (data: {
    controls: EC2Control[]
    compliance: ComplianceRecord[]
    environment: AWSEnvironmentRecord[]
  }) => void
}

export default function DataSourceSelector({ apiKey, awsCreds, onDataLoaded }: DataSourceSelectorProps) {
  const [mode, setMode] = useState<'mock' | 'live'>('mock')
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Mock data state
  const [controls, setControls] = useState<EC2Control[]>([])
  const [compliance, setCompliance] = useState<ComplianceRecord[]>([])
  const [environment, setEnvironment] = useState<AWSEnvironmentRecord[]>([])

  // Live data state
  const [liveControls, setLiveControls] = useState(false)
  const [liveCompliance, setLiveCompliance] = useState(false)
  const [liveAws, setLiveAws] = useState(false)
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [liveScrapeCount, setLiveScrapeCount] = useState(0)
  const [liveAwsAlias, setLiveAwsAlias] = useState('')

  async function loadMockData() {
    if (!apiKey) { setError('Add your OpenAI API key first.'); return }
    setLoading(true)
    setError(null)
    setStatus('Embedding mock data…')
    try {
      // Fetch the raw files to display in tables
      const [c, e, csvText] = await Promise.all([
        fetch('/data/aws_ec2_controls.json').then(r => r.json()),
        fetch('/data/aws_environment.json').then(r => r.json()),
        fetch('/data/cloudscape_report.csv').then(r => r.text()),
      ])

      // Parse CSV
      const Papa = (await import('papaparse')).default
      const { data: comp } = Papa.parse<ComplianceRecord>(csvText, { header: true, skipEmptyLines: true })

      setControls(c)
      setCompliance(comp)
      setEnvironment(e)

      // Embed into vector store
      const res = await fetch('/api/embed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'mock', apiKey, reset: true }),
      })
      const { count, error: err } = await res.json()
      if (err) throw new Error(err)
      setStatus(`✓ Embedded ${count} documents into vector store.`)
      onDataLoaded({ controls: c, compliance: comp, environment: e })
    } catch (e) {
      setError(String(e))
      setStatus(null)
    } finally {
      setLoading(false)
    }
  }

  async function loadLiveControls() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/scrape', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) })
      const { controls: scraped, count, error: err } = await res.json()
      if (err) throw new Error(err)
      setLiveScrapeCount(count)
      setControls(scraped)
      if (apiKey) {
        await fetch('/api/embed', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'mock', apiKey }),
        })
      }
      onDataLoaded({ controls: scraped, compliance, environment })
    } catch (e) {
      setError(String(e))
    } finally {
      setLoading(false)
    }
  }

  async function loadCsvCompliance() {
    if (!csvFile || !apiKey) return
    setLoading(true)
    try {
      const text = await csvFile.text()
      const Papa = (await import('papaparse')).default
      const { data: comp } = Papa.parse<ComplianceRecord>(text, { header: true, skipEmptyLines: true })
      setCompliance(comp)
      await fetch('/api/embed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'csv', data: text, apiKey }),
      })
      onDataLoaded({ controls, compliance: comp, environment })
    } catch (e) {
      setError(String(e))
    } finally {
      setLoading(false)
    }
  }

  async function loadAwsData() {
    if (!awsCreds.accessKeyId || !awsCreds.secretAccessKey) {
      setError('Missing AWS credentials. Add them in the sidebar.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/aws', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credentials: awsCreds }),
      })
      const { instances, alias, llmData, error: err } = await res.json()
      if (err) throw new Error(err)
      setLiveAwsAlias(alias ?? 'AWS account')
      setEnvironment(llmData)
      if (apiKey) {
        await fetch('/api/embed', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'aws', credentials: awsCreds, apiKey }),
        })
      }
      onDataLoaded({ controls, compliance, environment: llmData })
    } catch (e) {
      setError(String(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      {/* Mode tabs */}
      <div className="flex gap-2 mb-4">
        {(['mock', 'live'] as const).map(m => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${mode === m ? 'bg-blue-700 text-white' : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'}`}
          >
            {m === 'mock' ? 'Mock Data' : 'Live Data'}
          </button>
        ))}
      </div>

      {mode === 'mock' && (
        <div>
          <p className="text-sm text-gray-400 mb-3">Load pre-built sample data to explore the app.</p>
          <button
            onClick={loadMockData}
            disabled={loading || !apiKey}
            className="flex items-center gap-2 bg-blue-700 hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            {loading ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle size={15} />}
            Load Mock Data
          </button>
        </div>
      )}

      {mode === 'live' && (
        <div className="space-y-4">
          <p className="text-sm text-gray-400">Select data sources to load.</p>

          {/* AWS Security Hub */}
          <div className="flex items-start gap-3">
            <input type="checkbox" id="cb-controls" checked={liveControls} onChange={e => setLiveControls(e.target.checked)} className="mt-1" />
            <div className="flex-1">
              <label htmlFor="cb-controls" className="text-sm text-blue-400 cursor-pointer hover:underline">
                AWS Security Hub EC2 Controls
              </label>
              {liveControls && (
                <button onClick={loadLiveControls} disabled={loading} className="mt-2 flex items-center gap-1 text-xs bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded text-white disabled:opacity-50">
                  {loading ? <Loader2 size={12} className="animate-spin" /> : null}
                  Fetch {liveScrapeCount > 0 ? `(${liveScrapeCount} controls loaded)` : ''}
                </button>
              )}
            </div>
          </div>

          {/* CloudScape CSV */}
          <div className="flex items-start gap-3">
            <input type="checkbox" id="cb-csv" checked={liveCompliance} onChange={e => setLiveCompliance(e.target.checked)} className="mt-1" />
            <div className="flex-1">
              <label htmlFor="cb-csv" className="text-sm text-blue-400 cursor-pointer hover:underline">
                CloudSCAPE Report (CSV)
              </label>
              {liveCompliance && (
                <div className="mt-2 flex items-center gap-2">
                  <label className="flex items-center gap-2 cursor-pointer bg-gray-700 hover:bg-gray-600 px-3 py-1.5 rounded text-xs text-white">
                    <Upload size={12} />
                    {csvFile ? csvFile.name : 'Upload CSV'}
                    <input type="file" accept=".csv" className="hidden" onChange={e => setCsvFile(e.target.files?.[0] ?? null)} />
                  </label>
                  {csvFile && (
                    <button onClick={loadCsvCompliance} disabled={loading} className="text-xs bg-blue-700 hover:bg-blue-600 px-3 py-1.5 rounded text-white disabled:opacity-50">
                      Embed
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* AWS Account */}
          <div className="flex items-start gap-3">
            <input type="checkbox" id="cb-aws" checked={liveAws} onChange={e => setLiveAws(e.target.checked)} className="mt-1" />
            <div className="flex-1">
              <label htmlFor="cb-aws" className="text-sm text-blue-400 cursor-pointer hover:underline">
                AWS Account
              </label>
              {liveAws && (
                <button onClick={loadAwsData} disabled={loading} className="mt-2 flex items-center gap-1 text-xs bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded text-white disabled:opacity-50">
                  {loading ? <Loader2 size={12} className="animate-spin" /> : null}
                  Fetch EC2 data {liveAwsAlias ? `(${liveAwsAlias})` : ''}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {status && <p className="mt-3 text-sm text-green-400">{status}</p>}
      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

      {/* Data tables */}
      {controls.length > 0 && (
        <div className="mt-4">
          <ResourceTable title="EC2 Security Controls" data={controls} />
        </div>
      )}
      {compliance.length > 0 && (
        <div className="mt-2">
          <ResourceTable title="CloudScape Compliance Report" data={compliance} />
        </div>
      )}
      {environment.length > 0 && (
        <div className="mt-2">
          <ResourceTable title="AWS Environment" data={environment} />
        </div>
      )}
    </div>
  )
}
