// Screenshots, artwork and a summary for any game page, from IGDB. Saved in topic_cache for 30 days per game.
import { igdb, igdbConfigured, coverUrl, normName } from './igdb'
import { query } from './db'
import { topicCached } from './topicCache'

const MONTH = 30 * 86400_000
const FIELDS = 'name, summary, storyline, screenshots.image_id, screenshots.width, screenshots.height, artworks.image_id, artworks.width, artworks.height'
const clean = t => String(t || '').replace(/~[^~]*~/g, '').replace(/[™®©]/g, '').trim()

// Finds the IGDB game: by Steam id, then by the IGDB id we already matched (game_meta), then by exact name
async function findIgdb({ platform, externalId, name, gameId }) {
  if (platform === 'igdb' && /^\d+$/.test(String(externalId))) {
    const [g] = await igdb('games', `fields ${FIELDS}; where id = ${Number(externalId)};`); return g || null
  }
  if (platform === 'steam' && /^\d+$/.test(String(externalId))) {
    const rows = await igdb('external_games', `fields game; where uid = "${externalId}" & (external_game_source = 1 | category = 1); limit 1;`)
    if (rows[0]?.game) { const [g] = await igdb('games', `fields ${FIELDS}; where id = ${Number(rows[0].game)};`); if (g) return g }
  }
  if (gameId) {
    const { rows } = await query('SELECT igdb_id FROM game_meta WHERE game_id = $1 AND igdb_id IS NOT NULL', [gameId]).catch(() => ({ rows: [] }))
    if (rows[0]?.igdb_id) { const [g] = await igdb('games', `fields ${FIELDS}; where id = ${Number(rows[0].igdb_id)};`); if (g) return g }
  }
  const safe = clean(name).replace(/["\\]/g, ' ').slice(0, 80)
  if (!safe) return null
  const found = await igdb('games', `search "${safe}"; fields ${FIELDS}, version_parent; where version_parent = null; limit 8;`)
  return found.find(g => normName(g.name) === normName(safe)) || null
}

// { summary, images: [{ thumb, full, w, h }] } (screenshots first, then artwork; up to 16)
export async function gameMedia(g) {
  if (!igdbConfigured() || !g?.name) return { summary: null, images: [] }
  const key = `media2:${g.platform}:${g.externalId}`   // media2: thumbnails changed from cropped to whole pictures
  return topicCached(key, MONTH, async () => {
    const x = await findIgdb({ platform: g.platform, externalId: g.externalId, name: g.name, gameId: g.id }).catch(() => null)
    if (!x) return { summary: null, images: [] }
    const pics = [...(x.screenshots || []), ...(x.artworks || [])].filter(p => p?.image_id)
    const seen = new Set()
    const images = pics.filter(p => !seen.has(p.image_id) && seen.add(p.image_id)).slice(0, 16).map(p => ({
      thumb: coverUrl(p.image_id, 't_720p'),   // IGDB's screenshot sizes are cropped to 16:9; 720p keeps the whole picture
      full: coverUrl(p.image_id, 't_1080p'), w: p.width || null, h: p.height || null,
    }))
    return { summary: (x.summary || x.storyline || '').trim() || null, images }
  })
}
