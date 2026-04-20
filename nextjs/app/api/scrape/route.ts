import { NextRequest, NextResponse } from 'next/server'
import { scrapeEC2Controls } from '@/lib/scraper/securityHub'

const DEFAULT_URL = 'https://docs.aws.amazon.com/securityhub/latest/userguide/ec2-controls.html'

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json() as { url?: string }
    const controls = await scrapeEC2Controls(url ?? DEFAULT_URL)
    return NextResponse.json({ controls, count: controls.length })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
