import { NextResponse } from 'next/server'
import { steamLoginUrl } from '@/lib/steam'
import { siteUrl } from '@/lib/session'
import { userFromRequest } from '@/lib/users'

export const dynamic = 'force-dynamic'

// Sends the signed-in user to Steam to prove which Steam account is theirs.
export async function GET(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.redirect(`${siteUrl()}/api/auth/login`)
  return NextResponse.redirect(steamLoginUrl())
}
