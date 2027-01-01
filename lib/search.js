import { psCatalogForNames, normTitle } from './psDeals'
import { xboxForNames, xboxNorm } from './xboxStore'
import { query } from './db'
import { steamArt } from './art'
import { money, discountPct } from './store'
import { gameHref } from './recommend'
import { igdbConfigured, igdbSearch } from './igdb'
import { searchRaGames, raNorm } from './retroAchievements'

// Game search: NerdCred's own catalogue first (includes PlayStation games members have synced),
// then IGDB (every platform), then Steam's public store search.

const CACHE_MS = 10 * 60_000
// Steam's store search also returns soundtracks, artbooks and the like
export const NOT_GAMES = /\b(soundtrack|ost|artbook|art book|wallpapers?|original score)\b/i
const cache = new Map()

async function searchLocal(q) {
  const { rows } = await query(
    `SELECT g.platform, g.external_id, g.name, g.icon_url,
            (SELECT count(*) FROM achievements a WHERE a.game_id = g.id) AS achievements,
            (SELECT count(*) FROM user_games ug WHERE ug.game_id = g.id) AS owners
     FROM games g
     WHERE g.name ILIKE '%' || $1 || '%'
     ORDER BY (lower(g.name) = lower($1)) DESC, (g.name ILIKE $1 || '%') DESC,
              (SELECT count(*) FROM user_games ug WHERE ug.game_id = g.id) DESC, length(g.name)
     LIMIT 10`, [q.replace(/[%_\\]/g, m => '\\' + m)])
  return rows.map(r => ({
    platform: r.platform, externalId: r.external_id, name: r.name,
    image: r.platform === 'steam' ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${r.external_id}/capsule_sm_120.jpg` : r.icon_url,
    achievements: Number(r.achievements) || null,
  }))
}

async function searchSteamStore(q) {
  const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(q)}&l=english&cc=US`
  const res = await fetch(url, { signal: AbortSignal.timeout(4000) })
  if (!res.ok) throw new Error(`storesearch ${res.status}`)
  const json = await res.json()
  return (json.items || []).filter(i => (i.type === 'app' || i.type === undefined) && !NOT_GAMES.test(i.name || '')).slice(0, 15).map(i => {
    const p = i.price
    const discount = discountPct(p)
    return {
      platform: 'steam', externalId: String(i.id), name: i.name,
      image: i.tiny_image || steamArt(i.id).header,
      price: p ? { text: money(p.final, p.currency), discount } : null,
    }
  })
}

// RetroAchievements: classic games that have an achievement set (from the nightly catalogue, our own database)
async function searchRetro(q) {
  return (await searchRaGames(q, 6)).map(g => ({
    platform: 'retro', externalId: String(g.game_id), name: g.title, image: g.icon,
    platforms: [g.console_name, 'RetroAchievements'].filter(Boolean), achievements: Number(g.num_achievements) || null,
  }))
}

// IGDB covers every platform. Games it knows are on Steam use the Steam id (so they merge with the Steam results
// and open the full Steam game page); everything else opens /game/igdb/<id>.
async function searchIgdb(q) {
  if (!igdbConfigured()) return []
  return (await igdbSearch(q)).map(g => ({
    platform: g.steamId ? 'steam' : 'igdb', externalId: g.steamId || g.igdbId, name: g.name,
    image: g.image, platforms: g.platforms, year: g.year,
  }))
}

const PROVIDERS = [searchLocal, searchRetro, searchIgdb, searchSteamStore]

// Which results may show a PlayStation or Xbox Store price: on a console that store sells for (IGDB's platform
// names/abbreviations). Steam results with no platform list may (the store versions are the same game);
// RetroAchievements results never (the classic, not a modern re-release).
const PS_PLATFORMS = /^(PS4|PS5|PlayStation [45]|PlayStation 4|PlayStation 5)$/i
const XBOX_PLATFORMS = /^(XONE|Series X\|S|Xbox One|Xbox Series.*|PC|PC \(Microsoft Windows\)|Win.*)$/i
export function onPlatforms(r, re) {
  if (r.platform === 'retro') return false
  if (!Array.isArray(r.platforms) || !r.platforms.length) return r.platform === 'steam'
  return r.platforms.some(p => re.test(String(p)))
}

// Up to 20 results; the drop-down shows about 8 and scrolls for the rest
const MAX_RESULTS = 20

export async function searchGames(raw) {
  const q = String(raw || '').trim().slice(0, 60)
  if (q.length < 2) return []
  const key = q.toLowerCase()
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.results

  const lists = await Promise.all(PROVIDERS.map(p => p(q).catch(err => { console.error('[search]', p.name, err.message); return [] })))
  const seen = new Map()
  for (const r of lists.flat()) {
    const id = `${r.platform}:${r.externalId}`
    if (seen.has(id)) Object.assign(seen.get(id), Object.fromEntries(Object.entries(r).filter(([, v]) => v != null)))
    else seen.set(id, { ...r })
  }
  const top = [...seen.values()].slice(0, 36)
  // Sold on PlayStation? Its PlayStation Store price and consoles from the nightly catalogue (our own database)
  const [ps, xb] = await Promise.all([
    psCatalogForNames(top.map(r => r.name)).catch(() => new Map()),
    xboxForNames(top.map(r => r.name)).catch(() => new Map()),     // …and the Xbox Store's
  ])
  const results = top.map(r => {
    // Names alone aren't enough (the Nintendo DS "Star Wars: The Force Unleashed" isn't the Xbox Store one): only show a
    // store's price when the result is on that store's consoles. RetroAchievements classics never get one.
    const okPs = onPlatforms(r, PS_PLATFORMS), okXb = onPlatforms(r, XBOX_PLATFORMS)
    const hit = okPs ? ps.get(normTitle(r.name)) : null, x = okXb ? xb.get(xboxNorm(r.name)) : null
    return { ...r, href: gameHref(r.platform, r.externalId),
      ps: hit ? { text: hit.now, discount: hit.discount, consoles: hit.consoles } : null,
      xbox: x ? { text: x.now, discount: x.discount, consoles: x.consoles, gamePass: x.gamePass } : null }
  })
  const grouped = oneRowPerGame(results).slice(0, MAX_RESULTS)
  cache.set(key, { at: Date.now(), results: grouped })
  if (cache.size > 500) cache.delete(cache.keys().next().value)
  return grouped
}

// One row per game: "Star Wars: The Force Unleashed" on Steam, IGDB and five RetroAchievements consoles is one result.
// It opens the version you can buy (its game page's Where to buy / On sale lists every store): Steam first, then a
// PlayStation or Xbox game, then one with a PlayStation / Xbox Store price, then the RetroAchievements set
// (most achievements), then the plain IGDB page. Its label lists every console from all the versions.
const rank = r => r.platform === 'steam' ? 0 : (r.platform === 'playstation' || r.platform === 'xbox') ? 1
  : (r.ps || r.xbox) ? 2 : r.platform === 'retro' ? 3 : 4
export function oneRowPerGame(results) {
  const groups = new Map()
  for (const r of results) {
    const k = raNorm(r.name) || `${r.platform}:${r.externalId}`
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k).push(r)
  }
  return [...groups.values()].map(list => {
    if (list.length === 1) return list[0]
    const best = [...list].sort((a, b) => rank(a) - rank(b) || (Number(b.achievements) || 0) - (Number(a.achievements) || 0))[0]
    const retro = list.filter(r => r.platform === 'retro')
    const consoles = [...new Set(list.flatMap(r => (r.platforms || []).filter(p => p !== 'RetroAchievements')))]
    const platforms = retro.length ? [...consoles, 'RetroAchievements'] : consoles
    return {
      ...best,
      platforms: platforms.length ? platforms : best.platforms,
      image: best.image || list.find(r => r.image)?.image,
      year: best.year || list.find(r => r.year)?.year,
      achievements: best.achievements || Math.max(0, ...retro.map(r => Number(r.achievements) || 0)) || null,
      ps: best.ps || list.find(r => r.ps)?.ps || null,
      xbox: best.xbox || list.find(r => r.xbox)?.xbox || null,
    }
  })
}
