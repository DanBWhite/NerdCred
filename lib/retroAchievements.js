import { db, query } from './db'
import { newVerifyCode } from './psn'
import { normTitle } from './psDeals'

// RetroAchievements (retroachievements.org): achievements for classic games played on emulators.
// It has an official public Web API, read with NerdCred's own key (/nerdcred/retroachievements-api-key,
// a SecureString → RA_API_KEY). There's no "Sign in with RetroAchievements", so members link by username
// and prove the account is theirs with a short code in their RetroAchievements profile motto (like the
// PlayStation "About me" check). Only verified members' data is read.
//
// Catalogue: every game that has an achievement set, per system, saved nightly into ra_games, so the site
// only ever lists retro games you can actually earn achievements in.

const BASE = 'https://retroachievements.org/API'
export const RA_MEDIA = 'https://media.retroachievements.org'
const GAP_MS = 250                 // pause between calls (RetroAchievements asks for gentle use and caching)
const MAX_READS = 150              // game lists read per sync; the rest load on the next one
const RECHECK_DAYS = 30            // re-read a game's list (fresh rarity %) at most this often

export const raConfigured = () => Boolean(process.env.RA_API_KEY)
export const raGameUrl = id => `https://retroachievements.org/game/${encodeURIComponent(id)}`
export const raUserUrl = name => `https://retroachievements.org/user/${encodeURIComponent(name)}`
export const isValidRaName = s => /^[A-Za-z0-9_]{2,20}$/.test(String(s || ''))
const media = p => (!p ? null : /^https?:/.test(p) ? p : `${RA_MEDIA}${p.startsWith('/') ? '' : '/'}${p}`)
export const badgeUrl = badge => (badge ? `${RA_MEDIA}/Badge/${badge}.png` : null)
const sleep = ms => new Promise(r => setTimeout(r, ms))
// "2023-04-01 18:22:05" (UTC) → ISO
const raDate = s => (s ? new Date(String(s).replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? '' : 'Z')).toISOString() : null)

async function raGet(endpoint, params = {}) {
  const qs = new URLSearchParams({ ...params, y: process.env.RA_API_KEY || '' })
  const res = await fetch(`${BASE}/API_${endpoint}.php?${qs}`, {
    headers: { Accept: 'application/json', 'User-Agent': 'NerdCred/1.0 (+https://nerdcred.app)' },
    signal: AbortSignal.timeout(20000),
  })
  if (res.status === 404) return null
  if (!res.ok) throw Object.assign(new Error(`RetroAchievements ${res.status}`), { status: res.status })
  return res.json()
}

// ---------- Profiles and linking ----------
export async function raProfile(username) {
  const p = await raGet('GetUserProfile', { u: username }).catch(err => { if (err.status === 422 || err.status === 400) return null; throw err })
  if (!p || !p.User) return null
  return {
    user: p.User, ulid: p.ULID || String(p.ID || p.User), avatar: media(p.UserPic), motto: String(p.Motto || ''),
    points: Number(p.TotalPoints || 0), softPoints: Number(p.TotalSoftcorePoints || 0), untracked: Boolean(Number(p.Untracked)),
  }
}

export { newVerifyCode }

export async function linkRaAccount(userId, profile) {
  const { rows } = await query(`SELECT user_id FROM linked_accounts WHERE platform = 'retro' AND external_id = $1`, [profile.ulid])
  if (rows[0] && rows[0].user_id !== userId) return { error: 'That RetroAchievements account is already linked to another NerdCred member.' }
  await query(
    `INSERT INTO linked_accounts (user_id, platform, external_id, display_name, avatar_url, verified)
     VALUES ($1, 'retro', $2, $3, $4, true)
     ON CONFLICT (user_id, platform) DO UPDATE SET external_id = EXCLUDED.external_id, display_name = EXCLUDED.display_name,
       avatar_url = EXCLUDED.avatar_url, verified = true, sync_status = 'never', sync_message = NULL`,
    [userId, profile.ulid, profile.user, profile.avatar])
  return { ok: true }
}

// ---------- Sync ----------
async function setStatus(userId, status, message) {
  await query(
    `UPDATE linked_accounts SET sync_status = $2, sync_message = $3,
       last_synced_at = CASE WHEN $2 IN ('done','private') THEN now() ELSE last_synced_at END
     WHERE user_id = $1 AND platform = 'retro'`, [userId, status, message])
}

