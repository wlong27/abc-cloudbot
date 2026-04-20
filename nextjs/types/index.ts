export interface EC2Control {
  control_id: string
  url: string
  related_requirements: string
  category: string
  severity: string
  resource_type: string
  config_rule: string
  schedule_type: string
  parameters: string
  description: string
  remediation: string
}

export interface ComplianceRecord {
  CSP: string
  'Account ID': string
  'Account Name': string
  'Resource Type': string
  'Resource ID': string
  'Resource Name': string
  'Rule Name': string
  'IM8 Clauses': string
  'Compliance Status': 'COMPLIANT' | 'NON_COMPLIANT'
  Description: string
}

export interface AWSEnvironmentRecord {
  instanceId: string
  content: string
}

export interface SecurityGroupRule {
  FromPort?: number
  ToPort?: number
  Protocol: string
  CidrBlocks: string[]
}

export interface SecurityGroup {
  SecurityGroupId: string
  SecurityGroupName: string
  IngressRules: SecurityGroupRule[]
  EgressRules: SecurityGroupRule[]
}

export interface EC2Instance {
  instanceId: string
  securityGroups: SecurityGroup[]
  complianceStatus?: 'COMPLIANT' | 'NON_COMPLIANT' | 'MIXED' | 'UNKNOWN'
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface RetrievedDoc {
  url?: string
  content?: string
  [key: string]: unknown
}

export interface AWSCredentials {
  accessKeyId: string
  secretAccessKey: string
  sessionToken: string
  region?: string
}

export interface EmbedRequest {
  type: 'mock' | 'csv' | 'aws'
  data?: string
  credentials?: AWSCredentials
}

export interface AgentEvent {
  agent: 'security_architect' | 'im8_auditor' | 'cloud_engineer' | 'done'
  content: string
}
