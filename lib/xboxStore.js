import { db, query } from './db'
import { normTitle } from './psDeals'
import { toArray } from './store'

// Xbox Store prices (US), read logged out (no account involved) from the same public browse service xbox.com's
// game catalogue uses, 25 games a page with a pause between pages, sorted by the store's own "Most Popular":
//   - every night: just the games on sale (about 3,600 in Dec 2026, ~150 pages, ~4 minutes)
//   - once a week (and by hand): the whole catalogue (about 18,000, ~730 pages, ~18 minutes) for regular prices
// Game Pass: the two public Game Pass lists (console and PC) flag the games included with a subscription.

const BROWSE = 'https://emerald.xboxservices.com/xboxcomfd/browse?locale=en-US'
const GAME_PASS_LISTS = ['f6f1f99f-9b49-4ccd-b3bf-4d9767a77f5e', 'fdd9e2a7-0fee-49f6-ad69-4354098401ff']   // console, PC
export const XBOX_FRESH_HOURS = 36     // a sale not re-seen in this long is over
export const xboxProductUrl = id => `https://www.xbox.com/en-US/games/store/p/${encodeURIComponent(id)}`

// The store's device names → our console labels (short, for tiles) in display order
const DEVICES = [['XboxSeriesX', 'XSX'], ['XboxOne', 'XB1'], ['PC', 'PC']]
export const XBOX_CONSOLES = DEVICES.map(d => d[1])

// "EA SPORTS FC™ 27 Standard Edition XBOX One & XBOX Series X|S" → "ea sports fc 27"; "Roblox - Windows" → "roblox"
export function xboxNorm(name) {
  const s = String(name || '')
    .replace(/\s*(?:[-–:]\s*)?(?:for\s+)?(?:xbox\s+one|xbox\s+series\s+x\s*\|?\s*s?|xbox)(?:\s*(?:&|and|\/|,)\s*(?:xbox\s+one|xbox\s+series\s+x\s*\|?\s*s?|pc|windows(?:\s+10)?))*\s*$/i, '')
    .replace(/\s*(?:[-–:]\s*)?(?:for\s+)?(?:windows(?:\s+10)?|pc)\s*$/i, '')
    .replace(/\s*[-–:]?\s*digital version\s*$/i, '')
  return normTitle(s)
}

// The next-page marker goes back as EncodedCT (the name the response uses). Retries Microsoft's occasional 5xx.
async function browsePage(token = null, onSale = false, tries = 3) {
  for (let i = 1; ; i++) {
    try { return await browseOnce(token, onSale) } catch (err) {
      if (i >= tries || !err.retry) throw err
      await new Promise(r => setTimeout(r, 2000 * i))
    }
  }
}