// Saves one game's achievement list. `got` = this member's hardcore unlocks { achievementId: iso date },
// `soft` = softcore-only unlocks. Only hardcore unlocks go in user_achievements (so only they earn cred);
// softcore ones go in ra_softcore_unlocks, which only the game and Achievements pages read.
async function saveAchievements(pool, gameId, g, userId = null, got = {}, soft = null) {
  const players = Number(g.NumDistinctPlayers || g.NumDistinctPlayersCasual || 0)
  const list = Object.values(g.Achievements || {}).filter(a => a && a.ID != null && Number(a.Flags ?? 3) !== 5)   // 5 = unofficial
  if (list.length) {
    await pool.query(
      `INSERT INTO achievements (game_id, api_name, name, description, icon_url, global_percent)
       SELECT $1::uuid, a.api_name, a.name, a.description, a.icon_url, a.pct
       FROM unnest($2::text[], $3::text[], $4::text[], $5::text[], $6::numeric[]) AS a(api_name, name, description, icon_url, pct)
       ON CONFLICT (game_id, api_name) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description,
         icon_url = coalesce(EXCLUDED.icon_url, achievements.icon_url),
         global_percent = coalesce(EXCLUDED.global_percent, achievements.global_percent)`,
      [gameId, list.map(a => String(a.ID)), list.map(a => String(a.Title || `Achievement ${a.ID}`)), list.map(a => a.Description || null),
       list.map(a => badgeUrl(a.BadgeName)),
       list.map(a => (players > 0 ? Math.min(100, Math.round((Number(a.NumAwarded || 0) / players) * 10000) / 100) : null))])
  }
  let added = 0
  const ids = Object.keys(got)
  if (userId && ids.length) {
    const r = await pool.query(
      `INSERT INTO user_achievements (user_id, achievement_id, unlocked_at)
       SELECT $1::uuid, a.id, u.at FROM unnest($3::text[], $4::timestamptz[]) AS u(api_name, at)
       JOIN achievements a ON a.game_id = $2 AND a.api_name = u.api_name
       ON CONFLICT DO NOTHING`, [userId, gameId, ids, ids.map(k => got[k])])
    added = r.rowCount
  }
  if (userId && soft) {
    // RetroAchievements is the source of truth: drop anything it no longer lists as hardcore, replace the softcore set
    await pool.query(
      `DELETE FROM user_achievements ua USING achievements a
        WHERE a.id = ua.achievement_id AND a.game_id = $2 AND ua.user_id = $1 AND NOT (a.api_name = ANY($3::text[]))`,
      [userId, gameId, ids])
    await pool.query(
      `DELETE FROM ra_softcore_unlocks s USING achievements a WHERE a.id = s.achievement_id AND a.game_id = $2 AND s.user_id = $1`,
      [userId, gameId])
    const sids = Object.keys(soft)
    if (sids.length) {
      await pool.query(
        `INSERT INTO ra_softcore_unlocks (user_id, achievement_id, unlocked_at)
         SELECT $1::uuid, a.id, u.at FROM unnest($3::text[], $4::timestamptz[]) AS u(api_name, at)
         JOIN achievements a ON a.game_id = $2 AND a.api_name = u.api_name
         ON CONFLICT DO NOTHING`, [userId, gameId, sids, sids.map(k => soft[k])])
    }
  }
  await pool.query('UPDATE games SET achievements_synced_at = now() WHERE id = $1', [gameId])
  return { count: list.length, added }
}

async function upsertGame(pool, { id, title, icon, console }) {
  const { rows: [game] } = await pool.query(
    `INSERT INTO games (platform, external_id, name, icon_url, console) VALUES ('retro', $1, $2, $3, $4)
     ON CONFLICT (platform, external_id) DO UPDATE SET name = EXCLUDED.name,
       icon_url = coalesce(EXCLUDED.icon_url, games.icon_url), console = coalesce(EXCLUDED.console, games.console)
     RETURNING id, achievements_synced_at`,
    [String(id), String(title || id).trim(), media(icon), console || null])
  return game
}

