import { query } from './db'
import { DEVICES, deviceByKey } from './devices'
import { worksGreatOn, deckRating, normTitle } from './compat'

export async function myDevices(userId) {
  const { rows } = await query('SELECT device FROM user_devices WHERE user_id = $1 ORDER BY added_at', [userId])
  return rows.map(r => deviceByKey(r.device)).filter(Boolean)
}

export async function setDevice(userId, key, on) {
  if (!deviceByKey(key)) throw new Error('Unknown device')
  if (on) await query('INSERT INTO user_devices (user_id, device) VALUES ($1, $2) ON CONFLICT DO NOTHING', [userId, key])
  else await query('DELETE FROM user_devices WHERE user_id = $1 AND device = $2', [userId, key])
}

// "Works great on your device", split into games you have and games you don't
export async function deviceRecommendations(userId, key) {
  const dev = deviceByKey(key)
  if (!dev) return null
  const { rows: owned } = await query(
    `SELECT g.name, g.platform, g.external_id, ug.playtime_minutes
     FROM user_games ug JOIN games g ON g.id = ug.game_id WHERE ug.user_id = $1`, [userId])
  const ownedByName = new Map(owned.map(g => [normTitle(g.name), g]))

  if (dev.kind === 'deck') {
    // Your most-played Steam games, with Valve's rating (Verified first); 30 at most per visit
    const steam = owned.filter(g => g.platform === 'steam').sort((a, b) => (b.playtime_minutes || 0) - (a.playtime_minutes || 0)).slice(0, 30)
    const rated = []
    for (const g of steam) rated.push({ ...g, rating: await deckRating(g.external_id) })
    const have = rated.filter(g => g.rating === 'verified' || g.rating === 'playable')
      .sort((a, b) => (a.rating === 'verified' ? 0 : 1) - (b.rating === 'verified' ? 0 : 1))
      .map(g => ({ name: g.name, href: `/game/steam/${g.external_id}`, label: g.rating === 'verified' ? 'Verified' : 'Playable', appid: g.external_id }))
    const { rows: pool } = await query(
      `SELECT appid, name FROM steam_store WHERE name IS NOT NULL AND NOT adult AND popular_rank IS NOT NULL
       AND NOT (appid = ANY($1::text[])) ORDER BY popular_rank LIMIT 20`, [steam.map(g => g.external_id)])
    const rec = []
    for (const g of pool) {
      const rating = await deckRating(g.appid)
      if (rating === 'verified') rec.push({ name: g.name, href: `/game/steam/${g.appid}`, label: 'Verified', appid: g.appid })
    }
    return { device: dev, have, recommended: rec, source: 'valve' }
  }

  const great = await worksGreatOn(key)
  const have = [], recommended = []
  for (const r of great) {
    const mine = ownedByName.get(normTitle(r.game))
    const item = { name: r.game, label: r.label, emulator: r.emulator, system: r.system, art: r.art, url: r.url,
      href: mine ? `/game/${mine.platform}/${mine.external_id}` : r.url }
    ;(mine ? have : recommended).push(item)
  }
  return { device: dev, have, recommended: recommended.slice(0, 24), source: 'emuready' }
}

export { DEVICES }
