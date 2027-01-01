import { db, query } from './db'
import { normTitle } from './psDeals'
import { adultText } from './adult'

// Nintendo eShop sales (US), read logged out (no account involved) from the same public store search nintendo.com
// uses (its search key ships in the site's own pages). Nintendo has no official public API, so this can break if
// the site changes; the Deals page then simply shows no Nintendo games until it's fixed.
// The search returns at most 1,000 results per query, so the ~10,000 games on sale are read in discount / price
// ranges small enough to come back whole (about 20–40 requests a night, with a short pause between them).
const APP = 'U3B6GR4UA3'
const KEY = 'a29c6927638bfd8cee23993e51e721c9'
const INDEX = 'store_game_en_us'
const URL_ = `https://${APP}-dsn.algolia.net/1/indexes/${INDEX}/query`
const DEALS = 'topLevelFilters:"Deals" AND topLevelCategory:"Games"'
const FIELDS = 'title,nsuid,price,platform,url,productImageSquare,contentRatingCode'
export const NINTENDO_FRESH_HOURS = 36   // a sale not re-seen in this long is over
export const nintendoProductUrl = path => `https://www.nintendo.com${String(path || '').startsWith('/') ? path : `/us/store/products/${path}`}`
export const NINTENDO_CONSOLES = ['Switch 2', 'Switch']
const consoleOf = p => (/switch 2/i.test(p || '') ? 'Switch 2' : 'Switch')

