import { EC2Client, DescribeInstancesCommand, DescribeSecurityGroupsCommand } from '@aws-sdk/client-ec2'
import { IAMClient, ListAccountAliasesCommand } from '@aws-sdk/client-iam'
import type { AWSCredentials, EC2Instance, SecurityGroup, AWSEnvironmentRecord } from '@/types'

function getRegion(creds: AWSCredentials): string {
  return creds.region ?? process.env.AWS_REGION ?? 'ap-southeast-1'
}

function makeEC2Client(creds: AWSCredentials): EC2Client {
  return new EC2Client({
    region: getRegion(creds),
    credentials: {
      accessKeyId: creds.accessKeyId,
      secretAccessKey: creds.secretAccessKey,
      sessionToken: creds.sessionToken,
    },
  })
}

export async function listEC2InstancesWithSGs(creds: AWSCredentials): Promise<EC2Instance[]> {
  const ec2 = makeEC2Client(creds)
  const resp = await ec2.send(new DescribeInstancesCommand({}))

  const allSgIds = new Set<string>()
  const instanceData: { instanceId: string; sgIds: string[] }[] = []

  for (const reservation of resp.Reservations ?? []) {
    for (const instance of reservation.Instances ?? []) {
      const sgIds = (instance.SecurityGroups ?? []).map(sg => sg.GroupId!).filter(Boolean)
      instanceData.push({ instanceId: instance.InstanceId!, sgIds })
      sgIds.forEach(id => allSgIds.add(id))
    }
  }

  // Batch fetch all security groups in one call
  const sgResp = allSgIds.size > 0
    ? await ec2.send(new DescribeSecurityGroupsCommand({ GroupIds: [...allSgIds] }))
    : { SecurityGroups: [] }

  const sgMap = new Map<string, SecurityGroup>()
  for (const sg of sgResp.SecurityGroups ?? []) {
    sgMap.set(sg.GroupId!, {
      SecurityGroupId: sg.GroupId!,
      SecurityGroupName: sg.GroupName ?? '',
      IngressRules: (sg.IpPermissions ?? []).map(rule => ({
        FromPort: rule.FromPort,
        ToPort: rule.ToPort,
        Protocol: rule.IpProtocol ?? '',
        CidrBlocks: (rule.IpRanges ?? []).map(r => r.CidrIp ?? ''),
      })),
      EgressRules: (sg.IpPermissionsEgress ?? []).map(rule => ({
        FromPort: rule.FromPort,
        ToPort: rule.ToPort,
        Protocol: rule.IpProtocol ?? '',
        CidrBlocks: (rule.IpRanges ?? []).map(r => r.CidrIp ?? ''),
      })),
    })
  }

  return instanceData.map(({ instanceId, sgIds }) => ({
    instanceId,
    securityGroups: sgIds.map(id => sgMap.get(id)).filter(Boolean) as SecurityGroup[],
  }))
}

export function instancesToLLMFormat(instances: EC2Instance[]): AWSEnvironmentRecord[] {
  return instances.map(inst => {
    const sgDesc = inst.securityGroups.map(sg =>
      `GroupId=${sg.SecurityGroupId} GroupName=${sg.SecurityGroupName} Rules=${JSON.stringify({ IngressRules: sg.IngressRules, EgressRules: sg.EgressRules })}`
    ).join(', ')
    return {
      instanceId: inst.instanceId,
      content: `Information on my EC2 instances in my AWS account. This instanceId=${inst.instanceId} has the following security groups: ${sgDesc}`,
    }
  })
}

export async function getAccountAlias(creds: AWSCredentials): Promise<string | null> {
  const iam = new IAMClient({
    region: getRegion(creds),
    credentials: {
      accessKeyId: creds.accessKeyId,
      secretAccessKey: creds.secretAccessKey,
      sessionToken: creds.sessionToken,
    },
  })
  const resp = await iam.send(new ListAccountAliasesCommand({}))
  return resp.AccountAliases?.[0] ?? null
}
