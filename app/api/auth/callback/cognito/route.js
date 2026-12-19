import { NextResponse } from 'next/server'
import { exchangeCode, verifyIdToken } from '@/lib/cognito'
import { OAUTH_COOKIE, verifyToken, sessionCookie, siteUrl } from '@/lib/session'
import { upsertUserFromClaims } from '@/lib/users'
import { acceptInvite, INVITE_COOKIE } from '@/lib/friends'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const pending = verifyToken(request.cookies.get(OAUTH_COOKIE)?.value)

  const fail = reason => {
    const res = NextResponse.redirect(`${siteUrl()}/?auth=${reason}`)
    res.cookies.delete(OAUTH_COOKIE)
    return res
  }
  if (!code || !state || !pending || pending.state !== state) return fail('expired')

  try {
    const tokens = await exchangeCode(code, pending.verifier)
    const claims = await verifyIdToken(tokens.id_token)
    const userId = await upsertUserFromClaims(claims)
    const invite = request.cookies.get(INVITE_COOKIE)?.value
    const befriended = invite ? await acceptInvite(invite, userId).catch(() => false) : false
    const res = NextResponse.redirect(`${siteUrl()}/${befriended ? '?friend=added' : ''}`)
    if (invite) res.cookies.delete(INVITE_COOKIE)
    const s = sessionCookie(userId)
    res.cookies.set(s.name, s.value, s.options)
    res.cookies.delete(OAUTH_COOKIE)
    return res
  } catch (err) {
    if (err.banned) return fail('banned')
    console.error('[auth] sign-in failed', err)
    return fail('failed')
  }
}
