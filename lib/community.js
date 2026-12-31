import { query } from './db'
import { youtubeConfigured, takeSearch, DAILY_SEARCHES, LIVE_RESERVE } from './guides'

// Community: game videos (YouTube), a Reddit link, the general Hunting board and per-game boards.
// Safety: only members with a linked game account can post; 13+ and rules accepted first;
// new accounts are rate-limited and can't post links; a word filter; 3 reports hide a post.

export const GAME_BOARD_MIN_PLAYERS = 20
export const REPORTS_TO_HIDE = 3
const NEW_ACCOUNT_DAYS = 7
const LIMITS = { newbie: 3, regular: 20 }          // posts per hour
const VIDEO_STALE_DAYS = 30

// ---------- videos ----------
export function redditLink(name) {
  return `https://www.reddit.com/search/?q=${encodeURIComponent(name)}&type=communities`
}

async function searchVideos(name) {
  const params = new URLSearchParams({
    part: 'snippet', type: 'video', videoEmbeddable: 'true', order: 'viewCount', maxResults: '6',
    relevanceLanguage: 'en', safeSearch: 'strict', q: `${name} game`, key: process.env.YOUTUBE_API_KEY,
  })
  const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, { signal: AbortSignal.timeout(6000) })
  if (!res.ok) throw new Error(`YouTube search ${res.status}`)
  return ((await res.json()).items || []).filter(i => i.id?.videoId)
    .map(i => ({ videoId: i.id.videoId, title: i.snippet?.title, channel: i.snippet?.channelTitle }))
}

async function saveVideos(gameId, vids) {
  await query('DELETE FROM game_videos WHERE game_id = $1', [gameId])
  for (const [i, v] of vids.entries()) {
    await query('INSERT INTO game_videos (game_id, rank, video_id, title, channel) VALUES ($1, $2, $3, $4, $5)', [gameId, i + 1, v.videoId, v.title, v.channel])
  }
  await query('UPDATE games SET videos_searched_at = now() WHERE id = $1', [gameId])
}

// Saved videos for a game; searches once (live) if there are none yet and quota allows.
export async function gameVideos(gameId, name, { live = true } = {}) {
  const { rows: [g] } = await query('SELECT videos_searched_at FROM games WHERE id = $1', [gameId])
  const stale = !g?.videos_searched_at || Date.now() - new Date(g.videos_searched_at) > VIDEO_STALE_DAYS * 86400_000
  if (stale && live && youtubeConfigured() && (await takeSearch(DAILY_SEARCHES))) {
    try { await saveVideos(gameId, await searchVideos(name)) } catch (err) { console.error('[community] videos failed', err.message) }
  }
  const { rows } = await query('SELECT video_id, title, channel FROM game_videos WHERE game_id = $1 ORDER BY rank', [gameId])
  return rows.map(r => ({ videoId: r.video_id, title: r.title, channel: r.channel }))
}

// Nightly: videos for the games members play most, within what's left of the guide quota.
export async function fillGameVideos(max = 10) {
  if (!youtubeConfigured()) return 0
  const { rows } = await query(
    `SELECT g.id, g.name FROM games g JOIN user_games ug ON ug.game_id = g.id
     WHERE g.videos_searched_at IS NULL OR g.videos_searched_at < now() - interval '${VIDEO_STALE_DAYS} days'
     GROUP BY g.id, g.name ORDER BY count(*) DESC LIMIT $1`, [max])
  let n = 0
  for (const g of rows) {
    if (!(await takeSearch(DAILY_SEARCHES - LIVE_RESERVE))) break
    try { await saveVideos(g.id, await searchVideos(g.name)); n++ } catch { break }
  }
  return n
}

// ---------- who can post ----------
export async function posterStatus(user) {
  if (!user) return { can: false, reason: 'signin' }
  const { rows: [u] } = await query(
    `SELECT u.community_ok_at, u.created_at, u.is_admin,
            EXISTS (SELECT 1 FROM linked_accounts la WHERE la.user_id = u.id AND la.platform IN ('steam', 'playstation', 'xbox', 'retro') AND la.verified) AS linked
     FROM users u WHERE u.id = $1`, [user.id])
  if (!u) return { can: false, reason: 'signin' }
  if (!u.linked) return { can: false, reason: 'link' }
  if (!u.community_ok_at) return { can: false, reason: 'rules' }
  return { can: true, isNew: Date.now() - new Date(u.created_at) < NEW_ACCOUNT_DAYS * 86400_000, isAdmin: u.is_admin }
}

