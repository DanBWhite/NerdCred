import { query } from './db'
import { igdbConfigured, metaForSteamIds, metaByName } from './igdb'

// Fills game_meta (studio, genres, modes, series) from IGDB for games members own, on every platform.
// Steam games match exactly by app id (100 per call); PlayStation games by name. Re-checked every 30 days.
const sleep = ms => new Promise(r => setTimeout(r, ms))

async function save(gameId, m) {
  await query(
    `INSERT INTO game_meta (game_id, igdb_id, developers, genres, themes, modes, series, matched_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, now())
     ON CONFLICT (game_id) DO UPDATE SET igdb_id = EXCLUDED.igdb_id, developers = EXCLUDED.developers, genres = EXCLUDED.genres,
       themes = EXCLUDED.themes, modes = EXCLUDED.modes, series = EXCLUDED.series, matched_at = now()`,
    [gameId, m?.igdbId || null, m?.developers || [], m?.genres || [], m?.themes || [], m?.modes || [], m?.series || null])
}

export async function fillGameMeta({ limit = 400, delayMs = 260 } = {}) {
  if (!igdbConfigured()) return { matched: 0, checked: 0, skipped: 'IGDB not configured' }
  const { rows } = await query(
    `SELECT g.id, g.platform, g.external_id, g.name FROM games g
     LEFT JOIN game_meta m ON m.game_id = g.id
     WHERE EXISTS (SELECT 1 FROM user_games ug WHERE ug.game_id = g.id)
       AND (m.game_id IS NULL OR m.matched_at < now() - interval '30 days')
     ORDER BY (m.game_id IS NULL) DESC, (SELECT count(*) FROM user_games ug WHERE ug.game_id = g.id) DESC
     LIMIT $1`, [limit])
  let matched = 0
  const steam = rows.filter(r => r.platform === 'steam')
  if (steam.length) {
    const found = await metaForSteamIds(steam.map(r => r.external_id))
    for (const r of steam) {
      let m = found.get(String(r.external_id)) || null
      if (!m) { await sleep(delayMs); m = await metaByName(r.name).catch(() => null) }
      await save(r.id, m); if (m) matched++
    }
  }
  for (const r of rows.filter(r => r.platform !== 'steam')) {
    await sleep(delayMs)
    const m = await metaByName(r.name).catch(err => { console.error('[igdb] meta failed', r.name, err.message); return undefined })
    if (m === undefined) continue          // try again next run
    await save(r.id, m); if (m) matched++
  }
  return { matched, checked: rows.length }
}
