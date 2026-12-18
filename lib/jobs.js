import { query } from './db'
import { steamCallCount, steamConfigured, syncSteam } from './steam'

// Background jobs, run on the production server by a systemd timer (see scripts/install-job-timers.sh).
//
//   steam-refresh (nightly): re-syncs members' Steam data, oldest first, within a Steam API call budget.
//
// Leaderboards are members-only: Steam's Web API terms only allow retrieving a user's data
// when that user asks for it, so we never pull profiles of people who haven't linked their account.

const REFRESH = { callBudget: 40000, maxPlayers: 2000 }

export async function refreshSteamPlayers(opts = {}) {
  const o = { ...REFRESH, ...opts }
  const start = steamCallCount()
  const { rows } = await query(
    `SELECT la.user_id FROM linked_accounts la JOIN users u ON u.id = la.user_id
     WHERE la.platform = 'steam' AND u.cognito_sub IS NOT NULL
       AND NOT (la.sync_status = 'running' AND la.sync_started_at > now() - interval '20 minutes')
       AND (la.last_synced_at IS NULL OR la.last_synced_at < now() - interval '20 hours')
     ORDER BY la.last_synced_at NULLS FIRST
     LIMIT $1`, [o.maxPlayers])
  let done = 0
  for (const r of rows) {
    if (steamCallCount() - start > o.callBudget) break
    await query(`UPDATE linked_accounts SET sync_status = 'running', sync_started_at = now()
                 WHERE user_id = $1 AND platform = 'steam'`, [r.user_id])
    await syncSteam(r.user_id)
    done++
  }
  return `Refreshed ${done} of ${rows.length} members due a sync (${steamCallCount() - start} Steam calls)`
}

const JOBS = { 'steam-refresh': refreshSteamPlayers }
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
