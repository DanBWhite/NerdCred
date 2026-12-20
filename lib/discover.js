import { query } from './db'
import { steamArt } from './art'
import { money } from './store'
import { seriesKey } from './recommend'
import { seriesStoreGames, titleCase } from './series'

// Explore = discovery. "For you" rows come from what this member plays; "the world" rows from Steam's
// store data (developers, genres, single-player / multiplayer). Steam only for now; IGDB adds consoles later.

const BROAD = new Set(['Action', 'Adventure', 'Indie', 'Casual', 'Free To Play', 'Free to Play', 'Early Access', 'Massively Multiplayer'])
const MULTI = ['Multi-player', 'Online PvP', 'Online Co-op', 'Co-op', 'PvP', 'MMO']

const card = r => {
  const pct = Number(r.discount_pct) || 0
  return {
    appid: r.appid, name: r.name, href: `/game/steam/${r.appid}`, ...steamArt(r.appid),
    ...(r.header_image ? { header: r.header_image } : {}),
    metacritic: r.metacritic == null ? null : Number(r.metacritic),
    price: r.is_free ? 'Free' : r.price_final == null ? null : money(Number(r.price_final), r.currency),
    discount: pct,
  }
}
const COLS = 's.appid, s.name, s.header_image, s.metacritic, s.is_free, s.price_final, s.currency, s.discount_pct'

async function ownedSteam(userId) {
  if (!userId) return []
  const { rows } = await query(
    `SELECT g.external_id FROM user_games ug JOIN games g ON g.id = ug.game_id AND g.platform = 'steam' WHERE ug.user_id = $1`, [userId])
  return rows.map(r => r.external_id)
}

// Store games matching a condition, best first (Steam's most played, then Metacritic), skipping ones you own
async function pick(where, params, owned, limit = 12) {
  const { rows } = await query(
    `SELECT ${COLS} FROM steam_store s
     WHERE s.name IS NOT NULL AND NOT (s.appid = ANY($1::text[])) AND ${where}
     ORDER BY s.popular_rank ASC NULLS LAST, s.metacritic DESC NULLS LAST, s.appid
     LIMIT ${Number(limit)}`, [owned, ...params])
  return rows.map(card)
}

export async function forYou(userId) {
  const owned = await ownedSteam(userId)
  const rows = []

  // 1. Your favourite franchise (most playtime across 2+ games in a series) -> the rest of it
  const { rows: lib } = await query(
    `SELECT g.name, g.platform, coalesce(ug.playtime_minutes, 0) + 60 * coalesce(u.n, 0) AS weight
     FROM user_games ug JOIN games g ON g.id = ug.game_id
     LEFT JOIN (SELECT a.game_id, count(*) AS n FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
                WHERE ua.user_id = $1 GROUP BY a.game_id) u ON u.game_id = g.id
     WHERE ug.user_id = $1`, [userId])
  const series = new Map()
  for (const g of lib) {
    const k = seriesKey(g.name)
    if (k.length < 4) continue
    const s = series.get(k) || { key: k, games: 0, weight: 0 }
    s.games++; s.weight += Number(g.weight)
    series.set(k, s)
  }
  const fav = [...series.values()].filter(s => s.games >= 2).sort((a, b) => b.weight - a.weight)[0]
  if (fav) {
    const more = await seriesStoreGames(fav.key, owned).catch(() => [])
    if (more.length) rows.push({
      id: 'franchise', title: `Because you play ${titleCase(fav.key)}`, subtitle: 'The rest of the series, on Steam',
      href: `/me/games?series=${encodeURIComponent(fav.key)}`,
      items: more.slice(0, 12).map(m => ({ appid: m.appid, name: m.name, href: m.href, ...m.art,
        price: m.price?.text || null, discount: m.price?.discount || 0 })),
    })
  }

  // 2. The studio you play most (by playtime + unlocks, Steam games) -> more from them
  const { rows: devs } = await query(
    `SELECT dev, sum(coalesce(ug.playtime_minutes, 0) + 1) AS minutes
     FROM user_games ug JOIN games g ON g.id = ug.game_id AND g.platform = 'steam'
     JOIN steam_store s ON s.appid = g.external_id, unnest(s.developers) AS dev
     WHERE ug.user_id = $1 GROUP BY dev ORDER BY minutes DESC LIMIT 3`, [userId])
  for (const d of devs) {
    const items = await pick('$2 = ANY(s.developers)', [d.dev], owned)
    if (items.length >= 2) {
      rows.push({ id: 'developer', title: `More from ${d.dev}`, subtitle: 'The studio behind the games you play most', items })
      break
    }
  }

  // 3. Your style: the most specific genre in your playtime
  const { rows: genres } = await query(
    `SELECT genre, sum(greatest(coalesce(ug.playtime_minutes, 0), 1)) AS minutes
     FROM user_games ug JOIN games g ON g.id = ug.game_id AND g.platform = 'steam'
     JOIN steam_store s ON s.appid = g.external_id, unnest(s.genres) AS genre
     WHERE ug.user_id = $1 GROUP BY genre ORDER BY minutes DESC`, [userId])
  const style = genres.find(g => !BROAD.has(g.genre)) || genres[0]
  if (style) {
    const items = await pick('$2 = ANY(s.genres)', [style.genre], owned)
    if (items.length >= 2) rows.push({ id: 'style', title: `More ${style.genre}`, subtitle: 'Your favourite style, from what you play', items })
  }
  return rows
}

// World rows: multiplayer, single-player, indie (Steam's most played first)
export async function worldRows(userId = null) {
  const owned = await ownedSteam(userId)
  const [multi, single, indie] = await Promise.all([
    pick('s.categories && $2::text[]', [MULTI], owned),
    pick(`'Single-player' = ANY(s.categories) AND NOT (s.categories && $2::text[])`, [MULTI], owned),
    pick(`'Indie' = ANY(s.genres)`, [], owned),
  ])
  return [
    { id: 'multiplayer', title: 'Multiplayer', subtitle: 'Play with friends · online and co-op', items: multi },
    { id: 'single', title: 'Single-player', subtitle: 'Story and solo adventures', items: single },
    { id: 'indie', title: 'Indie', subtitle: 'From independent studios', items: indie },
  ].filter(r => r.items.length >= 3)
}
