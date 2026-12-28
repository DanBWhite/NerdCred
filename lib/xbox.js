import crypto from 'node:crypto'
import { db, query } from './db'

// Xbox, through OpenXBL (xbl.io). Members sign in with their own Xbox account on OpenXBL's page
// ("Sign in with Xbox"), OpenXBL sends them back with a one-time code, and we swap that code for a key
// that reads only that member's Xbox data. The key is stored encrypted (AES-256-GCM, from AUTH_SECRET).
//
// Setup: an OpenXBL app (xbl.io → profile → apps), its public key saved as the plain String
// /nerdcred/openxbl-public-key, and its callback set to https://nerdcred.app/api/auth/xbox/callback.
// Limit: about 150 requests an hour shared by all members, so a sync re-reads only games with new unlocks
// and pauses (picking up later) when the hour's allowance runs low.

const APP = 'https://api.xbl.io/app'   // OpenXBL moved sign-in from xbl.io/app/* to api.xbl.io/app/* (Dec 2026)
const API = 'https://xbl.io/api/v2'
const KEEP_SPARE = 10                    // leave this many requests in each hour for linking and manual syncs
const RECHECK_DAYS = 30                  // re-read a game's achievements (for fresh rarity %) at most this often

export const xboxConfigured = () => Boolean(process.env.XBOX_PUBLIC_KEY)
export const xboxLoginUrl = () => `${APP}/auth/${encodeURIComponent(process.env.XBOX_PUBLIC_KEY || '')}`

// ---------- The member's key, encrypted at rest ----------
const encKey = () => crypto.createHash('sha256').update(`xbox-key:${process.env.AUTH_SECRET || ''}`).digest()
export function sealKey(plain) {
  const iv = crypto.randomBytes(12)
  const c = crypto.createCipheriv('aes-256-gcm', encKey(), iv)
  const body = Buffer.concat([c.update(String(plain), 'utf8'), c.final()])
  return [iv, c.getAuthTag(), body].map(b => b.toString('base64url')).join('.')
}
export function openKey(sealed) {
  const [iv, tag, body] = String(sealed || '').split('.').map(s => Buffer.from(s, 'base64url'))
  if (!iv?.length || !tag?.length || !body) return null
  try {
    const d = crypto.createDecipheriv('aes-256-gcm', encKey(), iv)
    d.setAuthTag(tag)
    return Buffer.concat([d.update(body), d.final()]).toString('utf8')
  } catch { return null }
}

// ---------- Calls ----------
const g = globalThis
g.__xbl ||= { remaining: null, resetAt: 0 }
export const xboxBudget = () => g.__xbl

function noteLimit(res) {
  const left = Number(res.headers.get('x-ratelimit-remaining'))
  if (!Number.isNaN(left) && res.headers.get('x-ratelimit-remaining') != null) {
    g.__xbl.remaining = left
    if (!g.__xbl.resetAt || g.__xbl.resetAt < Date.now()) g.__xbl.resetAt = Date.now() + 3600_000
  }
}
// Whether we can spend `n` more requests this hour without eating the spare
export function canSpend(n = 1) {
  const b = g.__xbl
  if (b.resetAt && b.resetAt < Date.now()) { b.remaining = null; b.resetAt = 0 }
  return b.remaining == null || b.remaining - n >= KEEP_SPARE
}

class XboxLimit extends Error {}

async function xblGet(path, userKey) {
  if (!canSpend()) throw new XboxLimit('Xbox hourly limit reached')
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20000)
  try {
    const res = await fetch(`${API}/${path}`, {
      headers: { 'X-Authorization': userKey, 'X-Contract': '100', Accept: 'application/json', 'Accept-Language': 'en-US' },
      signal: ctrl.signal,
    })
    noteLimit(res)
    if (res.status === 429) { g.__xbl.remaining = 0; throw new XboxLimit('Xbox hourly limit reached') }
    const json = await res.json().catch(() => null)
    if (!res.ok) throw Object.assign(new Error(`Xbox request failed (${res.status})`), { status: res.status })
    return json?.content ?? json
  } finally {
    clearTimeout(timer)
  }
}

