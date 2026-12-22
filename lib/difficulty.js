// "100% difficulty" for a game: how hard is it to unlock everything?
// Not just how rare the rarest achievement is (story games look "hard" only because people quit), but how far it
// drops off from the game's typical achievement. Story games where every trophy is "finish chapter X" sit close
// together → 1. Games where everyone gets the early stuff and the last few fall off a cliff → high.
// ratio = median % / rarest %:  ~1.3 or less → 1 · 10× → 5 · 100× or more → 10 (log scale).
// 1–3 Easy (green), 4–6 Hard (yellow), 7–10 Brutal (red).
export const DIFFICULTY_TIERS = [
  { max: 3, id: 'easy', name: 'Easy' },
  { max: 6, id: 'hard', name: 'Hard' },
  { max: 10, id: 'brutal', name: 'Brutal' },
]

export function difficultyFor(achievements = []) {
  const pcts = achievements.map(a => a.percent).filter(p => p != null && Number.isFinite(Number(p))).map(Number).sort((a, b) => a - b)
  if (!pcts.length) return null
  const rarest = Math.max(0.01, pcts[0])
  const median = Math.max(rarest, pcts[Math.floor(pcts.length / 2)])
  const ratio = median / rarest
  const score = Math.max(1, Math.min(10, Math.round(1 + 9 * (Math.log10(ratio) - 0.1) / 1.9)))
  const tier = DIFFICULTY_TIERS.find(t => score <= t.max)
  return { score, tier: tier.id, name: tier.name, rarest, median }
}
