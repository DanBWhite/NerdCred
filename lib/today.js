import { query } from './db'
import { artFor } from './art'
import { gameHref } from './recommend'
import { money } from './store'

// "Today" on My cred: things that change every visit — your latest unlocks, what friends just earned,
// wish-list games on sale, and one game to knock out tonight (the closest to 100%).
export async function todayFor(userId, recommendations = []) {
  const [mine, friends, sales] = await Promise.all([
    query(`SELECT a.name AS achievement, a.icon_url, a.global_percent, g.name AS game, g.platform, g.external_id, ua.unlocked_at
           FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
           WHERE ua.user_id = $1 AND ua.unlocked_at IS NOT NULL ORDER BY ua.unlocked_at DESC LIMIT 5`, [userId]),
    query(`SELECT u.display_name, a.name AS achievement, a.icon_url, a.global_percent, g.name AS game, g.platform, g.external_id, ua.unlocked_at
           FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
           JOIN users u ON u.id = ua.user_id
           WHERE ua.user_id IN (SELECT friend_id FROM friendships WHERE user_id = $1) AND ua.unlocked_at > now() - interval '14 days'
           ORDER BY ua.unlocked_at DESC LIMIT 5`, [userId]),
    query(`SELECT w.external_id, w.name, s.currency, s.price_initial, s.price_final, s.discount_pct
           FROM wishlist w JOIN steam_store s ON w.platform = 'steam' AND s.appid = w.external_id
           WHERE w.user_id = $1 AND s.discount_pct > 0 AND s.price_final IS NOT NULL AND NOT s.adult
           ORDER BY s.discount_pct DESC LIMIT 4`, [userId]),
  ])
  const unlock = r => ({
    who: r.display_name || null, name: r.achievement, icon: r.icon_url, game: r.game,
    href: gameHref(r.platform, r.external_id), at: r.unlocked_at,
    percent: r.global_percent == null ? null : Number(r.global_percent),
  })
  const almost = recommendations.find(g => g.id === 'almost')?.items?.[0] || null
  return {
    tonight: almost,
    mine: mine.rows.map(unlock),
    friends: friends.rows.map(unlock),
    sales: sales.rows.map(r => ({
      name: r.name, href: gameHref('steam', r.external_id), art: artFor('steam', r.external_id),
      discount: Number(r.discount_pct), price: money(Number(r.price_final), r.currency), was: money(Number(r.price_initial), r.currency),
    })),
  }
}
