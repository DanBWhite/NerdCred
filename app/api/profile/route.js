import { NextResponse } from 'next/server'
import { userFromRequest } from '@/lib/users'
import { saveProfile } from '@/lib/titles'

export const dynamic = 'force-dynamic'

// POST { title?: key|null, avatar?: { type: 'nerd', costume } | { type: 'icon', achievementId } | null }
export async function POST(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const r = await saveProfile(user.id, { title: b.title, avatar: b.avatar })
  return NextResponse.json(r, { status: r.error ? 400 : 200 })
}
