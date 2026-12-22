import { query } from './db'
import { refreshGameSchema, steamConfigured } from './steam'

// Achievement guides from YouTube. The free YouTube Data API allows 10,000 units a day and a search
// costs 100, so ~100 searches a day. Every result is saved, so each achievement is searched once
// (re-checked after 30 days, as YouTube's API policies require for stored data).
//   live:    a member taps "Guide" on an achievement with nothing saved yet
//   nightly: members' current hunts first, then Steam's most-played games

export const DAILY_SEARCHES = 95        // keep a little headroom under the 100
export const LIVE_RESERVE = 20          // the nightly run leaves this many for the next day's taps
const STALE_DAYS = 30

export const youtubeConfigured = () => Boolean(process.env.YOUTUBE_API_KEY)

// YouTube's quota day runs on Pacific time
const quotaDay = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' })

export async function searchesUsed() {
  const { rows } = await query(`SELECT used FROM api_quota WHERE day = $1 AND api = 'youtube-search'`, [quotaDay()])
  return Number(rows[0]?.used || 0)
}
export async function takeSearch(limit) {
  const { rows } = await query(
    `INSERT INTO api_quota (day, api, used) VALUES ($1, 'youtube-search', 1)
     ON CONFLICT (day, api) DO UPDATE SET used = api_quota.used + 1 WHERE api_quota.used < $2
     RETURNING used`, [quotaDay(), limit])
  return rows.length > 0
}

async function youtubeSearch(q) {
  const params = new URLSearchParams({
    part: 'snippet', type: 'video', videoEmbeddable: 'true', maxResults: '1', relevanceLanguage: 'en',
    safeSearch: 'moderate', q, key: process.env.YOUTUBE_API_KEY,
  })
  const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, { signal: AbortSignal.timeout(6000) })
  if (res.status === 403) throw Object.assign(new Error('YouTube quota exceeded'), { quota: true })
  if (!res.ok) throw new Error(`YouTube search ${res.status}`)
  const item = (await res.json()).items?.[0]
  return item ? { videoId: item.id?.videoId, title: item.snippet?.title, channel: item.snippet?.channelTitle } : null
}

async function findAndSave(a, source) {
  const v = await youtubeSearch(`${a.game} "${a.name}" achievement guide`)
  await query(
    `INSERT INTO guide_videos (achievement_id, video_id, title, channel, source, searched_at)
     VALUES ($1, $2, $3, $4, $5, now())
     ON CONFLICT (achievement_id) DO UPDATE SET video_id = EXCLUDED.video_id, title = EXCLUDED.title,
       channel = EXCLUDED.channel, source = EXCLUDED.source, searched_at = now()`,
    [a.id, v?.videoId || null, v?.title || null, v?.channel || null, source])
  return v?.videoId ? v : null
}

// Links that never cost quota: a YouTube search and the big guide sites' search pages.
export function guideLinks(game, achievement) {
  const q = encodeURIComponent(`${game} ${achievement} achievement guide`)
  return [
    { label: 'More on YouTube', url: `https://www.youtube.com/results?search_query=${q}` },
    { label: 'Search the web', url: `https://duckduckgo.com/?q=${q}` },
  ]
}

// Live: one achievement's guide (saved, or searched now if there's quota left)
export async function guideFor(achievementId) {
  const { rows: [a] } = await query(
    `SELECT a.id, a.name, g.name AS game, gv.video_id, gv.title, gv.channel, gv.searched_at
     FROM achievements a JOIN games g ON g.id = a.game_id
     LEFT JOIN guide_videos gv ON gv.achievement_id = a.id
     WHERE a.id = $1`, [achievementId])
  if (!a) return null
  const links = guideLinks(a.game, a.name)
  const fresh = a.searched_at && Date.now() - new Date(a.searched_at) < STALE_DAYS * 86400_000
  if (fresh || (a.searched_at && !youtubeConfigured())) {
    return { video: a.video_id ? { videoId: a.video_id, title: a.title, channel: a.channel } : null, links }
  }
  if (!youtubeConfigured() || !(await takeSearch(DAILY_SEARCHES))) {
    return { video: a.video_id ? { videoId: a.video_id, title: a.title, channel: a.channel } : null, links, busy: !a.video_id }
  }
  try {
    return { video: await findAndSave(a, 'live'), links }
  } catch (err) {
    console.error('[guides] live search failed', err.message)
    return { video: null, links, busy: true }
  }
}

