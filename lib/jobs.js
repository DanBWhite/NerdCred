import { query } from './db'
import { steamCallCount, steamConfigured, syncSteam } from './steam'
import { psnConfigured, syncPlayStation } from './psn'
import { xboxConfigured, syncXbox, canSpend as xboxCanSpend } from './xbox'
import { raConfigured, syncRetro, refreshRaCatalog } from './retroAchievements'
import { refreshPopularPool, refreshOwnedStoreInfo } from './store'
import { fillGuides } from './guides'
import { refreshDeals } from './deals'
import { fillGameVideos } from './community'
import { pruneAnalytics } from './analytics'
import { fillGameMeta } from './gamemeta'

// Background jobs, run on the production server by a systemd timer (see scripts/install-job-timers.sh).
//
//   steam-refresh (nightly): re-syncs members' Steam, PlayStation, Xbox and RetroAchievements data, oldest first, within a call budget,
//   then refreshes the public Steam store pool (genres, prices, most played) used for recommendations.
//
// Leaderboards are members-only: Steam's Web API terms only allow retrieving a user's data
// when that user asks for it, so we never pull profiles of people who haven't linked their account.

const REFRESH = { callBudget: 40000, maxPlayers: 2000 }

export async function refreshSteamPlayers(opts = {}) {
  const o = { ...REFRESH, ...opts }
  const start = steamCallCount()
  const { rows } = await query(
    `SELECT la.user_id, la.platform FROM linked_accounts la JOIN users u ON u.id = la.user_id
     WHERE la.platform IN ('steam', 'playstation', 'xbox', 'retro') AND u.cognito_sub IS NOT NULL
       AND NOT (la.sync_status = 'running' AND la.sync_started_at > now() - interval '20 minutes')
       AND (la.last_synced_at IS NULL OR la.last_synced_at < now() - interval '20 hours')
     ORDER BY la.last_synced_at NULLS FIRST
     LIMIT $1`, [o.maxPlayers])
  let done = 0
  for (const r of rows) {
    if (steamCallCount() - start > o.callBudget) break
    if (r.platform === 'steam' && !steamConfigured()) continue
    if (r.platform === 'playstation' && !psnConfigured()) continue
    if (r.platform === 'xbox' && (!xboxConfigured() || !xboxCanSpend(5))) continue   // Xbox: ~150 calls/hour shared
    if (r.platform === 'retro' && !raConfigured()) continue
    await query(`UPDATE linked_accounts SET sync_status = 'running', sync_started_at = now()
                 WHERE user_id = $1 AND platform = $2`, [r.user_id, r.platform])
    if (r.platform === 'playstation') await syncPlayStation(r.user_id)
    else if (r.platform === 'xbox') await syncXbox(r.user_id)
    else if (r.platform === 'retro') await syncRetro(r.user_id)
    else {
      await syncSteam(r.user_id)
      await refreshOwnedStoreInfo(r.user_id, { limit: 10 }).catch(() => {})
    }
    await import('./wishlist').then(m => m.pruneOwned(r.user_id)).catch(() => {})
    await import('./mirror').then(m => m.refreshMirrorsOf(r.user_id)).catch(() => {})
    done++
  }
  await import('./mirror').then(m => m.refreshAllMirrors()).catch(() => {})    // test friend accounts
  const pool = o.skipStore ? 0 : await refreshPopularPool().catch(() => 0)
  await refreshDeals().catch(err => console.error('[deals] nightly refresh failed', err.message))
  const ps = await import('./psDeals').then(m => m.refreshPsDeals()).catch(err => ({ saved: 0, error: err.message }))   // PlayStation Store deals
  const psCat = await import('./psDeals').then(m => m.refreshPsCatalog()).catch(err => ({ total: 0, error: err.message }))   // …and the whole games catalogue
  // Xbox Store: the games on sale every night; the whole catalogue on Sundays (regular prices); Game Pass flags both times
  const xbox = await import('./xboxStore').then(m => m.refreshXboxStore({ onSale: new Date().getUTCDay() !== 0 })).catch(err => ({ total: 0, onSale: 0, error: err.message }))
  // Nintendo eShop: the games on sale (public store search, ~20–40 requests)
  const nin = await import('./nintendoStore').then(m => m.refreshNintendoStore()).catch(err => ({ onSale: 0, error: err.message }))
  // Critic scores for PlayStation / Xbox / Nintendo deals (IGDB, new names + 30-day refresh)
  const critic = await import('./criticScores').then(m => m.refreshCriticScores()).catch(err => ({ checked: 0, scored: 0, error: err.message }))
  // RetroAchievements: every game that has an achievement set (one call per system, ~50)
  const ra = raConfigured() ? await refreshRaCatalog().catch(err => ({ total: 0, error: err.message })) : { total: 0, error: 'not set up' }
  const free = await import('./freeGames').then(m => m.refreshFreeGames()).catch(err => ({ saved: 0, error: err.message }))   // Free games page
  const guides = await fillGuides().catch(err => ({ searched: 0, skipped: err.message }))
  await fillGameVideos().catch(err => console.error('[community] nightly videos failed', err.message))
  const meta = await fillGameMeta().catch(err => ({ matched: 0, checked: 0, skipped: err.message }))
  const retro = await import('./compat').then(m => m.warmRetroCorner()).catch(() => 0)   // Retro Corner ready before anyone visits
  const seeded = await import('./huntSeed').then(m => m.seedHuntGames()).catch(() => 0)   // Hunters: popular Steam games nobody owns yet
  await pruneAnalytics().catch(() => {})
  return `Game info from IGDB: ${meta.matched} of ${meta.checked} matched${meta.skipped ? ` (${meta.skipped})` : ''}; Refreshed ${done} of ${rows.length} linked accounts due a sync (${steamCallCount() - start} Steam calls); ${pool} store entries updated; guides: ${guides.searched || 0} searched${guides.skipped ? ` (${guides.skipped})` : ''}; Retro Corner warmed for ${retro} chip(s); Hunters added/refreshed ${seeded} Steam game(s); PlayStation Store deals: ${ps.saved}${ps.error ? ` (${ps.error})` : ''}; PlayStation catalogue: ${psCat.total}${psCat.error ? ` (${psCat.error})` : ''}; Xbox Store: ${xbox.onSale} on sale of ${xbox.total}${xbox.error ? ` (${xbox.error})` : ''}; Nintendo eShop: ${nin.onSale} on sale${nin.error ? ` (${nin.error})` : ''}; Critic scores: ${critic.scored} of ${critic.checked}${critic.error ? ` (${critic.error})` : ''}; RetroAchievements catalogue: ${ra.total}${ra.error ? ` (${ra.error})` : ''}; Free games: ${free.saved}${free.error ? ` (${free.error})` : ''}`
}

