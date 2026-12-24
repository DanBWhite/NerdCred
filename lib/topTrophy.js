// The top trophy you earn for finishing a game to 100%, one per platform. PlayStation has its own Platinum;
// every other platform gets an equal one (same +300 cred, same size and shine) so nobody feels like they downgraded.
export const COMPLETE_BONUS = 300

export const TOP_TROPHIES = {
  playstation: { name: 'Platinum', color: '#9fd4ff' },
  steam: { name: 'Full Steam', color: '#5b8fd6' },              // cobalt
  gog: { name: 'Good Old Glory', color: '#a77de8' },            // amethyst
  epic: { name: 'Epic Legend', color: '#e8566a' },              // ruby
  retroachievements: { name: 'Pixel Perfect', color: '#3fd0c0' }, // aqua
  xbox: { name: 'Maxed Out', color: '#47c25a' },                // emerald
}
export const topTrophyFor = platform => TOP_TROPHIES[platform] || { name: 'Top trophy', color: '#e6b84a' }
