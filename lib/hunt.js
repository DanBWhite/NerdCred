import { query } from './db'
import { artFor } from './art'
import { deviceByKey } from './devices'
import { worksGreatOn, deckRating, normTitle } from './compat'
import { mapLimit } from './mapLimit'

// Hunt Finder: games ranked by how many players earned the top trophy, to find an easy platinum.
// PlayStation: the platinum's earned rate. Steam (no platinum): the rarest achievement's rate, which is about how
// many players finished the game. Xbox works like Steam (no platinum). Steam games come from members' syncs plus the nightly seed of popular games
// (huntSeed.js); PlayStation games from members' syncs.
export const HUNT_PLATFORMS = [['all', 'All'], ['ps5', 'PS5'], ['ps4', 'PS4'], ['ps3', 'PS3'], ['vita', 'Vita'], ['steam', 'Steam'], ['xbox', 'Xbox']]
// One landing page per platform for searches like "easiest PS5 platinums"
export const HUNT_PAGES = {
  ps5: { name: 'PS5', top: 'Platinums', word: 'platinum', intro: 'PS5 games ranked by how many players earned the platinum trophy, easiest first.' },
  ps4: { name: 'PS4', top: 'Platinums', word: 'platinum', intro: 'PS4 games ranked by how many players earned the platinum trophy, easiest first.' },
  ps3: { name: 'PS3', top: 'Platinums', word: 'platinum', intro: 'PS3 games ranked by how many players earned the platinum trophy, easiest first.' },
  vita: { name: 'PS Vita', top: 'Platinums', word: 'platinum', intro: 'PS Vita games ranked by how many players earned the platinum trophy, easiest first.' },
  steam: { name: 'Steam', top: '100% Games', word: '100%', intro: 'Steam games ranked by how many players earned the rarest achievement (about how many finished it), easiest first.' },
  xbox: { name: 'Xbox', top: 'Completions', word: 'completion', intro: 'Xbox games ranked by how many players earned the rarest achievement, easiest first.' },
}
export const HUNT_SORTS = [['easiest', 'Most earned first'], ['popular', 'Most popular'], ['rarest', 'Rarest first'], ['name', 'A–Z']]
// Most popular = log(Steam reviews) + 2 × log(members who own it); PlayStation has no review counts, so members only.
// 100% difficulty (same 1-10 score as the game page: median % vs rarest %, log scale)
export const HUNT_DIFFICULTY = [['easy', 'Easy (1-3)'], ['hard', 'Hard (4-6)'], ['brutal', 'Brutal (7-10)'], ['any', 'Any']]
const DIFF_RANGE = { easy: [1, 3], hard: [4, 6], brutal: [7, 10] }
const CONSOLE = { ps5: 'PS5', ps4: 'PS4', ps3: 'PS3', vita: 'PSVITA' }
const LABEL = { PS5: 'PS5', PS4: 'PS4', PS3: 'PS3', PSVITA: 'Vita', PSPC: 'PC' }
const XBOX_LABEL = { XboxSeries: 'Series X|S', XboxOne: 'Xbox One', Xbox360: '360', PC: 'PC', Win32: 'PC' }

// A handheld from Retro Corner ("device:retroid-pocket-nova"): Steam games that run great on it
// (EmuReady reports for its chip, or Valve's Deck Verified for the Steam Deck)
export const isDevicePick = p => typeof p === 'string' && p.startsWith('device:') && Boolean(deviceByKey(p.slice(7)))

