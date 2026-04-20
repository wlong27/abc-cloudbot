import { timingSafeEqual, randomBytes, createHash } from 'crypto'
import { cookies } from 'next/headers'

const SESSION_COOKIE = 'cloudbot_auth'
const SESSION_VALUE = 'authenticated'

export function verifyPasswordDirect(input: string): boolean {
  const password = process.env.CLOUDBOT_PASSWORD
  if (!password) return true
  try {
    // Hash both to equal length, then compare with timing-safe equality
    const inputHash = createHash('sha256').update(input).digest()
    const correctHash = createHash('sha256').update(password).digest()
    return timingSafeEqual(inputHash, correctHash)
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

// Kept for potential future use (e.g. signed session tokens)
export function generateToken(): string {
  return randomBytes(32).toString('hex')
}
