import { NextResponse } from 'next/server'
import { raProfile, isValidRaName, newVerifyCode, raConfigured } from '@/lib/retroAchievements'
import { userFromRequest } from '@/lib/users'
import { query } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Step 1: the member gives their RetroAchievements username; we find the account and hand back a code
// for their profile motto.
export async function POST(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  if (!raConfigured()) return NextResponse.json({ error: 'RetroAchievements linking isn’t set up yet' }, { status: 503 })
  const { username } = await request.json().catch(() => ({}))
  const name = String(username || '').trim()
  if (!isValidRaName(name)) return NextResponse.json({ error: 'That doesn’t look like a RetroAchievements username (2–20 letters, numbers or _).' }, { status: 400 })

  let profile
  try {
    profile = await raProfile(name)
  } catch (err) {
    console.error('[retro] lookup failed', err.message)
    // 424, not 502: Cloudflare swaps 502 bodies for its own page
    return NextResponse.json({ error: 'Couldn’t reach RetroAchievements right now. Try again in a minute.' }, { status: 424 })
  }
  if (!profile) return NextResponse.json({ error: `No RetroAchievements account called “${name}”. Check the spelling.` }, { status: 404 })

  const { rows } = await query(`SELECT user_id FROM linked_accounts WHERE platform = 'retro' AND external_id = $1`, [profile.ulid])
  if (rows[0] && rows[0].user_id !== user.id) {
    return NextResponse.json({ error: 'That RetroAchievements account is already linked to another NerdCred member.' }, { status: 409 })
  }
  // Reuse the code for the same account so a refresh doesn't invalidate what they've pasted
  const existing = await query(
    `SELECT code FROM ra_link_requests WHERE user_id = $1 AND ulid = $2 AND created_at > now() - interval '1 day'`, [user.id, profile.ulid])
  const code = existing.rows[0]?.code || newVerifyCode()
  await query(
    `INSERT INTO ra_link_requests (user_id, username, ulid, avatar_url, code) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id) DO UPDATE SET username = EXCLUDED.username, ulid = EXCLUDED.ulid, avatar_url = EXCLUDED.avatar_url,
       code = EXCLUDED.code, created_at = CASE WHEN ra_link_requests.code = EXCLUDED.code THEN ra_link_requests.created_at ELSE now() END`,
    [user.id, profile.user, profile.ulid, profile.avatar, code])
  return NextResponse.json({ username: profile.user, avatar: profile.avatar, code })
}