async function browseOnce(token, onSale) {
  const filters = { orderby: { id: 'orderby', choices: [{ id: 'MostPopular desc' }] } }
  if (onSale) filters.Price = { id: 'Price', choices: [{ id: 'OnSale' }] }
  const f = Buffer.from(JSON.stringify(filters)).toString('base64')
  const res = await fetch(BROWSE, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json', 'x-ms-api-version': '1.1', 'MS-CV': 'NerdCred.0', 'User-Agent': 'Mozilla/5.0 NerdCred' },
    body: JSON.stringify({ Filters: f, ReturnFilters: false, ChannelKeyToBeUsedInResponse: `BROWSE_CHANNELID=_FILTERS=${f}`, EncodedCT: token, ChannelId: '' }),
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw Object.assign(new Error(`Xbox Store ${res.status}`), { retry: res.status >= 500 || res.status === 429 })
  const json = await res.json()
  const ch = Object.values(json.channels || {})[0]
  if (!ch) throw new Error('Xbox Store: no data')
  return { products: json.productSummaries || [], next: ch.encodedCT || null, total: Number(ch.totalItems) || 0 }
}

const cents = n => (n == null || !Number.isFinite(Number(n)) ? null : Math.round(Number(n) * 100))
function row(p, rank) {
  const offer = p.specificPrices?.purchaseable?.[0]
  if (!p.productId || !p.title || !offer) return null
  const base = cents(offer.msrp ?? offer.listPrice), sale = cents(offer.listPrice)
  if (sale == null) return null
  const end = offer.endDateUtc && !/9998/.test(offer.endDateUtc) ? new Date(offer.endDateUtc + ' UTC') : null
  const img = p.images?.poster?.url || p.images?.boxArt?.url || null
  return {
    id: p.productId, name: p.title.trim(), norm: xboxNorm(p.title),
    platforms: DEVICES.filter(([k]) => (p.availableOn || []).includes(k)).map(d => d[1]),
    base, sale, pct: base && sale < base ? Math.round(Number(offer.discountPercentage) || (1 - sale / base) * 100) : 0,
    ends: end && !Number.isNaN(end.getTime()) ? end.toISOString() : null, img, rank,
  }
}

// onSale: only the games on sale (nightly); otherwise the whole catalogue (weekly)
export async function refreshXboxStore({ onSale = true, delayMs = 1200, maxPages = onSale ? 300 : 1000 } = {}) {
  const pool = await db()
  const { rows: [{ t: startedAt }] } = await pool.query(`SELECT to_char(clock_timestamp() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS t`)
  let token = null, pages = 0, saved = 0, rank = 0, complete = false
  const seen = new Set()
  while (pages < maxPages) {
    const g = await browsePage(token, onSale)
    pages++
    // A page with nothing new means the store stopped moving forward: stop rather than loop (and don't call it complete)
    // (one pass, so a game listed twice on the same page is kept once: the database can't save it twice in one go)
    const fresh = []
    for (const p of g.products) if (p.productId && !seen.has(p.productId)) { seen.add(p.productId); fresh.push(p) }
    if (g.products.length && !fresh.length) break
    const items = fresh.map(p => row(p, rank++)).filter(Boolean)
    if (items.length) {
      await pool.query(
        `INSERT INTO xbox_store (product_id, name, norm, platforms, base_cents, sale_cents, discount_pct, sale_ends, image_url, store_rank, seen_at, deal_seen_at)
         SELECT x.id, x.name, x.norm, coalesce(string_to_array(nullif(x.plats, ''), ','), '{}'), x.base, x.sale, x.pct, x.ends::timestamptz, x.img, x.rank,
                now(), CASE WHEN x.pct > 0 THEN now() END
         FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::int[], $6::int[], $7::int[], $8::text[], $9::text[], $10::int[])
           AS x(id, name, norm, plats, base, sale, pct, ends, img, rank)
         ON CONFLICT (product_id) DO UPDATE SET name = EXCLUDED.name, norm = EXCLUDED.norm, platforms = EXCLUDED.platforms,
           base_cents = EXCLUDED.base_cents, sale_cents = EXCLUDED.sale_cents, discount_pct = EXCLUDED.discount_pct,
           sale_ends = EXCLUDED.sale_ends, image_url = coalesce(EXCLUDED.image_url, xbox_store.image_url),
           store_rank = ${onSale ? 'xbox_store.store_rank' : 'EXCLUDED.store_rank'}, sale_rank = ${onSale ? 'EXCLUDED.store_rank' : 'xbox_store.sale_rank'},
           seen_at = now(), deal_seen_at = coalesce(EXCLUDED.deal_seen_at, xbox_store.deal_seen_at)`,
        [items.map(x => x.id), items.map(x => x.name), items.map(x => x.norm), items.map(x => x.platforms.join(',')),
         items.map(x => x.base), items.map(x => x.sale), items.map(x => x.pct), items.map(x => x.ends), items.map(x => x.img), items.map(x => x.rank)])
      // A game first seen in the sale list: its popularity among sales is its rank there
      if (onSale) await pool.query(`UPDATE xbox_store SET sale_rank = x.r FROM unnest($1::text[], $2::int[]) AS x(id, r) WHERE product_id = x.id`,
        [items.map(x => x.id), items.map(x => x.rank)])
      saved += items.length
    }
    if (!g.next || !g.products.length || (g.total && seen.size >= g.total)) { complete = true; break }
    token = g.next
    await new Promise(r => setTimeout(r, delayMs))
  }
  if (complete) {
    if (onSale) {
      // Sales that weren't in tonight's full sale list are over: back to the regular price
      await pool.query(`UPDATE xbox_store SET sale_cents = base_cents, discount_pct = 0, sale_ends = NULL, sale_rank = NULL
                        WHERE discount_pct > 0 AND seen_at < $1::timestamptz`, [startedAt])
    } else {
      await pool.query(`DELETE FROM xbox_store WHERE seen_at < $1::timestamptz`, [startedAt])   // left the store
    }
  }
  const gamePass = await refreshGamePass().catch(err => { console.error('[xbox] game pass failed', err.message); return null })
  const { rows: [{ n, s }] } = await pool.query(`SELECT count(*)::int AS n, count(*) FILTER (WHERE discount_pct > 0)::int AS s FROM xbox_store`)
  return { pages, saved, complete, total: Number(n), onSale: Number(s), gamePass }
}

// Flags the games in Game Pass (console or PC): the store's public lists, two requests
export async function refreshGamePass() {
  const ids = new Set()
  for (const list of GAME_PASS_LISTS) {
    const res = await fetch(`https://catalog.gamepass.com/sigls/v2?id=${list}&language=en-us&market=US`, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0 NerdCred' } })
    if (!res.ok) throw new Error(`Game Pass list ${res.status}`)
    for (const x of await res.json()) if (x.id) ids.add(x.id)
  }
  if (!ids.size) return 0     // an empty answer: keep yesterday's flags
  await query(`UPDATE xbox_store SET game_pass = (product_id = ANY($1::text[])) WHERE game_pass IS DISTINCT FROM (product_id = ANY($1::text[]))`, [[...ids]])
  return ids.size
}

const money = c => (c == null ? null : c === 0 ? 'Free' : `$${(c / 100).toFixed(2)}`)
export const xboxCard = o => {
  const onSale = Number(o.discount_pct) > 0 && o.deal_seen_at && Date.now() - new Date(o.deal_seen_at) < XBOX_FRESH_HOURS * 3600_000
  return {
    productId: o.product_id, name: o.name, consoles: XBOX_CONSOLES.filter(c => toArray(o.platforms).includes(c)),
    now: money(onSale ? o.sale_cents : o.base_cents), was: money(o.base_cents), discount: onSale ? Number(o.discount_pct) : 0,
    cents: Number(onSale ? o.sale_cents : o.base_cents), saleEnds: onSale ? o.sale_ends : null,
    gamePass: Boolean(o.game_pass), image: o.image_url, url: xboxProductUrl(o.product_id),
  }
}

// For a game page: the store's listing for a game name (most popular match). Null if not on Xbox.
export async function xboxFor(name) {
  const norm = xboxNorm(name)
  if (!norm) return null
  const { rows } = await query(`SELECT * FROM xbox_store WHERE norm = $1 ORDER BY store_rank NULLS LAST, sale_rank NULLS LAST LIMIT 1`, [norm])
  return rows[0] ? xboxCard(rows[0]) : null
}

// Many names at once (search): Map xboxNorm → card
export async function xboxForNames(names) {
  const norms = [...new Set(names.map(xboxNorm).filter(Boolean))]
  if (!norms.length) return new Map()
  const { rows } = await query(
    `SELECT DISTINCT ON (norm) * FROM xbox_store WHERE norm = ANY($1::text[]) ORDER BY norm, store_rank NULLS LAST, sale_rank NULLS LAST`, [norms])
  return new Map(rows.map(r => [r.norm, xboxCard(r)]))
}

export async function xboxByProduct(id) {
  const { rows } = await query('SELECT * FROM xbox_store WHERE product_id = $1', [String(id)])
  return rows[0] || null
}

