import { query } from './db'
import { steamApi } from './steam'

// ---------- Steam store facts (public, no key) ----------
// appdetails is rate limited (~200 requests / 5 min), so we fetch slowly and cache in steam_store.

const DETAILS_TTL_HOURS = 24
let refreshing = null

async function fetchDetails(appid) {
  const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&cc=us&l=en`)
  if (!res.ok) throw Object.assign(new Error(`appdetails ${res.status}`), { status: res.status })
  const d = (await res.json())?.[appid]
  if (!d?.success) return { appid: String(appid), missing: true }
  const data = d.data || {}
  const p = data.price_overview
  return {
    appid: String(appid),
    name: data.name || null,
    genres: (data.genres || []).map(g => g.description).filter(Boolean),
    developers: (data.developers || []).filter(Boolean).slice(0, 5),
    categories: (data.categories || []).map(c => c.description).filter(Boolean),
    is_free: Boolean(data.is_free),
    metacritic: data.metacritic?.score ?? null,
    reviews: data.recommendations?.total ?? null,   // Steam review count, for Most popular
    header_image: data.header_image || null,
    release_date: releaseDate(data.release_date),
    currency: p?.currency || null,
    price_initial: p ? p.initial : null,
    price_final: p ? p.final : null,
    discount_pct: p?.discount_percent || 0,
    // Steam content descriptor 3 = "Adult Only Sexual Content" (mature games like Cyberpunk carry 1 or 5, not 3)
    adult: (data.content_descriptors?.ids || []).map(Number).includes(3),
  }
}

export async function saveDetails(d) {
  await query(
    `INSERT INTO steam_store (appid, name, genres, is_free, currency, price_initial, price_final, discount_pct, metacritic, header_image, release_date, developers, categories, adult, reviews, fetched_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15, now())
     ON CONFLICT (appid) DO UPDATE SET name = coalesce(EXCLUDED.name, steam_store.name), genres = EXCLUDED.genres,
       is_free = EXCLUDED.is_free, currency = EXCLUDED.currency, price_initial = EXCLUDED.price_initial,
       price_final = EXCLUDED.price_final, discount_pct = EXCLUDED.discount_pct, metacritic = coalesce(EXCLUDED.metacritic, steam_store.metacritic),
       header_image = coalesce(EXCLUDED.header_image, steam_store.header_image),
       release_date = coalesce(EXCLUDED.release_date, steam_store.release_date),
       developers = CASE WHEN cardinality(EXCLUDED.developers) > 0 THEN EXCLUDED.developers ELSE steam_store.developers END,
       categories = CASE WHEN cardinality(EXCLUDED.categories) > 0 THEN EXCLUDED.categories ELSE steam_store.categories END,
       adult = EXCLUDED.adult, reviews = coalesce(EXCLUDED.reviews, steam_store.reviews), fetched_at = now()`,
    [d.appid, d.name, d.genres || [], d.is_free || false, d.currency || null, d.price_initial ?? null, d.price_final ?? null, d.discount_pct || 0, d.metacritic ?? null, d.header_image ?? null, d.release_date ?? null, d.developers || [], d.categories || [], Boolean(d.adult), d.reviews ?? null])
}

// Steam gives release dates as text ("5 Dec, 2026", "Dec 5, 2026", "Coming soon"); keep real dates only
export function releaseDate(rd) {
  if (!rd || rd.coming_soon || !rd.date) return null
  const t = Date.parse(rd.date.replace(/(\d+) (\w+), (\d{4})/, '$2 $1, $3'))
  return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : null
}

// Fetch store details for any of these apps we haven't got, or that are older than a day.
export async function refreshStoreInfo(appids, { limit = 40, delayMs = 1500 } = {}) {
  if (!appids.length) return 0
  const { rows } = await query(
    `SELECT a.id FROM unnest($1::text[]) AS a(id)
     LEFT JOIN steam_store s ON s.appid = a.id
     WHERE s.appid IS NULL OR s.fetched_at < now() - make_interval(hours => $2)
     LIMIT $3`, [appids.map(String), DETAILS_TTL_HOURS, limit])
  let n = 0
  for (const { id } of rows) {
    try {
      await saveDetails(await fetchDetails(id))
      n++
    } catch (err) {
      if (err.status === 429) break          // back off until next time
      console.error('[store] details failed', id, err.message)
    }
    if (delayMs) await new Promise(r => setTimeout(r, delayMs))
  }
  return n
}

// The pool for "Because you play…" picks: Steam's most-played chart (top 100).
export async function refreshPopularPool(opts) {
  const charts = await steamApi('ISteamChartsService/GetMostPlayedGames/v1', {}, { key: Boolean(process.env.STEAM_API_KEY) }).catch(() => null)
  const ranks = (charts?.response?.ranks || []).slice(0, 100)
  if (!ranks.length) return 0
  await query('UPDATE steam_store SET popular_rank = NULL WHERE popular_rank IS NOT NULL')
  for (const r of ranks) {
    await query(
      `INSERT INTO steam_store (appid, popular_rank, fetched_at) VALUES ($1, $2, 'epoch')
       ON CONFLICT (appid) DO UPDATE SET popular_rank = EXCLUDED.popular_rank`, [String(r.appid), r.rank])
  }
  return refreshStoreInfo(ranks.map(r => r.appid), { limit: 100, ...opts })
}

// Owned games (most played first) for one member, so their genres are known.
export async function refreshOwnedStoreInfo(userId, opts) {
  const { rows } = await query(
    `SELECT g.external_id FROM user_games ug JOIN games g ON g.id = ug.game_id
     WHERE ug.user_id = $1 AND g.platform = 'steam'
     ORDER BY ug.playtime_minutes DESC LIMIT 40`, [userId])
  return refreshStoreInfo(rows.map(r => r.external_id), opts)
}

// Fire-and-forget: keep the popular pool fresh without slowing a page down.
export function ensurePopularPool() {
  if (refreshing) return refreshing
  refreshing = (async () => {
    const { rows } = await query(`SELECT max(fetched_at) AS t, count(*) AS n FROM steam_store WHERE popular_rank IS NOT NULL`)
    const fresh = Number(rows[0].n) > 0 && new Date(rows[0].t) > new Date(Date.now() - DETAILS_TTL_HOURS * 3600_000)
    if (!fresh) await refreshPopularPool()
  })().catch(err => console.error('[store] popular pool failed', err)).finally(() => { refreshing = null })
  return refreshing
}

// pg returns text[] as arrays; tolerate the '{a,"b c"}' text form too
export const toArray = v => Array.isArray(v) ? v
  : typeof v === 'string' ? v.replace(/^\{|\}$/g, '').split(',').filter(Boolean).map(x => x.replace(/^"|"$/g, '')) : []

export async function storeInfo(appid) {
  const { rows } = await query('SELECT * FROM steam_store WHERE appid = $1', [String(appid)])
  return rows[0] ? { ...rows[0], genres: toArray(rows[0].genres) } : null
}

// ---------- Where to buy ----------
// Plain store links for now; affiliate IDs get appended here once the programs approve us (see docs/FOLLOWUPS.md).
const enc = encodeURIComponent
export function storeLinks(platform, externalId, name) {
  const q = enc(name)
  if (platform === 'playstation') {
    return [{ store: 'PlayStation Store', url: `https://store.playstation.com/en-us/search/${q}` }]
  }
  if (platform === 'xbox') {
    return [{ store: 'Microsoft Store', url: `https://www.xbox.com/en-US/search/results/games?q=${q}` }]
  }
  return [
    { store: 'Steam', url: `https://store.steampowered.com/app/${externalId}/`, official: true },
    { store: 'Humble Store', url: `https://www.humblebundle.com/store/search?search=${q}` },
    { store: 'Fanatical', url: `https://www.fanatical.com/en/search?search=${q}` },
    { store: 'Green Man Gaming', url: `https://www.greenmangaming.com/search?query=${q}` },
  ]
}

export function money(cents, currency = 'USD') {
  if (cents == null) return null
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD' }).format(cents / 100)
}

// Price label for a steam_store row: { text, was, discount }, 'Free', or null when we have no price
export function priceTag(s) {
  if (!s) return null
  if (s.is_free) return { text: 'Free', discount: 0 }
  if (s.price_final == null) return null
  const pct = Number(s.discount_pct) || 0
  return { text: money(Number(s.price_final), s.currency), was: pct ? money(Number(s.price_initial), s.currency) : null, discount: pct }
}

// Percent off from a Steam store-search price ({ initial, final } in cents); 0 when not on sale
export const discountPct = p => (p && p.initial > p.final ? Math.round(100 * (1 - p.final / p.initial)) : 0)
