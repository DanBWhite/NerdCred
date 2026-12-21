import { query } from './db'
import { steamArt } from './art'
import { money, refreshStoreInfo, toArray } from './store'

// Deals (Steam for now). Sources, all free and keyless:
//   - Steam's own "specials" and "top sellers" lists (store.steampowered.com/api/featuredcategories)
//   - every game we already track in steam_store (popular pool, members' games, wish lists, searches)
// Other stores (PlayStation, Xbox, Nintendo, GOG) are on the follow-up list.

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
export const PLATFORMS = [
  { id: 'steam', label: 'Steam', live: true },
  { id: 'playstation', label: 'PlayStation' }, { id: 'xbox', label: 'Xbox' },
  { id: 'nintendo', label: 'Nintendo' }, { id: 'gog', label: 'GOG' },
]

function clean(f = {}) {
  const num = (v, ok) => (ok.includes(Number(v)) ? Number(v) : 0)
  return {
    off: num(f.off, [0, 25, 50, 75, 90]),
    under: num(f.under, [0, 5, 10, 20, 40]),
    score: num(f.score, [0, 70, 80, 90]),
    genre: typeof f.genre === 'string' ? f.genre.slice(0, 40) : '',
    sort: SORTS[f.sort] ? f.sort : 'discount',
  }
}

const card = r => {
  const pct = Number(r.discount_pct) || 0
  return {
    appid: r.appid, name: r.name, href: `/game/steam/${r.appid}`, art: steamArt(r.appid),
    price: money(Number(r.price_final), r.currency), was: money(Number(r.price_initial), r.currency), discount: pct,
    metacritic: r.metacritic == null ? null : Number(r.metacritic), genres: toArray(r.genres).slice(0, 2),
    popularRank: r.popular_rank == null ? null : Number(r.popular_rank), nerds: Number(r.nerds) || 0,
  }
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
export async function popularDeals(limit = 12) {
  ensureDeals()
  const cols = 's.appid, s.name, s.currency, s.price_initial, s.price_final, s.discount_pct, s.metacritic, s.genres, s.popular_rank, n.nerds'
  const { rows } = await query(
    `SELECT ${cols} ${BASE}
     ORDER BY coalesce(s.popular_rank, 9999), n.nerds DESC, s.metacritic DESC NULLS LAST, s.discount_pct DESC LIMIT $1`, [limit])
  return rows.map(card)
}

export async function dealsPage(filters) {
  ensureDeals()
  const f = clean(filters)
  const where = []; const args = []
  if (f.off) { args.push(f.off); where.push(`s.discount_pct >= $${args.length}`) }
  if (f.under) { args.push(f.under * 100); where.push(`s.price_final <= $${args.length}`) }
  if (f.score) { args.push(f.score); where.push(`s.metacritic >= $${args.length}`) }
  if (f.genre) { args.push(f.genre); where.push(`$${args.length} = ANY(s.genres)`) }
  const extra = where.length ? ' AND ' + where.join(' AND ') : ''
  const cols = 's.appid, s.name, s.currency, s.price_initial, s.price_final, s.discount_pct, s.metacritic, s.genres, s.popular_rank, n.nerds'
  const [list, genres, rows] = await Promise.all([
    query(`SELECT ${cols} ${BASE}${extra} ORDER BY ${SORTS[f.sort].sql} LIMIT 120`, args),
    query(`SELECT g AS genre, count(*) AS n FROM steam_store s, unnest(s.genres) AS g WHERE ${LIVE} GROUP BY g ORDER BY n DESC LIMIT 14`),
    f.off || f.under || f.score || f.genre ? null : Promise.all([
      query(`SELECT ${cols} ${BASE} ORDER BY s.discount_pct DESC, s.price_final LIMIT 12`),
      query(`SELECT ${cols} ${BASE} AND (s.popular_rank IS NOT NULL OR n.nerds > 0) ORDER BY coalesce(s.popular_rank, 9999), n.nerds DESC LIMIT 12`),
      query(`SELECT ${cols} ${BASE} AND s.metacritic >= 80 ORDER BY s.metacritic DESC LIMIT 12`),
    ]),
  ])
  return {
    filters: f,
    deals: list.rows.map(card),
    genres: genres.rows.map(r => r.genre),
    rows: rows ? [
      { id: 'biggest', title: 'Biggest discounts', items: rows[0].rows.map(card) },
      { id: 'popular', title: 'Popular games on sale', items: rows[1].rows.map(card) },
      { id: 'rated', title: 'Critics’ picks on sale', subtitle: 'Metacritic 80+', items: rows[2].rows.map(card) },
    ].filter(r => r.items.length) : [],
  }
}