async function search(params) {
  const res = await fetch(URL_, {
    method: 'POST',
    headers: { 'X-Algolia-Application-Id': APP, 'X-Algolia-API-Key': KEY, 'Content-Type': 'application/json', 'User-Agent': 'NerdCred (https://nerdcred.app)' },
    body: JSON.stringify({ params: new URLSearchParams(params).toString() }),
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw new Error(`Nintendo store ${res.status}`)
  return res.json()
}
const pause = ms => new Promise(r => setTimeout(r, ms))

// Every hit for a filter, splitting the range (discount first, then price) until each piece is under 1,000
async function collect(range, out, delayMs) {
  const filters = `${DEALS} AND price.percentOff:${range.off[0]} TO ${range.off[1]} AND price.finalPrice:${range.price[0]} TO ${range.price[1]}`
  const head = await search({ filters, hitsPerPage: '0' })
  await pause(delayMs)
  if (head.nbHits === 0) return
  if (head.nbHits > 1000) {
    const [a, b] = range.off, [c, d] = range.price
    if (b - a > 1) { const m = Math.floor((a + b) / 2); await collect({ ...range, off: [a, m] }, out, delayMs); return collect({ ...range, off: [m + 0.001, b] }, out, delayMs) }
    if (d - c > 0.02) { const m = Math.round((c + d) * 50) / 100; await collect({ ...range, price: [c, m] }, out, delayMs); return collect({ ...range, price: [m + 0.001, d] }, out, delayMs) }
  }
  for (let page = 0; page * 500 < Math.min(head.nbHits, 1000); page++) {
    const r = await search({ filters, hitsPerPage: '500', page: String(page), attributesToRetrieve: FIELDS })
    for (const h of r.hits || []) out.set(h.nsuid, h)
    await pause(delayMs)
  }
}

const cents = n => (n == null || !Number.isFinite(Number(n)) ? null : Math.round(Number(n) * 100))
export function rowOf(h) {
  const p = h.price || {}
  const base = cents(p.regPrice), sale = cents(p.finalPrice ?? p.salePrice)
  if (!h.nsuid || !h.title || base == null || sale == null || sale >= base) return null
  if (adultText(h.title)) return null     // no erotic / suggestive games (lib/adult.js)
  return {
    nsuid: String(h.nsuid), name: String(h.title).slice(0, 300), norm: normTitle(h.title), platform: consoleOf(h.platform),
    base, sale, pct: Math.round(100 * (base - sale) / base), image: h.productImageSquare || null, url: h.url || null, rating: h.contentRatingCode || null,
  }
}

export async function refreshNintendoStore({ delayMs = 250 } = {}) {
  const hits = new Map()
  await collect({ off: [0, 100], price: [0, 200] }, hits, delayMs)
  // The store's own order (Nintendo's games first, then the rest) for the first 1,000: used as "popular"
  const rank = new Map()
  for (let page = 0; page < 2; page++) {
    const r = await search({ filters: DEALS, hitsPerPage: '500', page: String(page), attributesToRetrieve: 'nsuid' })
    ;(r.hits || []).forEach((h, i) => rank.set(String(h.nsuid), page * 500 + i + 1))
    await pause(delayMs)
  }
  const rows = [...hits.values()].map(rowOf).filter(Boolean)
  if (rows.length < 100) throw new Error(`Nintendo store: only ${rows.length} sales came back, keeping yesterday's list`)
  const pool = await db()
  for (let i = 0; i < rows.length; i += 500) {
    const part = rows.slice(i, i + 500)
    await pool.query(
      `INSERT INTO nintendo_store (nsuid, name, norm, platform, base_cents, sale_cents, discount_pct, image_url, url, rating, store_rank, deal_seen_at)
       SELECT * , now() FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::int[], $6::int[], $7::int[], $8::text[], $9::text[], $10::text[], $11::int[])
       ON CONFLICT (nsuid) DO UPDATE SET name = EXCLUDED.name, norm = EXCLUDED.norm, platform = EXCLUDED.platform, base_cents = EXCLUDED.base_cents,
         sale_cents = EXCLUDED.sale_cents, discount_pct = EXCLUDED.discount_pct, image_url = EXCLUDED.image_url, url = EXCLUDED.url,
         rating = EXCLUDED.rating, store_rank = EXCLUDED.store_rank, deal_seen_at = now()`,
      [part.map(r => r.nsuid), part.map(r => r.name), part.map(r => r.norm), part.map(r => r.platform), part.map(r => r.base), part.map(r => r.sale),
       part.map(r => r.pct), part.map(r => r.image), part.map(r => r.url), part.map(r => r.rating), part.map(r => rank.get(r.nsuid) ?? null)])
  }
  // Sales not seen tonight are over; the game stays (its NerdCred page keeps working, at the regular price)
  await pool.query(`UPDATE nintendo_store SET sale_cents = base_cents, discount_pct = 0 WHERE discount_pct > 0 AND deal_seen_at < now() - interval '${NINTENDO_FRESH_HOURS} hours'`)
  return { onSale: rows.length }
}

// The Deals page's Nintendo sales (freshest list, biggest discount first)
export async function nintendoDeals(limit = 4000) {
  const { rows } = await query(
    `SELECT nsuid, name, norm, platform, base_cents, sale_cents, discount_pct, image_url, url, store_rank FROM nintendo_store n
     WHERE discount_pct > 0 AND deal_seen_at > now() - interval '${NINTENDO_FRESH_HOURS} hours'
       AND NOT EXISTS (SELECT 1 FROM steam_store s WHERE s.adult AND lower(s.name) = lower(n.name))   -- Steam's adult-only games
     ORDER BY discount_pct DESC, store_rank NULLS LAST LIMIT $1`, [limit]).catch(() => ({ rows: [] }))
  return rows.filter(r => !adultText(r.name))     // no erotic / suggestive games (lib/adult.js)
}

const money = c => (c == null ? null : `$${(Number(c) / 100).toFixed(2)}`)
// One listing for a game page: price now (sale only while it's fresh), consoles, link
export function nintendoCard(o) {
  const onSale = Number(o.discount_pct) > 0 && Date.now() - new Date(o.deal_seen_at) < NINTENDO_FRESH_HOURS * 3600_000
  return {
    nsuid: o.nsuid, name: o.name, consoles: o.platform ? [o.platform] : [], image: o.image_url, url: nintendoProductUrl(o.url),
    now: money(onSale ? o.sale_cents : o.base_cents), was: money(o.base_cents), discount: onSale ? Number(o.discount_pct) : 0,
  }
}
export async function nintendoByNsuid(nsuid) {
  const { rows } = await query('SELECT * FROM nintendo_store WHERE nsuid = $1', [String(nsuid)])
  return rows[0] || null
}
// Nintendo listing for a game name (any edition; Switch 2 first), or null
export async function nintendoFor(name) {
  const norm = normTitle(name)
  if (!norm) return null
  const { rows } = await query(`SELECT * FROM nintendo_store WHERE norm = $1 ORDER BY (platform = 'Switch 2') DESC, store_rank NULLS LAST LIMIT 1`, [norm]).catch(() => ({ rows: [] }))
  return rows[0] ? nintendoCard(rows[0]) : null
}

