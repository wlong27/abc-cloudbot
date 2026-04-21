'use client'
import { useState } from 'react'
import { Eye, EyeOff, Shield } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SidebarProps {
  openAiKey: string
  onOpenAiKeyChange: (key: string) => void
  awsAccessKeyId: string
  onAwsAccessKeyIdChange: (v: string) => void
  awsSecretAccessKey: string
  onAwsSecretAccessKeyChange: (v: string) => void
  awsSessionToken: string
  onAwsSessionTokenChange: (v: string) => void
  awsRegion: string
  onAwsRegionChange: (v: string) => void
  regions: { value: string; label: string }[]
}

function SecretInput({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="mb-3">
      <label className="block text-xs font-medium text-gray-300 mb-1">{label}</label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder ?? ''}
          className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-sm text-white pr-9 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <button
          type="button"
          onClick={() => setShow(s => !s)}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
        >
          {show ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      </div>
    </div>
  )
}

export default function Sidebar(props: SidebarProps) {
  const [awsOpen, setAwsOpen] = useState(false)

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-gray-800 border-r border-gray-700 flex flex-col overflow-y-auto z-10">
      <div className="p-4 border-b border-gray-700 flex items-center gap-2">
        <Shield size={20} className="text-blue-400" />
        <span className="font-bold text-white">CloudBot</span>
      </div>

      <nav className="p-4 border-b border-gray-700">
        <a href="/" className="block px-3 py-2 rounded text-sm text-gray-300 hover:bg-gray-700 hover:text-white">Home</a>
        <a href="/about" className="block px-3 py-2 rounded text-sm text-gray-300 hover:bg-gray-700 hover:text-white mt-1">About Us</a>
        <a href="/methodology" className="block px-3 py-2 rounded text-sm text-gray-300 hover:bg-gray-700 hover:text-white mt-1">Methodology</a>
      </nav>

      <div className="p-4 flex-1">
        <p className="text-xs text-gray-400 mb-3 font-medium uppercase tracking-wider">API Keys</p>

        <SecretInput
          label="OpenAI API Key"
          value={props.openAiKey}
          onChange={props.onOpenAiKeyChange}
          placeholder="sk-..."
        />

        <button
          type="button"
          onClick={() => setAwsOpen(o => !o)}
          className="w-full text-left text-xs font-medium text-gray-400 hover:text-gray-200 flex items-center justify-between py-2"
        >
          <span>AWS Credentials</span>
          <span className={cn('transition-transform', awsOpen && 'rotate-180')}>▾</span>
        </button>

        {awsOpen && (
          <div className="mt-1">
            <SecretInput label="Access Key ID" value={props.awsAccessKeyId} onChange={props.onAwsAccessKeyIdChange} />
            <SecretInput label="Secret Access Key" value={props.awsSecretAccessKey} onChange={props.onAwsSecretAccessKeyChange} />
            <SecretInput label="Session Token" value={props.awsSessionToken} onChange={props.onAwsSessionTokenChange} />

            <div className="mb-3">
              <label className="block text-xs font-medium text-gray-300 mb-1">AWS Region</label>
              <select
                value={props.awsRegion}
                onChange={e => props.onAwsRegionChange(e.target.value)}
                className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {props.regions.map(r => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-gray-700">
        <p className="text-xs text-yellow-400">⚠️ For data classified up to OFFICIAL(CLOSED)/NON-SENSITIVE only.</p>
      </div>
    </aside>
  )
}
