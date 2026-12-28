import GameArt from './GameArt'
import { mcTone } from '@/lib/format'

// One deal tile (art, -% badge, name, Metacritic + genres, was/now price). Used on Deals and Explore;
// `extra` goes over the art (Deals puts the wish-list heart there).
// `consoles` (PC / PS5 / PS4 / XSX / XB1) sits on the art, with a Game Pass flag under it; `stores` lists every store it's on sale at, best deal first.
export default function DealCard({ d, track, extra = null }) {
  return (
    <a className="deal" href={d.href} data-track={track} {...(d.external ? { target: '_blank', rel: 'noopener noreferrer sponsored' } : {})}>
      <div className="deal-art">
        <GameArt sources={[d.art.capsule, d.art.header]} alt={d.name} className="art-img" want="portrait" />
        <span className="disc deal-badge">-{d.discount}%</span>
        {d.consoles?.length > 0 && <span className="deal-consoles">{d.consoles.join(' · ')}</span>}
        {d.gamePass && <span className="deal-pass" title="Also included with Xbox Game Pass">Game Pass</span>}
        {extra}
      </div>
      <div className="deal-body">
        <b className="deal-name">{d.name}</b>
        {(d.metacritic || d.genres.length > 0) && (
          <div className="deal-meta">
            {d.metacritic ? <span className={`mc ${mcTone(d.metacritic)}`} title="Metacritic">{d.metacritic}</span> : null}
            {d.genres.map(g => <em key={g}>{g}</em>)}
          </div>
        )}
        <div className="deal-price"><s>{d.was}</s><b>{d.price}</b>
          {d.difficulty && <span className={`deal-diff ${d.difficulty.tier}`} title="100% / platinum difficulty, 1-10">{d.difficulty.score}/10</span>}
        </div>
        {d.stores?.length > 0 && (
          <div className="deal-stores">
            {d.stores.map(s => <span key={s.id} className={`deal-store ${s.id}`} title={`${s.label}: ${s.price}`}>{s.label === 'PlayStation' ? 'PS Store' : s.label} -{s.discount}%</span>)}
          </div>
        )}
      </div>
    </a>
  )
}