export async function huntList({ platform = 'all', sort = 'easiest', difficulty = 'easy', userId = null, hideDone = false, limit = 100 } = {}) {
  if (isDevicePick(platform)) {
    const dev = deviceByKey(platform.slice(7))
    const all = await huntList({ platform: 'steam', sort, difficulty, userId, hideDone, limit: 200 })
    let ok
    if (dev.kind === 'deck') {
      const appids = all.slice(0, 120).map(g => g.href.split('/').pop())
      const ratings = new Array(appids.length)
      await mapLimit(appids.map((id, i) => [id, i]), 6, async ([id, i]) => { ratings[i] = await deckRating(id).catch(() => null) })
      ok = g => { const i = appids.indexOf(g.href.split('/').pop()); return i >= 0 && (ratings[i] === 'verified' || ratings[i] === 'playable') }
    } else {
      const great = await worksGreatOn(dev.key).catch(() => [])
      const names = new Set(great.filter(r => /windows|^pc\b|steam/i.test(r.system || '')).map(r => normTitle(r.game)))
      ok = g => names.has(normTitle(g.name))
    }
    return all.filter(ok).slice(0, limit)
  }
  const parts = [], params = []
  if (platform !== 'steam' && platform !== 'xbox') {
    let where = ''
    if (CONSOLE[platform]) { params.push(`%${CONSOLE[platform]}%`); where = ` AND g.console ILIKE $${params.length}` }
    parts.push(`SELECT g.id, g.platform, g.external_id, g.name, g.icon_url, g.console, a.global_percent AS pct
                FROM games g JOIN achievements a ON a.game_id = g.id AND a.trophy_type = 'platinum'
                WHERE g.platform = 'playstation' AND a.global_percent IS NOT NULL${where}`)
  }
  if (platform === 'all' || platform === 'steam') {
    parts.push(`SELECT g.id, g.platform, g.external_id, g.name, g.icon_url, NULL AS console, min(a.global_percent) AS pct
                FROM games g JOIN achievements a ON a.game_id = g.id
                LEFT JOIN steam_store s ON s.appid = g.external_id
                WHERE g.platform = 'steam' AND NOT coalesce(s.adult, false)
                GROUP BY g.id, g.platform, g.external_id, g.name, g.icon_url
                HAVING count(*) >= 5 AND min(a.global_percent) IS NOT NULL`)
  }
  if (platform === 'all' || platform === 'xbox') {
    parts.push(`SELECT g.id, g.platform, g.external_id, g.name, g.icon_url, g.console, min(a.global_percent) AS pct
                FROM games g JOIN achievements a ON a.game_id = g.id
                WHERE g.platform = 'xbox'
                GROUP BY g.id, g.platform, g.external_id, g.name, g.icon_url, g.console
                HAVING count(*) >= 5 AND min(a.global_percent) IS NOT NULL`)
  }
  const order = sort === 'rarest' ? 'pct ASC, name' : sort === 'name' ? 'name' : sort === 'popular' ? 'popularity DESC, pct DESC, name' : 'pct DESC, name'
  let diffWhere = ''
  if (DIFF_RANGE[difficulty]) { params.push(DIFF_RANGE[difficulty][0], DIFF_RANGE[difficulty][1]); diffWhere = `WHERE score BETWEEN $${params.length - 1} AND $${params.length}` }
  params.push(Math.min(Math.max(Number(limit) || 100, 1), 200))
  const { rows } = await query(
    `SELECT * FROM (
       SELECT h.*, d.rarest, d.median, coalesce(o.owners, 0) AS owners,
              -- Most popular: Steam review count and NerdCred members who own it, both on a log scale
              log(1 + coalesce(ss.reviews, 0)) + 2 * log(1 + coalesce(o.owners, 0)) AS popularity,
              greatest(1, least(10, round(1 + 9 * (log(greatest(d.median / greatest(d.rarest, 0.01), 1)) - 0.1) / 1.9)))::int AS score
       FROM (${parts.join(' UNION ALL ')}) h
       LEFT JOIN LATERAL (SELECT min(global_percent) AS rarest, percentile_cont(0.5) WITHIN GROUP (ORDER BY global_percent) AS median
                          FROM achievements WHERE game_id = h.id AND global_percent IS NOT NULL) d ON true
       LEFT JOIN LATERAL (SELECT count(*) AS owners FROM user_games ug JOIN users u ON u.id = ug.user_id AND u.cognito_sub IS NOT NULL
                          WHERE ug.game_id = h.id) o ON true
       LEFT JOIN steam_store ss ON h.platform = 'steam' AND ss.appid = h.external_id
     ) x ${diffWhere} ORDER BY ${order} LIMIT $${params.length}`, params)
  // Your progress on the games you own (signed in)
  let mine = {}
  if (userId && rows.length) {
    const { rows: p } = await query(
      `SELECT game_id, total, unlocked FROM user_game_progress WHERE user_id = $1 AND game_id = ANY($2::uuid[])`,
      [userId, rows.map(r => r.id)])
    mine = Object.fromEntries(p.map(r => [String(r.game_id), { total: Number(r.total), unlocked: Number(r.unlocked) }]))
  }
  const list = rows.map(r => {
    const m = mine[String(r.id)]
    return {
      id: String(r.id), name: r.name, platform: r.platform,
      tags: r.platform === 'steam' ? ['Steam'] : r.platform === 'xbox' ? ['Xbox', ...new Set(String(r.console || '').split(',').map(c => XBOX_LABEL[c.trim()]).filter(l => l && l !== 'PC'))] : String(r.console || '').split(',').map(c => LABEL[c.trim()] || c.trim()).filter(Boolean),
      pct: Math.round(Number(r.pct) * 10) / 10,
      owners: Number(r.owners || 0),
      difficulty: r.score == null ? null : { score: Number(r.score), tier: Number(r.score) <= 3 ? 'easy' : Number(r.score) <= 6 ? 'hard' : 'brutal' },
      art: artFor(r.platform, r.external_id, r.icon_url),
      href: `/game/${r.platform}/${r.external_id}`,
      mine: m ? { progress: m.total ? Math.round(100 * m.unlocked / m.total) : 0, done: m.total > 0 && m.unlocked >= m.total } : null,
    }
  })
  return hideDone ? list.filter(g => !g.mine?.done) : list
}
