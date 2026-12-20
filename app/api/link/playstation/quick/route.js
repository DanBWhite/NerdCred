import { NextResponse } from 'next/server'
import { startPlayStationSync, linkPsnAccount } from '@/lib/psn'
import { userFromRequest } from '@/lib/users'
import { query } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Step 2, quick option: link the account found in step 1 straight away, without the About me code.
// It's marked unverified: trophies show, but they don't count toward cred or leaderboards until verified.
export async function POST(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  const { rows } = await query(
    `SELECT * FROM psn_link_requests WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [user.id])
  const req = rows[0]
  if (!req) return NextResponse.json({ error: 'That expired. Find your account again.' }, { status: 410 })

  const linked = await linkPsnAccount(user.id,
    { accountId: req.account_id, onlineId: req.online_id, avatar: req.avatar_url }, false)
  if (linked.error) return NextResponse.json({ error: linked.error }, { status: 409 })
  // Keep the request (and its code) so they can verify later without starting over
  await startPlayStationSync(user.id)
  return NextResponse.json({ linked: true, verified: false })
}
