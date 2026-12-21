import { NextResponse } from 'next/server'
import { userFromRequest } from '@/lib/users'
import { gameAchievementsFor } from '@/lib/library'

export const dynamic = 'force-dynamic'

// GET ?game=<id> — your achievements in one game you own: { left: [...easiest first], unlocked: [...newest first] }
export async function GET(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  const game = new URL(request.url).searchParams.get('game') || ''
  if (!/^[0-9a-f-]{36}$/i.test(game)) return NextResponse.json({ error: 'Pick a game' }, { status: 400 })
  const r = await gameAchievementsFor(user.id, game)
  if (!r) return NextResponse.json({ error: 'Not in your library' }, { status: 404 })
  return NextResponse.json(r)
}
