import crypto from 'node:crypto'
import { NextResponse } from 'next/server'
import { xboxConfigured, xboxLoginUrl } from '@/lib/xbox'
import { siteUrl, cookieOptions } from '@/lib/session'
import { userFromRequest } from '@/lib/users'

export const dynamic = 'force-dynamic'

// Sends the signed-in member to OpenXBL's "Sign in with Xbox" page. A short-lived cookie marks that this
// member started it, so a sign-in link from someone else can't attach their Xbox to your account.
export async function GET(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.redirect(`${siteUrl()}/api/auth/login`)
  if (!xboxConfigured()) return NextResponse.redirect(`${siteUrl()}/?xbox=unavailable`)
  const res = NextResponse.redirect(xboxLoginUrl())
  res.cookies.set('nc_xbox', `${user.id}.${crypto.randomBytes(8).toString('hex')}`, cookieOptions(15 * 60))
  return res
}
