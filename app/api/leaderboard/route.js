import { NextResponse } from 'next/server'
import { LEADERBOARD } from '@/lib/data'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const scope = (searchParams.get('scope') || 'friends').toLowerCase()
  return NextResponse.json(LEADERBOARD[scope] || LEADERBOARD.friends)
}
