import { query } from './db'
import { DEVICES, deviceByKey } from './devices'
import { worksGreatOn, deckRating, normTitle } from './compat'
import { igdb, igdbConfigured, steamIdOf, coverUrl } from './igdb'
import { topicCached } from './topicCache'
import { mapLimit } from './mapLimit'
import { raGamesByTitle, raNorm } from './retroAchievements'
import { systemSupport, systemLevel } from './emuTiers'

export async function myDevices(userId) {
  const { rows } = await query('SELECT device FROM user_devices WHERE user_id = $1 ORDER BY added_at', [userId])
  return rows.map(r => deviceByKey(r.device)).filter(Boolean)
}

export async function setDevice(userId, key, on) {
  if (!deviceByKey(key)) throw new Error('Unknown device')
  if (on) await query('INSERT INTO user_devices (user_id, device) VALUES ($1, $2) ON CONFLICT DO NOTHING', [userId, key])
  else await query('DELETE FROM user_devices WHERE user_id = $1 AND device = $2', [userId, key])
}

// "Works great on your device", split into games you have and games you don't
export async function deviceRecommendations(userId, key) {
  const dev = deviceByKey(key)
  if (!dev) return null
  const { rows: owned } = await query(
    `SELECT g.name, g.platform, g.external_id, g.console, g.icon_url, ug.playtime_minutes
     FROM user_games ug JOIN games g ON g.id = ug.game_id WHERE ug.user_id = $1`, [userId])
  const ownedByName = new Map(owned.map(g => [normTitle(g.name), g]))

  if (dev.kind === 'deck') {
    // Your most-played Steam games, with Valve's rating (Verified first); 30 at most per visit
    const steam = owned.filter(g => g.platform === 'steam').sort((a, b) => (b.playtime_minutes || 0) - (a.playtime_minutes || 0)).slice(0, 30)
    // Ratings are looked up a few at a time (each is saved a week), and the popular pool is read meanwhile
    const [ratings, { rows: pool }] = await Promise.all([
      deckRatings(steam.map(g => g.external_id)),
      query(
        `SELECT appid, name FROM steam_store WHERE name IS NOT NULL AND NOT adult AND popular_rank IS NOT NULL
         AND NOT (appid = ANY($1::text[])) ORDER BY popular_rank LIMIT 40`, [steam.map(g => g.external_id)]),
    ])
    const rated = steam.map((g, i) => ({ ...g, rating: ratings[i] }))
    const have = rated.filter(g => g.rating === 'verified' || g.rating === 'playable')
      .sort((a, b) => (a.rating === 'verified' ? 0 : 1) - (b.rating === 'verified' ? 0 : 1))
      .map(g => ({ name: g.name, href: `/game/steam/${g.external_id}`, label: g.rating === 'verified' ? 'Verified' : 'Playable', appid: g.external_id }))
    const poolRatings = await deckRatings(pool.map(g => g.appid))
    const verified = pool.filter((g, i) => poolRatings[i] === 'verified').map(g => ({ game: g.name, label: 'Verified' }))
    // Your RetroAchievements games on systems the Deck runs great
    for (const g of owned.filter(x => x.platform === 'retro' && systemSupport(dev, x.console) === 'great')) {
      have.push({ name: g.name, label: 'Works great', system: g.console, art: g.icon_url, href: `/game/retro/${g.external_id}` })
    }
    const rows = await threeRows(verified)
    const { systems } = await systemsFor(dev)
    rows.retro = await fillRetro([], systems)
    return { device: dev, have, rows, recommended: rows.popular, source: 'valve', systems }
  }

  // Recommend only games people can buy and run: PC games (Steam/GOG, played through GameNative, GameHub,
  // DroidDeck…). Console emulation (Switch, PS2, GameCube…) isn't something you can buy for the device, so it's
  // left out; so are Android games for now.
  const great = await worksGreatOn(key)
  const isPc = r => /windows|^pc\b|steam/i.test(r.system || '')
  const have = [], candidates = []
  for (const r of great) {
    const mine = ownedByName.get(normTitle(r.game))
    if (mine) have.push({ name: r.game, label: r.label, emulator: r.emulator, system: r.system, art: r.art,
      appid: mine.platform === 'steam' ? mine.external_id : null,
      href: `/game/${mine.platform}/${mine.external_id}` })
    else if (isPc(r)) candidates.push(r)
  }
  // Your RetroAchievements games on systems this chip runs great (any GBA game on a Nova, say), even with no report
  const haveKeys = new Set(have.map(h => h.href))
  for (const g of owned.filter(x => x.platform === 'retro')) {
    const href = `/game/retro/${g.external_id}`
    if (haveKeys.has(href) || systemSupport(dev, g.console) !== 'great') continue
    haveKeys.add(href)
    have.push({ name: g.name, label: 'Works great', system: g.console, art: g.icon_url, href })
  }
  const rows = await threeRows(candidates)
  // Classics that run great on it AND have a RetroAchievements set (only those, so every pick can earn achievements)
  const emulated = great.filter(r => !isPc(r) && !ownedByName.get(normTitle(r.game)))
  const sets = await raGamesByTitle(emulated.map(r => r.game)).catch(() => new Map())
  const seenRa = new Set()
  rows.retro = emulated.map(r => ({ r, ra: sets.get(raNorm(r.game)) })).filter(x => x.ra && !seenRa.has(x.ra.game_id) && seenRa.add(x.ra.game_id))
    .sort((a, b) => b.ra.num_achievements - a.ra.num_achievements).slice(0, ROW)
    .map(({ r, ra }) => ({ name: ra.title, label: r.label, emulator: r.emulator, system: ra.console_name || r.system, art: ra.icon || r.art,
      achievements: ra.num_achievements, href: `/game/retro/${ra.game_id}` }))
  const { systems } = await systemsFor(dev)
  rows.retro = await fillRetro(rows.retro, systems)
  return { device: dev, have, rows, recommended: rows.popular, source: 'emuready', systems }
}

