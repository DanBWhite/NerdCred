import { query } from './db'
import { artFor } from './art'

// Hunt Finder: games ranked by how many players earned the top trophy, to find an easy platinum.
// PlayStation: the platinum's earned rate. Steam (no platinum): the rarest achievement's rate, which is about how
// many players finished the game. Only games a member has synced (that's where the rates come from).
export const HUNT_PLATFORMS = [['all', 'All'], ['ps5', 'PS5'], ['ps4', 'PS4'], ['ps3', 'PS3'], ['vita', 'Vita'], ['steam', 'Steam']]
export const HUNT_SORTS = [['easiest', 'Most earned first'], ['rarest', 'Rarest first'], ['name', 'A–Z']]
const CONSOLE = { ps5: 'PS5', ps4: 'PS4', ps3: 'PS3', vita: 'PSVITA' }
const LABEL = { PS5: 'PS5', PS4: 'PS4', PS3: 'PS3', PSVITA: 'Vita', PSPC: 'PC' }

export async function huntList({ platform = 'all', sort = 'easiest', userId = null, hideDone = false, limit = 100 } = {}) {
  const parts = [], params = []
  if (platform !== 'steam') {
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
  const order = sort === 'rarest' ? 'pct ASC, name' : sort === 'name' ? 'name' : 'pct DESC, name'
  params.push(Math.min(Math.max(Number(limit) || 100, 1), 200))
  const { rows } = await query(`SELECT * FROM (${parts.join(' UNION ALL ')}) h ORDER BY ${order} LIMIT $${params.length}`, params)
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
      tags: r.platform === 'steam' ? ['Steam'] : String(r.console || '').split(',').map(c => LABEL[c.trim()] || c.trim()).filter(Boolean),
      pct: Math.round(Number(r.pct) * 10) / 10,
      art: artFor(r.platform, r.external_id, r.icon_url),
      href: `/game/${r.platform}/${r.external_id}`,
      mine: m ? { progress: m.total ? Math.round(100 * m.unlocked / m.total) : 0, done: m.total > 0 && m.unlocked >= m.total } : null,
    }
  })
  return hideDone ? list.filter(g => !g.mine?.done) : list
}
