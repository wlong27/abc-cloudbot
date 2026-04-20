import OpenAI from 'openai'
import type { AgentEvent } from '@/types'

type StreamCallback = (event: AgentEvent) => void

async function runAgent(
  openai: OpenAI,
  role: string,
  goal: string,
  backstory: string,
  taskDescription: string,
  contextData: string,
  onChunk: (text: string) => void
): Promise<string> {
  const stream = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    stream: true,
    messages: [
      {
        role: 'system',
        content: `You are a ${role}. ${backstory}\n\nYour goal: ${goal}`,
      },
      {
        role: 'user',
        content: `${taskDescription}\n\nData:\n${contextData}`,
      },
    ],
  })

  let full = ''
  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content ?? ''
    full += text
    onChunk(text)
  }
  return full
}

export interface CrewContext {
  controlsContext: string
  complianceContext: string
  envContext: string
}

export async function runSecurityCrew(
  ctx: CrewContext,
  apiKey: string,
  onEvent: StreamCallback
): Promise<void> {
  const openai = new OpenAI({ apiKey })

  // Agent 1: Security Architect
  onEvent({ agent: 'security_architect', content: '' })
  const securityOutput = await runAgent(
    openai,
    'AWS Cloud Security Architect',
    'Summarize AWS security controls and the risks. Ensure that AWS cloud resources are secure by default.',
    'You are skilled in identifying security risks and gaps in AWS cloud resources.',
    'Analyze the security controls and summarize the security mitigation required. Identify and propose changes to the AWS cloud resources.',
    ctx.controlsContext,
    text => onEvent({ agent: 'security_architect', content: text })
  )

  // Agent 2: IM8 Auditor
  onEvent({ agent: 'im8_auditor', content: '' })
  const auditOutput = await runAgent(
    openai,
    'IM8 Auditor',
    'Identify and flag out non-compliant AWS resources in accordance to IM8 clauses.',
    'Equipped with analytical prowess, you analyze reports and identify AWS resources that are non-compliant.',
    'Compile an audit report listing the non-compliant AWS cloud resources according to IM8 clauses.',
    ctx.complianceContext,
    text => onEvent({ agent: 'im8_auditor', content: text })
  )

  // Agent 3: Cloud Engineer — gets outputs from both prior agents + raw env context
  onEvent({ agent: 'cloud_engineer', content: '' })
  const engineerContext = [
    `Security Analysis:\n${securityOutput}`,
    `Audit Report:\n${auditOutput}`,
    `AWS Environment:\n${ctx.envContext}`,
  ].join('\n\n')

  await runAgent(
    openai,
    'AWS Cloud Engineer',
    'List down detailed steps to change the AWS resources setup and configuration.',
    'Equipped with great operation and administration skills, you are good in configuring AWS resources.',
    'Using the audit report and security analysis, create a remediation plan addressing all non-compliant AWS resources. Each resource must have mitigation steps. Output as markdown.',
    engineerContext,
    text => onEvent({ agent: 'cloud_engineer', content: text })
  )

  onEvent({ agent: 'done', content: '' })
}
