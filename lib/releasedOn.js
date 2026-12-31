import { igdb, igdbConfigured, platformList, normName } from './igdb'
import { topicCached } from './topicCache'
import { query } from './db'
import { raNorm } from './retroAchievements'

// Every console a game came out on, for the pills on its game page ("PS3 · X360 · Wii · NDS · PSP · PC").
// From IGDB (by Steam id when we have it, else by exact name), saved in topic_cache for a week. If IGDB has
// nothing, the systems RetroAchievements has a set for under the same name.
const WEEK = 7 * 86400_000
const RA_SHORT = {
  'PlayStation': 'PS1', 'PlayStation 2': 'PS2', 'PlayStation Portable': 'PSP', 'Nintendo DS': 'NDS', 'Nintendo 3DS': '3DS',
  'GameCube': 'NGC', 'Nintendo 64': 'N64', 'SNES/Super Famicom': 'SNES', 'NES/Famicom': 'NES', 'Game Boy Advance': 'GBA',
  'Game Boy': 'GB', 'Game Boy Color': 'GBC', 'Genesis/Mega Drive': 'Genesis', 'Xbox': 'Xbox', 'Wii': 'Wii', 'Wii U': 'Wii U',
}

async function fromIgdb({ steamId, name }) {
  if (!igdbConfigured()) return []
  if (steamId && /^\d+$/.test(String(steamId))) {
    const rows = await igdb('external_games',
      `fields game.platforms.name, game.platforms.abbreviation; where uid = "${steamId}" & (external_game_source = 1 | category = 1); limit 1;`)
    if (rows[0]?.game?.platforms) return platformList(rows[0].game.platforms)
  }
  const safe = String(name || '').replace(/["\\]/g, ' ').replace(/[™®©]/g, '').slice(0, 80)
  if (!safe.trim()) return []
  const rows = await igdb('games', `search "${safe}"; fields name, platforms.name, platforms.abbreviation; where version_parent = null; limit 5;`)
  const g = rows.find(r => normName(r.name) === normName(name))
  return g ? platformList(g.platforms || []) : []
}

export async function releasedOn({ platform, externalId, name }) {
  const key = `released-on:${platform === 'steam' ? `steam:${externalId}` : `name:${raNorm(name)}`}`
  return topicCached(key, WEEK, async () => {
    const list = await fromIgdb({ steamId: platform === 'steam' ? externalId : null, name }).catch(() => [])
    if (list.length) return list
    const { rows } = await query('SELECT DISTINCT console_name FROM ra_games WHERE norm = $1', [raNorm(name)]).catch(() => ({ rows: [] }))
    return rows.map(r => RA_SHORT[r.console_name] || r.console_name).filter(Boolean)
  })
}
