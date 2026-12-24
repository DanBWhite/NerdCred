import { NextResponse } from 'next/server'
import { userFromRequest } from '@/lib/users'
import { saveCard, pinChoices } from '@/lib/card'

export const dynamic = 'force-dynamic'

// POST { theme?: id, pins?: [achievementId, …], private?: boolean } — your card's background, pinned achievements,
// and whether your card link shows your full profile
export async function POST(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const r = await saveCard(user.id, { theme: b.theme, pins: b.pins, private: b.private })
  return NextResponse.json(r, { status: r.error ? 400 : 200 })
}

// GET ?game=<id> — your unlocked achievements in that game, for picking card favourites
export async function GET(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  const game = new URL(request.url).searchParams.get('game') || ''
  if (!/^[0-9a-f-]{36}$/i.test(game)) return NextResponse.json({ error: 'Pick a game' }, { status: 400 })
  return NextResponse.json({ items: await pinChoices(user.id, game) })
}
