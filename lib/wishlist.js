import { query } from './db'
import { artFor } from './art'
import { money, toArray } from './store'
import { gameHref } from './recommend'

// Wish list: games a member wants to buy. A game leaves the list as soon as it shows up in their library.

const OWNED = `EXISTS (SELECT 1 FROM user_games ug JOIN games g ON g.id = ug.game_id
                WHERE ug.user_id = w.user_id AND g.platform = w.platform AND g.external_id = w.external_id)`

export async function pruneOwned(userId) {
  const { rowCount } = await query(`DELETE FROM wishlist w WHERE w.user_id = $1 AND ${OWNED}`, [userId])
  return rowCount || 0
}

export async function isWished(userId, platform, externalId) {
  if (!userId) return false
  const { rows } = await query(`SELECT 1 FROM wishlist WHERE user_id = $1 AND platform = $2 AND external_id = $3`, [userId, platform, externalId])
  return rows.length > 0
}

export async function addToWishlist(userId, platform, externalId, name) {
  await query(
    `INSERT INTO wishlist (user_id, platform, external_id, name) VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, platform, external_id) DO NOTHING`, [userId, platform, externalId, String(name).slice(0, 200)])
}

export async function removeFromWishlist(userId, platform, externalId) {
  await query(`DELETE FROM wishlist WHERE user_id = $1 AND platform = $2 AND external_id = $3`, [userId, platform, externalId])
}

export async function myWishlist(userId) {
  await pruneOwned(userId)
  const { rows } = await query(
    `SELECT w.platform, w.external_id, w.name, w.added_at, g.icon_url,
            s.is_free, s.currency, s.price_initial, s.price_final, s.discount_pct, s.genres,
            (SELECT count(*) FROM achievements a WHERE a.game_id = g.id) AS achievements
     FROM wishlist w
     LEFT JOIN games g ON g.platform = w.platform AND g.external_id = w.external_id
     LEFT JOIN steam_store s ON w.platform = 'steam' AND s.appid = w.external_id
     WHERE w.user_id = $1
     ORDER BY coalesce(s.discount_pct, 0) DESC, w.added_at DESC`, [userId])
  return rows.map(r => {
    const pct = Number(r.discount_pct) || 0
    return {
      platform: r.platform, externalId: r.external_id, name: r.name, addedAt: r.added_at,
      href: gameHref(r.platform, r.external_id), art: artFor(r.platform, r.external_id, r.icon_url),
      genres: toArray(r.genres).slice(0, 3), achievements: Number(r.achievements) || 0,
      price: r.is_free ? { text: 'Free', discount: 0 }
        : r.price_final != null ? { text: money(Number(r.price_final), r.currency), was: pct ? money(Number(r.price_initial), r.currency) : null, discount: pct }
        : null,
    }
  })
}

export async function wishlistCount(userId) {
  const { rows } = await query(`SELECT count(*) AS n FROM wishlist w WHERE w.user_id = $1 AND NOT ${OWNED}`, [userId])
  return Number(rows[0].n)
}
