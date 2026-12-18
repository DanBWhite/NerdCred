import { query } from './db'

export const INVITE_COOKIE = 'nc_invite'

// Makes the invite link's owner and this user friends (both ways). Returns true if it did.
export async function acceptInvite(code, userId) {
  if (!code || !/^[a-f0-9]{10}$/.test(code)) return false
  const { rows } = await query('SELECT id FROM users WHERE invite_code = $1', [code])
  const inviter = rows[0]?.id
  if (!inviter || inviter === userId) return false
  await query(
    `INSERT INTO friendships (user_id, friend_id) VALUES ($1, $2), ($2, $1) ON CONFLICT DO NOTHING`,
    [inviter, userId])
  return true
}

export async function memberCount() {
  const { rows } = await query('SELECT count(*) AS n FROM users WHERE cognito_sub IS NOT NULL')
  return Number(rows[0].n)
}

// The global leaderboard switches on once there are enough members to make it worth looking at
export const MEMBERS_FOR_GLOBAL_BOARD = 50