// free-games: refresh the Free games page's list by hand: nerdcred-job free-games
async function freeGamesJob() {
  const r = await import('./freeGames').then(m => m.refreshFreeGames())
  return `Free games: ${r.saved} current giveaways`
}

// ps-deals: just the PlayStation Store deals (also part of the nightly steam-refresh), to run by hand: nerdcred-job ps-deals
async function psDealsJob() {
  const r = await import('./psDeals').then(m => m.refreshPsDeals())
  return `PlayStation Store deals: ${r.saved} offers from ${r.pages} pages${r.complete ? '' : ' (partial)'}; ${r.matched} matched to games`
}
// ps-catalog: just the PlayStation Store games catalogue (also nightly): nerdcred-job ps-catalog
async function psCatalogJob() {
  const r = await import('./psDeals').then(m => m.refreshPsCatalog())
  return `PlayStation catalogue: ${r.total} games (${r.saved} read from ${r.pages} pages${r.complete ? '' : ', partial'})`
}
// xbox-store: the whole Xbox Store catalogue + sales + Game Pass (also weekly; sales alone nightly): nerdcred-job xbox-store
async function xboxStoreJob() {
  const r = await import('./xboxStore').then(m => m.refreshXboxStore({ onSale: false }))
  return `Xbox Store: ${r.total} games (${r.onSale} on sale) from ${r.pages} pages${r.complete ? '' : ' (partial)'}; Game Pass: ${r.gamePass ?? 'failed'}`
}
// critic-scores: critic scores for non-Steam deals by hand: nerdcred-job critic-scores
async function criticScoresJob() {
  const r = await import('./criticScores').then(m => m.refreshCriticScores({ limit: 20000 }))
  return `Critic scores: ${r.scored} scored of ${r.checked} checked`
}
// nintendo-store: just the Nintendo eShop sales (also nightly): nerdcred-job nintendo-store
async function nintendoStoreJob() {
  const r = await import('./nintendoStore').then(m => m.refreshNintendoStore())
  return `Nintendo eShop: ${r.onSale} games on sale`
}
// ra-catalog: the RetroAchievements catalogue alone (also nightly): nerdcred-job ra-catalog
async function raCatalogJob() {
  const r = await refreshRaCatalog()
  return `RetroAchievements catalogue: ${r.total} games with sets from ${r.systems} systems${r.failedSystems ? ` (${r.failedSystems} systems failed)` : ''}`
}
const JOBS = { 'steam-refresh': refreshSteamPlayers, 'ps-deals': psDealsJob, 'ps-catalog': psCatalogJob, 'xbox-store': xboxStoreJob, 'nintendo-store': nintendoStoreJob, 'critic-scores': criticScoresJob, 'ra-catalog': raCatalogJob, 'free-games': freeGamesJob }
export const jobNames = Object.keys(JOBS)

// Starts a job in the background unless it's already running. Returns false if it was.
export async function startJob(name) {
  if (!JOBS[name]) throw new Error(`Unknown job ${name}`)
  if (!steamConfigured() && !psnConfigured() && !xboxConfigured()) throw new Error('None of STEAM_API_KEY, PSN_NPSSO or XBOX_PUBLIC_KEY is set')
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
