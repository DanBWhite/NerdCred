import crypto from 'node:crypto'

// Signed, httpOnly session cookie (HS256 JWT signed with AUTH_SECRET).
export const SESSION_COOKIE = 'nc_session'
export const OAUTH_COOKIE = 'nc_oauth'
const SESSION_DAYS = 30

const b64url = buf => Buffer.from(buf).toString('base64url')

function secret() {
  const s = process.env.AUTH_SECRET
  if (!s) throw new Error('AUTH_SECRET is not set')
  return s
}

export function signToken(payload, maxAgeSeconds) {
  const now = Math.floor(Date.now() / 1000)
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = b64url(JSON.stringify({ ...payload, iat: now, exp: now + maxAgeSeconds }))
  const sig = crypto.createHmac('sha256', secret()).update(`${header}.${body}`).digest('base64url')
  return `${header}.${body}.${sig}`
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [header, body, sig] = parts
  const expected = crypto.createHmac('sha256', secret()).update(`${header}.${body}`).digest()
  const given = Buffer.from(sig, 'base64url')
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString())
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null
    return payload
  } catch {
    return null
  }
}

export function siteUrl() {
  return (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
}

export function cookieOptions(maxAgeSeconds) {
  return {
    httpOnly: true,
    secure: siteUrl().startsWith('https://'),
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeSeconds,
  }
}

export function sessionCookie(userId) {
  const maxAge = SESSION_DAYS * 24 * 3600
  return { name: SESSION_COOKIE, value: signToken({ uid: userId }, maxAge), options: cookieOptions(maxAge) }
}

export function authConfigured() {
  return Boolean(process.env.AUTH_SECRET && process.env.COGNITO_CLIENT_ID && process.env.COGNITO_DOMAIN)
}
