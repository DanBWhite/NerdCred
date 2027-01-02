import { query } from './db'
import { steamArt } from './art'
import { money, refreshStoreInfo, toArray } from './store'
import { normTitle, psProductUrl, FRESH_HOURS as PS_FRESH } from './psDeals'
import { DIFFICULTY_TIERS } from './difficulty'
import { xboxProductUrl, XBOX_FRESH_HOURS, XBOX_CONSOLES } from './xboxStore'
import { nintendoDeals, nintendoProductUrl, NINTENDO_CONSOLES } from './nintendoStore'
import { criticScoresFor } from './criticScores'

// Price ranges, the PlayStation Store's own buckets in its order (cents, inclusive). Stackable: pick several.
export const PRICE_RANGES = [
  ['0-199', 'Under $1.99'], ['200-499', '$2 – $4.99'], ['500-999', '$5 – $9.99'], ['1000-1999', '$10 – $19.99'],
  ['2000-3999', '$20 – $39.99'], ['4000-5999', '$40 – $59.99'], ['6000-7999', '$60 – $79.99'], ['8000-9999', '$80 – $99.99'],
  ['10000-12999', '$100 – $129.99'], ['13000-14999', '$130 – $149.99'],
]
// 100% / platinum difficulty, the same 1–10 score and tiers as game pages and Hunters
export const DEAL_DIFFICULTY = [['easy', 'Easy (1-3)'], ['hard', 'Hard (4-6)'], ['brutal', 'Brutal (7-10)']]

// Deals from Steam and the PlayStation Store. Sources, all free and keyless:
//   - Steam's own "specials" and "top sellers" lists (store.steampowered.com/api/featuredcategories)
//   - every game we already track in steam_store (popular pool, members' games, wish lists, searches)
//   - the PlayStation Store's "All Deals" list, read nightly into ps_store_offers (lib/psDeals.js)
//   - the Xbox Store's on-sale games, read nightly into xbox_store (lib/xboxStore.js), with Game Pass flags
//   - the Nintendo eShop's on-sale games (US), read nightly into nintendo_store (lib/nintendoStore.js)
// One tile per game: a game on sale on several stores shows once, with the best discount and every store.
// Nintendo and GOG are on the follow-up list.

const FRESH_HOURS = 36           // a sale we haven't re-seen in this long is treated as over
const REFRESH_HOURS = 6
let refreshing = null

