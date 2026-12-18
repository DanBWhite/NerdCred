import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { SESSION_COOKIE, siteUrl } from '@/lib/session'
import { userFromRequest } from '@/lib/users'

export const dynamic = 'force-dynamic'

// Deletes the signed-in member and everything stored about them (games, unlocks, links, friendships).
export async function POST(request) {
  const user = await userFromRequest(request).catch(() => null)
  if (!user) return NextResponse.redirect(`${siteUrl()}/privacy`, 303)
  await query('DELETE FROM users WHERE id = $1', [user.id])
  const res = NextResponse.redirect(`${siteUrl()}/?account=deleted`, 303)
  res.cookies.delete(SESSION_COOKIE)
  return res
}
