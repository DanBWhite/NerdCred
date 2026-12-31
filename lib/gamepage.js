import { query } from './db'
import { artFor } from './art'
import { refreshStoreInfo, storeInfo, storeLinks, money } from './store'
import { psDealsForGame, psCatalogFor, psProductUrl } from './psDeals'
import { xboxFor, xboxProductUrl } from './xboxStore'
import { ensureRetroGame, raGameUrl } from './retroAchievements'
import { refreshGameSchema, steamConfigured } from './steam'

// "SNES/Super Famicom" → "SNES", "Genesis/Mega Drive" → "Genesis": the name people search shops with
const shortSystem = c => String(c || '').split('/')[0].trim()
// What a collection's name must contain to probably include this game. A numbered game counts as part of its
// series ("Mega Man 2" → "Mega Man", "Contra III: The Alien Wars" → "Contra"). Otherwise the collection has to name
// the game itself: "Star Wars: The Force Unleashed" → "Force Unleashed" (not every "Star Wars" collection),
// "Castlevania: Rondo of Blood" → "Rondo of Blood". Names with no subtitle and no number use the whole name.
export const seriesOf = t => {
  const clean = String(t || '').replace(/~[^~]*~/g, '').replace(/[™®]/g, '').replace(/^(.*), The$/i, '$1').trim()
  const [head, ...rest] = clean.split(/\s*(?::|\s[-–|]\s|\()\s*/)
  const numbered = /\s(\d+|[IVX]+)$/i.test(head.trim())
  if (numbered) return head.replace(/\s+(\d+|[IVX]+)$/i, '').trim()
  const sub = (rest[0] || '').replace(/\)$/, '').replace(/^the\s+/i, '').trim()
  return rest.length && sub.length >= 4 ? sub : head.trim()
}

