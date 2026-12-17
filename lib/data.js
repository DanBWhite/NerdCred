// Sample data for the dashboard until real platform syncing and the database are wired up.

export const PROFILE = {
  username: 'You',
  totalCred: 48210,
  worldRank: 312,
  friendRank: 2,
  level: 27,
  levelTitle: 'Arch-Nerd',
  levelProgress: 0.72,
  credToNextLevel: 1790,
  stats: [
    { label: 'Achievements', value: 2948 },
    { label: 'Games', value: 186 },
    { label: '100% completions', value: 41 },
    { label: 'Franchise creds', value: 7 },
  ],
}

export const PLATFORMS = [
  { id: 'steam', name: 'Steam', color: '#66c0f4', count: 1204, unit: 'achievements', games: 92, progress: 0.64 },
  { id: 'xbox', name: 'Xbox', color: '#3bd16f', count: 861, unit: 'achievements', games: 48, progress: 0.51 },
  { id: 'playstation', name: 'PlayStation', color: '#4d7cff', count: 512, unit: 'trophies', games: 29, progress: 0.38 },
  { id: 'gog', name: 'GOG', color: '#b06bff', count: 219, unit: 'achievements', games: 11, progress: 0.44 },
  { id: 'apple', name: 'Apple', color: 'var(--apple-dot)', count: 152, unit: 'achievements', games: 6, progress: 0.29 },
]

export const FRANCHISES = [
  { id: 'megaman', initials: 'MM', name: 'Mega Man Cred', detail: '11 / 11 mainline games', tone: 'gold', earned: true },
  { id: 'zelda', initials: 'Z', name: 'Zelda Cred', detail: '19 / 19 games · rare', tone: 'accent', earned: true },
  { id: 'finalfantasy', initials: 'FF', name: 'Final Fantasy Cred', detail: '12 / 16 · 4 to go', tone: 'locked', earned: false },
]

export const RECOMMENDATIONS = [
  { id: 'ff9', tag: 'Finish the set', gameName: 'Final Fantasy IX', reason: 'Closes 1 of 4 gaps in your FF Cred', cred: 1200 },
  { id: 'hades2', tag: 'Almost there', gameName: 'Hades II', reason: "You're 3 achievements from 100%", cred: 450 },
  { id: 'celeste', tag: 'Popular with hunters', gameName: 'Celeste', reason: 'Players like you finish it in ~14h', cred: 800 },
]

const PEOPLE = {
  priya: { username: 'pixelpriya', level: 31, title: 'Grand Nerd', avatar: ['#ff6b6b', '#ffc94d'] },
  me: { username: 'You', level: 27, title: 'Arch-Nerd', avatar: ['#2f6bff', '#2bd4ff'], isMe: true },
  ben: { username: 'bossrush_ben', level: 26, title: 'Arch-Nerd', avatar: ['#4dd0e1', '#4d7cff'] },
  sam: { username: 'savefile_sam', level: 22, title: 'Loremaster', avatar: ['#b06bff', '#ff6bd5'] },
  kat: { username: 'kat.completionist', level: 19, title: 'Loremaster', avatar: ['#2bd4ff', '#2f6bff'] },
  zed: { username: 'zed_speedruns', level: 44, title: 'Mythic Nerd', avatar: ['#ffc94d', '#ff6b6b'] },
  ana: { username: 'ana.plat', level: 40, title: 'Mythic Nerd', avatar: ['#3bd16f', '#2bd4ff'] },
}

const row = (p, cred, rank) => ({ ...PEOPLE[p], cred, rank })

export const LEADERBOARD = {
  friends: [row('priya', 52880, 1), row('me', 48210, 2), row('ben', 45102, 3), row('sam', 33970, 4), row('kat', 27415, 5)],
  global: [row('zed', 201440, 1), row('ana', 188902, 2), row('priya', 52880, 289), row('me', 48210, 312)],
  steam: [row('ben', 21980, 1), row('me', 19870, 2), row('priya', 17220, 3), row('kat', 9310, 4)],
  xbox: [row('priya', 24410, 1), row('sam', 15800, 2), row('me', 14230, 3), row('ben', 11005, 4)],
}

export const LEADERBOARD_SCOPES = [
  { id: 'friends', label: 'Friends' },
  { id: 'global', label: 'Global' },
  { id: 'steam', label: 'Steam' },
  { id: 'xbox', label: 'Xbox' },
]

export const TRENDING = [
  { id: 't1', icon: '🏆', who: 'pixelpriya', text: 'earned a platinum in', subject: 'Astro Bot', meta: '2h ago · +600 cred' },
  { id: 't2', icon: '⚡', who: 'bossrush_ben', text: 'unlocked', subject: 'Mega Man Cred', meta: 'Yesterday · rare · 0.8% of players' },
  { id: 't3', icon: '🎯', who: 'You', text: 'hit 100% in', subject: 'Balatro', meta: '2 days ago · +900 cred' },
  { id: 't4', icon: '📈', who: null, text: 'is the most-hunted game this week', subject: 'Hollow Knight: Silksong', meta: '12,400 unlocks' },
]
