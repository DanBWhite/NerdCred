import { NextResponse } from 'next/server'
import { verifySteamResponse, STEAM_OPTOUT_CALLBACK_PATH } from '@/lib/steam'
import { siteUrl } from '@/lib/session'
import { query } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const steamId = await verifySteamResponse(new URL(request.url).searchParams, STEAM_OPTOUT_CALLBACK_PATH)
    .catch(() => null)
  if (!steamId) return NextResponse.redirect(`${siteUrl()}/?optout=failed`)

  const { rows } = await query(
    `SELECT u.id, u.cognito_sub FROM linked_accounts la JOIN users u ON u.id = la.user_id
     WHERE la.platform = 'steam' AND la.external_id = $1`, [steamId])
  if (rows[0]?.cognito_sub) {
    // A member's own account: they manage it by signing in
    return NextResponse.redirect(`${siteUrl()}/?optout=member`)
  }
  if (rows[0]) await query('DELETE FROM users WHERE id = $1 AND cognito_sub IS NULL', [rows[0].id])
  await query('INSERT INTO steam_optouts (steam_id) VALUES ($1) ON CONFLICT DO NOTHING', [steamId])
  return NextResponse.redirect(`${siteUrl()}/?optout=done`)
}
