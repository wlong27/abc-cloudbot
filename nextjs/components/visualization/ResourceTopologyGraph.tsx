'use client'
import { useCallback, useState } from 'react'
import {
  ReactFlow, Background, Controls, MiniMap,
  type Node, type Edge, type NodeTypes,
  Handle, Position,
  useNodesState, useEdgesState,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Shield, Server, ArrowRightLeft } from 'lucide-react'
import type { EC2Instance, ComplianceRecord } from '@/types'

// ─── Custom node components ─────────────────────────────────────────────────

function EC2Node({ data }: { data: Record<string, unknown> }) {
  const status = data.complianceStatus as string
  const color = status === 'COMPLIANT' ? '#22c55e' : status === 'NON_COMPLIANT' ? '#ef4444' : status === 'MIXED' ? '#f97316' : '#6b7280'
  return (
    <div style={{ borderColor: color }} className="bg-gray-800 border-2 rounded-lg px-3 py-2 min-w-[140px] shadow-lg">
      <Handle type="source" position={Position.Right} style={{ background: color }} />
      <div className="flex items-center gap-2">
        <Server size={14} style={{ color }} />
        <span className="text-xs font-semibold text-white">{String(data.label)}</span>
      </div>
      <div className="mt-1">
        <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: color + '33', color }}>
          {status ?? 'Unknown'}
        </span>
      </div>
    </div>
  )
}

function SGNode({ data }: { data: Record<string, unknown> }) {
  return (
    <div className="bg-gray-700 border border-gray-500 rounded-lg px-3 py-2 min-w-[150px] shadow">
      <Handle type="target" position={Position.Left} style={{ background: '#60a5fa' }} />
      <Handle type="source" position={Position.Right} style={{ background: '#60a5fa' }} />
      <div className="flex items-center gap-2">
        <Shield size={14} className="text-blue-400" />
        <span className="text-xs font-semibold text-blue-300">{String(data.label)}</span>
      </div>
      <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[140px]">{String(data.sgId ?? '')}</p>
    </div>
  )
}

function RuleNode({ data }: { data: Record<string, unknown> }) {
  const isIngress = data.ruleType === 'ingress'
  return (
    <div className="bg-gray-900 border border-gray-600 rounded px-2 py-1 min-w-[120px] text-xs">
      <Handle type="target" position={Position.Left} style={{ background: '#9ca3af' }} />
      <div className="flex items-center gap-1">
        <ArrowRightLeft size={10} className={isIngress ? 'text-green-400' : 'text-orange-400'} />
        <span className={isIngress ? 'text-green-400' : 'text-orange-400'}>{isIngress ? 'Ingress' : 'Egress'}</span>
      </div>
      <p className="text-gray-300 truncate">{String(data.label)}</p>
    </div>
  )
}

const nodeTypes: NodeTypes = {
  ec2: EC2Node as NodeTypes[string],
  sg: SGNode as NodeTypes[string],
  rule: RuleNode as NodeTypes[string],
}

// ─── Detail panel ────────────────────────────────────────────────────────────