export async function acceptRules(userId) {
  await query('UPDATE users SET community_ok_at = now() WHERE id = $1 AND community_ok_at IS NULL', [userId])
}

// ---------- filter ----------
const BUILT_IN = ['nigger', 'nigga', 'faggot', 'fag', 'retard', 'kike', 'spic', 'chink', 'tranny', 'kys']
const normalise = s => s.toLowerCase().replace(/[@4]/g, 'a').replace(/[3]/g, 'e').replace(/[1!|]/g, 'i').replace(/[0]/g, 'o').replace(/[$5]/g, 's').replace(/[^a-z\s]/g, '')
function blockedWords() {
  return [...BUILT_IN, ...String(process.env.BLOCKED_WORDS || '').split(',').map(w => w.trim().toLowerCase()).filter(Boolean)]
}
export function checkText(text, { isNew } = {}) {
  const t = String(text || '').trim()
  if (!t) return 'Write something first.'
  const words = new Set(normalise(t).split(/\s+/))
  if (blockedWords().some(w => words.has(w))) return 'That includes language we don’t allow here.'
  if (isNew && /(https?:\/\/|www\.|\.(com|net|org|io|gg|ru|xyz)\b)/i.test(t)) return 'New accounts can’t post links for their first week.'
  return null
}

async function rateLimited(userId, isNew) {
  const { rows } = await query(`SELECT count(*) AS n FROM forum_posts WHERE user_id = $1 AND created_at > now() - interval '1 hour'`, [userId])
  return Number(rows[0].n) >= (isNew ? LIMITS.newbie : LIMITS.regular)
}

// ---------- boards ----------
export async function gameBoardStatus(gameId) {
  const { rows } = await query('SELECT count(DISTINCT user_id) AS n FROM user_games WHERE game_id = $1', [gameId])
  const players = Number(rows[0].n)
  return { players, open: players >= GAME_BOARD_MIN_PLAYERS, needed: GAME_BOARD_MIN_PLAYERS }
}

export async function listThreads(gameId = null, { includeHidden = false, limit = 50 } = {}) {
  const { rows } = await query(
    `SELECT t.id, t.title, t.created_at, t.last_post_at, t.hidden, u.display_name AS author,
            (SELECT count(*) FROM forum_posts p WHERE p.thread_id = t.id AND NOT p.hidden) AS posts
     FROM forum_threads t JOIN users u ON u.id = t.user_id
     WHERE t.game_id IS NOT DISTINCT FROM $1 AND ($2 OR NOT t.hidden)
     ORDER BY t.last_post_at DESC LIMIT $3`, [gameId, includeHidden, limit])
  return rows.map(r => ({ ...r, posts: Number(r.posts) }))
}

export async function openGameBoards(limit = 12) {
  const { rows } = await query(
    `SELECT g.id, g.platform, g.external_id, g.name, count(DISTINCT ug.user_id) AS players,
            (SELECT count(*) FROM forum_threads t WHERE t.game_id = g.id AND NOT t.hidden) AS threads
     FROM games g JOIN user_games ug ON ug.game_id = g.id
     GROUP BY g.id HAVING count(DISTINCT ug.user_id) >= $1
     ORDER BY players DESC LIMIT $2`, [GAME_BOARD_MIN_PLAYERS, limit])
  return rows.map(r => ({ ...r, players: Number(r.players), threads: Number(r.threads) }))
}

export async function getThread(id, { includeHidden = false } = {}) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const { rows: [t] } = await query(
    `SELECT t.*, g.name AS game_name, g.platform AS game_platform, g.external_id AS game_external_id
     FROM forum_threads t LEFT JOIN games g ON g.id = t.game_id WHERE t.id = $1`, [id])
  if (!t || (t.hidden && !includeHidden)) return null
  const { rows: posts } = await query(
    `SELECT p.id, p.body, p.created_at, p.hidden, p.user_id, u.display_name AS author, u.founding, u.title_label,
            u.avatar_costume, u.avatar_tint, u.avatar_icon,
            (SELECT count(*) FROM forum_reports r WHERE r.post_id = p.id) AS reports
     FROM forum_posts p JOIN users u ON u.id = p.user_id
     WHERE p.thread_id = $1 AND ($2 OR NOT p.hidden) ORDER BY p.created_at`, [id, includeHidden])
  return { ...t, posts: posts.map(p => ({ ...p, reports: Number(p.reports) })) }
}

