import { query } from './db'
import { levelFor } from './dashboard'
import { toArray } from './store'
import { artFor } from './art'
import { topTrophyFor } from './topTrophy'

// The shareable cred card: your numbers, up to 3 pinned favourite achievements, and a background you pick.
// Shared at /card/<invite code>; visitors get a "join and be friends" button that goes through /invite/<code>.
export const CARD_THEMES = [
  { id: 'midnight', name: 'Midnight' }, { id: 'neon', name: 'Neon' }, { id: 'sunset', name: 'Sunset' },
  { id: 'forest', name: 'Forest' }, { id: 'gold', name: 'Gold' }, { id: 'retro', name: 'Retro grid' },
]
export const MAX_PINS = 3

export async function cardFor({ userId = null, code = null }) {
  const { rows: [u] } = await query(
    `SELECT id, display_name, founding, invite_code, title_label, avatar_costume, avatar_tint, avatar_icon, card_theme, card_pins, banned_at, profile_private
     FROM users WHERE ${userId ? 'id = $1' : 'invite_code = $1'}`, [userId ?? code])
  if (!u || u.banned_at) return null
  const [{ rows: [c] }, { rows: [pl] }, { rows: pins }, { rows: [d1] }] = await Promise.all([
    query('SELECT cred, achievements, games, completions FROM user_cred WHERE user_id = $1', [u.id]),
    query(`SELECT count(*) AS n FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
           WHERE ua.user_id = $1 AND a.trophy_type = 'platinum'`, [u.id]),
    query(`SELECT a.id, a.name, a.icon_url, a.global_percent, g.name AS game
           FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
           WHERE ua.user_id = $1 AND a.id = ANY($2::uuid[])`, [u.id, toArray(u.card_pins)]),
    // Day One Hunter: games where you unlocked something in the first 7 days after release
    query(`SELECT count(DISTINCT g.id) AS n
           FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
           JOIN steam_store s ON g.platform = 'steam' AND s.appid = g.external_id
           WHERE ua.user_id = $1 AND s.release_date IS NOT NULL
             AND ua.unlocked_at >= s.release_date AND ua.unlocked_at < s.release_date + interval '7 days'`, [u.id]),
  ])
  const cred = Number(c?.cred || 0)
  const lv = levelFor(cred)
  const order = toArray(u.card_pins).map(String)
  return {
    name: u.display_name, founding: Boolean(u.founding), code: u.invite_code, userId: u.id, private: Boolean(u.profile_private),
    user: { display_name: u.display_name, avatar_costume: u.avatar_costume, avatar_tint: u.avatar_tint, avatar_icon: u.avatar_icon },
    title: u.title_label || lv.title, level: lv.level, cred,
    achievements: Number(c?.achievements || 0), games: Number(c?.games || 0), completions: Number(c?.completions || 0),
    platinums: Number(pl?.n || 0),
    dayOne: Number(d1?.n || 0),
    theme: CARD_THEMES.some(t => t.id === u.card_theme) ? u.card_theme : 'midnight',
    pins: pins.sort((a, b) => order.indexOf(String(a.id)) - order.indexOf(String(b.id))).map(p => ({
      id: String(p.id), name: p.name, game: p.game, icon: p.icon_url,
      percent: p.global_percent == null ? null : Number(p.global_percent),
    })),
  }
}

// Games you can pick favourites from: platinums first, then 100%, then most unlocked
export async function pinGames(userId) {
  const { rows } = await query(
    `SELECT g.id, g.name, g.platform, g.external_id, g.icon_url,
            count(*) AS unlocked,
            bool_or(a.trophy_type = 'platinum') AS platinum,
            coalesce(p.total, 0) AS total, coalesce(p.unlocked, 0) AS base_unlocked
     FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
     LEFT JOIN user_game_progress p ON p.user_id = ua.user_id AND p.game_id = g.id
     WHERE ua.user_id = $1
     GROUP BY g.id, p.total, p.unlocked
     ORDER BY bool_or(a.trophy_type = 'platinum') DESC,
              (coalesce(p.total, 0) > 0 AND p.unlocked = p.total) DESC, count(*) DESC, g.name`, [userId])
  return rows.map(r => ({
    id: String(r.id), name: r.name, platform: r.platform, art: artFor(r.platform, r.external_id, r.icon_url),
    unlocked: Number(r.unlocked), platinum: Boolean(r.platinum),
    complete: Number(r.total) > 0 && Number(r.base_unlocked) === Number(r.total),
  }))
}

