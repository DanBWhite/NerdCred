import { query, fromJsonb } from './db'
import { deviceByKey, chipSiblings } from './devices'

// Compatibility answers for Retro Corner, saved in the database (compat_cache) so repeat lookups are instant and
// the page still has answers if a source is down or cuts us off. Sources:
//  - EmuReady (emuready.com, community reports per game + device): its public read-only API, kept under
//    100 requests / 3 minutes (one call every 2 seconds at most). Partner API key is a follow-up.
//  - Valve: the Steam Deck compatibility rating per Steam app.
//  - ProtonDB (protondb.com, player reports of Windows games on Linux / Steam Deck via Proton): its public summary JSON,
//    free, no key. Data is ODbL licensed, so the page credits and links ProtonDB.
const DAY = 86400_000
const EMU = 'https://www.emuready.com/api/mobile/trpc'

async function cached(key, ttlMs, fn) {
  const { rows: [r] } = await query('SELECT value, fetched_at FROM compat_cache WHERE key = $1', [key])
  const value0 = r ? fromJsonb(r.value) : undefined
  if (r && Date.now() - new Date(r.fetched_at).getTime() < ttlMs) return value0
  try {
    const value = await fn()
    await query(`INSERT INTO compat_cache (key, value, fetched_at) VALUES ($1, $2, now())
                 ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, fetched_at = now()`, [key, JSON.stringify(value)])
    return value
  } catch (err) {
    console.error('[compat] lookup failed', key, err.message)
    if (value0 !== undefined) return value0            // stale but better than nothing
    throw err
  }
}

