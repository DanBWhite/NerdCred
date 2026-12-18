import { NextResponse } from 'next/server'
import { steamLoginUrl, STEAM_OPTOUT_CALLBACK_PATH } from '@/lib/steam'

export const dynamic = 'force-dynamic'

// "Remove me from the leaderboard": the visitor proves which Steam account is theirs first.
export async function GET() {
  return NextResponse.redirect(steamLoginUrl(STEAM_OPTOUT_CALLBACK_PATH))
}
