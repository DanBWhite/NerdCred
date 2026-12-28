import { db, query } from './db'
import { toArray } from './store'

// PlayStation Store deals (US). The store's own "All Deals" list, read logged out (no account involved) from the
// same unofficial endpoint store.playstation.com uses, 100 items a page with a pause between pages, once a night.
// Games, editions, bundles and add-ons all come in; each is matched to our PlayStation games by name, and
// add-ons follow their game through the shared title ID (e.g. PPSA03974_00).

const GQL = 'https://web.np.playstation.com/api/graphql/v1/op'
const ALL_DEALS = '3f772501-f6f8-49b7-abac-874a88ca4897'        // "All Deals", US store
// The full catalogue, read the same way into ps_store_catalog: every PS5 and PS4 game, on sale or not
// (about 10,000 + 7,500 in Dec 2026; cross-gen games are in both and saved once)
const CATALOG = [['PS5', '4cbf39e2-5749-4970-ba81-93a489e4570c'], ['PS4', '44d8bb20-653e-431e-8ad0-c0a365f68d2f']]
const GRID_HASH = '4ce7d410a4db2c8b635a48c1dcec375906ff63b19dadd87e073f8fd0c0481d35'   // categoryGridRetrieve
export const MAIN_KINDS = ['FULL_GAME', 'PREMIUM_EDITION', 'GAME_BUNDLE']
export const FRESH_HOURS = 36    // not re-seen in this long → the sale is over
export const psProductUrl = id => `https://store.playstation.com/en-us/product/${encodeURIComponent(id)}`

// "Call of Duty®: Modern Warfare® 4 – PS4 & PS5" → "call of duty modern warfare 4"
export function normTitle(s) {
  return String(s || '').toLowerCase()
    .replace(/[™®©]/g, '')
    .replace(/\((?:ps4|ps5|ps vr2?|playstation\s?\d)[^)]*\)/g, ' ')
    .replace(/\b(?:ps4\s*(?:&|and|\/)\s*ps5|ps5\s*(?:&|and|\/)\s*ps4)\b/g, ' ')
    .replace(/\s+(?:standard edition|playstation\s?[45] edition)\s*$/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+(?:ps[45])$/g, '')
    .trim()
}

const cents = s => {
  if (s == null) return null
  if (/free/i.test(s)) return 0
  const n = Number(String(s).replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) && /\d/.test(s) ? Math.round(n * 100) : null
}
const imageOf = media => {
  const imgs = (media || []).filter(m => m.type === 'IMAGE' && m.url)
  for (const role of ['MASTER', 'GAMEHUB_COVER_ART', 'EDITION_KEY_ART', 'PORTRAIT_BANNER', 'FOUR_BY_THREE_BANNER', 'BACKGROUND']) {
    const m = imgs.find(i => i.role === role)
    if (m) return m.url
  }
  return imgs[0]?.url || null
}

