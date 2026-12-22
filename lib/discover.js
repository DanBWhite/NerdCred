import { query } from './db'
import { steamArt } from './art'
import { money, toArray } from './store'
import { seriesKey } from './recommend'
import { seriesStoreGames, titleCase } from './series'
import { igdbConfigured, gamesBy, normName } from './igdb'
import { topicCached } from './topicCache'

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
     WHERE s.name IS NOT NULL AND NOT s.adult AND NOT (s.appid = ANY($1::text[])) AND ${where}
     ORDER BY s.popular_rank ASC NULLS LAST, s.metacritic DESC NULLS LAST, s.appid
     LIMIT ${Number(limit)}`, [owned, ...params])
  return rows.map(card)
}

// IGDB version (every platform): weights each studio / series / theme by how much you play it, from game_meta
const BROAD_THEMES = new Set(['Action', 'Fantasy', 'Science fiction', 'Open world', 'Comedy', 'Drama', 'Non-fiction'])
const BROAD_GENRES = new Set(['Adventure', 'Indie', 'Arcade'])
async function forYouIgdb(userId) {
  if (!igdbConfigured()) return []
  const { rows: lib } = await query(
    `SELECT g.name, m.developers, m.genres, m.themes, m.series,
            coalesce(ug.playtime_minutes, 0) + 60 * coalesce(u.n, 0) + 1 AS weight
     FROM user_games ug JOIN games g ON g.id = ug.game_id JOIN game_meta m ON m.game_id = g.id AND m.igdb_id IS NOT NULL
     LEFT JOIN (SELECT a.game_id, count(*) AS n FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
                WHERE ua.user_id = $1 GROUP BY a.game_id) u ON u.game_id = g.id
     WHERE ug.user_id = $1`, [userId])
  if (lib.length < 3) return []
  const { rows: all } = await query('SELECT g.name FROM user_games ug JOIN games g ON g.id = ug.game_id WHERE ug.user_id = $1', [userId])
  const ownedNames = new Set(all.map(r => normName(r.name)))
  const tally = (pick, skip = new Set(), min = 1) => {
    const t = new Map(), n = new Map()
    for (const g of lib) for (const v of new Set(toArray(pick(g)))) {
      if (!v || skip.has(v)) continue
      t.set(v, (t.get(v) || 0) + Number(g.weight)); n.set(v, (n.get(v) || 0) + 1)
    }
    return [...t.entries()].filter(([v]) => n.get(v) >= min).sort((a, b) => b[1] - a[1]).map(([v]) => v)
  }
  const toItems = list => list.filter(c => !ownedNames.has(normName(c.name))).slice(0, 12).map(c => ({
    appid: c.key, name: c.name, href: c.href, discount: 0, price: null,
    ...(c.steamId ? { ...steamArt(c.steamId), capsule: steamArt(c.steamId).capsule } : {}), header: c.steamId ? steamArt(c.steamId).header : c.cover,
    capsule: c.cover || (c.steamId ? steamArt(c.steamId).capsule : null),
  }))
  // Ask for every row at once; answers are shared by topic (series/studio/style) for 6 hours
  const SIX_HOURS = 6 * 3600_000
  const by = st => topicCached(`igdb:gamesBy:${JSON.stringify(st)}`, SIX_HOURS, () => gamesBy(st)).catch(() => [])
  const series = tally(g => (g.series ? [g.series] : []), new Set(), 2)[0]
  const devs = tally(g => g.developers).slice(0, 3)
  const themes = tally(g => g.themes, BROAD_THEMES).slice(0, 3).map(theme => ({ theme }))
  const genres = tally(g => g.genres, BROAD_GENRES).slice(0, 3).map(genre => ({ genre }))
  const styles = []
  for (let i = 0; i < 3; i++) { if (themes[i]) styles.push(themes[i]); if (genres[i]) styles.push(genres[i]) }
  const [seriesGames, devLists, styleGames] = await Promise.all([
    series ? by({ series }) : [], Promise.all(devs.map(developer => by({ developer }))), Promise.all(styles.map(by)),
  ])
  const out = []
  const sItems = toItems(seriesGames)
  if (series && sItems.length >= 2) out.push({ id: 'franchise', title: `Because you play ${series}`, subtitle: 'The rest of the series, on every platform', items: sItems })
  const di = devLists.findIndex(list => toItems(list).length >= 2)
  if (di >= 0) out.push({ id: 'developer', title: `More from ${devs[di]}`, subtitle: 'The studio behind the games you play most', items: toItems(devLists[di]) })
  let n = 0
  styles.forEach((st, i) => {
    const items = toItems(styleGames[i])
    if (n >= STYLE_ROWS || items.length < 2) return
    out.push({ id: n ? `style-${n + 1}` : 'style', title: `More ${st.theme || st.genre}`,
      subtitle: n ? 'Another style you play a lot' : 'Your favourite style, from what you play', items })
    n++
  })
  return out
}

export async function forYou(userId) {
  // Prefer IGDB (covers PlayStation too); Steam store data fills any row IGDB couldn't
  const viaIgdb = await forYouIgdb(userId).catch(err => { console.error('[explore] IGDB for you failed', err.message); return [] })
  const legacy = await forYouSteam(userId)
  const have = new Set(viaIgdb.map(r => r.id))
  return [...viaIgdb, ...legacy.filter(r => !have.has(r.id))].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))
}
const ORDER = ['franchise', 'developer', 'style', 'style-2', 'style-3']
const STYLE_ROWS = 3   // "More <style>" rows on Explore: your top styles, not just the first

async function forYouSteam(userId) {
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
  const picks = [...genres.filter(g => !BROAD.has(g.genre)), ...genres.filter(g => BROAD.has(g.genre))]
  let n = 0
  for (const style of picks) {
    if (n >= STYLE_ROWS) break
    const items = await pick('$2 = ANY(s.genres)', [style.genre], owned)
    if (items.length >= 2) {
      rows.push({ id: n ? `style-${n + 1}` : 'style', title: `More ${style.genre}`,
        subtitle: n ? 'Another style you play a lot' : 'Your favourite style, from what you play', items })
      n++
    }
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
