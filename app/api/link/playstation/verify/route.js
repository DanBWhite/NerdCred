import { NextResponse } from 'next/server'
import { lookupPsnProfile, startPlayStationSync, linkPsnAccount, psnLookupError } from '@/lib/psn'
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
  } catch (err) {
    console.error('[psn] verify lookup failed', err)
    return NextResponse.json({ error: psnLookupError(err) }, { status: 424 })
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

  const linked = await linkPsnAccount(user.id, profile, true)
  if (linked.error) return NextResponse.json({ error: linked.error }, { status: 409 })
  await query('DELETE FROM psn_link_requests WHERE user_id = $1', [user.id])
  await startPlayStationSync(user.id)
  return NextResponse.json({ verified: true })
}
