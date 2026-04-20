import { NextRequest, NextResponse } from 'next/server'

// Inline: proxy runs in Edge Runtime which cannot import Node.js crypto
const SESSION_COOKIE_NAME = 'cloudbot_auth'
const PUBLIC_PATHS = ['/api/auth']

export function proxy(req: NextRequest) {
  const password = process.env.CLOUDBOT_PASSWORD
  // No password set → open access
  if (!password) return NextResponse.next()

  const { pathname } = req.nextUrl

  // Always allow the auth endpoint itself and static assets
  if (PUBLIC_PATHS.some(p => pathname.startsWith(p))) return NextResponse.next()
  if (!pathname.startsWith('/api/')) return NextResponse.next()

  const cookie = req.cookies.get(SESSION_COOKIE_NAME)
  if (cookie?.value === 'authenticated') return NextResponse.next()

  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}

export const config = {
  matcher: ['/api/:path*'],
}
