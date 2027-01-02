import GameArt from './GameArt'
import PlatformLogo from './PlatformLogo'
import { mcTone } from '@/lib/format'

// One deal tile (art, -% badge, name, Metacritic + genres, was/now price). Used on Deals and Explore;
// `extra` goes over the art (Deals puts the wish-list heart there).
// A round icon per store the sale is at sits above the title (no per-store % chips); a Game Pass flag on the art; 
const STORE_NAMES = { steam: 'Steam', playstation: 'PlayStation Store', xbox: 'Xbox Store', nintendo: 'Nintendo eShop' }
const STORE_COLORS = { steam: '#66c0f4', playstation: '#3d8bff', xbox: '#3ddc84', nintendo: '#e60012' }

export default function DealCard({ d, track, extra = null }) {
  return (
    <a className="deal" href={d.href} data-track={track} {...(d.external ? { target: '_blank', rel: 'noopener noreferrer sponsored' } : {})}>
      {/* Square tile: the picture shown whole (no crop), any space around it filled with a blurred copy of the same art */}
      <div className="deal-art" style={d.art.capsule || d.art.header ? { '--art-bg': `url("${String(d.art.capsule || d.art.header).replace(/["\\]/g, '')}")` } : undefined}>
        <GameArt sources={[d.art.capsule, d.art.header]} alt={d.name} className="art-img" want="portrait" />
        <span className="disc deal-badge">-{d.discount}%</span>
        {d.gamePass && <span className="deal-pass" title="Also included with Xbox Game Pass">Game Pass</span>}
        {extra}
      </div>
      <div className="deal-body">
        {/* Where it's on sale: one round store icon per store, best deal first, above the title */}
        {d.stores?.length > 0 && (
          <span className="deal-store-icons">
            {d.stores.map(s => (
              <span key={s.id} className={`deal-store-icon ${s.id}`} title={`On sale at ${STORE_NAMES[s.id] || s.label}: ${s.price}`}>
            <PlatformLogo id={s.id} color={STORE_COLORS[s.id]} linked plain size={14} title={STORE_NAMES[s.id] || s.label} />
              </span>
            ))}
          </span>
        )}
        <b className="deal-name">{d.name}</b>
        {(d.metacritic || d.genres.length > 0) && (
          <div className="deal-meta">
            {d.metacritic ? <span className={`mc ${mcTone(d.metacritic)}`} title={d.scoreSource === 'critics' ? 'Critic score (IGDB)' : 'Metacritic'}>{d.metacritic}</span> : null}
            {d.genres.map(g => <em key={g}>{g}</em>)}
          </div>
        )}
        <div className="deal-price"><s>{d.was}</s><b>{d.price}</b>
          {d.difficulty && <span className={`deal-diff ${d.difficulty.tier}`} title="100% / platinum difficulty, 1-10">{d.difficulty.score}/10</span>}
        </div>
      </div>
    </a>
  )
}
