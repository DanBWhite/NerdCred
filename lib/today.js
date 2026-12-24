import { query } from './db'
import { artFor } from './art'
import { gameHref } from './recommend'
import { money } from './store'

const unlock = r => ({
  who: r.display_name || null, whoCode: r.invite_code || null, name: r.achievement, icon: r.icon_url, game: r.game,
  href: gameHref(r.platform, r.external_id), at: r.unlocked_at,
  percent: r.global_percent == null ? null : Number(r.global_percent),
})

// The My cred drop-downs' previews: things that change every visit — your latest unlocks, what friends just earned,
// wish-list games on sale, and one game to knock out tonight (the closest to 100%).
export async function todayFor(userId, recommendations = []) {
  const [mine, friends, sales] = await Promise.all([
    query(`SELECT a.name AS achievement, a.icon_url, a.global_percent, g.name AS game, g.platform, g.external_id, ua.unlocked_at
           FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
           WHERE ua.user_id = $1 AND ua.unlocked_at IS NOT NULL ORDER BY ua.unlocked_at DESC LIMIT 10`, [userId]),
    query(`SELECT u.display_name, a.name AS achievement, a.icon_url, a.global_percent, g.name AS game, g.platform, g.external_id, ua.unlocked_at
           FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
           JOIN users u ON u.id = ua.user_id
           WHERE ua.user_id IN (SELECT friend_id FROM friendships WHERE user_id = $1) AND ua.unlocked_at > now() - interval '14 days'
           ORDER BY ua.unlocked_at DESC LIMIT 10`, [userId]),
    query(`SELECT w.external_id, w.name, s.currency, s.price_initial, s.price_final, s.discount_pct
           FROM wishlist w JOIN steam_store s ON w.platform = 'steam' AND s.appid = w.external_id
           WHERE w.user_id = $1 AND s.discount_pct > 0 AND s.price_final IS NOT NULL AND NOT s.adult
           ORDER BY s.discount_pct DESC LIMIT 10`, [userId]),
  ])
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

// Friends page: what your friends unlocked lately (newest first) and your friends with their cred
export async function friendsActivity(userId, { limit = 40, days = 30 } = {}) {
  const { rows } = await query(
    `SELECT u.display_name, u.invite_code, a.name AS achievement, a.icon_url, a.global_percent, g.name AS game, g.platform, g.external_id, ua.unlocked_at
     FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
     JOIN users u ON u.id = ua.user_id
     WHERE ua.user_id IN (SELECT friend_id FROM friendships WHERE user_id = $1) AND ua.unlocked_at > now() - make_interval(days => $2)
     ORDER BY ua.unlocked_at DESC LIMIT $3`, [userId, days, limit])
  return rows.map(unlock)
}

export async function friendsOf(userId) {
  const { rows } = await query(
    `SELECT u.id, u.display_name, u.invite_code, u.avatar_icon, u.avatar_costume, u.avatar_tint, coalesce(c.cred, 0) AS cred,
            coalesce(c.achievements, 0) AS achievements, coalesce(c.completions, 0) AS completions
     FROM friendships f JOIN users u ON u.id = f.friend_id LEFT JOIN user_cred c ON c.user_id = u.id
     WHERE f.user_id = $1 AND u.banned_at IS NULL ORDER BY coalesce(c.cred, 0) DESC, u.display_name`, [userId])
  return rows.map(r => ({ id: String(r.id), name: r.display_name, code: r.invite_code, cred: Number(r.cred),
    achievements: Number(r.achievements), completions: Number(r.completions),
    user: { display_name: r.display_name, avatar_icon: r.avatar_icon, avatar_costume: r.avatar_costume, avatar_tint: r.avatar_tint } }))
}