export async function createThread(user, { gameId = null, title, body }) {
  const st = await posterStatus(user)
  if (!st.can) return { error: st.reason }
  const cleanTitle = String(title || '').trim().slice(0, 120)
  if (cleanTitle.length < 4) return { error: 'Give your thread a title (4+ characters).' }
  const bad = checkText(`${cleanTitle}\n${body}`, st)
  if (bad) return { error: bad }
  if (gameId && !st.isAdmin && !(await gameBoardStatus(gameId)).open) return { error: 'This game’s board isn’t open yet.' }
  if (await rateLimited(user.id, st.isNew)) return { error: 'You’re posting a lot. Take a breather and try again in a bit.' }
  const { rows: [t] } = await query('INSERT INTO forum_threads (game_id, user_id, title) VALUES ($1, $2, $3) RETURNING id', [gameId, user.id, cleanTitle])
  await query('INSERT INTO forum_posts (thread_id, user_id, body) VALUES ($1, $2, $3)', [t.id, user.id, String(body).trim().slice(0, 5000)])
  return { id: t.id }
}

export async function reply(user, threadId, body) {
  const st = await posterStatus(user)
  if (!st.can) return { error: st.reason }
  const t = await getThread(threadId)
  if (!t) return { error: 'Thread not found.' }
  const bad = checkText(body, st)
  if (bad) return { error: bad }
  if (await rateLimited(user.id, st.isNew)) return { error: 'You’re posting a lot. Take a breather and try again in a bit.' }
  const { rows: [p] } = await query('INSERT INTO forum_posts (thread_id, user_id, body) VALUES ($1, $2, $3) RETURNING id', [threadId, user.id, String(body).trim().slice(0, 5000)])
  await query('UPDATE forum_threads SET last_post_at = now() WHERE id = $1', [threadId])
  return { id: p.id }
}

export async function report(user, postId) {
  const st = await posterStatus(user)
  if (!st.can && st.reason !== 'rules') return { error: st.reason }
  if (!/^[0-9a-f-]{36}$/i.test(postId)) return { error: 'Not found.' }
  await query('INSERT INTO forum_reports (post_id, reporter_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [postId, user.id])
  const { rows: [r] } = await query('SELECT count(*) AS n FROM forum_reports WHERE post_id = $1', [postId])
  if (Number(r.n) >= REPORTS_TO_HIDE) {
    await query('UPDATE forum_posts SET hidden = true WHERE id = $1', [postId])
    // a thread whose first post is hidden is hidden too
    await query(`UPDATE forum_threads t SET hidden = true WHERE t.id = (SELECT thread_id FROM forum_posts WHERE id = $1)
                 AND (SELECT id FROM forum_posts WHERE thread_id = t.id ORDER BY created_at LIMIT 1) = $1`, [postId])
  }
  return { ok: true }
}

// ---------- admin ----------
export async function moderationQueue() {
  const { rows } = await query(
    `SELECT p.id, p.body, p.hidden, p.created_at, u.display_name AS author, t.id AS thread_id, t.title,
            count(r.reporter_id) AS reports
     FROM forum_posts p JOIN users u ON u.id = p.user_id JOIN forum_threads t ON t.id = p.thread_id
     LEFT JOIN forum_reports r ON r.post_id = p.id
     GROUP BY p.id, u.display_name, t.id HAVING count(r.reporter_id) > 0 OR p.hidden
     ORDER BY p.hidden DESC, count(r.reporter_id) DESC, p.created_at DESC LIMIT 100`)
  return rows.map(r => ({ ...r, reports: Number(r.reports) }))
}

export async function moderate(user, postId, action) {
  if (!user?.is_mod) return { error: 'Moderators only.' }
  if (action === 'restore') {
    await query('UPDATE forum_posts SET hidden = false WHERE id = $1', [postId])
    await query('DELETE FROM forum_reports WHERE post_id = $1', [postId])
    await query('UPDATE forum_threads SET hidden = false WHERE id = (SELECT thread_id FROM forum_posts WHERE id = $1)', [postId])
  } else if (action === 'delete') {
    const { rows: [p] } = await query('SELECT thread_id, (SELECT id FROM forum_posts WHERE thread_id = fp.thread_id ORDER BY created_at LIMIT 1) AS first FROM forum_posts fp WHERE id = $1', [postId])
    if (p?.first === postId) await query('DELETE FROM forum_threads WHERE id = $1', [p.thread_id])
    else await query('DELETE FROM forum_posts WHERE id = $1', [postId])
  } else return { error: 'Unknown action.' }
  return { ok: true }
}