export async function syncRetro(userId) {
  const pool = await db()
  const { rows: [link] } = await pool.query(
    `SELECT external_id, display_name, verified FROM linked_accounts WHERE user_id = $1 AND platform = 'retro'`, [userId])
  if (!link) throw new Error('No RetroAchievements account linked')
  if (!link.verified) return setStatus(userId, 'error', 'Verify your RetroAchievements account to sync it.')
  const who = link.external_id

  try {
    // Every game they've played, 500 at a time
    const played = []
    for (let o = 0; o < 5000; o += 500) {
      const page = await raGet('GetUserCompletionProgress', { u: who, c: 500, o })
      played.push(...(page?.Results || []))
      if (!page || (page.Results || []).length < 500) break
      await sleep(GAP_MS)
    }
    const games = played.filter(g => Number(g.MaxPossible || 0) > 0)
    if (!games.length) {
      return setStatus(userId, 'done', 'No RetroAchievements games yet. Play something with achievements, then sync again.')
    }

    const { rows: have } = await pool.query(
      `SELECT g.external_id, g.id, g.achievements_synced_at,
              (SELECT count(*) FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
               WHERE ua.user_id = $1 AND a.game_id = g.id) AS mine,
              (SELECT count(*) FROM ra_softcore_unlocks s JOIN achievements a ON a.id = s.achievement_id
               WHERE s.user_id = $1 AND a.game_id = g.id) AS mine_soft
       FROM games g WHERE g.platform = 'retro' AND g.external_id = ANY($2::text[])`,
      [userId, games.map(g => String(g.GameID))])
    const known = new Map(have.map(r => [r.external_id, r]))

    // Most recently played first, so a sync that stops early has done the ones that matter
    games.sort((a, b) => String(b.MostRecentAwardedDate || '').localeCompare(String(a.MostRecentAwardedDate || '')))
    let read = 0, waiting = 0, failed = 0, newUnlocks = 0
    for (const g of games) {
      const gid = String(g.GameID)
      const game = await upsertGame(pool, { id: gid, title: g.Title, icon: g.ImageIcon, console: g.ConsoleName })
      await pool.query(
        `INSERT INTO user_games (user_id, game_id, playtime_minutes, last_played_at) VALUES ($1, $2, 0, $3)
         ON CONFLICT (user_id, game_id) DO UPDATE SET last_played_at = coalesce(EXCLUDED.last_played_at, user_games.last_played_at)`,
        [userId, game.id, raDate(g.MostRecentAwardedDate)])
      const k = known.get(gid)
      // NumAwarded counts every unlock (softcore and hardcore); NumAwardedHardcore only the hardcore ones
      const hard = Number(g.NumAwardedHardcore || 0)
      const softOnly = Math.max(0, Number(g.NumAwarded || 0) - hard)
      const fresh = k?.achievements_synced_at && Date.now() - new Date(k.achievements_synced_at) < RECHECK_DAYS * 86400_000
      if (k && fresh && Number(k.mine) === hard && Number(k.mine_soft) === softOnly) continue
      if (read >= MAX_READS) { waiting++; continue }
      try {
        await sleep(GAP_MS)
        const info = await raGet('GetGameInfoAndUserProgress', { u: who, g: gid })
        read++
        if (!info) continue
        const got = {}, soft = {}
        for (const a of Object.values(info.Achievements || {})) {
          const hc = raDate(a.DateEarnedHardcore)
          const sc = raDate(a.DateEarned)
          if (hc) got[String(a.ID)] = hc
          else if (sc) soft[String(a.ID)] = sc
        }
        const r = await saveAchievements(pool, game.id, info, userId, got, soft)
        newUnlocks += r.added
      } catch (err) {
        failed++
        console.error('[retro] game sync failed', gid, err.message)
        if (err.status === 429) { waiting += 1; break }
      }
    }

    // Header numbers: points and masteries, straight from RetroAchievements
    const profile = await raProfile(who).catch(() => null)
    // "mastered" = every achievement in hardcore; "completed" = every achievement, some only in softcore
    const mastered = played.filter(g => /mastered/i.test(g.HighestAwardKind || '')).length
    const completed = played.filter(g => /completed/i.test(g.HighestAwardKind || '')).length
    await pool.query(`UPDATE linked_accounts SET stats = $2 WHERE user_id = $1 AND platform = 'retro'`, [userId, JSON.stringify({
      points: profile?.points ?? null, softPoints: profile?.softPoints ?? null, mastered, completed, games: games.length,
    })])
    await setStatus(userId, 'done', `Synced ${games.length} RetroAchievements games` +
      (newUnlocks ? `, ${newUnlocks} new achievements` : '') +
      (waiting ? ` · ${waiting} more will load on the next sync` : '') +
      (failed ? ` · ${failed} couldn’t be read right now and will retry` : ''))
    return { read, waiting, failed, newUnlocks }
  } catch (err) {
    console.error('[retro] sync failed', err.message)
    await setStatus(userId, 'error', 'Couldn’t reach RetroAchievements right now. Please try again later.').catch(() => {})
  }
}

export async function startRetroSync(userId) {
  const { rowCount } = await query(
    `UPDATE linked_accounts SET sync_status = 'running', sync_message = 'Syncing your RetroAchievements…', sync_started_at = now()
     WHERE user_id = $1 AND platform = 'retro'
       AND NOT (sync_status = 'running' AND sync_started_at > now() - interval '20 minutes')`, [userId])
  if (rowCount === 0) return false
  syncRetro(userId)
    .then(() => import('./mirror').then(m => m.refreshMirrorsOf(userId)))
    .catch(err => console.error('[retro] background sync crashed', err))
  return true
}

