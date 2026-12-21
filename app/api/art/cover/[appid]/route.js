import { NextResponse } from 'next/server'
import { steamCover } from '@/lib/covers'

export const dynamic = 'force-dynamic'

// GET /api/art/cover/<steam appid> -> 302 to the game's IGDB cover, or 404 so GameArt falls back to Steam's art
export async function GET(request, { params }) {
  const { appid } = await params
  const url = await steamCover(appid).catch(() => null)
  if (!url) {
    const miss = new NextResponse(null, { status: 404 })
    miss.headers?.set?.('Cache-Control', 'public, max-age=600')   // look again in 10 minutes (the batch fills it in)
    return miss
  }
  const res = NextResponse.redirect(url, 302)
  res.headers?.set?.('Cache-Control', 'public, max-age=86400')
  return res
}