// EmuReady pacing: 100 requests per 3 minutes → at most one every 1.9s from this server
let nextEmu = 0
async function emuready(proc, input) {
  const now = Date.now(), at = Math.max(now, nextEmu)
  nextEmu = at + Number(process.env.EMUREADY_GAP_MS ?? 1900)
  if (at > now) await new Promise(r => setTimeout(r, at - now))
  const url = `${EMU}/${proc}?input=${encodeURIComponent(JSON.stringify({ json: input }))}`
  const res = await fetch(url, { headers: { accept: 'application/json', 'user-agent': 'NerdCred (nerdcred.app)' }, signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error(`EmuReady ${proc} ${res.status}`)
  const body = await res.json()
  return body?.result?.data?.json ?? body?.result?.data
}

const norm = s => String(s || '').toLowerCase().replace(/[™®©:'’\-–—.,!?]/g, ' ').replace(/\s+/g, ' ').trim()

// A handheld (brand + model) → EmuReady device id (saved 30 days)
async function emuDeviceId(dev) {
  const slug = `${dev.brand}-${dev.model}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return cached(`emuready:device:${slug}`, 30 * DAY, async () => {
    const page = await emuready('devices.get', { search: dev.model, limit: 20 })
    const list = page?.devices || []
    const hit = list.find(d => norm(d.modelName) === norm(dev.model) && norm(d.brandName || d.brand?.name) === norm(dev.brand))
      || list.find(d => norm(d.modelName) === norm(dev.model))
    return hit?.id || null
  })
}

// EmuReady ids for every handheld with the same chip as this device (yours first)
async function chipDeviceIds(dev) {
  const ids = []
  for (const d of chipSiblings(dev)) {
    const id = await emuDeviceId(d).catch(() => null)
    if (id && !ids.includes(id)) ids.push(id)
  }
  return ids
}
const chipKey = dev => dev.gpu || dev.key

const report = l => ({
  game: l.game?.title, device: l.device?.modelName || null, system: l.game?.system?.name, emulator: l.emulator?.name,
  label: l.performance?.label, rank: l.performance?.rank, art: l.game?.boxartUrl || l.game?.imageUrl || null,
  url: `https://www.emuready.com/listings/${l.id}`,
})

// Reports for one game on one device: the best one, how many there are, and a link to see them all
export async function gameOnDevice(devKey, title) {
  const dev = deviceByKey(devKey)
  if (!dev || dev.kind !== 'emuready' || !title) return null
  const ids = await chipDeviceIds(dev).catch(() => [])
  const search = `https://www.emuready.com/listings?search=${encodeURIComponent(title)}`
  if (!ids.length) return { device: dev.name, status: 'unknown', reports: 0, link: search }
  const res = await cached(`emuready:game:${chipKey(dev)}:${norm(title)}`, DAY, async () => {
    const page = await emuready('listings.get', { search: title, deviceIds: ids, limit: 20, includeCustomFieldValues: false })
    const found = (page?.listings || []).map(report)
    const exact = found.filter(r => norm(r.game) === norm(title))
    const all = exact.length ? exact : found.filter(r => norm(r.game).startsWith(norm(title)))
    all.sort((a, b) => (a.rank ?? 9) - (b.rank ?? 9))
    return { best: all[0] || null, reports: all.length }
  }).catch(() => null)
  if (!res) return { device: dev.name, status: 'unknown', reports: 0, link: search }
  const r = res.best
  return {
    device: dev.name, reports: res.reports, link: search,
    status: !r ? 'none' : r.rank <= 2 ? 'great' : r.rank <= 4 ? 'ok' : 'bad',
    label: r?.label || null, emulator: r?.emulator || null, system: r?.system || null, on: r?.device || null,
  }
}

// Valve's Steam Deck rating for a Steam app: verified / playable / unsupported / unknown
export async function deckRating(appid) {
  if (!/^\d+$/.test(String(appid || ''))) return null
  const cat = await cached(`deck:${appid}`, 7 * DAY, async () => {
    const res = await fetch(`https://store.steampowered.com/saleaction/ajaxgetdeckappcompatibilityreport?nAppID=${appid}`,
      { signal: AbortSignal.timeout(8000) })
    if (!res.ok) throw new Error(`deck ${res.status}`)
    const j = await res.json()
    return Number(j?.results?.resolved_category ?? 0)
  }).catch(() => null)
  if (cat == null) return null
  return ['unknown', 'unsupported', 'playable', 'verified'][cat] || 'unknown'
}

// ProtonDB summary for a Steam app: { tier, total, link } — tier is platinum / gold / silver / bronze / borked / pending.
// Saved 3 days; games with no reports come back null.
const PROTON_TIERS = ['platinum', 'gold', 'silver', 'bronze', 'borked', 'pending']
export async function protonRating(appid) {
  if (!/^\d+$/.test(String(appid || ''))) return null
  const s = await cached(`protondb:${appid}`, 3 * DAY, async () => {
    const res = await fetch(`https://www.protondb.com/api/v1/reports/summaries/${appid}.json`, { signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'NerdCred/1.0 (+https://nerdcred.app)' } })
    if (res.status === 404) return { none: true }          // no reports yet: remember that too
    if (!res.ok) throw new Error(`protondb ${res.status}`)
    const j = await res.json()
    return { tier: String(j.tier || ''), total: Number(j.total) || 0 }
  }).catch(() => null)
  if (!s || s.none || !PROTON_TIERS.includes(s.tier)) return null
  return { tier: s.tier, total: s.total, link: `https://www.protondb.com/app/${appid}` }
}

// "Works great on your device": top-rated EmuReady reports (Perfect / Great) on every handheld with the same chip,
// shared by everyone with that chip and saved a day
// Visitors use a saved list up to 36 hours old; the nightly job refreshes it ({ fresh: true }) so nobody waits.
export async function worksGreatOn(devKey, { fresh = false } = {}) {
  const dev = deviceByKey(devKey)
  if (!dev || dev.kind !== 'emuready') return []
  const ids = await chipDeviceIds(dev).catch(() => [])
  if (!ids.length) return []
  return cached(`emuready:greatchip:${chipKey(dev)}`, fresh ? 0 : 36 * 3600_000, async () => {
    const out = []
    for (let page = 1; page <= 10; page++) {
      const res = await emuready('listings.get', { deviceIds: ids, limit: 50, page, includeCustomFieldValues: false })
      out.push(...(res?.listings || []).map(report).filter(r => r.rank != null && r.rank <= 2))
      if (!res?.pagination?.hasNextPage) break
    }
    const seen = new Set()
    return out.filter(r => { const k = norm(r.game); if (seen.has(k)) return false; seen.add(k); return true })
  }).catch(() => [])
}

export { norm as normTitle }

// Nightly: refresh "works great" for every chip a member has added (one device per chip; the list is shared by chip),
// so Retro Corner opens instantly. Keeps the old list if EmuReady fails.
export async function warmRetroCorner() {
  const { rows } = await query('SELECT DISTINCT device FROM user_devices')
  const seen = new Set()
  let warmed = 0
  for (const { device } of rows) {
    const dev = deviceByKey(device)
    if (!dev || dev.kind !== 'emuready' || seen.has(chipKey(dev))) continue
    seen.add(chipKey(dev))
    await worksGreatOn(dev.key, { fresh: true }).then(() => warmed++).catch(err => console.error('[compat] warm failed', dev.key, err.message))
  }
  return warmed
}

export { fromJsonb }   // kept here too for older imports (tests)
