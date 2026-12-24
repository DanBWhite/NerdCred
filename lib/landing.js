import { query, dbConfigured } from './db'
import { steamApi, steamConfigured } from './steam'
import { memberCount, MEMBERS_FOR_GLOBAL_BOARD } from './friends'

// Data for the signed-out landing page. Everything is cached in memory so a busy
// landing page costs at most a few Steam calls an hour.

const cache = new Map()
async function cached(key, ttlMs, fn, { retryMs = 60_000 } = {}) {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < (hit.failed ? retryMs : ttlMs)) return hit.value
  try {
    const value = await fn()
    cache.set(key, { at: Date.now(), value })
    return value
  } catch (err) {
    console.error(`[landing] ${key} failed`, err.message)
    // keep the last good value, and wait a bit before trying again
    cache.set(key, { at: Date.now(), value: hit?.value ?? null, failed: true })
    return hit?.value ?? null
  }
}

import { steamArt } from './art'
import { popularDeals } from './deals'
import { igdbConfigured, trendingEverywhere } from './igdb'
export { steamArt }

// Shown when Steam's live chart can't be reached (or before the API key is set)
const FALLBACK_POPULAR = [
  [730, 'Counter-Strike 2'], [570, 'Dota 2'], [1086940, "Baldur's Gate 3"], [1245620, 'ELDEN RING'],
  [252490, 'Rust'], [1172470, 'Apex Legends'], [578080, 'PUBG: BATTLEGROUNDS'], [271590, 'Grand Theft Auto V'],
  [413150, 'Stardew Valley'], [105600, 'Terraria'], [2358720, 'Black Myth: Wukong'], [892970, 'Valheim'],
]

