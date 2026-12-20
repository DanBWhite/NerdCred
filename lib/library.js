import { query } from './db'
import { artFor } from './art'
import { gameHref } from './recommend'

// The signed-in member's own data, for the detail pages behind the dashboard's stat chips.

const PAGE = 100

export async function myAchievements(userId, { sort = 'recent', game = null, page = 1 } = {}) {
  const order = sort === 'rarest'
    ? 'a.global_percent ASC NULLS LAST, ua.unlocked_at DESC NULLS LAST'
    : 'ua.unlocked_at DESC NULLS LAST, a.name'
  const params = [userId, PAGE, (Math.max(1, page) - 1) * PAGE]
  let filter = ''
  if (game) { params.push(game); filter = `AND g.id = $${params.length}` }
  const { rows } = await query(
    `SELECT a.name, a.description, a.icon_url, a.global_percent, achievement_cred(a.global_percent) AS cred,
            ua.unlocked_at, g.id AS game_id, g.name AS game, g.platform, g.external_id, g.icon_url AS game_icon,
            count(*) OVER () AS total
     FROM user_achievements ua
     JOIN achievements a ON a.id = ua.achievement_id
     JOIN games g ON g.id = a.game_id
     WHERE ua.user_id = $1 ${filter}
     ORDER BY ${order}
     LIMIT $2 OFFSET $3`, params)
  return {
    total: Number(rows[0]?.total || 0),
    pageSize: PAGE,
    items: rows.map(r => ({
      name: r.name, description: r.description, icon: r.icon_url,
      percent: r.global_percent == null ? null : Number(r.global_percent),
      cred: Number(r.cred), unlockedAt: r.unlocked_at, gameId: r.game_id, game: r.game,
      gameHref: gameHref(r.platform, r.external_id),
      art: artFor(r.platform, r.external_id, r.game_icon),
    })),
  }
}

export async function myGames(userId, { show = 'all', sort = 'progress', platform = null } = {}) {
  const params = [userId]
  let where = show === 'completed' ? 'AND p.total > 0 AND p.unlocked = p.total'
    : show === 'in-progress' ? 'AND p.total > 0 AND p.unlocked > 0 AND p.unlocked < p.total'
    : show === 'platinum' ? 'AND p.platinum'
    : ''
  if (platform) { params.push(platform); where += ` AND p.platform = $${params.length}` }
  const order = {
    progress: 'CASE WHEN p.total > 0 THEN p.unlocked::float / p.total ELSE -1 END DESC, p.name',
    playtime: 'p.playtime_minutes DESC, p.name',
    recent: 'p.last_played_at DESC NULLS LAST, p.name',
    name: 'p.name',
  }[sort] || 'p.name'
  // Works out this member's numbers once (not per game, and not through the all-members views), which keeps
  // big libraries fast. Progress counts the base game only (PlayStation DLC excluded), like user_game_progress.
  const { rows } = await query(
    `WITH mine AS (
       SELECT a.game_id,
              count(*) FILTER (WHERE a.trophy_group IS NULL OR a.trophy_group = 'default') AS unlocked,
              sum(achievement_cred(a.global_percent)) AS cred,
              bool_or(a.trophy_type = 'platinum') AS platinum,
              count(*) FILTER (WHERE a.trophy_type = 'platinum') AS t_plat, count(*) FILTER (WHERE a.trophy_type = 'gold') AS t_gold,
              count(*) FILTER (WHERE a.trophy_type = 'silver') AS t_silver, count(*) FILTER (WHERE a.trophy_type = 'bronze') AS t_bronze
       FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
       WHERE ua.user_id = $1 GROUP BY a.game_id
     ), totals AS (
       SELECT a.game_id, count(*) AS total FROM achievements a
       WHERE a.game_id IN (SELECT game_id FROM user_games WHERE user_id = $1)
         AND (a.trophy_group IS NULL OR a.trophy_group = 'default')
       GROUP BY a.game_id
     ), p AS (
       SELECT g.id AS game_id, g.name, g.platform, g.external_id, g.icon_url, ug.last_played_at, ug.playtime_minutes,
              coalesce(t.total, 0) AS total, coalesce(m.unlocked, 0) AS unlocked,
              coalesce(m.cred, 0) AS cred, coalesce(m.platinum, false) AS platinum,
              coalesce(m.t_plat, 0) AS t_plat, coalesce(m.t_gold, 0) AS t_gold, coalesce(m.t_silver, 0) AS t_silver, coalesce(m.t_bronze, 0) AS t_bronze
       FROM user_games ug JOIN games g ON g.id = ug.game_id
       LEFT JOIN totals t ON t.game_id = ug.game_id
       LEFT JOIN mine m ON m.game_id = ug.game_id
       WHERE ug.user_id = $1
     )
     SELECT * FROM p WHERE true ${where}
     ORDER BY ${order}`, params)
  return rows.map(r => {
    const total = Number(r.total), unlocked = Number(r.unlocked)
    const complete = total > 0 && unlocked === total
    return {
      id: r.game_id, name: r.name, platform: r.platform, total, unlocked,
      href: gameHref(r.platform, r.external_id),
      progress: total ? unlocked / total : null, complete, platinum: Boolean(r.platinum),
      // PlayStation: earned trophies by type (null elsewhere, or before the trophy types have synced)
      trophies: r.platform === 'playstation'
        ? { platinum: Number(r.t_plat), gold: Number(r.t_gold), silver: Number(r.t_silver), bronze: Number(r.t_bronze) } : null,
      cred: Number(r.cred) + (complete ? 100 : 0),
      playtimeHours: Math.round(Number(r.playtime_minutes || 0) / 6) / 10,
      lastPlayed: r.last_played_at,
      art: artFor(r.platform, r.external_id, r.icon_url),
    }
  })
}

export async function myPlatforms(userId) {
  const { rows } = await query(
    `SELECT la.platform, la.external_id, la.display_name, la.avatar_url, la.sync_status, la.sync_message,
            la.last_synced_at, la.created_at, la.verified,
            (SELECT count(*) FROM user_games ug JOIN games g ON g.id = ug.game_id
             WHERE ug.user_id = la.user_id AND g.platform = la.platform) AS games,
            (SELECT count(*) FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
             JOIN games g ON g.id = a.game_id WHERE ua.user_id = la.user_id AND g.platform = la.platform) AS achievements
     FROM linked_accounts la WHERE la.user_id = $1`, [userId])
  return rows.map(r => ({
    platform: r.platform, accountId: r.external_id, name: r.display_name, avatar: r.avatar_url,
    syncStatus: r.sync_status, syncMessage: r.sync_message, lastSynced: r.last_synced_at, linkedAt: r.created_at,
    games: Number(r.games), achievements: Number(r.achievements), verified: r.verified !== false,
  }))
}
