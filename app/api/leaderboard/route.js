import { NextResponse } from 'next/server'
import { LEADERBOARD } from '@/lib/data'
import { leaderboard, SCOPES } from '@/lib/dashboard'
import { userFromRequest } from '@/lib/users'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const scope = (new URL(request.url).searchParams.get('scope') || 'global').toLowerCase()
  const user = await userFromRequest(request).catch(() => null)
  if (user) {
    const valid = SCOPES.some(s => s.id === scope) ? scope : 'global'
    return NextResponse.json(await leaderboard(valid, user.id))
  }
  return NextResponse.json(LEADERBOARD[scope] || LEADERBOARD.friends)   // sample data when signed out
}
