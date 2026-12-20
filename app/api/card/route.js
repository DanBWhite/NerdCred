import { NextResponse } from 'next/server'
import { userFromRequest } from '@/lib/users'
import { saveCard } from '@/lib/card'

export const dynamic = 'force-dynamic'

// POST { theme?: id, pins?: [achievementId, …] } — your cred card's background and pinned achievements
export async function POST(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const r = await saveCard(user.id, { theme: b.theme, pins: b.pins })
  return NextResponse.json(r, { status: r.error ? 400 : 200 })
}
