import { NextResponse } from 'next/server'
import { lookupPsnProfile, isValidOnlineId, newVerifyCode, psnConfigured, psnLookupError } from '@/lib/psn'
import { userFromRequest } from '@/lib/users'
import { query } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Step 1: the member gives their PSN name; we find the account and hand back a code for their "About me".
export async function POST(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  if (!psnConfigured()) return NextResponse.json({ error: 'PlayStation linking isn’t set up yet' }, { status: 503 })
  const { onlineId } = await request.json().catch(() => ({}))
  const id = String(onlineId || '').trim()
  if (!isValidOnlineId(id)) return NextResponse.json({ error: 'That doesn’t look like a PSN Online ID (3–16 letters, numbers, - or _).' }, { status: 400 })

  let profile
  try {
    profile = await lookupPsnProfile(id)
  } catch (err) {
    console.error('[psn] lookup failed', err)
    // 424, not 502: Cloudflare swaps 502 bodies for its own page and the member only sees "Something went wrong"
    return NextResponse.json({ error: psnLookupError(err) }, { status: 424 })
  }
  if (!profile) return NextResponse.json({ error: `No PlayStation account called “${id}”. Check the spelling.` }, { status: 404 })

  const { rows } = await query(
    `SELECT user_id FROM linked_accounts WHERE platform = 'playstation' AND external_id = $1 AND verified`, [profile.accountId])
  if (rows[0] && rows[0].user_id !== user.id) {
    return NextResponse.json({ error: 'That PlayStation account is already linked to another NerdCred member.' }, { status: 409 })
  }

  // Reuse an existing code for the same account so a refresh doesn't invalidate what they've pasted
  const existing = await query(
    `SELECT code FROM psn_link_requests WHERE user_id = $1 AND account_id = $2 AND created_at > now() - interval '1 day'`,
    [user.id, profile.accountId])
  const code = existing.rows[0]?.code || newVerifyCode()
  await query(
    `INSERT INTO psn_link_requests (user_id, online_id, account_id, avatar_url, code) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id) DO UPDATE SET online_id = EXCLUDED.online_id, account_id = EXCLUDED.account_id,
       avatar_url = EXCLUDED.avatar_url, code = EXCLUDED.code, created_at = CASE
         WHEN psn_link_requests.code = EXCLUDED.code THEN psn_link_requests.created_at ELSE now() END`,
    [user.id, profile.onlineId, profile.accountId, profile.avatar, code])
  return NextResponse.json({ onlineId: profile.onlineId, avatar: profile.avatar, code })
}
