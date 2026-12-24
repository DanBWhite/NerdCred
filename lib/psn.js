import crypto from 'node:crypto'
import { db, query } from './db'
import { mapLimit } from './mapLimit'

// PlayStation (Beta). Sony has no public trophy API, so - like PSNProfiles, Exophase and
// TrueTrophies - NerdCred signs in with its own PlayStation account (an NPSSO token saved in
// Parameter Store as /nerdcred/psn-npsso) and reads members' *public* trophies.
// Members prove a PSN account is theirs by putting a one-time code in their "About me".

const AUTH = 'https://ca.account.sony.com/api/authz/v3/oauth'
const CLIENT_ID = '09515159-7237-4370-9b40-3806e67c0891'
const CLIENT_BASIC = Buffer.from(`${CLIENT_ID}:ucPjka5tntB2KqsP`).toString('base64')
const REDIRECT = 'com.scee.psxandroid.scecompcall://redirect'
const SCOPE = 'psn:mobile.v2.core psn:clientapp'
const PROFILE_URL = 'https://us-prof.np.community.playstation.net/userProfile/v1/users'
const TROPHY_URL = 'https://m.np.playstation.com/api/trophy/v1'

export function psnConfigured() {
  return Boolean(process.env.PSN_NPSSO)
}

// ---------- Sign-in for NerdCred's own PlayStation account ----------
const g = globalThis
async function tokenRequest(body) {
  const res = await fetch(`${AUTH}/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${CLIENT_BASIC}` },
    body: new URLSearchParams({ ...body, token_format: 'jwt' }),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || !json.access_token) throw new Error(`PlayStation sign-in failed (${res.status})`)
  return {
    access: json.access_token,
    accessExpires: Date.now() + (json.expires_in || 3600) * 1000 - 60_000,
    refresh: json.refresh_token,
    refreshExpires: Date.now() + (json.refresh_token_expires_in || 0) * 1000,
  }
}

async function signInWithNpsso() {
  const p = new URLSearchParams({ access_type: 'offline', client_id: CLIENT_ID, redirect_uri: REDIRECT, response_type: 'code', scope: SCOPE })
  const res = await fetch(`${AUTH}/authorize?${p}`, { headers: { Cookie: `npsso=${process.env.PSN_NPSSO}` }, redirect: 'manual' })
  const location = res.headers.get('location') || ''
  const code = location.includes('?code=') ? new URLSearchParams(location.split('redirect/')[1] || location.split('?')[1]).get('code') : null
  if (!code) {
    throw new Error('PlayStation sign-in token has expired. Get a new NPSSO token and save it as /nerdcred/psn-npsso, then redeploy.')
  }
  return tokenRequest({ code, redirect_uri: REDIRECT, grant_type: 'authorization_code' })
}

async function accessToken() {
  const t = g.__psnTokens
  if (t && t.accessExpires > Date.now()) return t.access
  if (t?.refresh && t.refreshExpires > Date.now()) {
    try {
      g.__psnTokens = await tokenRequest({ refresh_token: t.refresh, grant_type: 'refresh_token', scope: SCOPE })
      return g.__psnTokens.access
    } catch { /* fall through to a fresh sign-in */ }
  }
  g.__psnTokens = await signInWithNpsso()
  return g.__psnTokens.access
}

// Retries PlayStation's "slow down" (429) and brief hiccups a couple of times before giving up
async function psnGet(url, opts = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await psnGetOnce(url, opts)
    } catch (err) {
      const retryable = err.status === 429 || err.status >= 500 || err.name === 'AbortError'
      if (!retryable || attempt >= 3) throw err
      await new Promise(r => setTimeout(r, (opts.retryMs ?? 4000) * attempt))
    }
  }
}

