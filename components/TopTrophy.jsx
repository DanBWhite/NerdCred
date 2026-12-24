import { Cup } from './GameRow'
import { topTrophyFor } from '@/lib/topTrophy'

// A platform's top trophy (Platinum, Full Steam, Good Old Glory, ...): the same slim metal cup as PlayStation's
// trophies, in that platform's metal. With label: the cup plus its name.
export default function TopTrophy({ platform, size = 22, label = false }) {
  const t = topTrophyFor(platform)
  if (!t) return null
  if (!label) return <span className="top-trophy" title={t.name}><Cup color={t.color} size={size} /></span>
  return <span className="top-trophy labelled" title={`${t.name}: finished to 100%`}><Cup color={t.color} size={size} /><b>{t.name}</b></span>
}
