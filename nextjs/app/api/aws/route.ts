import { NextRequest, NextResponse } from 'next/server'
import { listEC2InstancesWithSGs, getAccountAlias, instancesToLLMFormat } from '@/lib/aws/ec2'
import type { AWSCredentials } from '@/types'

export async function POST(req: NextRequest) {
  try {
    const { credentials } = await req.json() as { credentials: AWSCredentials }
    const [instances, alias] = await Promise.all([
      listEC2InstancesWithSGs(credentials),
      getAccountAlias(credentials),
    ])
    return NextResponse.json({ instances, alias, llmData: instancesToLLMFormat(instances) })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
