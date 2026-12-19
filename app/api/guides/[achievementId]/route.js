import { NextResponse } from 'next/server'
import { guideFor } from '@/lib/guides'

export const dynamic = 'force-dynamic'

// GET /api/guides/<achievement id> -> { video: {videoId, title, channel} | null, links: [...], busy? }
export async function GET(request, { params }) {
  const { achievementId } = await params
  if (!/^[0-9a-f-]{36}$/i.test(achievementId)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const guide = await guideFor(achievementId)
  if (!guide) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(guide)
}