function DetailPanel({ node, onClose }: { node: Node | null; onClose: () => void }) {
  if (!node) return null
  return (
    <div className="absolute right-4 top-4 z-10 bg-gray-800 border border-gray-600 rounded-lg p-4 w-72 shadow-xl">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-white">{String(node.data.label)}</h4>
        <button onClick={onClose} className="text-gray-400 hover:text-white text-lg leading-none">×</button>
      </div>
      <div className="space-y-1">
        {Object.entries(node.data).map(([k, v]) => k !== 'label' && (
          <div key={k} className="text-xs">
            <span className="text-gray-400">{k}: </span>
            <span className="text-gray-200">{String(v)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Graph builder ───────────────────────────────────────────────────────────

function buildGraph(instances: EC2Instance[], compliance: ComplianceRecord[]): { nodes: Node[]; edges: Edge[] } {
  const complianceMap = new Map<string, 'COMPLIANT' | 'NON_COMPLIANT'>()
  for (const r of compliance) {
    complianceMap.set(r['Resource ID'], r['Compliance Status'])
  }

  function instanceStatus(inst: EC2Instance): string {
    const statuses = inst.securityGroups.map(sg =>
      complianceMap.get(sg.SecurityGroupId) ?? complianceMap.get(inst.instanceId)
    ).filter(Boolean)
    if (!statuses.length) return complianceMap.get(inst.instanceId) ?? 'UNKNOWN'
    if (statuses.every(s => s === 'COMPLIANT')) return 'COMPLIANT'
    if (statuses.every(s => s === 'NON_COMPLIANT')) return 'NON_COMPLIANT'
    return 'MIXED'
  }

  const nodes: Node[] = []
  const edges: Edge[] = []
  let x = 0

  for (const inst of instances) {
    const status = instanceStatus(inst)
    nodes.push({
      id: inst.instanceId,
      type: 'ec2',
      position: { x, y: 100 },
      data: { label: inst.instanceId, complianceStatus: status },
    })

    let sgY = 0
    for (const sg of inst.securityGroups) {
      const sgId = `sg-${sg.SecurityGroupId}`
      if (!nodes.find(n => n.id === sgId)) {
        nodes.push({
          id: sgId,
          type: 'sg',
          position: { x: x + 220, y: sgY + 60 },
          data: { label: sg.SecurityGroupName || sg.SecurityGroupId, sgId: sg.SecurityGroupId },
        })
      }
      edges.push({ id: `${inst.instanceId}-${sgId}`, source: inst.instanceId, target: sgId, style: { stroke: '#4b5563' } })

      let ruleY = sgY + 60
      const allRules = [
        ...sg.IngressRules.map(r => ({ ...r, ruleType: 'ingress' as const })),
        ...sg.EgressRules.map(r => ({ ...r, ruleType: 'egress' as const })),
      ]
      for (const rule of allRules.slice(0, 4)) {
        const ruleId = `rule-${sg.SecurityGroupId}-${rule.ruleType}-${rule.FromPort ?? 'all'}`
        const label = rule.CidrBlocks.length
          ? `${rule.Protocol}:${rule.FromPort ?? '*'} ${rule.CidrBlocks[0]}`
          : `${rule.Protocol}:${rule.FromPort ?? '*'}`
        nodes.push({
          id: ruleId,
          type: 'rule',
          position: { x: x + 450, y: ruleY },
          data: { label, ruleType: rule.ruleType, protocol: rule.Protocol, fromPort: rule.FromPort, cidr: rule.CidrBlocks.join(',') },
        })
        edges.push({ id: `${sgId}-${ruleId}`, source: sgId, target: ruleId, style: { stroke: '#374151' } })
        ruleY += 60
      }
      sgY += Math.max(allRules.length * 60, 80)
    }
    x += 700
  }

  return { nodes, edges }
}

// ─── Main component ──────────────────────────────────────────────────────────

interface ResourceTopologyGraphProps {
  instances: EC2Instance[]
  compliance: ComplianceRecord[]
}

export default function ResourceTopologyGraph({ instances, compliance }: ResourceTopologyGraphProps) {
  const { nodes: initNodes, edges: initEdges } = buildGraph(instances, compliance)
  const [nodes, , onNodesChange] = useNodesState(initNodes)
  const [edges, , onEdgesChange] = useEdgesState(initEdges)
  const [selectedNode, setSelectedNode] = useState<Node | null>(null)

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNode(node)
  }, [])

  if (!instances.length) {
    return <p className="text-gray-500 text-sm">No AWS resource data loaded. Load mock data or connect your AWS account.</p>
  }

  return (
    <div className="relative" style={{ height: 480 }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        nodeTypes={nodeTypes}
        fitView
        className="bg-gray-900 rounded-lg"
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#374151" gap={20} />
        <Controls className="[&>button]:bg-gray-700 [&>button]:border-gray-600 [&>button]:text-white" />
        <MiniMap
          nodeColor={n => {
            const status = n.data?.complianceStatus as string | undefined
            if (status === 'COMPLIANT') return '#22c55e'
            if (status === 'NON_COMPLIANT') return '#ef4444'
            if (n.type === 'sg') return '#60a5fa'
            return '#6b7280'
          }}
          style={{ background: '#1f2937', border: '1px solid #374151' }}
        />
      </ReactFlow>
      <DetailPanel node={selectedNode} onClose={() => setSelectedNode(null)} />

      <div className="absolute bottom-4 left-4 flex gap-3 text-xs bg-gray-800 px-3 py-2 rounded-lg border border-gray-700">
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-500 inline-block" /> Compliant</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500 inline-block" /> Non-Compliant</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-orange-500 inline-block" /> Mixed</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-blue-400 inline-block" /> Security Group</span>
      </div>
    </div>
  )
}
