import { db, query } from './db'
import { siteUrl } from './session'
import { mapLimit } from './mapLimit'

// ---------- Linking: "Sign in through Steam" (OpenID 2.0) proves the user owns the account ----------

const STEAM_OPENID = 'https://steamcommunity.com/openid/login'
export const STEAM_CALLBACK_PATH = '/api/link/steam/callback'


export function steamLoginUrl(returnPath = STEAM_CALLBACK_PATH) {
  const p = new URLSearchParams({
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'checkid_setup',
    'openid.return_to': `${siteUrl()}${returnPath}`,
    'openid.realm': siteUrl(),
    'openid.identity': 'http://specs.openid.net/auth/2.0/identifier_select',
    'openid.claimed_id': 'http://specs.openid.net/auth/2.0/identifier_select',
  })
  return `${STEAM_OPENID}?${p}`
}

// Asks Steam to confirm the response really came from it. Returns the SteamID64 or null.
export async function verifySteamResponse(searchParams, returnPath = STEAM_CALLBACK_PATH) {
  if (searchParams.get('openid.mode') !== 'id_res') return null
  const returnTo = searchParams.get('openid.return_to') || ''
  if (!returnTo.startsWith(`${siteUrl()}${returnPath}`)) return null
  const claimed = searchParams.get('openid.claimed_id') || ''
  const m = claimed.match(/^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/)
  if (!m) return null

  const body = new URLSearchParams()
  for (const [k, v] of searchParams) if (k.startsWith('openid.')) body.set(k, v)
  body.set('openid.mode', 'check_authentication')
  const res = await fetch(STEAM_OPENID, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  const text = await res.text()
  return /is_valid\s*:\s*true/.test(text) ? m[1] : null
}

// ---------- Steam Web API ----------

export function steamConfigured() {
  return Boolean(process.env.STEAM_API_KEY)
}

// Counts Steam Web API calls so background jobs can stay inside the daily key limit (100,000).
let calls = 0
export const steamCallCount = () => calls

export async function steamApi(path, params = {}, { key = true } = {}) {
  calls++
  const p = new URLSearchParams({ format: 'json', ...params })
  if (key) p.set('key', process.env.STEAM_API_KEY)
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20000)
  try {
    const res = await fetch(`https://api.steampowered.com/${path}/?${p}`, { signal: ctrl.signal })
    if (res.status === 429) throw new Error('Steam is rate-limiting requests; try again later')
    if (!res.ok) return null   // 400/403: private profile, no stats for this game, etc.
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

const iconUrl = (appid, hash) =>
  hash ? `https://media.steampowered.com/steamcommunity/public/images/apps/${appid}/${hash}.jpg` : null

async function setStatus(linkId, status, message) {
  await query(
    `UPDATE linked_accounts SET sync_status = $2, sync_message = $3,
       last_synced_at = CASE WHEN $2 IN ('done','private') THEN now() ELSE last_synced_at END
     WHERE id = $1`,
    [linkId, status, message]
  )
}

// Refreshes a game's achievement list and global rarity at most once a week.
export async function refreshGameSchema(pool, gameId, appid) {
  const { rows } = await pool.query(
    `SELECT achievements_synced_at > now() - interval '7 days' AS fresh FROM games WHERE id = $1`, [gameId])
  if (rows[0]?.fresh) return
  const [schema, global] = await Promise.all([
    steamApi('ISteamUserStats/GetSchemaForGame/v2', { appid, l: 'english' }),
    steamApi('ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2', { gameid: appid }, { key: false }),
  ])
  const list = schema?.game?.availableGameStats?.achievements || []
  const pct = new Map((global?.achievementpercentages?.achievements || []).map(a => [a.name, Number(a.percent)]))
  // One statement for the whole list (one row per api name; a repeat keeps the last, as row-by-row did)
  const achs = [...new Map(list.map(a => [a.name, a])).values()]
  if (achs.length) {
    await pool.query(
      `INSERT INTO achievements (game_id, api_name, name, description, icon_url, global_percent)
       SELECT $1::uuid, t.api_name, t.name, t.description, t.icon_url, t.pct
       FROM unnest($2::text[], $3::text[], $4::text[], $5::text[], $6::numeric[]) AS t(api_name, name, description, icon_url, pct)
       ON CONFLICT (game_id, api_name) DO UPDATE
         SET name = EXCLUDED.name, description = EXCLUDED.description,
             icon_url = EXCLUDED.icon_url, global_percent = EXCLUDED.global_percent`,
      [gameId, achs.map(a => a.name), achs.map(a => a.displayName || a.name), achs.map(a => a.description || null),
       achs.map(a => a.icon || null), achs.map(a => (pct.has(a.name) ? Math.min(100, pct.get(a.name)) : null))]
    )
  }
  await pool.query('UPDATE games SET achievements_synced_at = now() WHERE id = $1', [gameId])
}

// Pulls the user's Steam library and unlocked achievements into the database.
export async function syncSteam(userId) {
  const pool = await db()
  const { rows: links } = await pool.query(
    `SELECT id, external_id FROM linked_accounts WHERE user_id = $1 AND platform = 'steam'`, [userId])
  const link = links[0]
  if (!link) throw new Error('No Steam account linked')
  const steamid = link.external_id

  try {
    const summary = await steamApi('ISteamUser/GetPlayerSummaries/v2', { steamids: steamid })
    const player = summary?.response?.players?.[0]
    if (player) {
      await pool.query('UPDATE linked_accounts SET display_name = $2, avatar_url = $3 WHERE id = $1',
        [link.id, player.personaname, player.avatarfull || player.avatar])
    }

    // Steam level for the Achievements page header (best effort)
    const lvl = await steamApi('IPlayerService/GetSteamLevel/v1', { steamid }).catch(() => null)
    if (lvl?.response?.player_level != null) {
      await pool.query('UPDATE linked_accounts SET stats = $2 WHERE id = $1',
        [link.id, JSON.stringify({ level: Number(lvl.response.player_level) })])
    }

    const owned = await steamApi('IPlayerService/GetOwnedGames/v1', {
      steamid, include_appinfo: 1, include_played_free_games: 1,
    })
    const games = owned?.response?.games
    if (!games || games.length === 0) {
      await setStatus(link.id, 'private',
        "Steam didn't share your games. In Steam, set Profile → Privacy → Game details to Public, then sync again.")
      return
    }

    // Library: every game, then your playtime, in two statements (was two per game).
    // One row per app id; if Steam ever repeats one, the last copy wins, as it did row by row.
    const lib = [...new Map(games.map(gm => [String(gm.appid), gm])).values()]
    const { rows: saved } = await pool.query(
      `INSERT INTO games (platform, external_id, name, icon_url)
       SELECT 'steam', t.external_id, t.name, t.icon_url
       FROM unnest($1::text[], $2::text[], $3::text[]) AS t(external_id, name, icon_url)
       ON CONFLICT (platform, external_id) DO UPDATE SET name = EXCLUDED.name, icon_url = EXCLUDED.icon_url
       RETURNING id, external_id`,
      [lib.map(gm => String(gm.appid)), lib.map(gm => gm.name || `App ${gm.appid}`), lib.map(gm => iconUrl(gm.appid, gm.img_icon_url))])
    const idOf = new Map(saved.map(r => [r.external_id, r.id]))
    const gameIds = new Map(games.map(gm => [gm.appid, idOf.get(String(gm.appid))]))
    await pool.query(
      `INSERT INTO user_games (user_id, game_id, playtime_minutes, last_played_at)
       SELECT $1::uuid, t.game_id, t.minutes, CASE WHEN t.played > 0 THEN to_timestamp(t.played) END
       FROM unnest($2::uuid[], $3::integer[], $4::bigint[]) AS t(game_id, minutes, played)
       ON CONFLICT (user_id, game_id) DO UPDATE
         SET playtime_minutes = EXCLUDED.playtime_minutes, last_played_at = EXCLUDED.last_played_at`,
      [userId, lib.map(gm => idOf.get(String(gm.appid))), lib.map(gm => gm.playtime_forever || 0), lib.map(gm => gm.rtime_last_played || 0)])

    // Achievements for every game that's been played
    const played = games.filter(gm => (gm.playtime_forever || 0) > 0)
    let unlockedTotal = 0
    let withAchievements = 0
    await mapLimit(played, 4, async gm => {
      const gameId = gameIds.get(gm.appid)
      const pa = await steamApi('ISteamUserStats/GetPlayerAchievements/v1', { appid: gm.appid, steamid })
      const list = pa?.playerstats?.success ? pa.playerstats.achievements || [] : []
      if (list.length === 0) return
      withAchievements++
      await refreshGameSchema(pool, gameId, gm.appid)
      const unlocked = list.filter(a => a.achieved === 1)
      if (unlocked.length) {
        // All of this game's unlocks in one statement (was one per achievement)
        const r = await pool.query(
          `INSERT INTO user_achievements (user_id, achievement_id, unlocked_at)
           SELECT $1::uuid, a.id, CASE WHEN u.t > 0 THEN to_timestamp(u.t) END
           FROM unnest($3::text[], $4::bigint[]) AS u(api_name, t)
           JOIN achievements a ON a.game_id = $2 AND a.api_name = u.api_name
           ON CONFLICT DO NOTHING`,
          [userId, gameId, unlocked.map(a => a.apiname), unlocked.map(a => a.unlocktime || 0)])
        unlockedTotal += r.rowCount
      }
    })

    await setStatus(link.id, 'done',
      `Synced ${games.length} games (${withAchievements} with achievements)` +
      (unlockedTotal ? `, ${unlockedTotal} new unlocks` : ''))
  } catch (err) {
    console.error('[steam] sync failed', err)
    await setStatus(link.id, 'error', `Sync failed: ${err.message}`).catch(() => {})
  }
}

// Starts a sync in the background unless one is already running.
export async function startSteamSync(userId) {
  const { rowCount } = await query(
    `UPDATE linked_accounts SET sync_status = 'running', sync_message = 'Syncing your Steam library…',
       sync_started_at = now()
     WHERE user_id = $1 AND platform = 'steam'
       AND NOT (sync_status = 'running' AND sync_started_at > now() - interval '20 minutes')`,
    [userId])
  if (rowCount === 0) return false
  syncSteam(userId)
    .then(() => import('./store').then(m => m.refreshOwnedStoreInfo(userId)))   // genres + prices for recommendations
    .then(() => import('./wishlist').then(m => m.pruneOwned(userId)))            // bought it? off the wish list
    .then(() => import('./mirror').then(m => m.refreshMirrorsOf(userId)))       // test friend accounts
    .catch(err => console.error('[steam] background sync crashed', err))
  return true
}