// ---------- Game pages for any game with a set (seen in search, Retro Corner…) ----------
// Saves the game and reads its achievement list (weekly), the way Steam games are looked up.
export async function ensureRetroGame(raId) {
  const id = String(raId)
  if (!/^\d+$/.test(id)) return null
  const pool = await db()
  let { rows: [game] } = await pool.query(`SELECT id, achievements_synced_at FROM games WHERE platform = 'retro' AND external_id = $1`, [id])
  if (game && game.achievements_synced_at && Date.now() - new Date(game.achievements_synced_at) < 7 * 86400_000) return game
  if (!raConfigured()) return game || null
  const { rows: [cat] } = await pool.query('SELECT * FROM ra_games WHERE game_id = $1', [Number(id)])
  try {
    const info = await raGet('GetGameExtended', { i: id })
    if (!info?.Title && !cat) return game || null
    game = await upsertGame(pool, { id, title: info?.Title || cat.title, icon: info?.ImageIcon || cat.icon, console: info?.ConsoleName || cat.console_name })
    if (info) await saveAchievements(pool, game.id, info)
  } catch (err) {
    console.error('[retro] game lookup failed', id, err.message)
  }
  return game || null
}

// ---------- Catalogue: every game with an achievement set ----------
// Skips subsets and test sets ("[Subset - …]", "~Test Kit~"), which aren't separate games.
const skipTitle = t => /\[subset\b/i.test(t) || /~(test kit|z)~/i.test(t)
export async function refreshRaCatalog({ delayMs = 600 } = {}) {
  const pool = await db()
  const { rows: [{ t: startedAt }] } = await pool.query(`SELECT to_char(clock_timestamp() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS t`)
  const systems = (await raGet('GetConsoleIDs', { a: 1, g: 1 })) || []
  let saved = 0, failedSystems = 0
  for (const s of systems) {
    if (!s.ID || s.IsGameSystem === false) continue
    try {
      await sleep(delayMs)
      const list = ((await raGet('GetGameList', { i: s.ID, f: 1 })) || []).filter(g => g.ID && g.Title && Number(g.NumAchievements || 0) > 0 && !skipTitle(g.Title))
      if (!list.length) continue
      await pool.query(
        `INSERT INTO ra_games (game_id, title, norm, console_id, console_name, icon, num_achievements, points, seen_at)
         SELECT x.id, x.title, x.norm, $7::int, $8, x.icon, x.n, x.p, now()
         FROM unnest($1::int[], $2::text[], $3::text[], $4::text[], $5::int[], $6::int[]) AS x(id, title, norm, icon, n, p)
         ON CONFLICT (game_id) DO UPDATE SET title = EXCLUDED.title, norm = EXCLUDED.norm, console_id = EXCLUDED.console_id,
           console_name = EXCLUDED.console_name, icon = EXCLUDED.icon, num_achievements = EXCLUDED.num_achievements,
           points = EXCLUDED.points, seen_at = now()`,
        [list.map(g => Number(g.ID)), list.map(g => g.Title.trim()), list.map(g => raNorm(g.Title)), list.map(g => media(g.ImageIcon)),
         list.map(g => Number(g.NumAchievements || 0)), list.map(g => Number(g.Points || 0)), s.ID, s.Name])
      saved += list.length
    } catch (err) {
      failedSystems++
      console.error('[retro] catalogue failed for', s.Name, err.message)
    }
  }
  // A full pass: sets that have gone are dropped
  if (systems.length && !failedSystems) await pool.query('DELETE FROM ra_games WHERE seen_at < $1::timestamptz', [startedAt])
  const { rows: [{ n }] } = await pool.query('SELECT count(*)::int AS n FROM ra_games')
  return { systems: systems.length, saved, failedSystems, total: Number(n) }
}

// "Legend of Zelda, The: A Link to the Past" → "the legend of zelda a link to the past"; drops "~Hack~" tags
export function raNorm(title) {
  let t = String(title || '').replace(/~[^~]*~/g, ' ').replace(/\s*\|.*$/, '')
  t = t.replace(/^(.*?), (The|A|An)(\b.*)$/i, '$2 $1$3')
  return normTitle(t)
}

// Games with a set whose title matches (for search and Retro Corner): Map raNorm → best match
export async function raGamesByTitle(titles) {
  const norms = [...new Set(titles.map(raNorm).filter(Boolean))]
  if (!norms.length) return new Map()
  const { rows } = await query(
    `SELECT DISTINCT ON (norm) * FROM ra_games WHERE norm = ANY($1::text[]) ORDER BY norm, num_achievements DESC`, [norms])
  return new Map(rows.map(r => [r.norm, r]))
}

export async function searchRaGames(q, limit = 5) {
  const s = String(q || '').trim()
  if (s.length < 2) return []
  const { rows } = await query(
    `SELECT * FROM ra_games WHERE title ILIKE '%' || $1 || '%' AND title NOT LIKE '~%'
     ORDER BY (lower(title) = lower($1)) DESC, num_achievements DESC LIMIT $2`, [s, limit]).catch(() => ({ rows: [] }))
  return rows
}
