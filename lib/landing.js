import { query, dbConfigured } from './db'
import { steamApi } from './steam'

// Data for the signed-out landing page. Everything is cached in memory so a busy
// landing page costs at most a few Steam calls an hour.

const cache = new Map()
async function cached(key, ttlMs, fn) {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < ttlMs) return hit.value
  try {
    const value = await fn()
    cache.set(key, { at: Date.now(), value })
    return value
  } catch (err) {
    console.error(`[landing] ${key} failed`, err)
    return hit?.value ?? null
  }
}

// ---------- Game art (Steam CDN) ----------
export const steamArt = appid => ({
  capsule: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}/library_600x900.jpg`,
  header: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`,
  hero: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}/library_hero.jpg`,
})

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

export function trendingOnNerdcred() {
  if (!dbConfigured()) return Promise.resolve([])
  return cached('trending', 15 * 60_000, async () => {
    const { rows } = await query(
      `SELECT g.external_id AS appid, g.name, count(*) AS unlocks, count(DISTINCT ua.user_id) AS hunters
       FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id JOIN games g ON g.id = a.game_id
       WHERE ua.unlocked_at > now() - interval '7 days' AND g.platform = 'steam'
       GROUP BY g.external_id, g.name ORDER BY unlocks DESC LIMIT 12`)
    return rows.map(r => ({ appid: r.appid, name: r.name, unlocks: Number(r.unlocks), hunters: Number(r.hunters), ...steamArt(r.appid) }))
  })
}

export function rarestUnlocks() {
  if (!dbConfigured()) return Promise.resolve([])
  return cached('rarest', 15 * 60_000, async () => {
    const { rows } = await query(
      `SELECT u.display_name, a.name AS achievement, a.global_percent, g.name AS game, g.external_id AS appid, ua.unlocked_at
       FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
       JOIN games g ON g.id = a.game_id JOIN users u ON u.id = ua.user_id
       WHERE ua.unlocked_at > now() - interval '7 days' AND a.global_percent IS NOT NULL
       ORDER BY a.global_percent ASC, ua.unlocked_at DESC LIMIT 5`)
    return rows.map(r => ({ who: r.display_name, achievement: r.achievement, game: r.game,
      percent: Number(r.global_percent), ...steamArt(r.appid) }))
  })
}

export function topHunters() {
  if (!dbConfigured()) return Promise.resolve([])
  return cached('hunters', 15 * 60_000, async () => {
    const { rows } = await query(
      `SELECT display_name, cred, achievements, completions FROM user_cred WHERE cred > 0 ORDER BY cred DESC LIMIT 5`)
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
  const [popular, trending, rarest, hunters, stats] = await Promise.all([
    mostPlayedOnSteam(), trendingOnNerdcred(), rarestUnlocks(), topHunters(), siteStats(),
  ])
  return {
    popular: popular || { live: false, games: FALLBACK_POPULAR.map(([appid, name], i) => ({ appid, name, rank: i + 1, ...steamArt(appid) })) },
    trending: trending || [], rarest: rarest || [], hunters: hunters || [], stats,
  }
}
