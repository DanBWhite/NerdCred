import { NextResponse } from 'next/server'
import { raProfile, linkRaAccount, startRetroSync, codeOnOwnWall } from '@/lib/retroAchievements'
import { userFromRequest } from '@/lib/users'
import { query } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Step 2: check the code is in their RetroAchievements motto, then link the account and start a sync.
export async function POST(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  const { rows } = await query(`SELECT * FROM ra_link_requests WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [user.id])
  const req = rows[0]
  if (!req) return NextResponse.json({ error: 'Your code expired. Start again.' }, { status: 410 })

  let profile
  try {
    profile = await raProfile(req.ulid)
  } catch (err) {
    console.error('[retro] verify lookup failed', err.message)
    return NextResponse.json({ error: 'Couldn’t reach RetroAchievements right now. Try again in a minute.' }, { status: 424 })
  }
  if (!profile || profile.ulid !== req.ulid) return NextResponse.json({ error: 'That RetroAchievements account has changed. Start again.' }, { status: 409 })
  // The code in their motto, or (if their account can't set a motto) in a comment they posted on their own profile wall
  const proved = profile.motto.toUpperCase().includes(req.code) || await codeOnOwnWall(profile, req.code)
  if (!proved) {
    return NextResponse.json({ verified: false, error: `We can’t see ${req.code} in your motto or on your profile wall yet. Save it on RetroAchievements, then try again.` })
  }
  const linked = await linkRaAccount(user.id, profile)
  if (linked.error) return NextResponse.json({ error: linked.error }, { status: 409 })
  await query('DELETE FROM ra_link_requests WHERE user_id = $1', [user.id])
  await startRetroSync(user.id)
  return NextResponse.json({ verified: true })
}
