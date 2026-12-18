import { NextResponse } from 'next/server'
import { authorizeUrl, newPkce } from '@/lib/cognito'
import { OAUTH_COOKIE, signToken, cookieOptions, authConfigured, siteUrl } from '@/lib/session'

export const dynamic = 'force-dynamic'

export async function GET() {
  if (!authConfigured()) return NextResponse.redirect(`${siteUrl()}/?auth=unavailable`)
  const { verifier, challenge, state } = newPkce()
  const res = NextResponse.redirect(authorizeUrl({ state, challenge }))
  res.cookies.set(OAUTH_COOKIE, signToken({ state, verifier }, 600), cookieOptions(600))
  return res
}