async function psnGetOnce(url, { allow404 = false } = {}) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20000)
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${await accessToken()}` }, signal: ctrl.signal })
    if (res.status === 404 && allow404) return null
    if (res.status === 429) throw Object.assign(new Error('PlayStation is rate-limiting requests; try again later'), { status: 429 })
    const json = await res.json().catch(() => null)
    if (!res.ok) {
      const msg = json?.error?.message || res.statusText
      const err = new Error(`PlayStation request failed (${res.status}): ${msg}`)
      err.status = res.status
      throw err
    }
    return json
  } finally {
    clearTimeout(timer)
  }
}

// ---------- Looking up a PSN account ----------
export async function lookupPsnProfile(onlineId) {
  const fields = 'onlineId,accountId,avatarUrls,aboutMe'
  const json = await psnGet(`${PROFILE_URL}/${encodeURIComponent(onlineId)}/profile2?fields=${fields}`, { allow404: true })
  const p = json?.profile
  if (!p?.accountId) return null
  return {
    accountId: String(p.accountId),
    onlineId: p.onlineId || onlineId,
    aboutMe: p.aboutMe || '',
    avatar: p.avatarUrls?.[p.avatarUrls.length - 1]?.avatarUrl || p.avatarUrls?.[0]?.avatarUrl || null,
  }
}

export const isValidOnlineId = id => /^[A-Za-z][A-Za-z0-9_-]{2,15}$/.test(id || '')
export const newVerifyCode = () => `NERD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`

// ---------- Linking ----------
// verified = proved with the About me code. Unverified links show trophies but don't count toward
// cred or leaderboards, and the real owner can always claim the account back by verifying.
export async function linkPsnAccount(userId, { accountId, onlineId, avatar }, verified) {
  const { rows } = await query(
    `SELECT user_id, verified FROM linked_accounts WHERE platform = 'playstation' AND external_id = $1`, [accountId])
  const holder = rows[0]
  if (holder && holder.user_id !== userId) {
    if (holder.verified || !verified) {
      return { error: holder.verified
        ? 'That PlayStation account is already linked to another NerdCred member.'
        : 'Another member has linked that PlayStation account without verifying. If it’s yours, use the About me code to claim it.' }
    }
    await removePsnLink(holder.user_id)   // owner proved it with the code: the unverified claim goes
  }
  await query(
    `INSERT INTO linked_accounts (user_id, platform, external_id, display_name, avatar_url, verified)
     VALUES ($1, 'playstation', $2, $3, $4, $5)
     ON CONFLICT (user_id, platform) DO UPDATE SET
       verified = CASE WHEN linked_accounts.external_id = EXCLUDED.external_id
                       THEN linked_accounts.verified OR EXCLUDED.verified ELSE EXCLUDED.verified END,
       external_id = EXCLUDED.external_id, display_name = EXCLUDED.display_name, avatar_url = EXCLUDED.avatar_url,
       sync_status = 'never', sync_message = NULL`,
    [userId, accountId, onlineId, avatar, verified])
  return { ok: true }
}

// Drops a member's PlayStation link and the trophies it brought in
export async function removePsnLink(userId) {
  await query(`DELETE FROM user_achievements ua USING achievements a, games g
               WHERE ua.user_id = $1 AND a.id = ua.achievement_id AND g.id = a.game_id AND g.platform = 'playstation'`, [userId])
  await query(`DELETE FROM user_games ug USING games g
               WHERE ug.user_id = $1 AND g.id = ug.game_id AND g.platform = 'playstation'`, [userId])
  await query(`DELETE FROM linked_accounts WHERE user_id = $1 AND platform = 'playstation'`, [userId])
}

// What to tell a member when the PlayStation lookup itself fails
export function psnLookupError(err) {
  return /upgrade|sign-in/i.test(err?.message || '')
    ? 'NerdCred’s PlayStation connection needs a quick fix on our side. Please try again later.'
    : 'Couldn’t reach PlayStation right now. Please try again in a few minutes.'
}

// ---------- Sync ----------
async function setStatus(userId, status, message) {
  await query(
    `UPDATE linked_accounts SET sync_status = $3, sync_message = $4,
       last_synced_at = CASE WHEN $3 IN ('done','private') THEN now() ELSE last_synced_at END
     WHERE user_id = $1 AND platform = $2`,
    [userId, 'playstation', status, message])
}

export async function syncPlayStation(userId) {
  const pool = await db()
  const { rows: links } = await pool.query(
    `SELECT external_id FROM linked_accounts WHERE user_id = $1 AND platform = 'playstation'`, [userId])
  if (!links[0]) throw new Error('No PlayStation account linked')
  const accountId = links[0].external_id

  try {
    // All trophy titles (games) on the account, 800 at a time
    const titles = []
    for (let offset = 0; offset < 5000; offset += 800) {
      const page = await psnGet(`${TROPHY_URL}/users/${accountId}/trophyTitles?limit=800&offset=${offset}`)
      titles.push(...(page?.trophyTitles || []))
      if (!page?.nextOffset && (page?.trophyTitles || []).length < 800) break
    }
    if (titles.length === 0) {
      await setStatus(userId, 'private',
        'PlayStation didn’t share any trophies. In the PlayStation App: Profile → ⚙ → Privacy settings → Gaming history → set trophies to Anyone, then sync again.')
      return
    }

    let newUnlocks = 0, failed = 0, firstError = null
    await mapLimit(titles, 3, async t => {
     try {
      const service = t.npServiceName || 'trophy'
      const name = t.trophyTitleName || t.npCommunicationId
      const { rows } = await pool.query(
        `INSERT INTO games (platform, external_id, name, icon_url, console) VALUES ('playstation', $1, $2, $3, $4)
         ON CONFLICT (platform, external_id) DO UPDATE SET name = EXCLUDED.name, icon_url = EXCLUDED.icon_url,
           console = coalesce(EXCLUDED.console, games.console)
         RETURNING id, achievements_synced_at > now() - interval '7 days' AS fresh`,
        [t.npCommunicationId, name, t.trophyTitleIconUrl || null, t.trophyTitlePlatform || null])
      const gameId = rows[0].id
      await pool.query(
        `INSERT INTO user_games (user_id, game_id, playtime_minutes, last_played_at) VALUES ($1, $2, 0, $3)
         ON CONFLICT (user_id, game_id) DO UPDATE SET last_played_at = EXCLUDED.last_played_at`,
        [userId, gameId, t.lastUpdatedDateTime || null])

      // Trophy list for the game (names, icons) - refreshed at most weekly
      if (!rows[0].fresh) {
        const defs = await psnGet(
          `${TROPHY_URL}/npCommunicationIds/${t.npCommunicationId}/trophyGroups/all/trophies?npServiceName=${service}`,
          { allow404: true })
        // The whole list in one statement (one row per trophy id; a repeat keeps the last, as row-by-row did)
        const list = [...new Map((defs?.trophies || []).map(tr => [String(tr.trophyId), tr])).values()]
        if (list.length) {
          await pool.query(
            `INSERT INTO achievements (game_id, api_name, name, description, icon_url, trophy_type, trophy_group)
             SELECT $1::uuid, t.api_name, t.name, t.description, t.icon_url, t.trophy_type, t.trophy_group
             FROM unnest($2::text[], $3::text[], $4::text[], $5::text[], $6::text[], $7::text[])
               AS t(api_name, name, description, icon_url, trophy_type, trophy_group)
             ON CONFLICT (game_id, api_name) DO UPDATE
               SET name = EXCLUDED.name, description = EXCLUDED.description, icon_url = EXCLUDED.icon_url,
                   trophy_type = coalesce(EXCLUDED.trophy_type, achievements.trophy_type),
                   trophy_group = coalesce(EXCLUDED.trophy_group, achievements.trophy_group)`,
            [gameId, list.map(tr => String(tr.trophyId)), list.map(tr => tr.trophyName || `Trophy ${tr.trophyId}`),
             list.map(tr => tr.trophyDetail || null), list.map(tr => tr.trophyIconUrl || null),
             list.map(tr => tr.trophyType || null), list.map(tr => tr.trophyGroupId || null)])
        }
        // DLC pack names (only for games that have DLC trophies)
        if ((defs?.trophies || []).some(tr => tr.trophyGroupId && tr.trophyGroupId !== 'default')) {
          const groups = await psnGet(`${TROPHY_URL}/npCommunicationIds/${t.npCommunicationId}/trophyGroups?npServiceName=${service}`,
            { allow404: true }).catch(() => null)
          const names = Object.fromEntries((groups?.trophyGroups || [])
            .filter(gr => gr.trophyGroupId !== 'default').map(gr => [gr.trophyGroupId, gr.trophyGroupName || `DLC ${gr.trophyGroupId}`]))
          await pool.query('UPDATE games SET trophy_groups = $2 WHERE id = $1', [gameId, JSON.stringify(names)])
        }
        await pool.query('UPDATE games SET achievements_synced_at = now() WHERE id = $1', [gameId])
      }

      // The member's earned trophies, plus how rare each trophy is across PlayStation
      const earned = t.earnedTrophies ? Object.values(t.earnedTrophies).reduce((a, b) => a + (b || 0), 0) : 1
      if (earned === 0) return
      const mine = await psnGet(
        `${TROPHY_URL}/users/${accountId}/npCommunicationIds/${t.npCommunicationId}/trophyGroups/all/trophies?npServiceName=${service}`,
        { allow404: true })
      // Rarity for every trophy in one statement, then every earned one in another (was one or two per trophy)
      const trophies = mine?.trophies || []
      const rated = [...new Map(trophies.map(tr => [String(tr.trophyId), tr])
        .map(([id, tr]) => [id, { id, type: tr.trophyType || null, rate: tr.trophyEarnedRate != null ? Math.min(100, Number(tr.trophyEarnedRate)) : null }])
        .filter(([, x]) => x.rate != null && !Number.isNaN(x.rate))).values()]
      if (rated.length) {
        await pool.query(
          `UPDATE achievements a SET global_percent = t.rate, trophy_type = coalesce(t.type, a.trophy_type)
           FROM unnest($2::text[], $3::numeric[], $4::text[]) AS t(api_name, rate, type)
           WHERE a.game_id = $1 AND a.api_name = t.api_name`,
          [gameId, rated.map(x => x.id), rated.map(x => x.rate), rated.map(x => x.type)])
      }
      const got = trophies.filter(tr => tr.earned)
      if (got.length) {
        const r = await pool.query(
          `INSERT INTO user_achievements (user_id, achievement_id, unlocked_at)
           SELECT $1::uuid, a.id, u.at
           FROM unnest($3::text[], $4::timestamptz[]) AS u(api_name, at)
           JOIN achievements a ON a.game_id = $2 AND a.api_name = u.api_name
           ON CONFLICT DO NOTHING`,
          [userId, gameId, got.map(tr => String(tr.trophyId)), got.map(tr => tr.earnedDateTime || null)])
        newUnlocks += r.rowCount
      }
     } catch (err) {
      // One game failing (timeout, rate limit, hidden title) shouldn't stop the other games syncing
      failed++; firstError ||= err
      console.error('[psn] game sync failed', t.npCommunicationId, err.message)
     }
    })
    if (failed === titles.length) throw firstError

    // Profile-level numbers for the Achievements page header (PlayStation's own level and trophy counts)
    const summary = await psnGet(`${TROPHY_URL}/users/${accountId}/trophySummary`)
      .catch(err => { console.error('[psn] trophy summary failed', err.status || '', err.message); return null })
    if (summary) {
      await pool.query(`UPDATE linked_accounts SET stats = $2 WHERE user_id = $1 AND platform = 'playstation'`, [userId, JSON.stringify({
        level: Number(summary.trophyLevel) || null, progress: Number(summary.progress) || 0, tier: Number(summary.tier) || null,
        earned: { platinum: 0, gold: 0, silver: 0, bronze: 0, ...(summary.earnedTrophies || {}) },
      })])
    }

    await setStatus(userId, 'done',
      `Synced ${titles.length - failed} PlayStation games` + (newUnlocks ? `, ${newUnlocks} new trophies` : '') +
      (failed ? ` · ${failed} couldn’t be read right now and will retry on the next sync` : ''))
  } catch (err) {
    console.error('[psn] sync failed', err)
    const privateish = err.status === 403 || err.status === 404
    await setStatus(userId, privateish ? 'private' : 'error', privateish
      ? 'PlayStation didn’t share your trophies. Set trophies to Anyone in your PlayStation privacy settings, then sync again.'
      : `Sync failed: ${err.message}`).catch(() => {})
  }
}

export async function startPlayStationSync(userId) {
  const { rowCount } = await query(
    `UPDATE linked_accounts SET sync_status = 'running', sync_message = 'Syncing your PlayStation trophies…', sync_started_at = now()
     WHERE user_id = $1 AND platform = 'playstation'
       AND NOT (sync_status = 'running' AND sync_started_at > now() - interval '20 minutes')`, [userId])
  if (rowCount === 0) return false
  syncPlayStation(userId)
    .then(() => import('./wishlist').then(m => m.pruneOwned(userId)))   // bought it? off the wish list
    .then(() => import('./mirror').then(m => m.refreshMirrorsOf(userId)))   // test friend accounts
    .catch(err => console.error('[psn] background sync crashed', err))
  return true
}
