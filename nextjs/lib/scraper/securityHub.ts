import * as cheerio from 'cheerio'
import type { EC2Control } from '@/types'

export async function scrapeEC2Controls(url: string): Promise<EC2Control[]> {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })
  const html = await res.text()
  const $ = cheerio.load(html)
  const controls: EC2Control[] = []

  $('h2').each((_, h2) => {
    const heading = $(h2).text().trim()
    if (!/^\[EC2\.\d+\]/.test(heading)) return

    const id = $(h2).attr('id') ?? ''
    const anchor = id ? `${url}#${id}` : url
    let relatedReqs = '', category = '', severity = '', resourceType = ''
    let configRule = '', scheduleType = '', parameters = '', description = '', remediation = ''

    let node = $(h2).next()
    let inRemediation = false

    while (node.length && !node.is('h2')) {
      const tag = node[0].tagName
      const text = node.text().trim()

      if (text.startsWith('Related requirements:')) relatedReqs = text.replace('Related requirements:', '').trim()
      else if (text.startsWith('Category:')) category = text
      else if (text.startsWith('Severity:')) severity = text.replace('Severity:', '').trim()
      else if (text.startsWith('Resource type:') || text.startsWith('Resource Type:')) resourceType = text.replace(/Resource [Tt]ype:/, '').trim()
      else if (text.startsWith('AWS Config rule:')) configRule = text.replace('AWS Config rule:', '').trim()
      else if (text.startsWith('Schedule type:')) scheduleType = text.replace('Schedule type:', '').trim()
      else if (text.startsWith('Parameters:')) parameters = text.replace('Parameters:', '').trim()
      else if (tag === 'p' && !description && !inRemediation) description = text
      else if (text.toLowerCase().includes('remediation')) inRemediation = true
      else if (inRemediation && (tag === 'p' || tag === 'ol' || tag === 'ul')) remediation += text + '\n'

      node = node.next()
    }

    controls.push({
      control_id: heading,
      url: `[Link](${anchor})`,
      related_requirements: relatedReqs,
      category,
      severity,
      resource_type: resourceType,
      config_rule: configRule,
      schedule_type: scheduleType,
      parameters,
      description,
      remediation: remediation.trim(),
    })
  })

  return controls
}
