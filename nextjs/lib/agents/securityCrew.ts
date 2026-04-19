import OpenAI from 'openai'
import type { AgentEvent, EC2Control, ComplianceRecord, AWSEnvironmentRecord } from '@/types'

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

export async function runSecurityCrew(
  controls: EC2Control[],
  compliance: ComplianceRecord[],
  environment: AWSEnvironmentRecord[],
  apiKey: string,
  onEvent: StreamCallback
): Promise<void> {
  const openai = new OpenAI({ apiKey })

  const controlsStr = controls.slice(0, 30).map(c =>
    `[${c.control_id}] Severity: ${c.severity}\n${c.description}\nRemediation: ${c.remediation}`
  ).join('\n---\n')

  const complianceStr = compliance.map(r =>
    `${r['Resource Type']} ${r['Resource ID']} (${r['Resource Name']}): ${r['Compliance Status']} — ${r['Rule Name']} [IM8: ${r['IM8 Clauses']}]`
  ).join('\n')

  const envStr = environment.map(e => e.content).join('\n')

  // Agent 1: Security Architect
  onEvent({ agent: 'security_architect', content: '' })
  const securityOutput = await runAgent(
    openai,
    'AWS Cloud Security Architect',
    'Summarize AWS security controls and the risks. Ensure that AWS cloud resources are secure by default.',
    'You are skilled in identifying security risks and gaps in AWS cloud resources.',
    'Analyze the security controls and summarize the security mitigation required. Identify and propose changes to the AWS cloud resources.',
    controlsStr,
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
    complianceStr,
    text => onEvent({ agent: 'im8_auditor', content: text })
  )

  // Agent 3: Cloud Engineer
  onEvent({ agent: 'cloud_engineer', content: '' })
  const combinedContext = `Security Analysis:\n${securityOutput}\n\nAudit Report:\n${auditOutput}\n\nAWS Environment:\n${envStr}`
  await runAgent(
    openai,
    'AWS Cloud Engineer',
    'List down detailed steps to change the AWS resources setup and configuration.',
    'Equipped with great operation and administration skills, you are good in configuring AWS resources.',
    'Using the audit report and security analysis, create a remediation plan addressing all non-compliant AWS resources. Each resource must have mitigation steps. Output as markdown.',
    combinedContext,
    text => onEvent({ agent: 'cloud_engineer', content: text })
  )

  onEvent({ agent: 'done', content: '' })
}
