import { NextResponse } from 'next/server'
import { verifySteamResponse, startSteamSync } from '@/lib/steam'
import { siteUrl } from '@/lib/session'
import { userFromRequest } from '@/lib/users'
import { query } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.redirect(`${siteUrl()}/api/auth/login`)

  const steamId = await verifySteamResponse(new URL(request.url).searchParams).catch(() => null)
  if (!steamId) return NextResponse.redirect(`${siteUrl()}/?steam=failed`)

  const { rows } = await query(
    `SELECT la.user_id, u.cognito_sub FROM linked_accounts la JOIN users u ON u.id = la.user_id
     WHERE la.platform = 'steam' AND la.external_id = $1`, [steamId])
  const existing = rows[0]
  let claimed = false
  if (existing && existing.user_id !== user.id) {
    if (existing.cognito_sub) return NextResponse.redirect(`${siteUrl()}/?steam=taken`)
    // This player was already on the leaderboard from public data: claim it, keeping its history
    await query(
      `INSERT INTO user_games (user_id, game_id, playtime_minutes, last_played_at)
       SELECT $1, game_id, playtime_minutes, last_played_at FROM user_games WHERE user_id = $2
       ON CONFLICT DO NOTHING`, [user.id, existing.user_id])
    await query(
      `INSERT INTO user_achievements (user_id, achievement_id, unlocked_at)
       SELECT $1, achievement_id, unlocked_at FROM user_achievements WHERE user_id = $2
       ON CONFLICT DO NOTHING`, [user.id, existing.user_id])
    await query('DELETE FROM users WHERE id = $1 AND cognito_sub IS NULL', [existing.user_id])
    claimed = true
  }
  await query('DELETE FROM steam_optouts WHERE steam_id = $1', [steamId])   // linking yourself = opting in
  await query(
    `INSERT INTO linked_accounts (user_id, platform, external_id) VALUES ($1, 'steam', $2)
     ON CONFLICT (user_id, platform) DO UPDATE
       SET external_id = EXCLUDED.external_id, sync_status = 'never', sync_message = NULL`,
    [user.id, steamId])
  await startSteamSync(user.id)
  return NextResponse.redirect(`${siteUrl()}/?steam=${claimed ? 'claimed' : 'linked'}`)
}
