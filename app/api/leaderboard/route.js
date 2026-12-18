import { NextResponse } from 'next/server'
import { leaderboard, scopesFor } from '@/lib/dashboard'
import { userFromRequest } from '@/lib/users'

export const dynamic = 'force-dynamic'

// Members only: signed-in users see their friends board, plus global boards once there are enough members.
export async function GET(request) {
  const user = await userFromRequest(request).catch(() => null)
  if (!user) return NextResponse.json({ error: 'Sign in to see leaderboards' }, { status: 401 })
  const scope = (new URL(request.url).searchParams.get('scope') || 'friends').toLowerCase()
  const { scopes } = await scopesFor()
  const valid = scopes.some(s => s.id === scope) ? scope : 'friends'
  return NextResponse.json(await leaderboard(valid, user.id))
}