// Tops up the RetroAchievements row from systems that run great on the device (any GBA game on a Nova, say),
// biggest sets first
async function fillRetro(list, systems) {
  if (list.length >= ROW) return list
  const greatSystems = systems.filter(s => s.support === 'great').map(s => s.console)
  if (!greatSystems.length) return list
  const taken = list.map(r => Number(r.href.split('/').pop()))
  const { rows: more } = await query(
    `SELECT game_id, title, console_name, icon, num_achievements FROM ra_games
     WHERE console_name = ANY($1::text[]) AND NOT (game_id = ANY($2::int[])) AND title NOT LIKE '~%'
     ORDER BY num_achievements DESC, title LIMIT $3`, [greatSystems, taken, ROW - list.length]).catch(() => ({ rows: [] }))
  return [...list, ...more.map(ra => ({ name: ra.title, label: 'Works great', system: ra.console_name, art: ra.icon,
    achievements: ra.num_achievements, href: `/game/retro/${ra.game_id}` }))]
}

// Every RetroAchievements system with how well it runs on this device and how many games have sets
export async function systemsFor(dev) {
  const { rows } = await query('SELECT console_name, count(*) AS n FROM ra_games GROUP BY console_name').catch(() => ({ rows: [] }))
  const systems = rows.map(r => ({ console: r.console_name, games: Number(r.n), level: systemLevel(r.console_name), support: systemSupport(dev, r.console_name) }))
    .filter(s => s.level)
    .sort((a, b) => a.level - b.level || b.games - a.games)
  return { systems }
}

// Valve's Deck rating for each app id, in the same order, at most 6 lookups at once
async function deckRatings(appids) {
  const out = new Array(appids.length)
  await mapLimit(appids.map((id, i) => [id, i]), 6, async ([id, i]) => { out[i] = await deckRating(id) })
  return out
}

// Games you don't have that work on the device, in three rows of up to 10:
//   trending: Steam's chart right now (popular_rank) · popular: most rated on IGDB, else Steam's chart
//   critics:  Metacritic (from Steam's store page), else IGDB's critic score
const ROW = 10
async function threeRows(candidates) {
  const meta = await popularityFor(candidates.map(r => r.game))
  const all = candidates.map(r => {
    const m = meta[normTitle(r.game)] || {}
    return { name: r.game, label: r.label, emulator: r.emulator, system: 'PC', art: m.cover || r.art, appid: m.steam || null,
      popularity: m.popularity || 0, trendRank: m.trendRank || null, critic: m.critic || null,
      href: m.steam ? `/game/steam/${m.steam}` : m.igdb ? `/game/igdb/${m.igdb}` : `/search?q=${encodeURIComponent(r.game)}` }
  })
  return {
    trending: all.filter(g => g.trendRank).sort((a, b) => a.trendRank - b.trendRank).slice(0, ROW),
    popular: [...all].sort((a, b) => b.popularity - a.popularity).slice(0, ROW),
    critics: all.filter(g => g.critic).sort((a, b) => b.critic - a.critic).slice(0, ROW),
  }
}

// Popularity (IGDB rating count, then Steam's chart) + our game page for each title, shared by title for a week
async function popularityFor(titles) {
  const out = {}
  if (!titles.length) return out
  const { rows } = await query(`SELECT appid, name, popular_rank, metacritic FROM steam_store WHERE name IS NOT NULL`)
  const steam = new Map(rows.map(r => [normTitle(r.name), r]))
  const need = []
  for (const t of titles) {
    const s = steam.get(normTitle(t))
    if (s) out[normTitle(t)] = { steam: s.appid, popularity: s.popular_rank ? 100000 - Number(s.popular_rank) : 0,
      trendRank: s.popular_rank ? Number(s.popular_rank) : null, critic: s.metacritic ? Number(s.metacritic) : null }
    need.push(t)
  }
  if (!igdbConfigured()) return out
  for (let i = 0; i < need.length; i += 25) {
    const chunk = need.slice(i, i + 25)
    const key = `igdb:popular2:${chunk.map(normTitle).sort().join('|')}`
    const games = await topicCached(key, 7 * 86400_000, () => igdb('games',
      `fields name, total_rating_count, aggregated_rating, cover.image_id, external_games.uid, external_games.external_game_source, external_games.category;
       where name = (${chunk.map(t => JSON.stringify(t)).join(',')}); limit 100;`)).catch(() => [])
    for (const g of games || []) {
      const k = normTitle(g.name), prev = out[k] || {}
      const pop = Math.max(prev.popularity || 0, Number(g.total_rating_count || 0))
      if ((g.total_rating_count || 0) < (prev.igdbCount || -1)) continue   // keep the best-known match
      out[k] = { ...prev, igdb: g.id, igdbCount: g.total_rating_count || 0, popularity: pop,
        steam: prev.steam || steamIdOf(g), critic: prev.critic || (g.aggregated_rating ? Math.round(g.aggregated_rating) : null), cover: g.cover?.image_id ? coverUrl(g.cover.image_id, 't_cover_big') : prev.cover }
    }
  }
  return out
}

export { DEVICES }
