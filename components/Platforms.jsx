import { PLATFORMS } from '@/lib/data'

export default function Platforms() {
  return (
    <section className="card">
      <h3>Your platforms <span>Synced 4 min ago</span></h3>
      <div className="plats">
        {PLATFORMS.map(pl => (
          <div className="plat" key={pl.id}>
            <div className="name"><i className="dot" style={{ background: pl.color }} />{pl.name}</div>
            <div className="n">{pl.count.toLocaleString()}</div>
            <div className="t">{pl.unit} · {pl.games} games</div>
            <div className="bar thin"><i style={{ width: `${Math.round(pl.progress * 100)}%` }} /></div>
          </div>
        ))}
        <button className="plat add">+ Connect</button>
      </div>
    </section>
  )
}
