import { NextResponse } from 'next/server'
import { gameGuideFor } from '@/lib/guides'

export const dynamic = 'force-dynamic'

// GET /api/guides/game?name=<game name> -> { video | null, links, busy? } — a guide for the whole game
export async function GET(request) {
  const name = new URL(request.url).searchParams.get('name')
  const guide = await gameGuideFor(name)
  if (!guide) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(guide)
}
