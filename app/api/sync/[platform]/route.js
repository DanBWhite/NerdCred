import { NextResponse } from 'next/server'
import { startSteamSync, steamConfigured } from '@/lib/steam'
import { startPlayStationSync, psnConfigured } from '@/lib/psn'
import { startXboxSync, xboxConfigured } from '@/lib/xbox'
import { startRetroSync, raConfigured } from '@/lib/retroAchievements'
import { userFromRequest } from '@/lib/users'
import { query } from '@/lib/db'

export const dynamic = 'force-dynamic'

const PLATFORMS = {
  steam: { start: startSteamSync, configured: steamConfigured, name: 'Steam' },
  playstation: { start: startPlayStationSync, configured: psnConfigured, name: 'PlayStation' },
  xbox: { start: startXboxSync, configured: xboxConfigured, name: 'Xbox' },
  retro: { start: startRetroSync, configured: raConfigured, name: 'RetroAchievements' },
}

async function status(userId, platform) {
  const { rows } = await query(
    `SELECT sync_status, sync_message, last_synced_at FROM linked_accounts
     WHERE user_id = $1 AND platform = $2`, [userId, platform])
  return rows[0] || null
}

// GET: current sync status (polled by the page while a sync runs)
export async function GET(request, { params }) {
  const { platform } = await params
  if (!PLATFORMS[platform]) return NextResponse.json({ error: 'Unknown platform' }, { status: 404 })
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  return NextResponse.json(await status(user.id, platform))
}

// POST: start a sync now
export async function POST(request, { params }) {
  const { platform } = await params
  const p = PLATFORMS[platform]
  if (!p) return NextResponse.json({ error: 'Unknown platform' }, { status: 404 })
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  if (!p.configured()) return NextResponse.json({ error: `${p.name} syncing is not configured` }, { status: 503 })
  const started = await p.start(user.id)
  return NextResponse.json({ started, ...(await status(user.id, platform)) }, { status: started ? 202 : 200 })
}
