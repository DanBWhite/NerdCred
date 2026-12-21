// "100% difficulty" for a game: how hard is it to unlock everything?
// Based on the rarest achievement (you need all of them): 100% of players → 1, 0.1% or rarer → 10, on a log scale.
// 1–3 Easy (green), 4–6 Hard (yellow), 7–10 Brutal (red).
export const DIFFICULTY_TIERS = [
  { max: 3, id: 'easy', name: 'Easy' },
  { max: 6, id: 'hard', name: 'Hard' },
  { max: 10, id: 'brutal', name: 'Brutal' },
]

export function difficultyFor(achievements = []) {
  const pcts = achievements.map(a => a.percent).filter(p => p != null && Number.isFinite(Number(p))).map(Number)
  if (!pcts.length) return null
  const rarest = Math.max(0.01, Math.min(...pcts))
  const score = Math.max(1, Math.min(10, Math.round(1 + 9 * Math.log10(100 / Math.min(100, rarest)) / 3)))
  const tier = DIFFICULTY_TIERS.find(t => score <= t.max)
  return { score, tier: tier.id, name: tier.name, rarest }
}
