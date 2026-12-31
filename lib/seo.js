// Search engines: titles, descriptions and structured data built from what a page already knows.
import { difficultyFor } from './difficulty'

const PLATFORM_NAME = { steam: 'Steam', playstation: 'PlayStation', xbox: 'Xbox', retro: 'RetroAchievements' }
const WORD = { steam: 'achievements', playstation: 'trophies', xbox: 'achievements', retro: 'achievements' }
const pctText = p => (p < 1 ? p.toFixed(1) : String(Math.round(p)))

export const gameUrl = (platform, id) => `/game/${platform}/${encodeURIComponent(id)}`

// "ELDEN RING Trophies & Achievements: 42, rarest 9%, 100% difficulty 6/10 · NerdCred" (kept under ~65 characters where possible)
export function gameTitle(g) {
  const word = WORD[g.platform] || 'achievements'
  const name = g.name
  const base = g.platform === 'retro' ? `${name} RetroAchievements${g.console ? ` (${g.console.split('/')[0]})` : ''}`
    : g.platform === 'playstation' ? `${name} Trophies & Guide`
    : `${name} Achievements & Guide`
  return `${base} · NerdCred`.replace(/\s+/g, ' ').trim() || `${name} ${word}`
}

export function gameDescription(g) {
  const word = WORD[g.platform] || 'achievements'
  const list = g.achievements || []
  const d = difficultyFor(list)
  const parts = []
  if (list.length) parts.push(`${list.length} ${word}`)
  if (d) parts.push(`rarest earned by ${pctText(d.rarest)}% of players`, `100% difficulty ${d.score}/10 (${d.name})`)
  const sale = g.price?.discount ? `on sale ${g.price.now} (-${g.price.discount}%) on ${g.price.store}` : g.sale ? `on sale in ${g.sale.title} (-${g.sale.discount}%)` : null
  if (sale) parts.push(sale)
  const lead = g.platform === 'retro'
    ? `${g.name}${g.console ? ` for ${g.console.split('/')[0]}` : ''} on RetroAchievements`
    : `${g.name} on ${PLATFORM_NAME[g.platform] || 'Steam'}`
  const body = parts.length ? `${lead}: ${parts.join(', ')}.` : `${lead}.`
  const tail = g.platform === 'retro' ? ' Where to get it, which handhelds run it, and achievement guides.' : ' Rarity for every achievement, guides, prices and where to buy.'
  return (body + tail).slice(0, 300)
}

export function gameMetadata(g) {
  const url = gameUrl(g.platform, g.externalId)
  const image = g.art?.header || g.art?.capsule || null
  const title = gameTitle(g), description = gameDescription(g)
  return {
    title, description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website', siteName: 'NerdCred', ...(image ? { images: [{ url: image }] } : {}) },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description, ...(image ? { images: [image] } : {}) },
  }
}

// schema.org data for Google: the game, and the breadcrumb trail
export function gameJsonLd(g, site) {
  const url = `${site}${gameUrl(g.platform, g.externalId)}`
  const game = {
    '@context': 'https://schema.org', '@type': 'VideoGame', name: g.name, url,
    ...(g.art?.header ? { image: g.art.header } : {}),
    ...(g.genres?.length ? { genre: g.genres } : {}),
    gamePlatform: g.platform === 'retro' ? (g.console || 'Retro') : PLATFORM_NAME[g.platform],
    ...(g.price?.now && g.price.now !== 'Free' && /\$/.test(g.price.now) ? { offers: { '@type': 'Offer', price: g.price.now.replace(/[^0-9.]/g, ''), priceCurrency: 'USD', url: g.stores?.[0]?.url, availability: 'https://schema.org/InStock' } } : {}),
  }
  const crumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'NerdCred', item: `${site}/` },
      { '@type': 'ListItem', position: 2, name: g.platform === 'retro' ? 'Retro games' : 'Games', item: `${site}/explore` },
      { '@type': 'ListItem', position: 3, name: g.name, item: url },
    ],
  }
  return [game, crumbs]
}
