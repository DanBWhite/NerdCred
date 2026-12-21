import { query } from './db'
import { igdb, igdbConfigured, coverUrl } from './igdb'

// Cover art from IGDB for Steam games, so every tile uses the same clean, game-database art.
// Lookups are batched: a request for an unknown game answers "not yet" at once (the tile shows Steam's art) and the
// app id joins a batch that asks IGDB about up to 100 games in one call. Next time, the IGDB cover is used.
const FRESH_DAYS = 30
const pending = new Set()
let timer = null

async function flush() {
  timer = null
  const ids = [...pending].slice(0, 100)
  ids.forEach(id => pending.delete(id))
  if (!ids.length) return
  try {
    const rows = await igdb('external_games',
      `fields uid, game.cover.image_id; where uid = (${ids.map(i => `"${i}"`).join(',')}) & (external_game_source = 1 | category = 1); limit 500;`)
    const found = new Map()
    for (const r of rows) if (r.game?.cover?.image_id && !found.has(String(r.uid))) found.set(String(r.uid), r.game.cover.image_id)
    for (const id of ids) {
      await query(
        `INSERT INTO art_covers (key, cover_id, checked_at) VALUES ($1, $2, now())
         ON CONFLICT (key) DO UPDATE SET cover_id = EXCLUDED.cover_id, checked_at = now()`, [`steam:${id}`, found.get(id) || null])
    }
  } catch (err) {
    console.error('[covers] IGDB batch failed', err.message)
  }
  if (pending.size) timer = setTimeout(flush, 300)
}

// The IGDB cover URL for a Steam app, or null (not known yet / IGDB has none)
export async function steamCover(appid) {
  if (!igdbConfigured() || !/^\d{1,10}$/.test(String(appid))) return null
  const { rows: [r] } = await query('SELECT cover_id, checked_at FROM art_covers WHERE key = $1', [`steam:${appid}`])
  const stale = !r || Date.now() - new Date(r.checked_at) > FRESH_DAYS * 86400_000
  if (stale) {
    pending.add(String(appid))
    timer ||= setTimeout(flush, 300)
  }
  return r?.cover_id ? coverUrl(r.cover_id, 't_cover_big_2x') : null
}

export const _flushCovers = flush   // tests
