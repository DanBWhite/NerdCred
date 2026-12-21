import { seriesKey, gameHref } from './recommend'
import { money } from './store'
import { steamArt } from './art'
import { NOT_GAMES } from './search'
import { igdbConfigured, gamesBy, normName } from './igdb'

// Franchise pages: the rest of a series you don't own yet, with today's Steam price and where else to look.
// Steam's store search is the source for now (IGDB would add PlayStation/Xbox/Nintendo-only games later).
const cache = new Map()
const CACHE_MS = 6 * 60 * 60_000
const ADD_ONS = /\b(dlc|season pass|pass|pack|bundle|expansion|costume|outfit|upgrade|bonus|credits|currency|coins)\b/i

export const titleCase = s => s.replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())

// Store search links for a game name (no prices: those stores have no free public price feed)
export function whereToFind(name) {
  const q = encodeURIComponent(name)
  return [
    { id: 'playstation', label: 'PlayStation Store', href: `https://store.playstation.com/en-us/search/${q}` },
    { id: 'xbox', label: 'Xbox', href: `https://www.xbox.com/en-US/search/results/games?q=${q}` },
    { id: 'nintendo', label: 'Nintendo', href: `https://www.nintendo.com/us/search/#q=${q}` },
  ]
}

export async function seriesStoreGames(key, ownedSteamIds = []) {
  const hit = cache.get(key)
  let items = hit && Date.now() - hit.at < CACHE_MS ? hit.items : null
  if (!items) {
    const res = await fetch(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(key)}&l=english&cc=US`,
      { signal: AbortSignal.timeout(5000) })
    if (!res.ok) throw new Error(`storesearch ${res.status}`)
    const json = await res.json()
    items = (json.items || [])
      .filter(i => (i.type === 'app' || i.type === undefined) && i.name && !NOT_GAMES.test(i.name) && !ADD_ONS.test(i.name) && seriesKey(i.name) === key)
      .map(i => {
        const p = i.price
        const discount = p && p.initial > p.final ? Math.round(100 * (1 - p.final / p.initial)) : 0
        return {
          appid: String(i.id), name: i.name, href: gameHref('steam', i.id), art: steamArt(i.id),
          price: p ? { text: money(p.final, p.currency), was: discount ? money(p.initial, p.currency) : null, discount } : null,
          steamUrl: `https://store.steampowered.com/app/${i.id}/`, elsewhere: whereToFind(i.name),
        }
      })
    cache.set(key, { at: Date.now(), items })
  }
  const owned = new Set(ownedSteamIds.map(String))
  return items.filter(i => !owned.has(i.appid))
}

// The Steam version of a game you own elsewhere (same name, ignoring ™/®, case and punctuation), so it can go
// on your wish list. Cached a day.
const norm = s => String(s || '').toLowerCase().replace(/[™®©]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const matchCache = new Map()
export async function steamVersionOf(name) {
  const key = norm(name)
  if (!key) return null
  const hit = matchCache.get(key)
  if (hit && Date.now() - hit.at < 24 * 60 * 60_000) return hit.match
  const res = await fetch(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(name)}&l=english&cc=US`,
    { signal: AbortSignal.timeout(4000) })
  if (!res.ok) throw new Error(`storesearch ${res.status}`)
  const json = await res.json()
  const item = (json.items || []).find(i => norm(i.name) === key)
  const match = item ? { appid: String(item.id), name: item.name } : null
  matchCache.set(key, { at: Date.now(), match })
  return match
}

// The rest of a series for its franchise page: IGDB's full list (every platform) when it's on, with today's Steam
// price for the ones on Steam; Steam's store search alone otherwise. `owned` = names of games you have.
export async function seriesGames(key, ownedSteamIds = [], ownedNames = []) {
  const steam = await seriesStoreGames(key, ownedSteamIds).catch(() => [])
  if (!igdbConfigured()) return steam
  const list = await gamesBy({ series: key, limit: 40 }).catch(err => { console.error('[series] IGDB failed', err.message); return null })
  if (!list?.length) return steam
  const byId = new Map(steam.map(s => [s.appid, s])), byName = new Map(steam.map(s => [normName(s.name), s]))
  const owned = new Set([...ownedNames.map(normName)]), ownedIds = new Set(ownedSteamIds.map(String))
  return list.filter(g => !owned.has(normName(g.name)) && !(g.steamId && ownedIds.has(g.steamId))).map(g => {
    const st = (g.steamId && byId.get(g.steamId)) || byName.get(normName(g.name))
    return {
      appid: g.steamId || `igdb-${g.igdbId}`, name: g.name, href: g.href, platforms: g.platforms,
      art: g.steamId ? { ...steamArt(g.steamId), capsule: g.cover || steamArt(g.steamId).capsule } : { capsule: g.cover, header: g.cover },
      price: st?.price || null, steamUrl: g.steamId ? `https://store.steampowered.com/app/${g.steamId}/` : null, elsewhere: whereToFind(g.name),
    }
  })
}