// ---------- Linking ----------
// Swaps the one-time code from OpenXBL's sign-in page for the member's key and Xbox identity
export async function claimXbox(code) {
  const res = await fetch(`${APP}/claim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ code, app_key: process.env.XBOX_PUBLIC_KEY }),
  })
  const json = await res.json().catch(() => null)
  const key = json?.app_key || json?.appKey
  if (!res.ok || !key || !json?.xuid) throw new Error(`Xbox sign-in failed (${res.status})`)
  return { key, xuid: String(json.xuid), gamertag: json.gamertag || 'Xbox player', avatar: json.avatar || null }
}

export async function linkXboxAccount(userId, { key, xuid, gamertag, avatar }) {
  const { rows } = await query(`SELECT user_id FROM linked_accounts WHERE platform = 'xbox' AND external_id = $1`, [xuid])
  if (rows[0] && rows[0].user_id !== userId) return { error: 'taken' }
  await query(
    `INSERT INTO linked_accounts (user_id, platform, external_id, display_name, avatar_url, verified, secret_enc)
     VALUES ($1, 'xbox', $2, $3, $4, true, $5)
     ON CONFLICT (user_id, platform) DO UPDATE SET external_id = EXCLUDED.external_id, display_name = EXCLUDED.display_name,
       avatar_url = EXCLUDED.avatar_url, verified = true, secret_enc = EXCLUDED.secret_enc,
       sync_status = 'never', sync_message = NULL`,
    [userId, xuid, gamertag, avatar, sealKey(key)])
  return { ok: true }
}

// ---------- Sync ----------
async function setStatus(userId, status, message) {
  await query(
    `UPDATE linked_accounts SET sync_status = $2, sync_message = $3,
       last_synced_at = CASE WHEN $2 IN ('done','private') THEN now() ELSE last_synced_at END
     WHERE user_id = $1 AND platform = 'xbox'`, [userId, status, message])
}

const isX360 = t => (t.devices || []).length > 0 && t.devices.every(d => d === 'Xbox360')

// One game's achievement list for this member, in one shape for both Xbox One/Series and Xbox 360 titles
async function titleAchievements(t, xuid, key) {
  if (isX360(t)) {
    const c = await xblGet(`achievements/player/${xuid}/title/${t.titleId}`, key)
    return (c?.achievements || []).map(a => ({
      id: String(a.id), name: a.name || `Achievement ${a.id}`, description: a.description || a.lockedDescription || null,
      icon: null, pct: a.rarity?.currentPercentage, got: Boolean(a.unlocked), at: a.unlocked ? a.timeUnlocked : null,
    }))
  }
  const c = await xblGet(`achievements/title/${t.titleId}`, key)
  return (c?.achievements || []).map(a => ({
    id: String(a.id), name: a.name || `Achievement ${a.id}`, description: a.description || a.lockedDescription || null,
    icon: (a.mediaAssets || []).find(m => m.type === 'Icon')?.url || null,
    pct: a.rarity?.currentPercentage, got: a.progressState === 'Achieved', at: a.progression?.timeUnlocked || null,
  }))
}

export async function syncXbox(userId) {
  const pool = await db()
  const { rows: [link] } = await pool.query(
    `SELECT external_id, secret_enc FROM linked_accounts WHERE user_id = $1 AND platform = 'xbox'`, [userId])
  if (!link) throw new Error('No Xbox account linked')
  const key = openKey(link.secret_enc)
  if (!key) return setStatus(userId, 'error', 'Your Xbox sign-in has expired. Connect Xbox again to keep syncing.')
  const xuid = link.external_id

  try {
    const summary = await xblGet('achievements', key)
    const titles = (summary?.titles || []).filter(t => t.type === 'Game' && (t.achievement?.totalGamerscore > 0 || t.achievement?.currentAchievements > 0))
    if (!titles.length) {
      return setStatus(userId, 'private',
        'Xbox didn’t share any achievements. On xbox.com → Privacy & online safety, let others see your game and app history, then sync again.')
    }

    // What we already have: the game's id, when its list was last read, and how many this member has unlocked
    const { rows: have } = await pool.query(
      `SELECT g.external_id, g.id, g.achievements_synced_at,
              (SELECT count(*) FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
               WHERE ua.user_id = $1 AND a.game_id = g.id) AS mine
       FROM games g WHERE g.platform = 'xbox' AND g.external_id = ANY($2::text[])`,
      [userId, titles.map(t => String(t.titleId))])
    const known = new Map(have.map(r => [r.external_id, r]))

    let read = 0, waiting = 0, newUnlocks = 0, failed = 0
    // Games with the most recent activity first, so a paused sync has done the ones that matter
    titles.sort((a, b) => String(b.titleHistory?.lastTimePlayed || '').localeCompare(String(a.titleHistory?.lastTimePlayed || '')))
    for (const t of titles) {
      const tid = String(t.titleId)
      const { rows: [game] } = await pool.query(
        `INSERT INTO games (platform, external_id, name, icon_url, console) VALUES ('xbox', $1, $2, $3, $4)
         ON CONFLICT (platform, external_id) DO UPDATE SET name = EXCLUDED.name,
           icon_url = coalesce(EXCLUDED.icon_url, games.icon_url), console = EXCLUDED.console
         RETURNING id`,
        [tid, String(t.name || tid).trim(), t.displayImage || null, (t.devices || []).join(',') || null])
      await pool.query(
        `INSERT INTO user_games (user_id, game_id, playtime_minutes, last_played_at) VALUES ($1, $2, 0, $3)
         ON CONFLICT (user_id, game_id) DO UPDATE SET last_played_at = coalesce(EXCLUDED.last_played_at, user_games.last_played_at)`,
        [userId, game.id, t.titleHistory?.lastTimePlayed || null])

      // Skip the call when nothing changed: same unlock count as last time and the list was read recently
      const k = known.get(tid)
      const unlocked = Number(t.achievement?.currentAchievements || 0)
      const fresh = k?.achievements_synced_at && Date.now() - new Date(k.achievements_synced_at) < RECHECK_DAYS * 86400_000
      if (k && fresh && Number(k.mine) === unlocked) continue
      if (!canSpend()) { waiting++; continue }

      try {
        const list = await titleAchievements(t, xuid, key)
        read++
        if (list.length) {
          await pool.query(
            `INSERT INTO achievements (game_id, api_name, name, description, icon_url, global_percent)
             SELECT $1::uuid, a.api_name, a.name, a.description, a.icon_url, a.pct
             FROM unnest($2::text[], $3::text[], $4::text[], $5::text[], $6::numeric[]) AS a(api_name, name, description, icon_url, pct)
             ON CONFLICT (game_id, api_name) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description,
               icon_url = coalesce(EXCLUDED.icon_url, achievements.icon_url),
               global_percent = coalesce(EXCLUDED.global_percent, achievements.global_percent)`,
            [game.id, list.map(a => a.id), list.map(a => a.name), list.map(a => a.description), list.map(a => a.icon),
             list.map(a => (a.pct == null || Number.isNaN(Number(a.pct)) ? null : Math.min(100, Number(a.pct))))])
          const got = list.filter(a => a.got)
          if (got.length) {
            const r = await pool.query(
              `INSERT INTO user_achievements (user_id, achievement_id, unlocked_at)
               SELECT $1::uuid, a.id, u.at FROM unnest($3::text[], $4::timestamptz[]) AS u(api_name, at)
               JOIN achievements a ON a.game_id = $2 AND a.api_name = u.api_name
               ON CONFLICT DO NOTHING`,
              [userId, game.id, got.map(a => a.id), got.map(a => a.at)])
            newUnlocks += r.rowCount
          }
        }
        await pool.query('UPDATE games SET achievements_synced_at = now() WHERE id = $1', [game.id])
      } catch (err) {
        if (err instanceof XboxLimit) { waiting++; continue }
        failed++
        console.error('[xbox] game sync failed', tid, err.message)
      }
    }

    // Header numbers for the Achievements page: gamerscore and Mythics, straight from Xbox
    const gs = titles.reduce((s, t) => s + Number(t.achievement?.currentGamerscore || 0), 0)
    await pool.query(`UPDATE linked_accounts SET stats = $2 WHERE user_id = $1 AND platform = 'xbox'`, [userId, JSON.stringify({
      gamerscore: gs, mythics: Number(summary?.achievementSummary?.mythicsUnlocked || 0),
      unlocked: Number(summary?.achievementSummary?.totalAchievementsUnlocked || 0),
    })])

    // Games left over because of the hourly limit: carry on in an hour (the nightly job catches anything missed)
    if (waiting) setTimeout(() => startXboxSync(userId).catch(() => {}), 61 * 60_000).unref?.()
    await setStatus(userId, 'done', `Synced ${titles.length} Xbox games` +
      (newUnlocks ? `, ${newUnlocks} new achievements` : '') +
      (waiting ? ` · ${waiting} more will load over the next few hours (Xbox limits how fast we can read)` : '') +
      (failed ? ` · ${failed} couldn’t be read right now and will retry` : ''))
    return { read, waiting, failed, newUnlocks }
  } catch (err) {
    console.error('[xbox] sync failed', err.message)
    if (err instanceof XboxLimit) {
      setTimeout(() => startXboxSync(userId).catch(() => {}), 61 * 60_000).unref?.()
      return setStatus(userId, 'done', 'Xbox is busy right now. Your games will start loading within the hour.')
    }
    const expired = err.status === 401 || err.status === 403
    await setStatus(userId, 'error', expired
      ? 'Your Xbox sign-in has expired. Connect Xbox again to keep syncing.'
      : 'Couldn’t reach Xbox right now. Please try again later.').catch(() => {})
  }
}

export async function startXboxSync(userId) {
  const { rowCount } = await query(
    `UPDATE linked_accounts SET sync_status = 'running', sync_message = 'Syncing your Xbox achievements…', sync_started_at = now()
     WHERE user_id = $1 AND platform = 'xbox'
       AND NOT (sync_status = 'running' AND sync_started_at > now() - interval '20 minutes')`, [userId])
  if (rowCount === 0) return false
  syncXbox(userId)
    .then(() => import('./mirror').then(m => m.refreshMirrorsOf(userId)))
    .catch(err => console.error('[xbox] background sync crashed', err))
  return true
}
