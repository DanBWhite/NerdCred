import GameArt from './GameArt'
import { mcTone } from '@/lib/format'

// One deal tile (art, -% badge, name, Metacritic + genres, was/now price). Used on Deals and Explore;
// `extra` goes over the art (Deals puts the wish-list heart there).
export default function DealCard({ d, track, extra = null }) {
  return (
    <a className="deal" href={d.href} data-track={track}>
      <div className="deal-art">
        <GameArt sources={[d.art.capsule, d.art.header]} alt={d.name} className="art-img" want="portrait" />
        <span className="disc deal-badge">-{d.discount}%</span>
        {extra}
      </div>
      <div className="deal-body">
        <b className="deal-name">{d.name}</b>
        <div className="deal-meta">
          {d.metacritic ? <span className={`mc ${mcTone(d.metacritic)}`} title="Metacritic">{d.metacritic}</span> : null}
          {d.genres.map(g => <em key={g}>{g}</em>)}
        </div>
        <div className="deal-price"><s>{d.was}</s><b>{d.price}</b></div>
      </div>
    </a>
  )
}
