import { NextResponse } from 'next/server'
import { acceptInvite, INVITE_COOKIE } from '@/lib/friends'
import { cookieOptions, siteUrl } from '@/lib/session'
import { userFromRequest } from '@/lib/users'

export const dynamic = 'force-dynamic'

// nerdcred.app/invite/<code>: become friends with whoever shared the link.
export async function GET(request, { params }) {
  const { code } = await params
  const user = await userFromRequest(request).catch(() => null)
  if (user) {
    const added = await acceptInvite(code, user.id)
    return NextResponse.redirect(`${siteUrl()}/?friend=${added ? 'added' : 'invalid'}`)
  }
  // Not signed in yet: remember the invite through sign-in (or sign-up)
  const res = NextResponse.redirect(`${siteUrl()}/api/auth/login`)
  res.cookies.set(INVITE_COOKIE, String(code).slice(0, 20), cookieOptions(7 * 24 * 3600))
  return res
}
