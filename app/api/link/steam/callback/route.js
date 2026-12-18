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
    `SELECT user_id FROM linked_accounts WHERE platform = 'steam' AND external_id = $1`, [steamId])
  if (rows[0] && rows[0].user_id !== user.id) {
    return NextResponse.redirect(`${siteUrl()}/?steam=taken`)
  }
  await query(
    `INSERT INTO linked_accounts (user_id, platform, external_id) VALUES ($1, 'steam', $2)
     ON CONFLICT (user_id, platform) DO UPDATE
       SET external_id = EXCLUDED.external_id, sync_status = 'never', sync_message = NULL`,
    [user.id, steamId])
  await startSteamSync(user.id)
  return NextResponse.redirect(`${siteUrl()}/?steam=linked`)
}
