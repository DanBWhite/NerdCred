import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { gameAchievementsFor } from '@/lib/library'
import { unverifiedPlatforms } from '@/lib/card'

export const dynamic = 'force-dynamic'

// GET ?game=<id> — a member's achievements in one game (unlocked and still to get), for their public profile.
// Nothing if they made their profile private, are banned, or the game is on an account they haven't verified.
export async function GET(request, { params }) {
  const { code } = await params
  const game = new URL(request.url).searchParams.get('game') || ''
  if (!/^[0-9a-f-]{36}$/i.test(game)) return NextResponse.json({ error: 'Pick a game' }, { status: 400 })
  const { rows: [u] } = await query('SELECT id, profile_private, banned_at FROM users WHERE invite_code = $1', [code])
  if (!u || u.banned_at || u.profile_private) return NextResponse.json({ error: 'This profile is private' }, { status: 404 })
  const { rows: [g] } = await query('SELECT platform FROM games WHERE id = $1', [game])
  if (!g || (await unverifiedPlatforms(u.id)).includes(g.platform)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const data = await gameAchievementsFor(u.id, game)
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(data)
}
