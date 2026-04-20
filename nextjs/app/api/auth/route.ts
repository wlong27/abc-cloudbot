import { NextRequest, NextResponse } from 'next/server'
import { verifyPasswordDirect, SESSION_COOKIE_NAME, getSessionCookieValue } from '@/lib/auth/password'

export async function POST(req: NextRequest) {
  const { password } = await req.json() as { password: string }
  if (!verifyPasswordDirect(password)) {
    return NextResponse.json({ error: 'Incorrect password' }, { status: 401 })
  }
  const res = NextResponse.json({ ok: true })
  res.cookies.set(SESSION_COOKIE_NAME, getSessionCookieValue(), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24,
  })
  return res
}