export async function refreshDeals({ detailLimit = 40, delayMs = 1500 } = {}) {
  const res = await fetch('https://store.steampowered.com/api/featuredcategories/?cc=us&l=english', { signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error(`featuredcategories ${res.status}`)
  const json = await res.json()
  // New releases ride along so their release date and Metacritic score get picked up for Explore
  const items = [...(json.specials?.items || []), ...(json.top_sellers?.items || []), ...(json.new_releases?.items || [])]
    .filter(i => i.id && i.name)
  const seen = new Set()
  for (const i of items) {
    if (seen.has(i.id)) continue
    seen.add(i.id)
    await query(
      `INSERT INTO steam_store (appid, name, currency, price_initial, price_final, discount_pct, header_image, deal_seen_at, fetched_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, now(), 'epoch')
       ON CONFLICT (appid) DO UPDATE SET name = coalesce(steam_store.name, EXCLUDED.name),
         currency = coalesce(EXCLUDED.currency, steam_store.currency), price_initial = EXCLUDED.price_initial,
         price_final = EXCLUDED.price_final, discount_pct = EXCLUDED.discount_pct,
         header_image = coalesce(EXCLUDED.header_image, steam_store.header_image), deal_seen_at = now()`,
      [String(i.id), i.name, i.currency || 'USD', i.original_price ?? i.final_price ?? null, i.final_price ?? null, i.discount_percent || 0, i.header_image || i.large_capsule_image || null])
  }
  // genres + metacritic for the ones we don't know yet (slowly: Steam rate-limits the store API)
  const { rows } = await query(
    `SELECT appid FROM steam_store WHERE deal_seen_at > now() - interval '1 hour'
       AND (genres = '{}' OR release_date IS NULL OR (metacritic IS NULL AND fetched_at < now() - interval '3 days'))
     ORDER BY discount_pct DESC LIMIT $1`, [detailLimit])
  const detailed = await refreshStoreInfo(rows.map(r => r.appid), { limit: detailLimit, delayMs })
  return { seen: seen.size, detailed }
}

export function ensureDeals() {
  if (refreshing) return refreshing
  refreshing = (async () => {
    const { rows } = await query(`SELECT max(deal_seen_at) AS t FROM steam_store`)
    if (!rows[0].t || Date.now() - new Date(rows[0].t) > REFRESH_HOURS * 3600_000) await refreshDeals()
  })().catch(err => console.error('[deals] refresh failed', err.message)).finally(() => { refreshing = null })
  return refreshing
}

export const SORTS = {
  discount: { label: 'Biggest discount', sql: 's.discount_pct DESC, s.price_final ASC' },
  popular: { label: 'Most popular', sql: 'coalesce(s.popular_rank, 9999), nerds DESC, s.discount_pct DESC' },
  rated: { label: 'Best rated', sql: 's.metacritic DESC NULLS LAST, s.discount_pct DESC' },
  price: { label: 'Lowest price', sql: 's.price_final ASC, s.discount_pct DESC' },
}
// Console filter: which consoles show depends on the platform picked (more as Xbox and others arrive)
// label = what tiles show; name = the filter chip
export const CONSOLES = [
  { id: 'pc', label: 'PC', name: 'PC', stores: ['all', 'steam', 'xbox'] },
  { id: 'ps5', label: 'PS5', name: 'PS5', stores: ['all', 'playstation'] },
  { id: 'ps4', label: 'PS4', name: 'PS4', stores: ['all', 'playstation'] },
  { id: 'xsx', label: 'XSX', name: 'Xbox Series X|S', stores: ['all', 'xbox'] },
  { id: 'xb1', label: 'XB1', name: 'Xbox One', stores: ['all', 'xbox'] },
  { id: 'ns2', label: 'Switch 2', name: 'Switch 2', stores: ['all', 'nintendo'] },
  { id: 'ns', label: 'Switch', name: 'Switch', stores: ['all', 'nintendo'] },
]
// stores = the platforms picked (none = all)
export const consolesFor = (stores = []) => {
  const list = Array.isArray(stores) ? stores : stores ? [stores] : []
  return CONSOLES.filter(c => (list.length ? list.some(s => c.stores.includes(s)) : c.stores.includes('all')))
}
const CONSOLE_STORE = { pc: 'steam', ps5: 'playstation', ps4: 'playstation', xsx: 'xbox', xb1: 'xbox', ns2: 'nintendo', ns: 'nintendo' }

export const PLATFORMS = [
  { id: 'steam', label: 'Steam', live: true, color: '#66c0f4' },
  { id: 'playstation', label: 'PlayStation', live: true, color: '#3d8bff' },
  { id: 'xbox', label: 'Xbox', live: true, color: '#3ddc84' }, { id: 'nintendo', label: 'Nintendo', live: true, color: '#e60012' }, { id: 'gog', label: 'GOG', color: '#a855f7' },
]

function clean(f = {}) {
  const num = (v, ok) => (ok.includes(Number(v)) ? Number(v) : 0)
  return {
    off: num(f.off, [0, 25, 50, 75, 90]),
    score: num(f.score, [0, 70, 80, 90]),
    genre: typeof f.genre === 'string' ? f.genre.slice(0, 40) : '',
    sort: SORTS[f.sort] ? f.sort : 'discount',
    // Platforms picked (any mix of steam / playstation / xbox / nintendo, in that order); none = all
    store: ['steam', 'playstation', 'xbox', 'nintendo'].filter(s => (typeof f.store === 'string' ? f.store.split(',') : Array.isArray(f.store) ? f.store : []).includes(s)),
    pass: f.pass === '1' || f.pass === true ? '1' : '',          // only games in Game Pass
    price: (typeof f.price === 'string' ? f.price.split(',') : Array.isArray(f.price) ? f.price : [])
      .filter((k, i, a) => PRICE_RANGES.some(r => r[0] === k) && a.indexOf(k) === i)
      .sort((a, b) => PRICE_RANGES.findIndex(r => r[0] === a) - PRICE_RANGES.findIndex(r => r[0] === b)),
    diff: DEAL_DIFFICULTY.some(d => d[0] === f.diff) ? f.diff : '',
    console: '',
  }
}

// The console has to belong to one of the picked platforms
function cleanFilters(f = {}) {
  const c = clean(f)
  // Consoles picked (any mix, e.g. "ps5,xsx"), only ones that belong to the platforms picked, in list order
  const want = typeof f.console === 'string' ? f.console.split(',') : Array.isArray(f.console) ? f.console : []
  c.console = consolesFor(c.store).map(x => x.id).filter(id => want.includes(id))
  if (c.store.length && !c.store.includes('xbox')) c.pass = ''
  return c
}

const card = r => {
  const pct = Number(r.discount_pct) || 0
  const price = money(Number(r.price_final), r.currency)
  return {
    key: `steam:${r.appid}`, appid: r.appid, name: r.name, href: `/game/steam/${r.appid}`, art: steamArt(r.appid),
    price, was: money(Number(r.price_initial), r.currency), discount: pct, cents: Number(r.price_final),
    metacritic: r.metacritic == null ? null : Number(r.metacritic), genres: toArray(r.genres).slice(0, 2), allGenres: toArray(r.genres),
    popularRank: r.popular_rank == null ? null : Number(r.popular_rank), nerds: Number(r.nerds) || 0,
    origin: 'steam', ranks: {},
    consoles: ['PC'], stores: [{ id: 'steam', label: 'Steam', discount: pct, price, was: money(Number(r.price_initial), r.currency), cents: Number(r.price_final) }],
  }
}

const usd = c => (c == null ? null : c === 0 ? 'Free' : `$${(c / 100).toFixed(2)}`)
const psCard = o => {
  const pct = Number(o.discount_pct) || 0
  const img = o.image_url ? `${o.image_url}${o.image_url.includes('?') ? '&' : '?'}w=440` : null
  return {
    key: `ps:${o.product_id}`, appid: null, gameId: o.game_id ? String(o.game_id) : null, name: o.name,
    href: o.game_ext ? `/game/playstation/${o.game_ext}` : `/game/ps-store/${encodeURIComponent(o.product_id)}`, external: false,   // always a NerdCred page first
    art: { capsule: img, header: img }, price: usd(o.sale_cents), was: usd(o.base_cents), discount: pct, cents: Number(o.sale_cents),
    metacritic: null, genres: [], allGenres: [], popularRank: null, nerds: Number(o.nerds) || 0,
    origin: 'playstation', ranks: o.store_rank == null ? {} : { playstation: Number(o.store_rank) },   // PlayStation Store "Best Selling" position
    consoles: toArray(o.platforms).filter(Boolean).sort().reverse(),     // PS5 before PS4
    stores: [{ id: 'playstation', label: 'PlayStation', discount: pct, price: usd(o.sale_cents), was: usd(o.base_cents), cents: Number(o.sale_cents) }],
  }
}
const xboxTile = o => {
  const pct = Number(o.discount_pct) || 0
  return {
    key: `xbox:${o.product_id}`, appid: null, gameId: null, name: o.name, href: `/game/xbox-store/${encodeURIComponent(o.product_id)}`, external: false,
    art: { capsule: o.image_url ? `${o.image_url}?w=440` : null, header: o.image_url || null },
    price: usd(o.sale_cents), was: usd(o.base_cents), discount: pct, cents: Number(o.sale_cents),
    metacritic: null, genres: [], allGenres: [], popularRank: null, nerds: 0, gamePass: Boolean(o.game_pass),
    origin: 'xbox', ranks: o.sale_rank == null ? {} : { xbox: Number(o.sale_rank) },          // Xbox Store "Most Popular" among sales
    consoles: XBOX_CONSOLES.filter(c => toArray(o.platforms).includes(c)),
    stores: [{ id: 'xbox', label: 'Xbox', discount: pct, price: usd(o.sale_cents), was: usd(o.base_cents), cents: Number(o.sale_cents) }],
  }
}
const nintendoTile = o => {
  const pct = Number(o.discount_pct) || 0
  return {
    key: `nintendo:${o.nsuid}`, appid: null, gameId: null, name: o.name, href: `/game/nintendo/${o.nsuid}`, external: false,   // NerdCred page first, buy button there
    art: { capsule: o.image_url || null, header: o.image_url || null },     // square box art: shown whole, no crop
    price: usd(o.sale_cents), was: usd(o.base_cents), discount: pct, cents: Number(o.sale_cents),
    metacritic: null, genres: [], allGenres: [], popularRank: null, nerds: 0,
    origin: 'nintendo', ranks: o.store_rank == null ? {} : { nintendo: Number(o.store_rank) },   // eShop's own order (Nintendo's games first)
    consoles: NINTENDO_CONSOLES.filter(c => c === o.platform),
    stores: [{ id: 'nintendo', label: 'Nintendo', discount: pct, price: usd(o.sale_cents), was: usd(o.base_cents), cents: Number(o.sale_cents) }],
  }
}
// Folds another store's deal into the tile for the same game: every store listed, the better deal up front
function mergeInto(a, b) {
  a.stores = [...a.stores, ...b.stores].sort((x, y) => y.discount - x.discount)
  a.consoles = [...new Set([...a.consoles, ...b.consoles])]
  a.nerds += b.nerds
  a.gameId = a.gameId || b.gameId
  a.ranks = { ...a.ranks, ...b.ranks }
  a.gamePass = a.gamePass || b.gamePass
  if (b.discount > a.discount) { a.discount = b.discount; a.price = b.price; a.was = b.was; a.cents = b.cents }
  return a
}

// Popularity across stores: each tile's position in its own store's popularity order (Steam: most played, then
// members who own it; PlayStation: Best Selling; Xbox: Most Popular), so the stores interleave fairly.
function addPopularity(tiles) {
  const steam = tiles.filter(t => t.appid).sort((a, b) => (a.popularRank ?? 1e6) - (b.popularRank ?? 1e6) || b.nerds - a.nerds || b.discount - a.discount)
  for (const t of tiles) t.popPos = 1e6
  steam.forEach((t, i) => { if (t.popularRank != null || t.nerds > 0) t.popPos = Math.min(t.popPos, i) })
  for (const store of ['playstation', 'xbox', 'nintendo']) {
    tiles.filter(t => t.ranks?.[store] != null).sort((a, b) => a.ranks[store] - b.ranks[store])
      .forEach((t, i) => { t.popPos = Math.min(t.popPos, i) })
  }
}
const MIX = ['steam', 'playstation', 'xbox', 'nintendo']
// Takes turns between the stores (best of each first), so one store doesn't fill a row on ties
function mixStores(list, n) {
  const by = MIX.map(id => list.filter(t => t.origin === id))
  const out = []
  for (let i = 0; out.length < n && by.some(l => i < l.length); i++) {
    for (const l of by) if (l[i] && out.length < n) out.push(l[i])
  }
  return out
}

const SORT_FN = {
  discount: (a, b) => b.discount - a.discount || a.popPos - b.popPos || a.cents - b.cents,
  popular: (a, b) => a.popPos - b.popPos || b.discount - a.discount,
  rated: (a, b) => (b.metacritic ?? -1) - (a.metacritic ?? -1) || b.discount - a.discount,
  price: (a, b) => a.cents - b.cents || b.discount - a.discount,
}

// The 1–10 "100% difficulty" for tiles whose game has achievement data (Steam by appid, PlayStation by matched game)
async function addDifficulty(tiles) {
  const appids = tiles.map(d => d.appid).filter(Boolean)
  const gameIds = tiles.map(d => d.gameId).filter(Boolean)
  if (!appids.length && !gameIds.length) return
  const { rows } = await query(
    `SELECT g.id, g.platform, g.external_id, min(a.global_percent) AS rarest,
            percentile_cont(0.5) WITHIN GROUP (ORDER BY a.global_percent) AS median
     FROM games g JOIN achievements a ON a.game_id = g.id AND a.global_percent IS NOT NULL
     WHERE (g.platform = 'steam' AND g.external_id = ANY($1::text[])) OR g.id = ANY($2::uuid[])
     GROUP BY g.id, g.platform, g.external_id HAVING count(*) >= 5`, [appids, gameIds]).catch(() => ({ rows: [] }))
  const score = r => {
    const rarest = Math.max(0.01, Number(r.rarest)), median = Math.max(rarest, Number(r.median))
    const s = Math.max(1, Math.min(10, Math.round(1 + 9 * (Math.log10(median / rarest) - 0.1) / 1.9)))
    return { score: s, tier: DIFFICULTY_TIERS.find(t => s <= t.max).id }
  }
  const bySteam = new Map(), byId = new Map()
  for (const r of rows) { const d = score(r); byId.set(String(r.id), d); if (r.platform === 'steam') bySteam.set(r.external_id, d) }
  // A tile on both stores: the PlayStation list (platinum) wins when known, else Steam's
  for (const t of tiles) t.difficulty = (t.gameId && byId.get(t.gameId)) || (t.appid && bySteam.get(t.appid)) || null
}

async function psDeals() {
  const { rows } = await query(
    `SELECT o.product_id, o.name, o.norm, o.platforms, o.base_cents, o.sale_cents, o.discount_pct, o.image_url, o.game_id, o.store_rank,
            g.external_id AS game_ext, coalesce(n.n, 0) AS nerds
     FROM ps_store_offers o
     LEFT JOIN games g ON g.id = o.game_id
     LEFT JOIN (SELECT game_id, count(*) AS n FROM user_games GROUP BY game_id) n ON n.game_id = o.game_id
     WHERE o.kind = 'FULL_GAME' AND o.discount_pct > 0 AND o.sale_cents IS NOT NULL
       AND o.seen_at > now() - interval '${PS_FRESH} hours'
     ORDER BY o.discount_pct DESC LIMIT 4000`).catch(() => ({ rows: [] }))
  return rows
}

async function xboxDeals() {
  const { rows } = await query(
    `SELECT product_id, name, norm, platforms, base_cents, sale_cents, discount_pct, image_url, sale_rank, game_pass
     FROM xbox_store
     WHERE discount_pct > 0 AND sale_cents IS NOT NULL AND deal_seen_at > now() - interval '${XBOX_FRESH_HOURS} hours'
     ORDER BY discount_pct DESC LIMIT 4000`).catch(() => ({ rows: [] }))
  return rows
}

const LIVE = `NOT s.adult AND s.discount_pct > 0 AND s.price_final IS NOT NULL AND s.name IS NOT NULL
    AND greatest(s.fetched_at, coalesce(s.deal_seen_at, 'epoch')) > now() - interval '${FRESH_HOURS} hours'`
const BASE = `
  FROM steam_store s
  LEFT JOIN LATERAL (
    SELECT (SELECT count(*) FROM wishlist w WHERE w.platform = 'steam' AND w.external_id = s.appid)
         + (SELECT count(*) FROM games g JOIN user_games ug ON ug.game_id = g.id WHERE g.platform = 'steam' AND g.external_id = s.appid) AS nerds
  ) n ON true
  WHERE ${LIVE}`

// Explore's "Most popular deals": Steam's most-played games on sale first, then ones NerdCred members own or
// wish for, then the best rated
// Most popular deals for the home page: the Deals page's "Popular games on sale" row, so Steam, PlayStation and
// Xbox take turns (one tile per game, every store on it)
export async function popularDeals(limit = 12) {
  const d = await dealsPage({})
  return (d.rows.find(r => r.id === 'popular')?.items || d.deals).slice(0, limit)
}

export async function dealsPage(filters) {
  ensureDeals()
  const f = cleanFilters(filters)
  const cols = 's.appid, s.name, s.currency, s.price_initial, s.price_final, s.discount_pct, s.metacritic, s.genres, s.popular_rank, n.nerds'
  const only = s => !f.store.length || f.store.includes(s)
  const [steam, ps, xbox, nin, genres] = await Promise.all([
    only('steam') ? query(`SELECT ${cols} ${BASE} ORDER BY s.discount_pct DESC LIMIT 2000`) : { rows: [] },
    only('playstation') ? psDeals() : [],
    only('xbox') ? xboxDeals() : [],
    only('nintendo') ? nintendoDeals() : [],
    query(`SELECT g AS genre, count(*) AS n FROM steam_store s, unnest(s.genres) AS g WHERE ${LIVE} GROUP BY g ORDER BY n DESC LIMIT 14`),
  ])
  // One tile per game
  const byName = new Map()
  for (const r of steam.rows) { const c = card(r); const k = normTitle(r.name); if (!byName.has(k)) byName.set(k, c) }
  for (const o of ps) {
    const c = psCard(o)
    const hit = byName.get(o.norm)
    if (hit) { if (!hit.stores.some(s => s.id === 'playstation')) mergeInto(hit, c) }
    else byName.set(o.norm, c)
  }
  for (const o of xbox) {
    const c = xboxTile(o)
    const hit = byName.get(o.norm)
    if (hit) { if (!hit.stores.some(s => s.id === 'xbox')) mergeInto(hit, c) }
    else byName.set(o.norm, c)
  }
  for (const o of nin) {
    const c = nintendoTile(o)
    const hit = byName.get(o.norm)
    if (!hit) byName.set(o.norm, c)
    else if (!hit.stores.some(s => s.id === 'nintendo')) mergeInto(hit, c)
    else hit.consoles = [...new Set([...hit.consoles, ...c.consoles])]     // Switch and Switch 2 editions both on sale: one tile
  }
  let all = [...byName.values()]
  // Critic score for tiles without Steam's Metacritic (PlayStation / Xbox / Nintendo), from IGDB's critic rating
  const need = all.filter(d => d.metacritic == null)
  if (need.length) {
    const scores = await criticScoresFor(need.map(d => d.name))
    for (const d of need) { const s = scores.get(normTitle(d.name)); if (s != null) { d.metacritic = s; d.scoreSource = 'critics' } }
  }
  if (f.pass) all = all.filter(d => d.gamePass)
  if (f.console.length) {
    // Only games on any of those consoles; a tile on several stores shows the price from a store that sells
    // one of the picked versions (the first picked console it's on)
    const picked = f.console.map(id => CONSOLES.find(c => c.id === id))
    all = all.filter(d => picked.some(c => d.consoles.includes(c.label))).map(d => {
      const c = picked.find(x => d.consoles.includes(x.label))
      const s = d.stores.find(x => x.id === CONSOLE_STORE[c.id])
      return s && d.stores.length > 1 ? { ...d, discount: s.discount, price: s.price, was: s.was, cents: s.cents } : d
    })
  }
  await addDifficulty(all)
  addPopularity(all)
  const filtered = f.off || f.price.length || f.score || f.genre || f.diff || f.pass
  if (f.off) all = all.filter(d => d.discount >= f.off)
  if (f.price.length) {
    const ranges = f.price.map(k => k.split('-').map(Number))
    all = all.filter(d => ranges.some(([lo, hi]) => d.cents >= lo && d.cents <= hi))
  }
  if (f.diff) all = all.filter(d => d.difficulty?.tier === f.diff)
  if (f.score) all = all.filter(d => d.metacritic != null && d.metacritic >= f.score)
  if (f.genre) all = all.filter(d => d.allGenres.includes(f.genre))
  const sorted = (fn, list = all) => [...list].sort(fn)
  return {
    filters: f,
    deals: sorted(SORT_FN[f.sort]).slice(0, 120),
    genres: f.store.length && !f.store.includes('steam') ? [] : genres.rows.map(r => r.genre),
    rows: filtered ? [] : [
      { id: 'biggest', title: 'Biggest discounts', items: mixStores(sorted(SORT_FN.discount), 12) },
      { id: 'popular', title: 'Popular games on sale', items: mixStores(sorted(SORT_FN.popular, all.filter(d => d.popPos < 1e6)), 12) },
      { id: 'rated', title: 'Critics’ picks on sale', subtitle: 'Metacritic 80+', items: sorted(SORT_FN.rated, all.filter(d => d.metacritic >= 80)).slice(0, 12) },
    ].filter(r => r.items.length),
  }
}
