// Free games to keep (not free-to-play): current giveaways on Epic, Steam, GOG, Prime Gaming, Humble and other stores,
// from GamerPower's free API (no key; attribution to GamerPower.com required, shown on the page).
import { query } from './db'

const API = 'https://www.gamerpower.com/api/giveaways?type=game&sort-by=date'
const STALE_MS = 6 * 3600_000
// GamerPower platform names → the store we show, most specific first
const STORES = [
  [/epic games store/i, 'Epic Games Store'], [/prime gaming|amazon/i, 'Prime Gaming'], [/\bgog\b/i, 'GOG'],
  [/steam/i, 'Steam'], [/humble/i, 'Humble'], [/itch\.io/i, 'itch.io'], [/ubisoft/i, 'Ubisoft'], [/\bea\b|origin/i, 'EA app'],
  [/fanatical/i, 'Fanatical'], [/indiegala/i, 'IndieGala'], [/battle\.net/i, 'Battle.net'],
  [/playstation|ps[45]/i, 'PlayStation'], [/xbox/i, 'Xbox'], [/switch/i, 'Nintendo Switch'], [/drm-free|pc/i, 'PC'],
  [/android|ios/i, 'Mobile'],
]
const storeOf = platforms => (STORES.find(([re]) => re.test(platforms || '')) || [null, 'PC'])[1]
// Phone games are welcome (shown as "Mobile", or under Epic for Epic's mobile store). Adult / erotic games are not:
// giveaways whose title or description use adult wording are skipped here, and games Steam marks
// "Adult Only Sexual Content" are dropped when the list is read (matched by name, see read()).
const ADULT = /\b(hentai|erotic|erotica|nsfw|porn\w*|sex|sexy|lewd|nude|nudity|naked|strip ?(poker|club)|18\+|adults? only|uncensored|ecchi|waifu)\b/i
const adultText = (...parts) => ADULT.test(parts.filter(Boolean).join(' '))

// "Sleep Demon (Itchio) Giveaway" → "Sleep Demon": drop "Giveaway" and a trailing store name in brackets
const STORE_WORDS = /\((?:[^)]*\b)?(epic|steam|gog|prime|amazon|humble|itch\.?io|itchio|ubisoft|ea app|origin|indiegala|fanatical|battle\.net|pc|drm-free)\b[^)]*\)\s*$/i
const cleanTitle = t => String(t || '').replace(/\s+giveaway\s*$/i, '').replace(STORE_WORDS, '').replace(/\s+(key|steam key)\s*$/i, '').trim().slice(0, 200)

// "2027-01-08 23:59:00" (UTC) → Date, or null
const when = s => (s && s !== 'N/A' ? new Date(String(s).replace(' ', 'T') + 'Z') : null)

export async function refreshFreeGames() {
  const res = await fetch(API, { headers: { 'User-Agent': 'NerdCred (https://nerdcred.app)' }, signal: AbortSignal.timeout(20_000) })
  if (res.status === 201) { await query('DELETE FROM free_games'); return { saved: 0 } }   // 201 = no active giveaways
  if (!res.ok) throw new Error(`GamerPower ${res.status}`)
  const list = await res.json()
  if (!Array.isArray(list)) throw new Error('GamerPower: unexpected reply')
  const games = list.filter(g => g && g.status === 'Active' && g.type === 'Game' && !adultText(g.title, g.description, g.instructions) && g.open_giveaway_url)
    .filter(g => { const e = when(g.end_date); return !e || e > new Date() })
  const ids = games.map(g => String(g.id))
  for (const g of games) {
    await query(
      `INSERT INTO free_games (id, title, store, platforms, worth, image, claim_url, ends_at, seen_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now())
       ON CONFLICT (id) DO UPDATE SET title = $2, store = $3, platforms = $4, worth = $5, image = $6, claim_url = $7, ends_at = $8, seen_at = now()`,
      [String(g.id), cleanTitle(g.title),
       storeOf(g.platforms), String(g.platforms || '').slice(0, 200), g.worth && g.worth !== 'N/A' ? String(g.worth) : null,
       g.image || g.thumbnail || null, g.open_giveaway_url, when(g.end_date)?.toISOString() || null])
  }
  await query('DELETE FROM free_games WHERE NOT (id = ANY($1::text[]))', [ids])
  return { saved: games.length }
}

let refreshing = null
const read = () => query(
  `SELECT id, title, store, platforms, worth, image, claim_url, ends_at, seen_at FROM free_games
   WHERE (ends_at IS NULL OR ends_at > now())
     AND NOT EXISTS (SELECT 1 FROM steam_store s WHERE s.adult AND lower(s.name) = lower(free_games.title))   -- Steam's adult-only games
   ORDER BY nullif(regexp_replace(coalesce(worth, ''), '[^0-9.]', '', 'g'), '')::numeric DESC NULLS LAST,   -- biggest saving first
            ends_at ASC NULLS LAST, title`).then(r => r.rows.filter(r => !adultText(r.title)))

// Store sections on the Free games page, in this order; any store not listed comes after, before PC / itch.io / Mobile
export const STORE_ORDER = ['Epic Games Store', 'GOG', 'Steam', 'Prime Gaming', 'Ubisoft', 'EA app', 'Battle.net', 'Humble', 'Fanatical', 'IndieGala',
  'PlayStation', 'Xbox', 'Nintendo Switch']
const LAST = ['PC', 'itch.io', 'Mobile']
const rank = s => { const i = STORE_ORDER.indexOf(s); return i >= 0 ? i : LAST.includes(s) ? 100 + LAST.indexOf(s) : 50 }
// Free games grouped by store: [{ store, games }] in STORE_ORDER, each store's games by usual price (biggest saving first)
export function byStore(games) {
  const m = new Map()
  for (const g of games) { if (!m.has(g.store)) m.set(g.store, []); m.get(g.store).push(g) }
  return [...m.entries()].sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0])).map(([store, games]) => ({ store, games }))
}

// The current free games, biggest usual price first (the page groups them by store with byStore). Refreshes in the background when the saved list is over 6 hours old
// (the nightly job also refreshes it), so a new Epic game shows up the same day. An empty list waits for the refresh.
export async function listFreeGames() {
  let rows = await read()
  const newest = rows.reduce((m, r) => Math.max(m, new Date(r.seen_at).getTime()), 0)
  if (!refreshing && Date.now() - newest > STALE_MS) {
    refreshing = refreshFreeGames().catch(err => console.error('[free-games] refresh failed', err.message)).finally(() => { refreshing = null })
    if (!rows.length) { await refreshing; rows = await read() }
  }
  return rows.map(r => ({ id: r.id, title: r.title, store: r.store, platforms: r.platforms, worth: r.worth, image: r.image, url: r.claim_url, endsAt: r.ends_at }))
}
