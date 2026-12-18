import crypto from 'node:crypto'
import { siteUrl } from './session'

// Sign-in with Amazon Cognito's hosted pages (OAuth 2.0 authorization code + PKCE).

export const CALLBACK_PATH = '/api/auth/callback/cognito'
const callbackUrl = () => `${siteUrl()}${CALLBACK_PATH}`
const domain = () => process.env.COGNITO_DOMAIN.replace(/\/$/, '')

export function newPkce() {
  const verifier = crypto.randomBytes(32).toString('base64url')
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url')
  const state = crypto.randomBytes(16).toString('base64url')
  return { verifier, challenge, state }
}

export function authorizeUrl({ state, challenge }) {
  const p = new URLSearchParams({
    response_type: 'code',
    client_id: process.env.COGNITO_CLIENT_ID,
    redirect_uri: callbackUrl(),
    scope: 'openid email profile',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  })
  return `${domain()}/oauth2/authorize?${p}`
}

export function logoutUrl() {
  const p = new URLSearchParams({ client_id: process.env.COGNITO_CLIENT_ID, logout_uri: `${siteUrl()}/` })
  return `${domain()}/logout?${p}`
}

export async function exchangeCode(code, verifier) {
  const basic = Buffer.from(`${process.env.COGNITO_CLIENT_ID}:${process.env.COGNITO_CLIENT_SECRET}`).toString('base64')
  const res = await fetch(`${domain()}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${basic}` },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: process.env.COGNITO_CLIENT_ID,
      code,
      redirect_uri: callbackUrl(),
      code_verifier: verifier,
    }),
  })
  if (!res.ok) throw new Error(`Token exchange failed: ${res.status} ${await res.text()}`)
  return res.json()
}

let jwksCache = { at: 0, keys: [] }
async function jwks() {
  if (Date.now() - jwksCache.at < 3600_000 && jwksCache.keys.length) return jwksCache.keys
  const res = await fetch(`${process.env.COGNITO_ISSUER}/.well-known/jwks.json`)
  if (!res.ok) throw new Error(`Could not load Cognito keys: ${res.status}`)
  jwksCache = { at: Date.now(), keys: (await res.json()).keys }
  return jwksCache.keys
}

// Verifies a Cognito ID token's signature and claims, and returns its claims.
export async function verifyIdToken(idToken, keys) {
  const [h, b, s] = idToken.split('.')
  const header = JSON.parse(Buffer.from(h, 'base64url').toString())
  const claims = JSON.parse(Buffer.from(b, 'base64url').toString())
  if (header.alg !== 'RS256') throw new Error('Unexpected token algorithm')
  const jwk = (keys || (await jwks())).find(k => k.kid === header.kid)
  if (!jwk) throw new Error('Unknown signing key')
  const key = crypto.createPublicKey({ key: jwk, format: 'jwk' })
  const ok = crypto.verify('RSA-SHA256', Buffer.from(`${h}.${b}`), key, Buffer.from(s, 'base64url'))
  if (!ok) throw new Error('Bad token signature')
  const now = Math.floor(Date.now() / 1000)
  if (claims.iss !== process.env.COGNITO_ISSUER) throw new Error('Wrong token issuer')
  if (claims.aud !== process.env.COGNITO_CLIENT_ID) throw new Error('Wrong token audience')
  if (claims.token_use !== 'id') throw new Error('Not an ID token')
  if (!claims.exp || claims.exp < now - 60) throw new Error('Token expired')
  return claims
}
