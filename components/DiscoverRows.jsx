import GameArt from './GameArt'
import Rail from './Rail'

// Rows of game capsules for Explore ("For you" and world picks)
export default function DiscoverRows({ rows }) {
  return rows.map(r => (
    <Rail key={r.id} title={r.title}
      subtitle={r.href ? <>{r.subtitle} · <a href={r.href}>See the whole series →</a></> : r.subtitle}>
      {r.items.map(g => (
        <a className="capsule" key={g.appid} href={g.href} data-track={`explore ${r.id}`}>
          <GameArt sources={[g.capsule, g.header]} alt={g.name} className="capsule-img" fit="contain" />
          {g.discount > 0 && <span className="capsule-rank disc">-{g.discount}%</span>}
          <div className="capsule-info">
            <div className="capsule-name">{g.name}</div>
            <div className="capsule-meta">
              {g.price && <span>{g.price}</span>}
              {g.metacritic ? <span className={`mc ${g.metacritic >= 75 ? 'good' : g.metacritic >= 50 ? 'ok' : 'bad'}`} title="Metacritic">{g.metacritic}</span> : null}
            </div>
          </div>
        </a>
      ))}
    </Rail>
  ))
}
