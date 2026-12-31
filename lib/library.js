import { COMPLETE_BONUS } from './topTrophy'
import { seriesFor } from './recommend'
import { query } from './db'
import { artFor } from './art'
import { gameHref } from './recommend'

// The signed-in member's own data, for the detail pages behind the dashboard's stat chips.

const PAGE = 100

export async function myAchievements(userId, { sort = 'recent', game = null, page = 1, platform = null } = {}) {
  const order = sort === 'rarest'
    ? 'a.global_percent ASC NULLS LAST, ua.unlocked_at DESC NULLS LAST'
    : 'ua.unlocked_at DESC NULLS LAST, a.name'
  const params = [userId, PAGE, (Math.max(1, page) - 1) * PAGE]
  let filter = ''
  if (game) { params.push(game); filter = `AND g.id = $${params.length}` }
  if (platform) { params.push(platform); filter += ` AND g.platform = $${params.length}` }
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

export async function myGames(userId, { show = 'all', sort = 'progress', platform = null, series = null } = {}) {
  const params = [userId]
  let where = show === 'completed' ? 'AND p.total > 0 AND p.unlocked = p.total'
    : show === 'in-progress' ? 'AND p.total > 0 AND p.unlocked > 0 AND p.unlocked < p.total'
    : show === 'platinum' ? 'AND p.platinum'
    : ''
  if (platform) { params.push(platform); where += ` AND p.platform = $${params.length}` }
  const order = {
    progress: 'CASE WHEN p.total > 0 THEN p.unlocked::float / p.total ELSE -1 END DESC, p.name',
    // PlayStation shares no playtime, so ties (all zero there) fall back to how much you've unlocked, then recency
    playtime: 'p.playtime_minutes DESC, p.unlocked DESC, p.last_played_at DESC NULLS LAST, p.name',
    recent: 'p.last_played_at DESC NULLS LAST, p.name',
    unlocked_recent: 'p.last_unlock DESC NULLS LAST, p.name',
    name: 'p.name',
  }[sort] || 'p.name'
  // Works out this member's numbers once (not per game, and not through the all-members views), which keeps
  // big libraries fast. Progress counts the base game only (PlayStation DLC excluded), like user_game_progress.
  const { rows } = await query(
    `WITH mine AS (
       SELECT a.game_id,
              count(*) FILTER (WHERE a.trophy_group IS NULL OR a.trophy_group = 'default') AS unlocked,
              sum(achievement_cred(a.global_percent)) AS cred,
              bool_or(a.trophy_type = 'platinum') AS platinum, max(ua.unlocked_at) AS last_unlock,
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
              (SELECT series FROM game_meta WHERE game_id = g.id) AS meta_series,
              CASE WHEN g.platform = 'retro' THEN (SELECT count(*) FROM ra_softcore_unlocks s JOIN achievements a2 ON a2.id = s.achievement_id
                WHERE s.user_id = $1 AND a2.game_id = g.id) ELSE 0 END AS soft_only,
              coalesce(t.total, 0) AS total, coalesce(m.unlocked, 0) AS unlocked,
              coalesce(m.cred, 0) AS cred, coalesce(m.platinum, false) AS platinum, m.last_unlock,
              coalesce(m.t_plat, 0) AS t_plat, coalesce(m.t_gold, 0) AS t_gold, coalesce(m.t_silver, 0) AS t_silver, coalesce(m.t_bronze, 0) AS t_bronze
       FROM user_games ug JOIN games g ON g.id = ug.game_id
       LEFT JOIN totals t ON t.game_id = ug.game_id
       LEFT JOIN mine m ON m.game_id = ug.game_id
       WHERE ug.user_id = $1
     )
     SELECT * FROM p WHERE true ${where}
     ORDER BY ${order}`, params)
  const picked = series ? rows.filter(r => seriesFor(r) === series) : rows
  return picked.map(r => {
    const total = Number(r.total), unlocked = Number(r.unlocked)
    const complete = total > 0 && unlocked === total
    return {
      id: r.game_id, name: r.name, platform: r.platform, externalId: r.external_id, metaSeries: r.meta_series || null, total, unlocked,
      // RetroAchievements: `unlocked` is hardcore (what counts); softcore = every unlock in any mode
      softcore: r.platform === 'retro' ? unlocked + Number(r.soft_only || 0) : null,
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
             WHERE ug.user_id = $1 AND g.platform = la.platform) AS games,
            (SELECT count(*) FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
             JOIN games g ON g.id = a.game_id WHERE ua.user_id = $1 AND g.platform = la.platform) AS achievements
     FROM linked_accounts la
     -- a test friend account (mirror_of) shows the platforms of the account it copies
     WHERE la.user_id = (SELECT coalesce(mirror_of, id) FROM users WHERE id = $1)`, [userId])
  return rows.map(r => ({
    platform: r.platform, accountId: r.external_id, name: r.display_name, avatar: r.avatar_url,
    syncStatus: r.sync_status, syncMessage: r.sync_message, lastSynced: r.last_synced_at, linkedAt: r.created_at,
    games: Number(r.games), achievements: Number(r.achievements), verified: r.verified !== false,
  }))
}

// Header numbers for the Achievements page: NerdCred overall, or one platform's own numbers
export async function achievementSummary(userId, platform = null) {
  const params = [userId]
  let platformFilter = ''
  if (platform) { params.push(platform); platformFilter = `AND g.platform = $2` }
  const { rows: [r] } = await query(
    `WITH mine AS (
       SELECT a.game_id, count(*) AS n, sum(achievement_cred(a.global_percent)) AS cred,
              count(*) FILTER (WHERE a.trophy_type = 'platinum') AS plat, count(*) FILTER (WHERE a.trophy_type = 'gold') AS gold,
              count(*) FILTER (WHERE a.trophy_type = 'silver') AS silver, count(*) FILTER (WHERE a.trophy_type = 'bronze') AS bronze
       FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
       WHERE ua.user_id = $1 ${platformFilter} GROUP BY a.game_id
     ), done AS (
       SELECT count(*) AS completions FROM user_game_progress p
       JOIN games g ON g.id = p.game_id
       WHERE p.user_id = $1 AND p.total > 0 AND p.unlocked = p.total ${platformFilter}
     )
     SELECT coalesce(sum(n), 0) AS achievements, coalesce(sum(cred), 0) AS cred, count(*) AS games,
            coalesce(sum(plat), 0) AS plat, coalesce(sum(gold), 0) AS gold, coalesce(sum(silver), 0) AS silver,
            coalesce(sum(bronze), 0) AS bronze, (SELECT completions FROM done) AS completions
     FROM mine`, params)
  const completions = Number(r.completions)
  const out = {
    platform, achievements: Number(r.achievements), completions, gamesWithUnlocks: Number(r.games),
    cred: Number(r.cred) + COMPLETE_BONUS * completions,
  }
  if (platform) {
    const { rows: [l] } = await query(
      'SELECT stats FROM linked_accounts WHERE user_id = $1 AND platform = $2', [userId, platform])
    const stats = typeof l?.stats === 'string' ? JSON.parse(l.stats) : (l?.stats || null)
    out.level = stats?.level ?? null
    out.levelProgress = stats?.progress ?? null
    if (platform === 'retro') {
      const { rows: [sc] } = await query('SELECT count(*) AS n FROM ra_softcore_unlocks WHERE user_id = $1', [userId])
      out.retro = { points: stats?.points ?? null, softPoints: stats?.softPoints ?? null, mastered: stats?.mastered ?? null,
        completed: stats?.completed ?? null, softcore: Number(sc?.n || 0) }
    }
    if (platform === 'xbox') { out.gamerscore = stats?.gamerscore ?? null; out.mythics = stats?.mythics ?? null }
    if (platform === 'playstation') {
      // PlayStation's own counts when we have them (they include games NerdCred hasn't read yet), else ours
      out.trophies = stats?.earned
        ? { platinum: Number(stats.earned.platinum) || 0, gold: Number(stats.earned.gold) || 0, silver: Number(stats.earned.silver) || 0, bronze: Number(stats.earned.bronze) || 0 }
        : { platinum: Number(r.plat), gold: Number(r.gold), silver: Number(r.silver), bronze: Number(r.bronze) }
      out.totalTrophies = Object.values(out.trophies).reduce((a, b) => a + b, 0)
    }
  }
  return out
}

// One game's achievements for the Achievements page: still to get (easiest first), then unlocked (newest first)
export async function gameAchievementsFor(userId, gameId) {
  const { rows } = await query(
    `SELECT a.id, a.name, a.description, a.icon_url, a.global_percent, a.trophy_type, a.trophy_group,
            achievement_cred(a.global_percent) AS cred, ua.unlocked_at, (ua.achievement_id IS NOT NULL) AS got,
            g.platform, sc.unlocked_at AS soft_at
     FROM achievements a
     JOIN games g ON g.id = a.game_id
     LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = $1
     LEFT JOIN ra_softcore_unlocks sc ON sc.achievement_id = a.id AND sc.user_id = $1
     WHERE a.game_id = $2
     ORDER BY (ua.achievement_id IS NOT NULL), a.global_percent DESC NULLS LAST, ua.unlocked_at DESC NULLS LAST, a.name
     LIMIT 500`, [userId, gameId])
  const { rows: owned } = await query('SELECT 1 FROM user_games WHERE user_id = $1 AND game_id = $2', [userId, gameId])
  if (!owned.length) return null
  const items = rows.map(r => ({
    id: String(r.id), name: r.name, description: r.description, icon: r.icon_url,
    percent: r.global_percent == null ? null : Number(r.global_percent), type: r.trophy_type || null,
    dlc: Boolean(r.trophy_group && r.trophy_group !== 'default'), cred: Number(r.cred),
    unlocked: Boolean(r.got), unlockedAt: r.unlocked_at,
    // RetroAchievements: unlocked ones are hardcore (the only kind that counts); softcore ones are listed but don't count
    hardcore: r.platform === 'retro' && Boolean(r.got),
    softcoreAt: !r.got && r.soft_at ? r.soft_at : null,
  }))
  return {
    left: items.filter(a => !a.unlocked),
    unlocked: items.filter(a => a.unlocked).sort((a, b) => new Date(b.unlockedAt || 0) - new Date(a.unlockedAt || 0)),
  }
}
