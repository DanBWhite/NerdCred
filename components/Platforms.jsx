import { Chevron } from './Icons'
import SyncButton from './SyncButton'
import PlatformLogo from './PlatformLogo'
import SyncAllButton from './SyncAllButton'

const SYNCABLE = ['steam', 'playstation', 'xbox', 'retro']

export default function Platforms({ platforms, lastSynced, signedIn }) {
  const shown = signedIn ? platforms : platforms.filter(p => p.linked)
  return (
    <details className="card plat-box">
      <summary>
        <h3>Your platforms <span>{lastSynced}</span></h3>
        <span className="plat-logos">
          {platforms.map(pl => (
            <PlatformLogo key={pl.id} id={pl.id} color={pl.color} linked={pl.linked}
              title={`${pl.name}: ${pl.linked ? 'connected' : 'not connected'}`} />
          ))}
        </span>
        <Chevron />
      </summary>
      {signedIn && <SyncAllButton platforms={platforms.filter(p => p.linked && SYNCABLE.includes(p.id)).map(p => p.id)} />}
      <div className="plats">
        {shown.map(pl => {
          if (signedIn && !pl.linked) {
            return (
              <div className="plat add" key={pl.id}>
                <div className="name"><i className="dot" style={{ background: pl.color }} /><span className="nm">{pl.name}</span>{pl.beta && <span className="beta">Beta</span>}</div>
                {pl.available
                  ? <a className="connect" href={pl.id === 'playstation' ? '/link/playstation' : pl.id === 'retro' ? '/link/retro' : `/api/link/${pl.id}`}>+ Connect</a>
                  : <span className="soon-label">Coming soon</span>}
              </div>
            )
          }
          return (
            <div className="plat" key={pl.id}>
              <div className="name"><i className="dot" style={{ background: pl.color }} /><span className="nm">{pl.name}</span>{pl.beta && <span className="beta">Beta</span>}</div>
              <div className="n">{pl.count.toLocaleString()}</div>
              <div className="t">{pl.unit} · {pl.games} games</div>
              <div className="bar thin"><i style={{ width: `${Math.round(pl.progress * 100)}%` }} /></div>
              {signedIn && SYNCABLE.includes(pl.id) && (
                <SyncButton platform={pl.id} initialStatus={pl.syncStatus} initialMessage={pl.syncMessage} />
              )}
            </div>
          )
        })}
        {!signedIn && <div className="plat add"><span className="soon-label">+ Connect</span></div>}
      </div>
    </details>
  )
}
