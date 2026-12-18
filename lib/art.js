// Artwork for a game on any platform: Steam has a CDN keyed by app id; PlayStation titles
// come with their own trophy-list icon.
export const steamArt = appid => ({
  capsule: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}/library_600x900.jpg`,
  header: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`,
  hero: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}/library_hero.jpg`,
})

export function artFor(platform, externalId, iconUrl) {
  if (platform === 'steam') return steamArt(externalId)
  if (iconUrl) return { capsule: iconUrl, header: iconUrl, hero: iconUrl }
  return null
}