async function gridPage(offset, size = 100, category = ALL_DEALS) {
  // Sorted by the store's own "Best Selling" (sales in the last 30 days): the order is our PlayStation popularity
  const v = { id: category, pageArgs: { size, offset }, sortBy: { name: 'sales30', isAscending: false }, filterBy: [], facetOptions: [] }
  const url = `${GQL}?operationName=categoryGridRetrieve&variables=${encodeURIComponent(JSON.stringify(v))}` +
    `&extensions=${encodeURIComponent(JSON.stringify({ persistedQuery: { version: 1, sha256Hash: GRID_HASH } }))}`
  const res = await fetch(url, {
    headers: { 'x-psn-store-locale-override': 'en-US', 'content-type': 'application/json', 'User-Agent': 'Mozilla/5.0 NerdCred' },
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw new Error(`PS Store deals ${res.status}`)
  const json = await res.json()
  const g = json?.data?.categoryGridRetrieve
  if (!g) throw new Error(`PS Store deals: ${json?.errors?.[0]?.message || 'no data'}`)
  return g
}

// One store list, page by page, into a table (ps_store_offers or ps_store_catalog: same columns)
async function readGrid(pool, { table, category, delayMs, maxPages, rankBase = 0 }) {
  let offset = 0, pages = 0, saved = 0, complete = false
  while (pages < maxPages) {
    const g = await gridPage(offset, 100, category)
    pages++
    const items = (g.products || []).map((p, i) => ({ p, rank: rankBase + offset + i })).filter(({ p }) => p.id && p.name && p.price)
      .map(({ p, rank }) => ({ p, rank, base: cents(p.price.basePrice), sale: cents(p.price.discountedPrice) }))
      .filter(x => x.sale != null && !x.p.price.isTiedToSubscription)
    if (items.length) {
      const pct = x => {
        const m = /(\d+)\s*%/.exec(x.p.price.discountText || '')
        return m ? Number(m[1]) : (x.base && x.sale < x.base ? Math.round((1 - x.sale / x.base) * 100) : 0)
      }
      // A cross-gen game is in the PS5 and the PS4 list: keep its better (smaller) rank
      const rank = table === 'ps_store_catalog' ? `least(${table}.store_rank, EXCLUDED.store_rank)` : 'EXCLUDED.store_rank'
      await pool.query(
        `INSERT INTO ${table} (product_id, np_title_id, name, norm, kind, kind_label, platforms, base_cents, sale_cents, discount_pct, image_url, store_rank, seen_at)
         SELECT x.product_id, x.np_title_id, x.name, x.norm, x.kind, x.kind_label, coalesce(string_to_array(nullif(x.platforms_csv, ''), ','), '{}'),
                x.base_cents, x.sale_cents, x.discount_pct, x.image_url, x.store_rank, now()
         FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[], $7::text[], $8::int[], $9::int[], $10::int[], $11::text[], $12::int[])
           AS x(product_id, np_title_id, name, norm, kind, kind_label, platforms_csv, base_cents, sale_cents, discount_pct, image_url, store_rank)
         ON CONFLICT (product_id) DO UPDATE SET np_title_id = EXCLUDED.np_title_id, name = EXCLUDED.name, norm = EXCLUDED.norm,
           kind = EXCLUDED.kind, kind_label = EXCLUDED.kind_label, platforms = EXCLUDED.platforms, base_cents = EXCLUDED.base_cents,
           sale_cents = EXCLUDED.sale_cents, discount_pct = EXCLUDED.discount_pct,
           image_url = coalesce(EXCLUDED.image_url, ${table}.image_url), store_rank = ${rank}, seen_at = now()`,
        [items.map(x => x.p.id), items.map(x => x.p.npTitleId || null), items.map(x => x.p.name.trim()), items.map(x => normTitle(x.p.name)),
         items.map(x => x.p.storeDisplayClassification || null), items.map(x => x.p.localizedStoreDisplayClassification || null),
         items.map(x => (x.p.platforms || []).join(',')), items.map(x => x.base), items.map(x => x.sale), items.map(pct),
         items.map(x => imageOf(x.p.media)), items.map(x => x.rank)])
      saved += items.length
    }
    const info = g.pageInfo || {}
    if (info.isLast || !(g.products || []).length) { complete = true; break }
    offset += (g.products || []).length
    await new Promise(r => setTimeout(r, delayMs))
  }
  return { pages, saved, complete }
}

const dbNow = async pool => (await pool.query(`SELECT to_char(clock_timestamp() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS t`)).rows[0].t   // the database's clock

export async function refreshPsDeals({ delayMs = 1200, maxPages = 150 } = {}) {
  const pool = await db()
  const startedAt = await dbNow(pool)
  const { pages, saved, complete } = await readGrid(pool, { table: 'ps_store_offers', category: ALL_DEALS, delayMs, maxPages })
  // A full pass tells us exactly what's on sale: drop the rest. (A partial one leaves them to age out.)
  if (complete) await pool.query(`DELETE FROM ps_store_offers WHERE seen_at < $1::timestamptz`, [startedAt])
  const matched = await matchPsOffers()
  return { pages, saved, complete, matched }
}

// The whole PS5 + PS4 games catalogue (games, editions, bundles; no add-ons), so every game page and search result
// can show its PlayStation price and consoles, on sale or not. About 175 pages: roughly 6 minutes a night.
export async function refreshPsCatalog({ delayMs = 1200, maxPages = 150 } = {}) {
  const pool = await db()
  const startedAt = await dbNow(pool)
  let pages = 0, saved = 0, complete = true
  for (const [, category] of CATALOG) {
    const r = await readGrid(pool, { table: 'ps_store_catalog', category, delayMs, maxPages })
    pages += r.pages; saved += r.saved; complete = complete && r.complete
  }
  // Every list read to the end: anything not seen has left the store
  if (complete) await pool.query(`DELETE FROM ps_store_catalog WHERE seen_at < $1::timestamptz`, [startedAt])
  const { rows: [{ n }] } = await pool.query(`SELECT count(*)::int AS n FROM ps_store_catalog`)
  return { pages, saved, complete, total: Number(n) }
}

// The store's main listing for a game name: the standard game first, then the best seller. Null if not on PlayStation.
export async function psCatalogFor(name) {
  const norm = normTitle(name)
  if (!norm) return null
  const { rows } = await query(
    `SELECT * FROM ps_store_catalog WHERE norm = $1 AND kind = ANY($2)
     ORDER BY (kind = 'FULL_GAME') DESC, store_rank NULLS LAST LIMIT 1`, [norm, MAIN_KINDS])
  return rows[0] ? offerCard(rows[0]) : null
}

// Many names at once (search results): Map norm → card
export async function psCatalogForNames(names) {
  const norms = [...new Set(names.map(normTitle).filter(Boolean))]
  if (!norms.length) return new Map()
  const { rows } = await query(
    `SELECT DISTINCT ON (norm) * FROM ps_store_catalog WHERE norm = ANY($1::text[]) AND kind = ANY($2)
     ORDER BY norm, (kind = 'FULL_GAME') DESC, store_rank NULLS LAST`, [norms, MAIN_KINDS])
  return new Map(rows.map(r => [r.norm, offerCard(r)]))
}

// Ties offers to our PlayStation games: the game itself by name, its add-ons by shared title ID or name prefix
export async function matchPsOffers() {
  const pool = await db()
  const { rows: games } = await pool.query(`SELECT id, name FROM games WHERE platform = 'playstation'`)
  const byNorm = new Map()
  for (const g of games) { const n = normTitle(g.name); if (n && !byNorm.has(n)) byNorm.set(n, g.id) }
  const { rows: offers } = await pool.query(`SELECT product_id, np_title_id, norm, kind FROM ps_store_offers`)
  const titleGame = new Map()
  for (const o of offers) {
    if (!MAIN_KINDS.includes(o.kind)) continue
    const id = byNorm.get(o.norm)
    if (id && o.np_title_id) titleGame.set(o.np_title_id, id)
  }
  const ids = [], gids = []
  for (const o of offers) {
    let gid = MAIN_KINDS.includes(o.kind) ? byNorm.get(o.norm) : titleGame.get(o.np_title_id)
    if (!gid && !MAIN_KINDS.includes(o.kind)) {
      // "Cyberpunk 2077 phantom liberty" → "cyberpunk 2077": the longest game name the add-on starts with
      let best = ''
      for (const n of byNorm.keys()) if (n.length >= 6 && n.length > best.length && o.norm.startsWith(n + ' ')) best = n
      if (best) gid = byNorm.get(best)
    }
    if (gid) { ids.push(o.product_id); gids.push(gid) }
  }
  await pool.query(`UPDATE ps_store_offers SET game_id = NULL WHERE game_id IS NOT NULL`)
  if (ids.length) {
    await pool.query(`UPDATE ps_store_offers o SET game_id = x.gid FROM unnest($1::text[], $2::uuid[]) AS x(pid, gid) WHERE o.product_id = x.pid`, [ids, gids])
  }
  return ids.length
}

const money = c => (c == null ? null : c === 0 ? 'Free' : `$${(c / 100).toFixed(2)}`)
export const offerCard = o => ({
  productId: o.product_id, name: o.name, kind: o.kind, kindLabel: o.kind_label || 'Add-on', consoles: toArray(o.platforms).sort().reverse(),
  now: money(o.sale_cents), was: money(o.base_cents), discount: Number(o.discount_pct) || 0,
  image: o.image_url, url: psProductUrl(o.product_id),
})

// For a game page: the best PlayStation Store deal for the game itself, and its add-ons on sale
export async function psDealsForGame({ gameId = null, name }) {
  const norm = normTitle(name)
  const fresh = `seen_at > now() - interval '${FRESH_HOURS} hours'`
  const { rows: main } = await query(
    `SELECT * FROM ps_store_offers WHERE ${fresh} AND kind = ANY($1) AND (norm = $2 OR game_id = $3::uuid)
     ORDER BY (kind = 'FULL_GAME') DESC, discount_pct DESC LIMIT 5`, [MAIN_KINDS, norm, gameId])
  const titles = [...new Set(main.map(o => o.np_title_id).filter(Boolean))]
  const { rows: addons } = norm ? await query(
    `SELECT * FROM ps_store_offers WHERE ${fresh} AND NOT (kind = ANY($1))
       AND (np_title_id = ANY($2::text[]) OR game_id = $3::uuid OR (length($4) >= 6 AND norm LIKE $4 || ' %'))
     ORDER BY discount_pct DESC, sale_cents LIMIT 80`, [MAIN_KINDS, titles, gameId, norm]) : { rows: [] }
  return { game: main[0] ? offerCard(main[0]) : null, addons: addons.map(offerCard) }
}
