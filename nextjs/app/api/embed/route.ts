import { NextRequest, NextResponse } from 'next/server'
import { embedDocuments, clearStore } from '@/lib/vector/qdrant'
import { listEC2InstancesWithSGs, instancesToLLMFormat } from '@/lib/aws/ec2'
import { readFileSync } from 'fs'
import { join } from 'path'
import Papa from 'papaparse'
import type { EmbedRequest, ComplianceRecord, AWSEnvironmentRecord } from '@/types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toRecords(arr: any[]): Record<string, unknown>[] {
  return arr as Record<string, unknown>[]
}

export async function POST(req: NextRequest) {
  try {
    const body: EmbedRequest & { apiKey: string; reset?: boolean; clearOnly?: boolean } = await req.json()

    if (body.reset || body.clearOnly) clearStore()
    if (body.clearOnly) return NextResponse.json({ count: 0 })

    const apiKey = body.apiKey || process.env.OPENAI_API_KEY
    if (!apiKey) return NextResponse.json({ error: 'Missing OpenAI API key' }, { status: 400 })

    if (body.type === 'mock') {
      const dataDir = join(process.cwd(), 'public/data')
      const controls = JSON.parse(readFileSync(join(dataDir, 'aws_ec2_controls.json'), 'utf-8'))
      const envData: AWSEnvironmentRecord[] = JSON.parse(readFileSync(join(dataDir, 'aws_environment.json'), 'utf-8'))
      const csvText = readFileSync(join(dataDir, 'cloudscape_report.csv'), 'utf-8')
      const { data: compliance } = Papa.parse<ComplianceRecord>(csvText, { header: true, skipEmptyLines: true })

      const n1 = await embedDocuments(toRecords(controls), 'description', {}, apiKey)
      const n2 = await embedDocuments(toRecords(compliance), 'Description', { url: 'CloudScape' }, apiKey)
      const n3 = await embedDocuments(toRecords(envData), 'content', { url: 'AWS account' }, apiKey)

      return NextResponse.json({ count: n1 + n2 + n3 })
    }

    if (body.type === 'csv' && body.data) {
      const { data } = Papa.parse<ComplianceRecord>(body.data, { header: true, skipEmptyLines: true })
      const n = await embedDocuments(toRecords(data), 'Description', { url: 'CloudScape' }, apiKey)
      return NextResponse.json({ count: n })
    }

    if (body.type === 'aws' && body.credentials) {
      const instances = await listEC2InstancesWithSGs(body.credentials)
      const llmData = instancesToLLMFormat(instances)
      const n = await embedDocuments(toRecords(llmData), 'content', { url: 'AWS account' }, apiKey)
      return NextResponse.json({ count: n, instances })
    }

    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
