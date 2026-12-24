import { query } from './db'

// Test friend accounts: a member with mirror_of set gets a copy of that member's games and achievements, so the
// owner can try friends, compare and public profiles. Refreshed after every sync of the source (any platform,
// including ones added later) and once a night. Games on a source link that isn't verified are left out.
export async function refreshMirrorsOf(sourceId) {
  const { rows } = await query('SELECT id FROM users WHERE mirror_of = $1', [sourceId])
  for (const { id } of rows) {
    await query('DELETE FROM user_achievements WHERE user_id = $1', [id])
    await query('DELETE FROM user_games WHERE user_id = $1', [id])
    await query(
      `INSERT INTO user_games (user_id, game_id, playtime_minutes, last_played_at)
       SELECT $1, ug.game_id, ug.playtime_minutes, ug.last_played_at FROM user_games ug JOIN games g ON g.id = ug.game_id
       WHERE ug.user_id = $2 AND NOT EXISTS (SELECT 1 FROM linked_accounts la WHERE la.user_id = $2
                                             AND la.platform = g.platform AND NOT la.verified)`, [id, sourceId])
    await query(
      `INSERT INTO user_achievements (user_id, achievement_id, unlocked_at)
       SELECT $1, ua.achievement_id, ua.unlocked_at FROM user_achievements ua
       JOIN achievements a ON a.id = ua.achievement_id JOIN user_games ug ON ug.user_id = $1 AND ug.game_id = a.game_id
       WHERE ua.user_id = $2`, [id, sourceId])
  }
  return rows.length
}

export async function refreshAllMirrors() {
  const { rows } = await query('SELECT DISTINCT mirror_of FROM users WHERE mirror_of IS NOT NULL')
  for (const r of rows) await refreshMirrorsOf(r.mirror_of).catch(err => console.error('[mirror] refresh failed', err.message))
}