// Everything the /game/[platform]/[id] page shows: the game, your progress, what's left, where to buy.
export async function gamePage(platform, externalId, userId) {
  if (!['steam', 'playstation', 'xbox', 'retro'].includes(platform)) return null
  // RetroAchievements: any game with a set can be opened (from search, Retro Corner…); save it and read its list weekly
  if (platform === 'retro') await ensureRetroGame(externalId).catch(() => null)
  let { rows: [game] } = await query(
    `SELECT id, name, icon_url, achievements_synced_at, trophy_groups FROM games WHERE platform = $1 AND external_id = $2`, [platform, externalId])

  let store = null
  if (platform === 'steam') {
    if (!/^\d+$/.test(externalId)) return null
    store = await storeInfo(externalId)
    if (!store?.name || Date.now() - new Date(store.fetched_at) > 24 * 3600_000) {
      await refreshStoreInfo([externalId], { limit: 1, delayMs: 0 }).catch(() => {})
      store = await storeInfo(externalId)
    }
  }
  const name = game?.name || store?.name
  if (!name) return null

  // Any Steam game can be looked up (e.g. from search): save it and fetch its achievement list once a week
  if (platform === 'steam' && steamConfigured()) {
    if (!game) {
      const ins = await query(
        `INSERT INTO games (platform, external_id, name) VALUES ('steam', $1, $2)
         ON CONFLICT (platform, external_id) DO UPDATE SET name = games.name
         RETURNING id, name, icon_url, achievements_synced_at, trophy_groups`, [externalId, name])
      game = ins.rows[0]
    }
    if (!game.achievements_synced_at || Date.now() - new Date(game.achievements_synced_at) > 7 * 86400_000) {
      await refreshGameSchema({ query }, game.id, externalId).catch(err => console.error('[game] schema failed', externalId, err.message))
    }
  }

  let progress = null
  let achievements = []
  if (game) {
    const [p, left] = await Promise.all([
      userId ? query(`SELECT p.total, p.unlocked, ug.playtime_minutes,
                    (SELECT coalesce(sum(achievement_cred(a.global_percent)), 0) FROM achievements a
                     JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = $1
                     WHERE a.game_id = $2) AS earned,
                    (SELECT coalesce(sum(achievement_cred(a.global_percent)), 0) FROM achievements a
                     WHERE a.game_id = $2) AS possible
             FROM user_game_progress p JOIN user_games ug ON ug.user_id = p.user_id AND ug.game_id = p.game_id
             WHERE p.user_id = $1 AND p.game_id = $2`, [userId, game.id]) : { rows: [] },
      query(`SELECT a.id, a.name, a.description, a.icon_url, a.global_percent, achievement_cred(a.global_percent) AS cred,
                    a.trophy_type, a.trophy_group, ua.unlocked_at, sc.unlocked_at AS soft_at
             FROM achievements a
             LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = $1
             LEFT JOIN ra_softcore_unlocks sc ON sc.achievement_id = a.id AND sc.user_id = $1
             WHERE a.game_id = $2
             ORDER BY ua.unlocked_at DESC NULLS LAST, a.global_percent DESC NULLS LAST, a.name
             LIMIT 500`, [userId || null, game.id]),
    ])
    const r = p.rows[0]
    if (r) {
      const total = Number(r.total), unlocked = Number(r.unlocked)
      progress = {
        total, unlocked, pct: total ? unlocked / total : 0,
        hours: Math.round(Number(r.playtime_minutes) / 6) / 10,
        earned: Number(r.earned) + (total && unlocked === total ? 100 : 0),
        left: Number(r.possible) - Number(r.earned) + (total && unlocked < total ? 100 : 0),
      }
    }
    const packNames = typeof game.trophy_groups === 'string' ? JSON.parse(game.trophy_groups) : (game.trophy_groups || {})
    achievements = left.rows.map(a => ({
      id: a.id, name: a.name, description: a.description, icon: a.icon_url, unlockedAt: a.unlocked_at,
      unlocked: Boolean(a.unlocked_at), cred: Number(a.cred),
      // RetroAchievements: unlocked = hardcore (counts); softcoreAt = unlocked in softcore only (shown, doesn't count)
      hardcore: platform === 'retro' && Boolean(a.unlocked_at), softcoreAt: !a.unlocked_at && a.soft_at ? a.soft_at : null, percent: a.global_percent == null ? null : Number(a.global_percent),
      type: a.trophy_type || null,
      // null = base game; otherwise the DLC pack's name
      dlc: a.trophy_group && a.trophy_group !== 'default' ? (packNames[a.trophy_group] || `DLC ${a.trophy_group}`) : null,
    }))
  }

  const steamPrice = store && (store.is_free || store.price_final != null) ? {
    store: 'Steam',
    free: store.is_free,
    now: store.is_free ? 'Free' : money(Number(store.price_final), store.currency),
    regular: store.price_initial != null ? money(Number(store.price_initial), store.currency) : null,
    discount: Number(store.discount_pct) || 0,
  } : null

  // PlayStation Store: this game's deal (by name, or its PlayStation game row) and its add-ons on sale
  const ps = await psDealsForGame({ gameId: platform === 'playstation' ? game?.id || null : null, name }).catch(() => ({ game: null, addons: [] }))
  // Not on sale? The full catalogue still has its regular PlayStation price and consoles
  const psGame = ps.game || await psCatalogFor(name).catch(() => null)
  const psPrice = psGame ? {
    store: 'PlayStation Store', free: psGame.now === 'Free', now: psGame.now, regular: psGame.was,
    discount: psGame.discount, url: psGame.url, consoles: psGame.consoles,
  } : null
  // Retro games: where to get them. Physical copies (search links) and official re-releases sold under the same
  // name on Steam, PlayStation or Xbox. Never ROM sites; no homebrew for now.
  if (platform === 'retro') {
    const { rows: [g2] } = await query('SELECT console FROM games WHERE id = $1', [game?.id || null]).catch(() => ({ rows: [] }))
    const sys = shortSystem(g2?.console)
    const q = encodeURIComponent(`${name} ${sys}`.trim())
    const physical = [
      { store: 'eBay', kind: 'physical', url: `https://www.ebay.com/sch/i.html?_nkw=${q}` },
      { store: 'PriceCharting', kind: 'physical', url: `https://www.pricecharting.com/search-products?type=prices&q=${q}`, note: 'price guide' },
      { store: 'Amazon', kind: 'physical', url: `https://www.amazon.com/s?k=${q}` },
    ]
    const [steamRow, psRow, xbRow] = await Promise.all([
      query(`SELECT appid, name, is_free, price_final, price_initial, discount_pct, currency FROM steam_store
             WHERE lower(name) = lower($1) AND NOT adult ORDER BY popular_rank NULLS LAST LIMIT 1`, [name]).then(r => r.rows[0]).catch(() => null),
      psCatalogFor(name).catch(() => null),
      xboxFor(name).catch(() => null),
    ])
    const digital = [
      steamRow && { store: 'Steam', kind: 'digital', url: `https://store.steampowered.com/app/${steamRow.appid}`, href: `/game/steam/${steamRow.appid}`,
        price: { now: steamRow.is_free ? 'Free' : money(Number(steamRow.price_final), steamRow.currency), discount: Number(steamRow.discount_pct) || 0 } },
      psRow && { store: 'PlayStation Store', kind: 'digital', url: psRow.url, price: { now: psRow.now, discount: psRow.discount }, consoles: psRow.consoles },
      xbRow && { store: 'Xbox Store', kind: 'digital', url: xbRow.url, price: { now: xbRow.now, discount: xbRow.discount }, consoles: xbRow.consoles, gamePass: xbRow.gamePass },
    ].filter(Boolean)
    // Collections that probably include it ("Mega Man 2" → "Mega Man Legacy Collection"): same series name plus
    // collection / anthology / classics / trilogy, on any of the three stores. Labelled "may include".
    const series = seriesOf(name)
    if (series.length >= 4) {
      const COLL = '(collection|anthology|classics|trilogy|compilation|legacy|origins)'
      const [sc, pc, xc] = await Promise.all([
        query(`SELECT appid, name, is_free, price_final, discount_pct, currency FROM steam_store
               WHERE name ILIKE '%' || $1 || '%' AND name ~* $2 AND NOT adult AND lower(name) <> lower($3)
               ORDER BY popular_rank NULLS LAST LIMIT 2`, [series, COLL, name]).then(r => r.rows).catch(() => []),
        query(`SELECT DISTINCT ON (norm) * FROM ps_store_catalog WHERE name ILIKE '%' || $1 || '%' AND name ~* $2
               ORDER BY norm, store_rank NULLS LAST LIMIT 2`, [series, COLL]).then(r => r.rows).catch(() => []),
        query(`SELECT DISTINCT ON (norm) * FROM xbox_store WHERE name ILIKE '%' || $1 || '%' AND name ~* $2
               ORDER BY norm, store_rank NULLS LAST LIMIT 2`, [series, COLL]).then(r => r.rows).catch(() => []),
      ])
      const usd = c => (c == null ? null : Number(c) === 0 ? 'Free' : `$${(Number(c) / 100).toFixed(2)}`)
      for (const r of sc) digital.push({ store: 'Steam', kind: 'collection', title: r.name, url: `https://store.steampowered.com/app/${r.appid}`,
        price: { now: r.is_free ? 'Free' : money(Number(r.price_final), r.currency), discount: Number(r.discount_pct) || 0 } })
      for (const r of pc) digital.push({ store: 'PlayStation Store', kind: 'collection', title: r.name, url: psProductUrl(r.product_id),
        price: { now: usd(r.sale_cents), discount: Number(r.discount_pct) || 0 } })
      for (const r of xc) digital.push({ store: 'Xbox Store', kind: 'collection', title: r.name, url: xboxProductUrl(r.product_id),
        price: { now: usd(Number(r.discount_pct) > 0 ? r.sale_cents : r.base_cents), discount: Number(r.discount_pct) || 0 }, gamePass: Boolean(r.game_pass) })
    }
    // On sale first (biggest discount first); the best one is shown near the top of the page
    digital.sort((a, b) => (b.price?.discount || 0) - (a.price?.discount || 0))
    const best = digital.find(d => d.price?.discount > 0)
    const sale = best ? { store: best.store, title: best.title || name, collection: best.kind === 'collection',
      discount: best.price.discount, now: best.price.now, url: best.url } : null
    return {
      id: game?.id || null, platform, externalId, name, console: g2?.console || null, sale,
      owned: Boolean(progress), art: artFor(platform, externalId, game?.icon_url), genres: [], popularRank: null,
      progress, achievements, guides: true,
      totalCred: achievements.reduce((t, a) => t + a.cred, 0) + (achievements.length ? 100 : 0),
      price: null, gamePass: false, addOns: [],
      stores: [{ store: 'RetroAchievements', url: raGameUrl(externalId), price: null }],
      buy: { physical, digital },
    }
  }
  const links = storeLinks(platform, externalId, name).map(s => (
    s.store === 'Steam' ? { ...s, price: steamPrice }
      : s.store === 'PlayStation Store' && psPrice ? { ...s, url: psPrice.url, price: psPrice }
        : { ...s, price: null }))
  if (psPrice && !links.some(s => s.store === 'PlayStation Store')) links.push({ store: 'PlayStation Store', url: psPrice.url, price: psPrice })
  // Xbox Store (nightly sales + weekly catalogue): its price, consoles and whether it's in Game Pass
  const xb = await xboxFor(name).catch(() => null)
  const xboxPrice = xb ? { store: 'Xbox Store', free: xb.now === 'Free', now: xb.now, regular: xb.was, discount: xb.discount, url: xb.url, consoles: xb.consoles, gamePass: xb.gamePass, saleEnds: xb.saleEnds } : null
  if (xboxPrice) {
    const i = links.findIndex(s => s.store === 'Microsoft Store')
    if (i >= 0) links.splice(i, 1, { store: 'Xbox Store', url: xboxPrice.url, price: xboxPrice })
    else links.push({ store: 'Xbox Store', url: xboxPrice.url, price: xboxPrice })
  }

  return {
    id: game?.id || null, platform, externalId, name,
    owned: Boolean(progress),
    art: artFor(platform, externalId, game?.icon_url),
    genres: store?.genres || [],
    popularRank: store?.popular_rank || null,
    progress, achievements, guides: true,
    totalCred: achievements.reduce((t, a) => t + a.cred, 0) + (achievements.length ? 100 : 0),
    price: platform === 'playstation' ? (psPrice || steamPrice || xboxPrice) : platform === 'xbox' ? (xboxPrice || steamPrice || psPrice) : (steamPrice || psPrice || xboxPrice),
    gamePass: Boolean(xb?.gamePass),
    stores: links,
    addOns: ps.addons,
  }
}
