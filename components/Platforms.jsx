import SyncButton from './SyncButton'

export default function Platforms({ platforms, lastSynced, signedIn }) {
  const shown = signedIn ? platforms : platforms.filter(p => p.linked)
  return (
    <section className="card">
      <h3>Your platforms <span>{lastSynced}</span></h3>
      <div className="plats">
        {shown.map(pl => {
          if (signedIn && !pl.linked) {
            return (
              <div className="plat add" key={pl.id}>
                <div className="name"><i className="dot" style={{ background: pl.color }} />{pl.name}{pl.beta && <span className="beta">Beta</span>}</div>
                {pl.available
                  ? <a className="connect" href={pl.id === 'playstation' ? '/link/playstation' : `/api/link/${pl.id}`}>+ Connect</a>
                  : <span className="soon-label">Coming soon</span>}
              </div>
            )
          }
          return (
            <div className="plat" key={pl.id}>
              <div className="name"><i className="dot" style={{ background: pl.color }} />{pl.name}{pl.beta && <span className="beta">Beta</span>}</div>
              <div className="n">{pl.count.toLocaleString()}</div>
              <div className="t">{pl.unit} · {pl.games} games</div>
              <div className="bar thin"><i style={{ width: `${Math.round(pl.progress * 100)}%` }} /></div>
              {signedIn && (pl.id === 'steam' || pl.id === 'playstation') && (
                <SyncButton platform={pl.id} initialStatus={pl.syncStatus} initialMessage={pl.syncMessage} />
              )}
            </div>
          )
        })}
        {!signedIn && <div className="plat add"><span className="soon-label">+ Connect</span></div>}
      </div>
    </section>
  )
}
