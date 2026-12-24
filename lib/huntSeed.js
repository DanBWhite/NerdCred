import { query } from './db'
import { refreshGameSchema } from './steam'

// Hunters' platinum list beyond members' own games: Steam publishes every game's achievement percentages
// (game-level data, nobody's personal data), so each night we add the most popular Steam games nobody here owns yet:
// Steam's most-played chart, then the most-reviewed games we know from the store and deals. A game is refreshed at
// most once a week. PlayStation has no list of every game, so its games still come from members' syncs.
export async function seedHuntGames({ limit = 40 } = {}) {
  const { rows } = await query(
    `SELECT s.appid, s.name FROM steam_store s
     LEFT JOIN games g ON g.platform = 'steam' AND g.external_id = s.appid
     WHERE s.name IS NOT NULL AND NOT coalesce(s.adult, false)
       AND (g.id IS NULL OR g.achievements_synced_at IS NULL OR g.achievements_synced_at < now() - interval '7 days')
     ORDER BY s.popular_rank NULLS LAST, s.reviews DESC NULLS LAST
     LIMIT $1`, [limit])
  const pool = { query: (text, params) => query(text, params) }
  let added = 0
  for (const r of rows) {
    try {
      const { rows: [g] } = await query(
        `INSERT INTO games (platform, external_id, name) VALUES ('steam', $1, $2)
         ON CONFLICT (platform, external_id) DO UPDATE SET name = coalesce(games.name, EXCLUDED.name) RETURNING id`,
        [r.appid, r.name])
      await refreshGameSchema(pool, g.id, r.appid)
      added++
    } catch (err) { console.error('[hunt] seed failed', r.appid, err.message) }
  }
  return added
}