// Your unlocked achievements in one game, rarest first
export async function pinChoices(userId, gameId) {
  const { rows } = await query(
    `SELECT a.id, a.name, a.icon_url, a.global_percent, a.trophy_type, g.name AS game
     FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
     WHERE ua.user_id = $1 AND g.id = $2
     ORDER BY (a.trophy_type = 'platinum') DESC NULLS LAST, a.global_percent ASC NULLS LAST, a.name LIMIT 300`, [userId, gameId])
  return rows.map(r => ({ id: String(r.id), name: r.name, game: r.game, icon: r.icon_url, type: r.trophy_type || null,
    percent: r.global_percent == null ? null : Number(r.global_percent) }))
}

export async function saveCard(userId, { theme, pins, private: priv } = {}) {
  if (theme !== undefined && !CARD_THEMES.some(t => t.id === theme)) return { error: 'Unknown background' }
  let ids = null
  if (pins !== undefined) {
    if (!Array.isArray(pins) || pins.length > MAX_PINS) return { error: `Pick up to ${MAX_PINS} achievements` }
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    ids = [...new Set(pins.map(String).filter(id => UUID.test(id)))]
    if (ids.length !== pins.length) return { error: 'You can only pin achievements you have unlocked' }
    if (ids.length) {
      const { rows } = await query(
        `SELECT achievement_id FROM user_achievements WHERE user_id = $1 AND achievement_id = ANY($2::uuid[])`, [userId, ids])
      const mine = new Set(rows.map(r => String(r.achievement_id)))
      if (ids.some(id => !mine.has(id))) return { error: 'You can only pin achievements you have unlocked' }
    }
  }
  await query(
    `UPDATE users SET card_theme = coalesce($2, card_theme), card_pins = coalesce($3::uuid[], card_pins),
       profile_private = coalesce($4, profile_private) WHERE id = $1`,
    [userId, theme ?? null, ids, typeof priv === 'boolean' ? priv : null])
  return { ok: true }
}

// Where a member stands among all members by total cred (banned members and admins left out; null for an admin)
export async function rankFor(userId) {
  const { rows: [r] } = await query(
    `WITH c AS (SELECT uc.user_id, uc.cred FROM user_cred uc JOIN users u ON u.id = uc.user_id WHERE u.banned_at IS NULL AND u.role <> 'admin')
     SELECT (SELECT count(*) FROM c WHERE cred > me.cred) + 1 AS rank, (SELECT count(*) FROM c) AS members
     FROM c me WHERE me.user_id = $1`, [userId])
  return r ? { rank: Number(r.rank), members: Number(r.members) } : null
}

// Platforms where this member linked an account without verifying it: those games aren't shown publicly,
// since the account might not be theirs
export async function unverifiedPlatforms(userId) {
  const { rows } = await query('SELECT platform FROM linked_accounts WHERE user_id = $1 AND NOT verified', [userId])
  return rows.map(r => r.platform)
}

// For the share picture (app/card/[code]/opengraph-image.js): the verified platforms they've linked, and their
// top trophy: the platform with a top trophy where they've finished the most games (its name, colour and count)
const PLATFORM_NAMES = { steam: 'Steam', playstation: 'PlayStation', xbox: 'Xbox', gog: 'GOG', epic: 'Epic', retroachievements: 'RetroAchievements' }
export async function cardPreviewExtras(userId) {
  const [linked, done] = await Promise.all([
    query('SELECT platform FROM linked_accounts WHERE user_id = $1 AND verified ORDER BY platform', [userId]),
    query(`SELECT platform, count(*) AS n FROM user_game_progress
           WHERE user_id = $1 AND total > 0 AND unlocked >= total GROUP BY platform ORDER BY n DESC`, [userId]),
  ])
  const best = done.rows.find(r => topTrophyFor(r.platform))
  const t = best && topTrophyFor(best.platform)
  return {
    platforms: linked.rows.map(r => PLATFORM_NAMES[r.platform] || r.platform),
    top: t ? { name: t.name, color: t.color, count: Number(best.n) } : null,
  }
}
