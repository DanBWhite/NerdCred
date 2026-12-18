import { query } from './db'
import { steamApi, steamCallCount, steamConfigured, syncSteam } from './steam'

// Background jobs that seed and refresh the public leaderboard from public Steam data.
// Run on the production server by systemd timers (see scripts/instance-deploy.sh).
//
//   steam-discover (weekly): finds active players from the public leaderboards of
//                            Steam's most-played games, keeps public profiles only.
//   steam-refresh  (nightly): re-syncs the players whose data is oldest, within a
//                            Steam API call budget.

const DISCOVER = { games: 40, boardsPerGame: 2, entriesPerBoard: 100, maxNewPlayers: 300, callBudget: 20000 }
const REFRESH = { callBudget: 40000, maxPlayers: 2000 }

async function steamCommunityXml(path) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20000)
  try {
    const res = await fetch(`https://steamcommunity.com${path}`, { signal: ctrl.signal })
    return res.ok ? await res.text() : ''
  } catch {
    return ''
  } finally {
    clearTimeout(timer)
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

// Steam IDs of players on a game's public leaderboards (the biggest boards first).
export async function leaderboardPlayers(appid, { boards = 2, entries = 100 } = {}) {
  const list = await steamCommunityXml(`/stats/${appid}/leaderboards/?xml=1`)
  const found = [...list.matchAll(/<leaderboard>([\s\S]*?)<\/leaderboard>/g)].map(m => ({
    id: m[1].match(/<lbid>(\d+)<\/lbid>/)?.[1],
    count: Number(m[1].match(/<entries>(\d+)<\/entries>/)?.[1] || 0),
  })).filter(b => b.id).sort((a, b) => b.count - a.count).slice(0, boards)

  const ids = new Set()
  for (const b of found) {
    const xml = await steamCommunityXml(`/stats/${appid}/leaderboards/${b.id}/?xml=1&start=1&end=${entries}`)
    for (const m of xml.matchAll(/<steamid>(\d{17})<\/steamid>/g)) ids.add(m[1])
    await sleep(500)   // be gentle with steamcommunity.com
  }
  return [...ids]
}

export async function discoverSteamPlayers(opts = {}) {
  const o = { ...DISCOVER, ...opts }
  const start = steamCallCount()

  const charts = await steamApi('ISteamChartsService/GetMostPlayedGames/v1')
  const appids = (charts?.response?.ranks || []).map(r => r.appid).slice(0, o.games)

  const candidates = new Set()
  for (const appid of appids) {
    for (const id of await leaderboardPlayers(appid, { boards: o.boardsPerGame, entries: o.entriesPerBoard })) {
      candidates.add(id)
    }
  }

  // Drop players already known or who opted out
  const { rows } = await query(
    `SELECT external_id AS id FROM linked_accounts WHERE platform = 'steam' AND external_id = ANY($1)
     UNION SELECT steam_id FROM steam_optouts WHERE steam_id = ANY($1)
     UNION SELECT steam_id FROM steam_private_skips
           WHERE steam_id = ANY($1) AND checked_at > now() - interval '90 days'`,
    [[...candidates]])
  const known = new Set(rows.map(r => r.id))
  const fresh = [...candidates].filter(id => !known.has(id))

  // Public profiles only (communityvisibilitystate 3 = public)
  const added = []
  for (let i = 0; i < fresh.length && added.length < o.maxNewPlayers; i += 100) {
    const batch = fresh.slice(i, i + 100)
    const res = await steamApi('ISteamUser/GetPlayerSummaries/v2', { steamids: batch.join(',') })
    for (const p of res?.response?.players || []) {
      if (p.communityvisibilitystate !== 3 || added.length >= o.maxNewPlayers) continue
      const u = await query(
        `INSERT INTO users (display_name, source) VALUES ($1, 'steam_discovery') RETURNING id`,
        [p.personaname || 'Steam player'])
      await query(
        `INSERT INTO linked_accounts (user_id, platform, external_id, display_name, avatar_url)
         VALUES ($1, 'steam', $2, $3, $4) ON CONFLICT DO NOTHING`,
        [u.rows[0].id, p.steamid, p.personaname, p.avatarfull || p.avatar])
      added.push(u.rows[0].id)
    }
  }

  // Sync the new players straight away, within the budget
  let synced = 0
  for (const userId of added) {
    if (steamCallCount() - start > o.callBudget) break
    await syncOne(userId)
    synced++
  }
  return `Checked ${appids.length} games, ${candidates.size} leaderboard players, ` +
         `added ${added.length} public profiles, synced ${synced} (${steamCallCount() - start} Steam calls)`
}

// Syncs one player. Discovered players whose game details turn out to be private are removed.
async function syncOne(userId) {
  await query(`UPDATE linked_accounts SET sync_status = 'running', sync_started_at = now()
               WHERE user_id = $1 AND platform = 'steam'`, [userId])
  await syncSteam(userId)
  await query(
    `INSERT INTO steam_private_skips (steam_id)
     SELECT la.external_id FROM linked_accounts la JOIN users u ON u.id = la.user_id
     WHERE la.user_id = $1 AND la.platform = 'steam' AND u.cognito_sub IS NULL AND la.sync_status = 'private'
     ON CONFLICT (steam_id) DO UPDATE SET checked_at = now()`, [userId])
  await query(
    `DELETE FROM users u USING linked_accounts la
     WHERE u.id = $1 AND la.user_id = u.id AND u.cognito_sub IS NULL AND la.sync_status = 'private'`,
    [userId])
}

export async function refreshSteamPlayers(opts = {}) {
  const o = { ...REFRESH, ...opts }
  const start = steamCallCount()
  // Oldest data first; members (who signed up) before discovered players; skip anything synced today
  const { rows } = await query(
    `SELECT la.user_id FROM linked_accounts la JOIN users u ON u.id = la.user_id
     WHERE la.platform = 'steam'
       AND NOT (la.sync_status = 'running' AND la.sync_started_at > now() - interval '20 minutes')
       AND (la.last_synced_at IS NULL OR la.last_synced_at < now() - interval '20 hours')
     ORDER BY (u.cognito_sub IS NULL), la.last_synced_at NULLS FIRST
     LIMIT $1`, [o.maxPlayers])
  let done = 0
  for (const r of rows) {
    if (steamCallCount() - start > o.callBudget) break
    await syncOne(r.user_id)
    done++
  }
  return `Refreshed ${done} of ${rows.length} due players (${steamCallCount() - start} Steam calls)`
}

const JOBS = { 'steam-discover': discoverSteamPlayers, 'steam-refresh': refreshSteamPlayers }
export const jobNames = Object.keys(JOBS)

// Starts a job in the background unless it's already running. Returns false if it was.
export async function startJob(name) {
  if (!JOBS[name]) throw new Error(`Unknown job ${name}`)
  if (!steamConfigured()) throw new Error('STEAM_API_KEY is not set')
  await query(`INSERT INTO job_runs (name) VALUES ($1) ON CONFLICT DO NOTHING`, [name])
  const { rowCount } = await query(
    `UPDATE job_runs SET status = 'running', last_started_at = now()
     WHERE name = $1 AND NOT (status = 'running' AND last_started_at > now() - interval '6 hours')`, [name])
  if (rowCount === 0) return false
  JOBS[name]()
    .then(result => query(`UPDATE job_runs SET status = 'idle', last_finished_at = now(), last_result = $2 WHERE name = $1`,
      [name, result]).then(() => console.log(`[jobs] ${name}: ${result}`)))
    .catch(err => {
      console.error(`[jobs] ${name} failed`, err)
      return query(`UPDATE job_runs SET status = 'failed', last_finished_at = now(), last_result = $2 WHERE name = $1`,
        [name, String(err.message || err)])
    })
    .catch(() => {})
  return true
}