// Nightly: spend what's left of today's searches, members' hunts first, then most-played games.
export async function fillGuides({ popularGames = 15 } = {}) {
  if (!youtubeConfigured()) return { searched: 0, skipped: 'no YOUTUBE_API_KEY' }
  const budget = DAILY_SEARCHES - LIVE_RESERVE - (await searchesUsed())
  if (budget <= 0) return { searched: 0, skipped: 'no quota left today' }

  // 1. Members' current hunts: locked achievements in games they played in the last 30 days,
  //    the 3 easiest per game (what they're most likely to go for next)
  const hunts = await query(
    `SELECT id, name, game FROM (
       SELECT a.id, a.name, g.name AS game, a.global_percent,
              row_number() OVER (PARTITION BY ug.user_id, g.id ORDER BY a.global_percent DESC NULLS LAST) AS n,
              max(ug.last_played_at) OVER (PARTITION BY a.id) AS played
       FROM user_games ug
       JOIN users u ON u.id = ug.user_id AND u.cognito_sub IS NOT NULL
       JOIN games g ON g.id = ug.game_id
       JOIN achievements a ON a.game_id = g.id
       LEFT JOIN guide_videos gv ON gv.achievement_id = a.id
       WHERE ug.last_played_at > now() - interval '30 days'
         AND (gv.achievement_id IS NULL OR gv.searched_at < now() - interval '${STALE_DAYS} days')
         AND NOT EXISTS (SELECT 1 FROM user_achievements ua WHERE ua.user_id = ug.user_id AND ua.achievement_id = a.id)
     ) t WHERE n <= 3
     GROUP BY id, name, game, played ORDER BY played DESC LIMIT $1`, [budget])
  const queue = [...hunts.rows]

  // 2. Steam's most-played games: make sure we have their achievement lists, then rarest first
  if (queue.length < budget && steamConfigured()) {
    const pop = await query(
      `SELECT s.appid, s.name FROM steam_store s WHERE s.popular_rank IS NOT NULL AND s.name IS NOT NULL
       ORDER BY s.popular_rank LIMIT $1`, [popularGames])
    for (const p of pop.rows) {
      const { rows: [g] } = await query(
        `INSERT INTO games (platform, external_id, name) VALUES ('steam', $1, $2)
         ON CONFLICT (platform, external_id) DO UPDATE SET name = games.name RETURNING id`, [p.appid, p.name])
      await refreshGameSchema({ query }, g.id, p.appid).catch(() => {})
    }
    const popular = await query(
      `SELECT a.id, a.name, g.name AS game
       FROM steam_store s
       JOIN games g ON g.platform = 'steam' AND g.external_id = s.appid
       JOIN achievements a ON a.game_id = g.id
       LEFT JOIN guide_videos gv ON gv.achievement_id = a.id
       WHERE s.popular_rank IS NOT NULL AND gv.achievement_id IS NULL AND NOT (a.id = ANY($2::uuid[]))
       ORDER BY s.popular_rank, a.global_percent ASC NULLS LAST
       LIMIT $1`, [budget - queue.length, queue.map(q => q.id)])
    queue.push(...popular.rows)
  }

  let searched = 0, found = 0
  for (const a of queue) {
    if (!(await takeSearch(DAILY_SEARCHES - LIVE_RESERVE))) break
    try {
      if (await findAndSave(a, 'nightly')) found++
      searched++
    } catch (err) {
      console.error('[guides] nightly search failed', err.message)
      if (err.quota) break
    }
  }
  return { searched, found, queued: queue.length }
}

// A guide for the whole game (not one achievement): the top "100% guide" video, shared by everyone for 30 days,
// plus free search links. Uses one search from the daily YouTube budget the first time a game is asked for.
export function gameGuideLinks(game) {
  const q = encodeURIComponent(`${game} 100% achievement trophy guide`)
  return [
    { label: 'More on YouTube', url: `https://www.youtube.com/results?search_query=${q}` },
    { label: 'Search the web', url: `https://duckduckgo.com/?q=${q}` },
  ]
}

export async function gameGuideFor(game) {
  const name = String(game || '').trim().slice(0, 120)
  if (!name) return null
  const links = gameGuideLinks(name)
  if (!youtubeConfigured()) return { video: null, links }
  const { topicCached } = await import('./topicCache')
  try {
    const video = await topicCached(`youtube:gameGuide:${name.toLowerCase()}`, 30 * 86400_000, async () => {
      if (!(await takeSearch(DAILY_SEARCHES))) throw Object.assign(new Error('no quota'), { quota: true })
      return youtubeSearch(`${name} 100% trophy achievement guide`)
    })
    return { video: video?.videoId ? video : null, links }
  } catch (err) {
    if (!err.quota) console.error('[guides] game guide failed', err.message)
    return { video: null, links, busy: true }
  }
}
