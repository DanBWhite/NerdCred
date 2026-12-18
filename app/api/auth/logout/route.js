import { NextResponse } from 'next/server'
import { logoutUrl } from '@/lib/cognito'
import { SESSION_COOKIE, authConfigured, siteUrl } from '@/lib/session'

export const dynamic = 'force-dynamic'

export async function GET() {
  const res = NextResponse.redirect(authConfigured() ? logoutUrl() : `${siteUrl()}/`)
  res.cookies.delete(SESSION_COOKIE)
  return res
}
