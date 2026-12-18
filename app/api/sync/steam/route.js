import { NextResponse } from 'next/server'
import { startSteamSync, steamConfigured } from '@/lib/steam'
import { userFromRequest } from '@/lib/users'
import { query } from '@/lib/db'

export const dynamic = 'force-dynamic'

async function status(userId) {
  const { rows } = await query(
    `SELECT sync_status, sync_message, last_synced_at FROM linked_accounts
     WHERE user_id = $1 AND platform = 'steam'`, [userId])
  return rows[0] || null
}

// GET: current sync status (polled by the dashboard while a sync runs)
export async function GET(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  return NextResponse.json(await status(user.id))
}

// POST: start a sync now
export async function POST(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  if (!steamConfigured()) return NextResponse.json({ error: 'Steam syncing is not configured' }, { status: 503 })
  const started = await startSteamSync(user.id)
  return NextResponse.json({ started, ...(await status(user.id)) }, { status: started ? 202 : 200 })
}
