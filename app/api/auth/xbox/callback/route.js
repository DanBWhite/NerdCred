import { NextResponse } from 'next/server'
import { claimXbox, linkXboxAccount, startXboxSync, xboxConfigured } from '@/lib/xbox'
import { siteUrl } from '@/lib/session'
import { userFromRequest } from '@/lib/users'

export const dynamic = 'force-dynamic'

const back = q => NextResponse.redirect(`${siteUrl()}/?xbox=${q}`)

// OpenXBL sends members here after "Sign in with Xbox", with a one-time ?code= to claim within a few minutes
export async function GET(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.redirect(`${siteUrl()}/api/auth/login`)
  if (!xboxConfigured()) return back('unavailable')
  const started = request.cookies.get('nc_xbox')?.value || ''
  if (!started.startsWith(`${user.id}.`)) return back('failed')   // they didn't start this link from NerdCred
  const code = new URL(request.url).searchParams.get('code')
  if (!code) return back('failed')

  let who
  try {
    who = await claimXbox(code)
  } catch (err) {
    console.error('[xbox] claim failed', err.message)
    return back('failed')
  }
  const linked = await linkXboxAccount(user.id, who)
  if (linked.error) return back('taken')
  await startXboxSync(user.id)
  const res = back('linked')
  res.cookies.delete('nc_xbox')
  return res
}
