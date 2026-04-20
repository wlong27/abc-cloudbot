import { NextRequest } from 'next/server'
import { runSecurityCrew, type CrewContext } from '@/lib/agents/securityCrew'
import { retrieveContext, getEmbeddedCount } from '@/lib/vector/qdrant'
import { readFileSync } from 'fs'
import { join } from 'path'
import Papa from 'papaparse'
import type { ComplianceRecord, EC2Control, AWSEnvironmentRecord } from '@/types'

function formatDocsAsContext(docs: Record<string, unknown>[]): string {
  return docs.map(d => {
    const { url: _url, ...rest } = d
    return Object.entries(rest).map(([k, v]) => `${k}: ${v}`).join(' | ')
  }).join('\n---\n')
}

function buildContextFromMockFiles(): CrewContext {
  const dataDir = join(process.cwd(), 'public/data')
  const controls: EC2Control[] = JSON.parse(readFileSync(join(dataDir, 'aws_ec2_controls.json'), 'utf-8'))
  const environment: AWSEnvironmentRecord[] = JSON.parse(readFileSync(join(dataDir, 'aws_environment.json'), 'utf-8'))
  const csvText = readFileSync(join(dataDir, 'cloudscape_report.csv'), 'utf-8')
  const { data: compliance } = Papa.parse<ComplianceRecord>(csvText, { header: true, skipEmptyLines: true })

  const controlsContext = controls.slice(0, 30).map(c =>
    `[${c.control_id}] Severity: ${c.severity}\n${c.description}\nRemediation: ${c.remediation}`
  ).join('\n---\n')

  const complianceContext = compliance.map(r =>
    `${r['Resource Type']} ${r['Resource ID']} (${r['Resource Name']}): ${r['Compliance Status']} — ${r['Rule Name']} [IM8: ${r['IM8 Clauses']}]`
  ).join('\n')

  const envContext = environment.map(e => e.content).join('\n')

  return { controlsContext, complianceContext, envContext }
}

export async function POST(req: NextRequest) {
  const { apiKey: clientKey } = await req.json() as { apiKey?: string }
  const apiKey = clientKey || process.env.OPENAI_API_KEY
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Missing OpenAI API key' }), { status: 400 })
  }

  let ctx: CrewContext

  if (getEmbeddedCount() > 0) {
    // Use whatever was loaded into the vector store (mock or live data)
    const [controlsDocs, complianceDocs, envDocs] = await Promise.all([
      retrieveContext('AWS EC2 security controls severity remediation', apiKey, 20),
      retrieveContext('compliance status non-compliant IM8 resource', apiKey, 10),
      retrieveContext('EC2 instance security group rules', apiKey, 10),
    ])
    ctx = {
      controlsContext: formatDocsAsContext(controlsDocs),
      complianceContext: formatDocsAsContext(complianceDocs),
      envContext: formatDocsAsContext(envDocs),
    }
  } else {
    // Nothing embedded yet — fall back to mock files so the button always works
    ctx = buildContextFromMockFiles()
  }

  const encoder = new TextEncoder()
  const readable = new ReadableStream({
    async start(controller) {
      try {
        await runSecurityCrew(ctx, apiKey, (event) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
        })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
    },
  })
}
