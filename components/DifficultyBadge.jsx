// Hexagon badge (the NerdCred badge shape) with the 1–10 score inside, coloured by tier
export default function DifficultyBadge({ d }) {
  if (!d) return null
  const rare = d.rarest < 1 ? d.rarest.toFixed(1) : Math.round(d.rarest)
  return (
    <div className={`difficulty ${d.tier}`} title={`Rarest achievement ${rare}% of players; a typical one ${Math.round(d.median)}%`}>
      <svg width="46" height="46" viewBox="0 0 40 40" aria-hidden="true">
        <polygon points="20,2 35.6,11 35.6,29 20,38 4.4,29 4.4,11" fill="currentColor" fillOpacity=".16" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
        <text x="20" y="25.5" textAnchor="middle" fontSize="15" fontWeight="800" fill="currentColor">{d.score}</text>
      </svg>
      <div className="difficulty-text">
        <b>100% difficulty · {d.name}</b>
        <span>{d.score}/10 · rarest {rare}% vs typical {d.median < 1 ? d.median.toFixed(1) : Math.round(d.median)}% of players</span>
      </div>
    </div>
  )
}
