import { query } from '@/lib/db'
import { siteUrl } from '@/lib/session'
import { DEVICES } from '@/lib/devices'

export const dynamic = 'force-dynamic'
export const revalidate = 86400

// Every public page worth finding: the main pages, every game with achievements (Steam, PlayStation, Xbox), and
// every RetroAchievements game with a set (~12,700 in Dec 2026; one file holds up to 50,000)
export default async function sitemap() {
  const site = siteUrl()
  const now = new Date()
  const main = [
    ['/', 1, 'daily'], ['/deals', 0.9, 'daily'], ['/hunt', 0.9, 'daily'], ['/explore', 0.7, 'daily'],
    ['/community', 0.6, 'daily'], ['/about', 0.5, 'monthly'], ['/privacy', 0.2, 'yearly'], ['/handhelds', 0.8, 'weekly'], ['/free-games', 0.8, 'daily'],
    ...['ps5', 'ps4', 'ps3', 'vita', 'steam', 'xbox'].map(p => [`/hunt/${p}`, 0.9, 'daily']),
    ...DEVICES.map(d => [`/handhelds/${d.key}`, 0.8, 'weekly']),
  ].map(([path, priority, changeFrequency]) => ({ url: `${site}${path}`, lastModified: now, changeFrequency, priority }))
  const [games, retro, nintendo] = await Promise.all([
    query(`SELECT g.platform, g.external_id, g.achievements_synced_at AS at FROM games g
           WHERE g.platform IN ('steam', 'playstation', 'xbox') AND EXISTS (SELECT 1 FROM achievements a WHERE a.game_id = g.id)
           LIMIT 30000`).then(r => r.rows).catch(() => []),
    query(`SELECT game_id, seen_at AS at FROM ra_games WHERE title NOT LIKE '~%' ORDER BY num_achievements DESC LIMIT 19000`)
      .then(r => r.rows).catch(() => []),
    // Nintendo eShop games (their NerdCred pages), most popular first
    query(`SELECT nsuid, deal_seen_at AS at FROM nintendo_store ORDER BY store_rank NULLS LAST, discount_pct DESC LIMIT 15000`).then(r => r.rows).catch(() => []),
  ])
  return [
    ...main,
    ...games.map(g => ({ url: `${site}/game/${g.platform}/${encodeURIComponent(g.external_id)}`, lastModified: g.at || now, changeFrequency: 'weekly', priority: 0.8 })),
    ...retro.map(g => ({ url: `${site}/game/retro/${g.game_id}`, lastModified: g.at || now, changeFrequency: 'monthly', priority: 0.6 })),
    ...nintendo.map(g => ({ url: `${site}/game/nintendo/${g.nsuid}`, lastModified: g.at || now, changeFrequency: 'weekly', priority: 0.6 })),
  ].slice(0, 50000)   // a sitemap holds at most 50,000 addresses
}
