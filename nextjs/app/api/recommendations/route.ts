import { NextRequest } from 'next/server'
import { runSecurityCrew } from '@/lib/agents/securityCrew'
import { readFileSync } from 'fs'
import { join } from 'path'
import Papa from 'papaparse'
import type { ComplianceRecord } from '@/types'

export async function POST(req: NextRequest) {
  const { apiKey: clientKey } = await req.json() as { apiKey?: string }
  const apiKey = clientKey || process.env.OPENAI_API_KEY
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Missing OpenAI API key' }), { status: 400 })
  }

  const dataDir = join(process.cwd(), 'public/data')
  const controls = JSON.parse(readFileSync(join(dataDir, 'aws_ec2_controls.json'), 'utf-8'))
  const environment = JSON.parse(readFileSync(join(dataDir, 'aws_environment.json'), 'utf-8'))
  const csvText = readFileSync(join(dataDir, 'cloudscape_report.csv'), 'utf-8')
  const { data: compliance } = Papa.parse<ComplianceRecord>(csvText, { header: true, skipEmptyLines: true })

  const encoder = new TextEncoder()
  const readable = new ReadableStream({
    async start(controller) {
      await runSecurityCrew(controls, compliance, environment, apiKey, (event) => {
        const line = `data: ${JSON.stringify(event)}\n\n`
        controller.enqueue(encoder.encode(line))
      })
      controller.close()
    },
  })

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
    },
  })
}
