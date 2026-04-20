'use client'
import { useState } from 'react'
import dynamic from 'next/dynamic'
import Sidebar from '@/components/Sidebar'
import DataSourceSelector from '@/components/DataSourceSelector'
import ChatInterface from '@/components/ChatInterface'
import AgentRecommendations from '@/components/AgentRecommendations'
import ComplianceDashboard from '@/components/visualization/ComplianceDashboard'
import SeverityBreakdown from '@/components/visualization/SeverityBreakdown'
import type { EC2Control, ComplianceRecord, AWSEnvironmentRecord, AWSCredentials, EC2Instance } from '@/types'

// React Flow requires browser APIs — load client-side only
const ResourceTopologyGraph = dynamic(
  () => import('@/components/visualization/ResourceTopologyGraph'),
  { ssr: false }
)

const DISCLAIMER = `IMPORTANT NOTICE: This web application is a proof-of-concept prototype. The information provided here is NOT intended for actual usage and should not be relied upon for making any decisions. The LLM may generate inaccurate or incorrect information. Always consult with qualified professionals for accurate and personalized advice.`

type VisTab = 'compliance' | 'topology' | 'severity'

export default function HomePage() {
  const [openAiKey, setOpenAiKey] = useState('')
  const [awsAccessKeyId, setAwsAccessKeyId] = useState('')
  const [awsSecretAccessKey, setAwsSecretAccessKey] = useState('')
  const [awsSessionToken, setAwsSessionToken] = useState('')

  const [controls, setControls] = useState<EC2Control[]>([])
  const [compliance, setCompliance] = useState<ComplianceRecord[]>([])
  const [environment, setEnvironment] = useState<AWSEnvironmentRecord[]>([])
  const [liveInstances] = useState<EC2Instance[]>([])
  const [dataLoaded, setDataLoaded] = useState(false)

  const [disclaimerOpen, setDisclaimerOpen] = useState(false)
  const [visTab, setVisTab] = useState<VisTab>('compliance')

  const awsCreds: AWSCredentials = {
    accessKeyId: awsAccessKeyId,
    secretAccessKey: awsSecretAccessKey,
    sessionToken: awsSessionToken,
  }

  function handleDataLoaded(data: {
    controls: EC2Control[]
    compliance: ComplianceRecord[]
    environment: AWSEnvironmentRecord[]
  }) {
    setControls(data.controls)
    setCompliance(data.compliance)
    setEnvironment(data.environment)
    setDataLoaded(true)
  }

  // Build lightweight EC2Instance objects from environment records for topology
  const topologyInstances: EC2Instance[] = liveInstances.length > 0
    ? liveInstances
    : environment.map(e => {
        const sgMatches = [...e.content.matchAll(/GroupId=(\S+?)\s+(?:with\s+)?GroupName=(\S+)/g)]
        const sgs = sgMatches.map(m => ({
          SecurityGroupId: m[1].replace(/,$/,''),
          SecurityGroupName: m[2].replace(/,$/,''),
          IngressRules: [],
          EgressRules: [],
        }))
        return { instanceId: e.instanceId, securityGroups: sgs }
      })

  return (
    <div className="flex min-h-screen bg-gray-900">
      <Sidebar
        openAiKey={openAiKey}
        onOpenAiKeyChange={setOpenAiKey}
        awsAccessKeyId={awsAccessKeyId}
        onAwsAccessKeyIdChange={setAwsAccessKeyId}
        awsSecretAccessKey={awsSecretAccessKey}
        onAwsSecretAccessKeyChange={setAwsSecretAccessKey}
        awsSessionToken={awsSessionToken}
        onAwsSessionTokenChange={setAwsSessionToken}
      />

      <main className="ml-64 flex-1 p-6 max-w-5xl">
        {/* Disclaimer */}
        <div className="mb-4 border border-yellow-700/50 rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setDisclaimerOpen(o => !o)}
            className="w-full flex items-center justify-between px-4 py-2 bg-yellow-900/20 text-yellow-300 text-sm"
          >
            <span>ℹ️ Disclaimer</span>
            <span className="text-xs">{disclaimerOpen ? '▲' : '▼'}</span>
          </button>
          {disclaimerOpen && (
            <p className="px-4 py-3 text-sm text-yellow-200/80 bg-yellow-950/20">{DISCLAIMER}</p>
          )}
        </div>

        <div className="mb-5 bg-yellow-900/20 border border-yellow-700/40 rounded-lg px-4 py-2">
          <p className="text-yellow-400 text-sm">⚠️ For data sources classified up to OFFICIAL(CLOSED)/NON-SENSITIVE only.</p>
        </div>

        <h1 className="text-2xl font-bold text-white mb-6">CloudBot</h1>

        {/* ── Data Sources ── */}
        <section className="mb-8">
          <h2 className="text-base font-semibold text-gray-200 mb-3 pb-2 border-b border-gray-700">
            1. Data Sources
          </h2>
          <DataSourceSelector apiKey={openAiKey} awsCreds={awsCreds} onDataLoaded={handleDataLoaded} />
        </section>

        {/* ── Visualizations (shown once data is loaded) ── */}
        {dataLoaded && (
          <section className="mb-8">
            <h2 className="text-base font-semibold text-gray-200 mb-3 pb-2 border-b border-gray-700">
              2. Visualize Resources
            </h2>
            <div className="flex gap-2 mb-4">
              {([
                ['compliance', 'Compliance Overview'],
                ['topology', 'Resource Topology'],
                ['severity', 'Control Severity'],
              ] as [VisTab, string][]).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setVisTab(key)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    visTab === key
                      ? 'bg-indigo-700 text-white'
                      : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {visTab === 'compliance' && <ComplianceDashboard records={compliance} />}
            {visTab === 'topology' && (
              <ResourceTopologyGraph instances={topologyInstances} compliance={compliance} />
            )}
            {visTab === 'severity' && <SeverityBreakdown controls={controls} />}
          </section>
        )}

        {/* ── Agentic Recommendations ── */}
        <section className="mb-8">
          <h2 className="text-base font-semibold text-gray-200 mb-3 pb-2 border-b border-gray-700">
            3. Agentic Recommendations
          </h2>
          <AgentRecommendations apiKey={openAiKey} />
        </section>

        {/* ── Chat ── */}
        <section className="border border-gray-700 rounded-xl p-5 mb-8">
          <h2 className="text-base font-semibold text-gray-200 mb-4">
            4. Chat with Bot
          </h2>
          <div className="h-[440px] flex flex-col">
            <ChatInterface apiKey={openAiKey} />
          </div>
        </section>
      </main>
    </div>
  )
}
