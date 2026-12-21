import GameArt from './GameArt'

export const TROPHY_COLORS = { platinum: '#9fd4ff', gold: '#e6b84a', silver: '#c3c9d3', bronze: '#c9805a' }

export function Cup({ color, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill={color} d="M6 3h12v2h3v3a5 5 0 0 1-4.6 5A6 6 0 0 1 13 16.9V19h3v2H8v-2h3v-2.1A6 6 0 0 1 7.6 13 5 5 0 0 1 3 8V5h3V3zm0 4H5v1a3 3 0 0 0 1.3 2.5A6 6 0 0 1 6 9V7zm12 0v2a6 6 0 0 1-.3 1.5A3 3 0 0 0 19 8V7h-1z" />
    </svg>
  )
}

// Compact library row (PlayStation-app style): square art, name, trophy counts or achievement count, % and a thin bar
export default function GameRow({ g }) {
  const pct = g.total > 0 ? Math.round(g.progress * 100) : null
  const isPs = g.platform === 'playstation'
  return (
    <a className={`game-row${g.complete ? ' complete' : ''}${g.platinum ? ' plat' : ''}`} href={g.href}>
      <div className="gr-art">
        {g.art ? <GameArt sources={[g.art.capsule, g.art.header]} alt="" className="gr-img" fit="contain" />
               : <div className="art-fallback gr-img" />}
      </div>
      <div className="gr-body">
        <div className="gr-name">{g.name}</div>
        <div className="gr-mid">
          {g.trophies ? (
            <span className="gr-trophies">
              {Object.entries(g.trophies).map(([type, n]) => (
                <span key={type} className={n ? '' : 'none'} title={type}><Cup color={TROPHY_COLORS[type]} /><b>{n}</b></span>
              ))}
            </span>
          ) : (
            <span className="gr-meta">{g.total > 0 ? `${g.unlocked} / ${g.total} achievements` : 'No achievements'}</span>
          )}
          {pct != null && <div className="gr-pct">{pct}%</div>}
        </div>
        {pct != null && <div className="gr-bar"><i style={{ width: `${pct}%` }} /></div>}
        {(g.playtimeHours > 0 || g.cred > 0) && (
          <div className="gr-meta">
            {g.playtimeHours > 0 ? `${g.playtimeHours.toLocaleString()} h` : ''}{g.playtimeHours > 0 && g.cred > 0 ? ' · ' : ''}{g.cred > 0 ? `${g.cred.toLocaleString()} cred` : ''}
          </div>
        )}
      </div>
    </a>
  )
}
