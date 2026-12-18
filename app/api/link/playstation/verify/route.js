import { NextResponse } from 'next/server'
import { lookupPsnProfile, startPlayStationSync } from '@/lib/psn'
import { userFromRequest } from '@/lib/users'
import { query } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Step 2: check the code is showing in their "About me", then link the account.
export async function POST(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  const { rows } = await query(
    `SELECT * FROM psn_link_requests WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [user.id])
  const req = rows[0]
  if (!req) return NextResponse.json({ error: 'Your code expired. Start again.' }, { status: 410 })

  let profile
  try {
    profile = await lookupPsnProfile(req.online_id)
  } catch {
    return NextResponse.json({ error: 'Couldn’t reach PlayStation right now. Please try again in a minute.' }, { status: 502 })
  }
  if (!profile || profile.accountId !== req.account_id) {
    return NextResponse.json({ error: 'That PlayStation account has changed. Start again.' }, { status: 409 })
  }
  if (!profile.aboutMe.toUpperCase().includes(req.code)) {
    return NextResponse.json({
      verified: false,
      error: `We can’t see ${req.code} in your About me yet. Changes can take a few minutes to show up — try again shortly.`,
    }, { status: 200 })
  }

  const taken = await query(
    `SELECT user_id FROM linked_accounts WHERE platform = 'playstation' AND external_id = $1`, [req.account_id])
  if (taken.rows[0] && taken.rows[0].user_id !== user.id) {
    return NextResponse.json({ error: 'That PlayStation account is already linked to another NerdCred member.' }, { status: 409 })
  }
  await query(
    `INSERT INTO linked_accounts (user_id, platform, external_id, display_name, avatar_url)
     VALUES ($1, 'playstation', $2, $3, $4)
     ON CONFLICT (user_id, platform) DO UPDATE SET external_id = EXCLUDED.external_id,
       display_name = EXCLUDED.display_name, avatar_url = EXCLUDED.avatar_url, sync_status = 'never', sync_message = NULL`,
    [user.id, req.account_id, profile.onlineId, profile.avatar])
  await query('DELETE FROM psn_link_requests WHERE user_id = $1', [user.id])
  await startPlayStationSync(user.id)
  return NextResponse.json({ verified: true })
}
