// Legacy sample data, still served by /api/recommendations and /api/trending (nothing in the UI reads it).

export const RECOMMENDATIONS = [
  { id: 'ff9', tag: 'Finish the set', gameName: 'Final Fantasy IX', reason: 'Closes 1 of 4 gaps in your FF Cred', cred: 1200 },
  { id: 'hades2', tag: 'Almost there', gameName: 'Hades II', reason: "You're 3 achievements from 100%", cred: 450 },
  { id: 'celeste', tag: 'Popular with hunters', gameName: 'Celeste', reason: 'Players like you finish it in ~14h', cred: 800 },
]

export const TRENDING = [
  { id: 't1', icon: '🏆', who: 'pixelpriya', text: 'earned a platinum in', subject: 'Astro Bot', meta: '2h ago · +600 cred' },
  { id: 't2', icon: '⚡', who: 'bossrush_ben', text: 'unlocked', subject: 'Mega Man Cred', meta: 'Yesterday · rare · 0.8% of players' },
  { id: 't3', icon: '🎯', who: 'You', text: 'hit 100% in', subject: 'Balatro', meta: '2 days ago · +900 cred' },
  { id: 't4', icon: '📈', who: null, text: 'is the most-hunted game this week', subject: 'Hollow Knight: Silksong', meta: '12,400 unlocks' },
]
