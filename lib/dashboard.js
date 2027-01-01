import { query } from './db'
import { steamConfigured } from './steam'
import { artFor } from './art'
import { psnConfigured } from './psn'
import { xboxConfigured } from './xbox'
import { raConfigured } from './retroAchievements'
import { memberCount, MEMBERS_FOR_GLOBAL_BOARD } from './friends'
import { recommendationsFor, gameHref } from './recommend'

// ---------- Levels ----------
export const LEVEL_TITLES = [
  // Every level title ends in "Nerd"
  [40, 'Mythic Nerd'], [30, 'Grand Nerd'], [25, 'Arch Nerd'], [20, 'Expert Nerd'],
  [15, 'Loremaster Nerd'], [10, 'Adept Nerd'], [5, 'Apprentice Nerd'], [1, 'Newbie Nerd'],
]
// MMO-style curve: early levels come quickly, each level needs about 22% more cred than the one before.
// Scaled to real hunters (Dec 2026): level 2 is ~14 achievements; Mythic Nerd (40) is ~9.6M cred, elite territory
// (the RetroAchievements #1 is ~4.8M, PlayStation's #1 ~31M → level 46); the cross-platform #1 (~116M) is ~level 52.
// Levels keep going past 40. Average cred per achievement is ~64, plus 300 per game at 100%.
const BASE = 4115, GROWTH = 1.22
export const levelFloor = level => Math.round(BASE * (GROWTH ** (level - 1) - 1))   // cred needed to reach a level

export function levelFor(cred) {
  const c = Math.max(0, cred)
  let level = Math.floor(Math.log(c / BASE + 1) / Math.log(GROWTH)) + 1
  // Guard against rounding at the edges
  while (levelFloor(level + 1) <= c) level++
  while (level > 1 && levelFloor(level) > c) level--
  const start = levelFloor(level)
  const next = levelFloor(level + 1)
  return {
    level,
    title: LEVEL_TITLES.find(([min]) => level >= min)[1],
    progress: (cred - start) / (next - start),
    toNext: next - cred,
  }
}

const AVATAR_COLORS = [
  ['#ff6b6b', '#ffc94d'], ['#2f6bff', '#2bd4ff'], ['#4dd0e1', '#4d7cff'],
  ['#b06bff', '#ff6bd5'], ['#3bd16f', '#2bd4ff'], ['#ffc94d', '#ff6b6b'],
]
function avatarFor(id) {
  let h = 0
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}

