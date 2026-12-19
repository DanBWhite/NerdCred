import { cookies } from 'next/headers'
import { query, dbConfigured } from './db'
import { SESSION_COOKIE, verifyToken, authConfigured } from './session'

export const FOUNDING_LIMIT = 100

export async function upsertUserFromClaims(claims) {
  const email = claims.email || null
  const name = claims.preferred_username || claims.name || (email ? email.split('@')[0] : 'Nerd')
  const groups = claims['cognito:groups'] || []
  // The first FOUNDING_LIMIT members get the Founding Hunter badge
  const { rows } = await query(
    `INSERT INTO users (cognito_sub, email, display_name, is_admin, invite_code, founding)
     VALUES ($1, $2, $3, $4, substr(md5(random()::text || $1), 1, 10),
             (SELECT count(*) < ${FOUNDING_LIMIT} FROM users))
     ON CONFLICT (cognito_sub) DO UPDATE
       SET email = EXCLUDED.email, is_admin = EXCLUDED.is_admin, last_login_at = now()
     RETURNING id, banned_at`,
    [claims.sub, email, name, groups.includes('admins')]
  )
  if (rows[0].banned_at) throw Object.assign(new Error('banned'), { banned: true })
  return rows[0].id
}

export async function getUserById(id) {
  const { rows } = await query(
    `SELECT id, email, display_name, (is_admin OR role = 'admin') AS is_admin,
            (is_admin OR role IN ('admin', 'moderator')) AS is_mod, role, banned_at, invite_code, founding,
            title_label, avatar_costume, avatar_tint, avatar_icon
     FROM users WHERE id = $1`, [id])
  const u = rows[0] || null
  return u && u.banned_at ? null : u      // banned members are treated as signed out
}

// The signed-in user for the current request, or null.
export async function currentUser() {
  if (!authConfigured() || !dbConfigured()) return null
  const store = await cookies()
  const session = verifyToken(store.get(SESSION_COOKIE)?.value)
  if (!session?.uid) return null
  try {
    return await getUserById(session.uid)
  } catch (err) {
    console.error('[auth] could not load user', err)
    return null
  }
}

// Same, for route handlers that have the request object.
export async function userFromRequest(request) {
  if (!authConfigured() || !dbConfigured()) return null
  const session = verifyToken(request.cookies.get(SESSION_COOKIE)?.value)
  if (!session?.uid) return null
  return getUserById(session.uid)
}
