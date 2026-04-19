import { createHmac, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'

const SESSION_COOKIE = 'cloudbot_auth'
const SESSION_VALUE = 'authenticated'

export function verifyPassword(input: string): boolean {
  const password = process.env.CLOUDBOT_PASSWORD
  if (!password) return true
  const a = Buffer.from(createHmac('sha256', password).update(input).digest('hex'))
  const b = Buffer.from(createHmac('sha256', password).update(password).digest('hex'))
  return timingSafeEqual(
    Buffer.from(a.toString()),
    Buffer.from(b.toString())
  )
}

export function verifyPasswordDirect(input: string): boolean {
  const password = process.env.CLOUDBOT_PASSWORD
  if (!password) return true
  try {
    const inputBuf = Buffer.from(input.padEnd(64))
    const correctBuf = Buffer.from(password.padEnd(64))
    return timingSafeEqual(inputBuf.slice(0, 64), correctBuf.slice(0, 64)) && input === password
  } catch {
    return false
  }
}

export async function isAuthenticated(): Promise<boolean> {
  if (!process.env.CLOUDBOT_PASSWORD) return true
  const cookieStore = await cookies()
  return cookieStore.get(SESSION_COOKIE)?.value === SESSION_VALUE
}

export function getSessionCookieValue(): string {
  return SESSION_VALUE
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE
