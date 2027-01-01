import { igdbSearch, igdbGame, igdbConfigured, normName } from './igdb'
import { topicCached } from './topicCache'
import { nintendoByNsuid, nintendoCard, nintendoFor } from './nintendoStore'
import { xboxByProduct, xboxCard, xboxFor, xboxNorm } from './xboxStore'
import { psCatalogFor, offerCard } from './psDeals'
import { query } from './db'

// NerdCred pages for games we only know from a store's sale list (Nintendo eShop, Xbox Store listings that aren't
// linked accounts' games): /game/nintendo/<nsuid> and /game/xbox-store/<productId>.
// The game's details (description, release, developer, screenshots) come from IGDB, matched by name and saved for
// 30 days; if IGDB has no match, the page uses the store's own name and art. Prices from every store we know.
// Also /game/ps-store/<productId> for PlayStation Store deals that aren't matched to a game members own.
const DAY = 86400_000
const clean = s => String(s || '').replace(/\s*[-–:]?\s*nintendo switch( 2)?( edition)?\s*$/i, '').replace(/[™®©]/g, '').trim()

async function igdbMatch(name) {
  if (!igdbConfigured()) return null
  const want = normName(clean(name))
  if (!want) return null
  return topicCached(`storegame:igdb:${want}`, 30 * DAY, async () => {
    const hits = await igdbSearch(clean(name))
    const hit = hits.find(h => normName(h.name) === want) || hits.find(h => normName(h.name).startsWith(want) || want.startsWith(normName(h.name)))
    return hit ? await igdbGame(hit.igdbId) : { none: true }
  }).then(g => (g && !g.none ? g : null)).catch(() => null)
}

// The store row as a game when IGDB doesn't know it
const fromStore = (name, image, consoles) => ({
  igdbId: null, name, slug: null, steamId: null, cover: image || null, hero: null, summary: null, platforms: consoles,
  released: null, genres: [], modes: [], developers: [], publishers: [], series: null, rating: null,
})

export async function storeGame(platform, id) {
  if (platform === 'nintendo') {
    const row = await nintendoByNsuid(id)
    if (!row) return null
    const nintendo = nintendoCard(row)
    const ig = await igdbMatch(row.name)
    const name = ig?.name || clean(row.name)
    const [ps, xbox] = await Promise.all([psCatalogFor(name).catch(() => null), xboxFor(name).catch(() => null)])
    return { kind: 'nintendo', store: nintendo, g: ig ? { ...ig, steamId: null } : fromStore(clean(row.name), row.image_url, nintendo.consoles), ps, xbox, nintendo }
  }
  if (platform === 'xbox-store') {
    const row = await xboxByProduct(id)
    if (!row) return null
    const xbox = xboxCard(row)
    const name = clean(row.name)
    const ig = await igdbMatch(name.replace(/\s*(xbox one|xbox series x\|?s?|windows|pc)\s*$/i, ''))
    const [ps, nintendo] = await Promise.all([psCatalogFor(ig?.name || name).catch(() => null), nintendoFor(ig?.name || name).catch(() => null)])
    return { kind: 'xbox', store: xbox, g: ig ? { ...ig, steamId: null } : fromStore(name, row.image_url, xbox.consoles), ps, xbox, nintendo }
  }
  if (platform === 'ps-store') {
    // A PlayStation Store deal we couldn't match to a game members own: the offer (deals list) or catalogue row
    const { rows: [row] } = await query(
      `SELECT * FROM (SELECT product_id, name, platforms, base_cents, sale_cents, discount_pct, image_url, 'FULL_GAME' AS kind, NULL AS kind_label, 0 AS o FROM ps_store_offers WHERE product_id = $1
                      UNION ALL SELECT product_id, name, platforms, base_cents, sale_cents, discount_pct, image_url, kind, kind_label, 1 FROM ps_store_catalog WHERE product_id = $1) x ORDER BY o LIMIT 1`, [String(id)]).catch(() => ({ rows: [] }))
    if (!row) return null
    const ps = offerCard(row)
    const name = clean(row.name).replace(/\s*[-–]?\s*(ps4\s*(&|and)\s*ps5|ps5\s*(&|and)\s*ps4|ps[45])\s*$/i, '')
    const ig = await igdbMatch(name)
    const [xbox, nintendo] = await Promise.all([xboxFor(ig?.name || name).catch(() => null), nintendoFor(ig?.name || name).catch(() => null)])
    return { kind: 'ps', store: ps, g: ig ? { ...ig, steamId: null } : fromStore(name, row.image_url, ps.consoles), ps, xbox, nintendo }
  }
  return null
}
export { xboxNorm }