async function appName(appid) {
  const known = await query(`SELECT name FROM games WHERE platform = 'steam' AND external_id = $1`, [String(appid)])
    .then(r => r.rows[0]?.name).catch(() => null)
  if (known) return known
  return cached(`name:${appid}`, 7 * 86400_000, async () => {
    const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&filters=basic`)
    const json = res.ok ? await res.json() : null
    return json?.[appid]?.data?.name || null
  })
}

// Trending games across every platform (IGDB), cached an hour. Empty when IGDB is off or quiet: the row falls back to Steam.
export function trendingAll() {
  if (!igdbConfigured()) return Promise.resolve([])
  return cached('trendingAll', 3600_000, () => trendingEverywhere(12), { retryMs: 10 * 60_000 })
}

export function mostPlayedOnSteam() {
  return cached('mostPlayed', 3600_000, async () => {
    const charts = await steamApi('ISteamChartsService/GetMostPlayedGames/v1', {}, { key: Boolean(process.env.STEAM_API_KEY) }).catch(() => null)
    const ranks = (charts?.response?.ranks || []).slice(0, 16)
    if (ranks.length < 6) {
      return { live: false, games: FALLBACK_POPULAR.map(([appid, name], i) => ({ appid, name, rank: i + 1, ...steamArt(appid) })) }
    }
    const games = []
    for (const r of ranks) {
      const name = await appName(r.appid)
      if (!name) continue
      games.push({ appid: r.appid, name, rank: r.rank, players: r.peak_in_game || null, ...steamArt(r.appid) })
      if (games.length >= 12) break
    }
    return { live: true, games }
  })
}

// The rarest achievement in each of Steam's most-played games, from Steam's global
// (anonymous, game-wide) unlock percentages. Nothing personal, so it works with zero members.
export function rareChallenges() {
  if (!steamConfigured()) return Promise.resolve([])
  return cached('challenges', 12 * 3600_000, async () => {
    const popular = await mostPlayedOnSteam()
    const games = (popular?.games || []).slice(0, 12)
    // One game failing (no stats, a Steam hiccup) must not empty the whole row: each is tried on its own, 4 at a time
    const one = async g => {
      try {
        const [pct, schema] = await Promise.all([
          steamApi('ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2', { gameid: g.appid }, { key: false }),
          steamApi('ISteamUserStats/GetSchemaForGame/v2', { appid: g.appid, l: 'english' }),
        ])
        const list = (pct?.achievementpercentages?.achievements || [])
          .map(a => ({ name: a.name, percent: Number(a.percent) }))
          .filter(a => a.percent > 0)
        if (list.length < 3) return null
        const rarest = list.sort((a, b) => a.percent - b.percent)[0]
        const meta = (schema?.game?.availableGameStats?.achievements || []).find(a => a.name === rarest.name)
        if (!meta?.displayName) return null
        return { appid: g.appid, game: g.name, achievement: meta.displayName,
          description: meta.description || null, icon: meta.icon || null, percent: rarest.percent, ...steamArt(g.appid) }
      } catch (err) {
        console.error('[landing] challenge failed for', g.appid, err.message)
        return null
      }
    }
    const out = []
    for (let i = 0; i < games.length && out.length < 8; i += 4) {
      out.push(...(await Promise.all(games.slice(i, i + 4).map(one))).filter(Boolean))
    }
    // Nothing came back (Steam down?): keep showing the last good row and try again soon
    if (!out.length) throw new Error('no challenges')
    return out.slice(0, 8)
  }, { retryMs: 10 * 60_000 })
}

export function trendingOnNerdcred() {
  if (!dbConfigured()) return Promise.resolve([])
  return cached('trending', 15 * 60_000, async () => {
    // Most unlocks this week; if it's quiet, this month; if still quiet, members' most-hunted games overall
    for (const window of ['7 days', '30 days', null]) {
      const { rows } = await query(
        `SELECT g.external_id AS appid, g.name, count(*) AS unlocks, count(DISTINCT ua.user_id) AS hunters
         FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
         JOIN users u ON u.id = ua.user_id AND u.cognito_sub IS NOT NULL
         WHERE g.platform = 'steam' ${window ? `AND ua.unlocked_at > now() - interval '${window}'` : ''}
         GROUP BY g.external_id, g.name ORDER BY unlocks DESC LIMIT 12`)
      if (rows.length >= 3 || !window) {
        return rows.map(r => ({ appid: r.appid, name: r.name, unlocks: Number(r.unlocks), hunters: Number(r.hunters),
          period: window === '7 days' ? 'week' : window === '30 days' ? 'month' : 'all', ...steamArt(r.appid) }))
      }
    }
    return []
  })
}

// Newest games with a Metacritic score (Metacritic's own score, as shown on Steam's store pages)
export function latestScores() {
  if (!dbConfigured()) return Promise.resolve([])
  return cached('scores', 60 * 60_000, async () => {
    const { rows } = await query(
      `SELECT appid, name, metacritic, release_date, header_image FROM steam_store
       WHERE NOT adult AND metacritic IS NOT NULL AND release_date IS NOT NULL AND release_date <= current_date AND name IS NOT NULL
       ORDER BY release_date DESC, metacritic DESC LIMIT 12`)
    return rows.map(r => ({ appid: r.appid, name: r.name, score: Number(r.metacritic),
      released: new Date(r.release_date).toISOString().slice(0, 10), ...steamArt(r.appid),
      ...(r.header_image ? { header: r.header_image } : {}) }))
  }, { retryMs: 5 * 60_000 })
}

// Achievements the most hunters unlocked lately (any platform): this week, else this month, else ever
export function trendingAchievements() {
  if (!dbConfigured()) return Promise.resolve([])
  return cached('trendingAch', 15 * 60_000, async () => {
    for (const window of ['7 days', '30 days', null]) {
      const { rows } = await query(
        `SELECT a.name, a.icon_url, a.global_percent, g.name AS game, g.platform, g.external_id,
                count(DISTINCT ua.user_id) AS hunters
         FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
         JOIN users u ON u.id = ua.user_id AND u.cognito_sub IS NOT NULL
         ${window ? `WHERE ua.unlocked_at > now() - interval '${window}'` : ''}
         GROUP BY a.id, g.id ORDER BY hunters DESC, a.global_percent ASC NULLS LAST LIMIT 10`)
      if (rows.length >= 3 || !window) {
        return rows.map(r => ({ name: r.name, icon: r.icon_url, game: r.game, hunters: Number(r.hunters),
          percent: r.global_percent == null ? null : Number(r.global_percent),
          href: `/game/${r.platform}/${encodeURIComponent(r.external_id)}`,
          period: window === '7 days' ? 'week' : window === '30 days' ? 'month' : 'all' }))
      }
    }
    return []
  })
}

// Rare achievements NerdCred hunters unlocked lately, shown as challenges: no member names, so it's on from day one.
// Steam only for now. This week, else this month, else ever.
export function rarestUnlocks() {
  if (!dbConfigured()) return Promise.resolve([])
  return cached('rarest', 15 * 60_000, async () => {
    for (const window of ['7 days', '30 days', null]) {
      const { rows } = await query(
        `SELECT * FROM (
           SELECT DISTINCT ON (a.id) a.name AS achievement, a.global_percent, g.name AS game, g.platform, g.icon_url,
                  g.external_id AS appid, ua.unlocked_at
           FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
           JOIN games g ON g.id = a.game_id AND g.platform = 'steam'
           WHERE a.global_percent IS NOT NULL ${window ? `AND ua.unlocked_at > now() - interval '${window}'` : ''}
           ORDER BY a.id, ua.unlocked_at DESC
         ) r ORDER BY global_percent ASC, unlocked_at DESC LIMIT 5`)
      if (rows.length >= 3 || !window) {
        return rows.map(r => ({ achievement: r.achievement, game: r.game,
          percent: Number(r.global_percent), href: `/game/${r.platform}/${encodeURIComponent(r.appid)}`,
          period: window === '7 days' ? 'week' : window === '30 days' ? 'month' : 'all',
          ...(r.platform === 'steam' ? steamArt(r.appid) : { header: r.icon_url }) }))
      }
    }
    return []
  })
}

export function topHunters() {
  if (!dbConfigured()) return Promise.resolve([])
  return cached('hunters', 15 * 60_000, async () => {
    const { rows } = await query(
      `SELECT c.display_name, c.cred, c.achievements, c.completions FROM user_cred c JOIN users u ON u.id = c.user_id
       WHERE c.cred > 0 AND u.role <> 'admin' AND u.banned_at IS NULL ORDER BY c.cred DESC LIMIT 5`)
    return rows.map((r, i) => ({ rank: i + 1, name: r.display_name, cred: Number(r.cred),
      achievements: Number(r.achievements), completions: Number(r.completions) }))
  })
}

export function siteStats() {
  if (!dbConfigured()) return Promise.resolve(null)
  return cached('stats', 15 * 60_000, async () => {
    const { rows } = await query(
      `SELECT (SELECT count(*) FROM users) AS hunters, (SELECT count(*) FROM user_achievements) AS unlocks,
              (SELECT count(*) FROM games) AS games`)
    return { hunters: Number(rows[0].hunters), unlocks: Number(rows[0].unlocks), games: Number(rows[0].games) }
  })
}

export async function landingData() {
  const members = dbConfigured() ? await memberCount().catch(() => 0) : 0
  // Members' names only appear publicly once the community is big enough for a real leaderboard
  const publicBoard = members >= MEMBERS_FOR_GLOBAL_BOARD
  const [popular, challenges, trending, rarest, hunters, stats, scores, trendingAch, everywhere, deals] = await Promise.all([
    mostPlayedOnSteam(), rareChallenges(), trendingOnNerdcred(),
    rarestUnlocks().catch(() => []), publicBoard ? topHunters() : [], siteStats(),
    latestScores().catch(() => []), trendingAchievements().catch(() => []), trendingAll().catch(() => []),
    dbConfigured() ? popularDeals(12).catch(() => []) : [],
  ])
  return {
    popular: popular || { live: false, games: FALLBACK_POPULAR.map(([appid, name], i) => ({ appid, name, rank: i + 1, ...steamArt(appid) })) },
    challenges: challenges || [], trending: trending || [], rarest: rarest || [], hunters: hunters || [],
    stats: publicBoard ? stats : null,
    scores: scores || [], trendingAch: trendingAch || [], deals: deals || [], everywhere: everywhere || [],
  }
}
