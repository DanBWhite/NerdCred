import { NextResponse } from 'next/server'
import { searchGames } from '@/lib/search'

export const dynamic = 'force-dynamic'

// GET /api/search?q=hollow -> [{ name, platform, externalId, href, image, price, achievements }]
export async function GET(request) {
  const q = new URL(request.url).searchParams.get('q') || ''
  const results = await searchGames(q)
  return NextResponse.json({ results }, { headers: { 'Cache-Control': 'public, max-age=60' } })
}
