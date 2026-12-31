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
     LIMIT 6`, [q.replace(/[%_\\]/g, m => '\\' + m)])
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
  return (json.items || []).filter(i => (i.type === 'app' || i.type === undefined) && !NOT_GAMES.test(i.name || '')).slice(0, 8).map(i => {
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
  return (await searchRaGames(q, 4)).map(g => ({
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
  // An IGDB-only result for a classic that has a RetroAchievements set: show the RetroAchievements one instead
  const retroNames = new Set([...seen.values()].filter(r => r.platform === 'retro').map(r => raNorm(r.name)))
  const top = [...seen.values()].filter(r => !(r.platform === 'igdb' && retroNames.has(raNorm(r.name)))).slice(0, 8)
  // Sold on PlayStation? Its PlayStation Store price and consoles from the nightly catalogue (our own database)
  const [ps, xb] = await Promise.all([
    psCatalogForNames(top.map(r => r.name)).catch(() => new Map()),
    xboxForNames(top.map(r => r.name)).catch(() => new Map()),     // …and the Xbox Store's
  ])
  const results = top.map(r => {
    const hit = ps.get(normTitle(r.name)), x = xb.get(xboxNorm(r.name))
    return { ...r, href: gameHref(r.platform, r.externalId),
      ps: hit ? { text: hit.now, discount: hit.discount, consoles: hit.consoles } : null,
      xbox: x ? { text: x.now, discount: x.discount, consoles: x.consoles, gamePass: x.gamePass } : null }
  })
  cache.set(key, { at: Date.now(), results })
  if (cache.size > 500) cache.delete(cache.keys().next().value)
  return results
}