function ago(date) {
  if (!date) return ''
  const s = Math.max(0, (Date.now() - new Date(date).getTime()) / 1000)
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`
  if (s < 86400) return `${Math.round(s / 3600)}h ago`
  if (s < 172800) return 'Yesterday'
  return `${Math.round(s / 86400)} days ago`
}

// Apple Game Center has no web API (only inside apps on the device), so Apple isn't listed
const PLATFORM_META = {
  steam: { name: 'Steam', color: '#66c0f4', unit: 'achievements' },
  xbox: { name: 'Xbox', color: '#3bd16f', unit: 'achievements' },
  playstation: { name: 'PlayStation', color: '#4d7cff', unit: 'trophies' },
  retro: { name: 'RetroAchievements', color: '#f5b335', unit: 'achievements', note: 'Classic Nintendo, Sega & more' },
  gog: { name: 'GOG', color: '#b06bff', unit: 'achievements' },   // coming soon, so last
}

// ---------- Leaderboard ----------
// Members only. Scopes: friends (you + your friends), global, or one platform.
export async function leaderboard(scope, meId) {
  let sql, params
  if (scope === 'friends') {
    sql = `SELECT c.user_id AS id, c.display_name, c.cred, u.founding, u.title_label, u.avatar_costume, u.avatar_tint, u.avatar_icon,
                  rank() OVER (ORDER BY c.cred DESC) AS rank
           FROM user_cred c JOIN users u ON u.id = c.user_id
           WHERE c.user_id = $1 OR c.user_id IN (SELECT friend_id FROM friendships WHERE user_id = $1)`
    params = [meId]
  } else if (scope === 'global') {
    sql = `SELECT * FROM (
             SELECT c.user_id AS id, c.display_name, c.cred, u.founding, u.title_label, u.avatar_costume, u.avatar_tint, u.avatar_icon, rank() OVER (ORDER BY c.cred DESC) AS rank
             FROM user_cred c JOIN users u ON u.id = c.user_id
             WHERE c.cred > 0 AND u.cognito_sub IS NOT NULL AND u.role <> 'admin') r
           WHERE rank <= 10 OR id = $1`
    params = [meId]
  } else {
    sql = `SELECT * FROM (
             SELECT u.id, u.display_name, s.cred, u.founding, u.title_label, u.avatar_costume, u.avatar_tint, u.avatar_icon, rank() OVER (ORDER BY s.cred DESC) AS rank
             FROM (SELECT ua.user_id, sum(achievement_cred(a.global_percent)) AS cred
                   FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
                   JOIN games g ON g.id = a.game_id AND g.platform = $2
                   WHERE NOT EXISTS (SELECT 1 FROM linked_accounts la WHERE la.user_id = ua.user_id
                                     AND la.platform = g.platform AND NOT la.verified)
                   GROUP BY ua.user_id) s
             JOIN users u ON u.id = s.user_id AND u.cognito_sub IS NOT NULL AND u.role <> 'admin') r
           WHERE rank <= 10 OR id = $1`
    params = [meId, scope]
  }
  const { rows } = await query(`${sql} ORDER BY rank LIMIT 51`, params)
  return rows.map(r => {
    const lv = levelFor(Number(r.cred))
    return {
      username: r.id === meId ? 'You' : r.display_name,
      isMe: r.id === meId,
      founding: Boolean(r.founding),
      cred: Number(r.cred),
      rank: Number(r.rank),
      level: lv.level,
      title: r.title_label || lv.title,
      avatar: avatarFor(r.id),
      look: { display_name: r.display_name, avatar_costume: r.avatar_costume, avatar_tint: r.avatar_tint, avatar_icon: r.avatar_icon },
    }
  })
}

export async function scopesFor() {
  const members = await memberCount()
  const scopes = [{ id: 'friends', label: 'Friends' }]
  if (members >= MEMBERS_FOR_GLOBAL_BOARD) scopes.push({ id: 'global', label: 'Global' }, { id: 'steam', label: 'Steam' })
  return { scopes, members }
}

// ---------- Whole dashboard for a signed-in user ----------
export async function dashboardFor(user) {
  const [credRes, rankRes, platRes, linkRes, recs, trendRes, hotRes] = await Promise.all([
    query('SELECT * FROM user_cred WHERE user_id = $1', [user.id]),
    query(`SELECT rank FROM (SELECT c.user_id, rank() OVER (ORDER BY c.cred DESC) AS rank
                             FROM user_cred c JOIN users u ON u.id = c.user_id WHERE u.cognito_sub IS NOT NULL AND u.role <> 'admin') r
           WHERE user_id = $1`, [user.id]),
    query(`SELECT platform, count(*) AS games, sum(unlocked) AS unlocked,
                  sum(total) FILTER (WHERE total > 0) AS total
           FROM user_game_progress WHERE user_id = $1 GROUP BY platform`, [user.id]),
    query(`SELECT platform, display_name, sync_status, sync_message, last_synced_at
           FROM linked_accounts WHERE user_id = $1`, [user.id]),
    recommendationsFor(user.id),
    query(`SELECT ua.user_id, u.display_name, a.name AS achievement, a.global_percent, g.name AS game,
                  g.platform, g.external_id, g.icon_url, ua.unlocked_at
           FROM user_achievements ua
           JOIN achievements a ON a.id = ua.achievement_id
           JOIN games g ON g.id = a.game_id
           JOIN users u ON u.id = ua.user_id
           WHERE ua.unlocked_at > now() - interval '7 days'
             AND (ua.user_id = $1 OR ua.user_id IN (SELECT friend_id FROM friendships WHERE user_id = $1))
           ORDER BY ua.unlocked_at DESC LIMIT 4`, [user.id]),
    query(`SELECT g.name, g.platform, g.external_id, g.icon_url, count(*) AS n
           FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
           WHERE ua.unlocked_at > now() - interval '7 days'
           GROUP BY g.name, g.platform, g.external_id, g.icon_url ORDER BY n DESC LIMIT 1`),
  ])

  const c = credRes.rows[0] || { cred: 0, achievements: 0, games: 0, completions: 0 }
  const cred = Number(c.cred)
  const lv = levelFor(cred)
  const links = Object.fromEntries(linkRes.rows.map(r => [r.platform, r]))
  const plats = Object.fromEntries(platRes.rows.map(r => [r.platform, r]))

  const profile = {
    totalCred: cred,
    worldRank: cred > 0 && rankRes.rows[0] ? Number(rankRes.rows[0].rank) : null,
    rankHidden: user.role === 'admin',   // admins are kept off public rankings
    friendRank: null,
    level: lv.level,
    levelTitle: lv.title,
    levelProgress: lv.progress,
    credToNextLevel: lv.toNext,
    stats: [
      { label: 'Achievements', value: Number(c.achievements), href: '/me/achievements' },
      { label: 'Games', value: Number(c.games), href: '/me/games' },
      { label: '100% completions', value: Number(c.completions), href: '/me/achievements?view=completed' },
      { label: 'Platforms linked', value: linkRes.rows.length, href: '/me/profile#platforms' },
    ],
  }

  const platforms = Object.entries(PLATFORM_META).map(([id, meta]) => {
    const link = links[id]
    const p = plats[id]
    const total = Number(p?.total || 0)
    return {
      id, ...meta,
      linked: Boolean(link),
      available: (id === 'steam' && steamConfigured()) || (id === 'playstation' && psnConfigured()) || (id === 'xbox' && xboxConfigured()) || (id === 'retro' && raConfigured()),
      count: Number(p?.unlocked || 0),
      games: Number(p?.games || 0),
      progress: total ? Number(p.unlocked) / total : 0,
      syncStatus: link?.sync_status || null,
      syncMessage: link?.sync_message || null,
      lastSynced: link?.last_synced_at ? ago(link.last_synced_at) : null,
      accountName: link?.display_name || null,
    }
  })

  const recommendations = recs.groups

  const trending = trendRes.rows.map((r, i) => ({
    id: `u${i}`,
    icon: Number(r.global_percent) < 5 ? '⚡' : '🏆',
    who: r.user_id === user.id ? 'You' : r.display_name,
    text: `unlocked ${r.achievement} in`,
    subject: r.game,
    meta: `${ago(r.unlocked_at)}${r.global_percent != null ? ` · ${Number(r.global_percent).toFixed(1)}% of players` : ''}`,
    art: artFor(r.platform, r.external_id, r.icon_url),
    href: gameHref(r.platform, r.external_id),
  }))
  if (hotRes.rows[0]) {
    trending.push({
      id: 'hot', icon: '📈', who: null, text: 'is the most-hunted game this week',
      subject: hotRes.rows[0].name, meta: `${Number(hotRes.rows[0].n).toLocaleString()} unlocks`,
      href: gameHref(hotRes.rows[0].platform, hotRes.rows[0].external_id),
      art: artFor(hotRes.rows[0].platform, hotRes.rows[0].external_id, hotRes.rows[0].icon_url),
    })
  }

  const lastSynced = links.steam?.last_synced_at ? `Synced ${ago(links.steam.last_synced_at)}` : 'Not synced yet'

  const { scopes, members } = await scopesFor()
  const mainPlatform = platforms.filter(p => p.linked && p.count > 0).sort((a, b) => b.count - a.count)[0]?.id || null

  return {
    profile: { ...profile, founding: Boolean(user.founding) },
    platforms,
    recommendations,
    franchises: recs.franchises,
    trending,
    lastSynced,
    leaderboard: await leaderboard('friends', user.id),
    scopes,
    members,
    membersForGlobal: MEMBERS_FOR_GLOBAL_BOARD,
    inviteCode: user.invite_code,
    mainPlatform,
  }
}
