import GameArt from './GameArt'

export const TROPHY_COLORS = { platinum: '#9fd4ff', gold: '#e6b84a', silver: '#c3c9d3', bronze: '#c9805a' }

// Lighten (amt > 0) or darken (amt < 0) a #rrggbb colour
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16), t = amt < 0 ? 0 : 255, p = Math.abs(amt)
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (t - v) * p))
  return `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`
}

// A smooth, shaded trophy cup (PlayStation style): metallic gradient, shine, stem and base
export function Cup({ color, size = 22 }) {
  const id = `cup-${String(color).replace(/[^a-z0-9]/gi, '')}`
  const hi = shade(color, 0.55), lo = shade(color, -0.35)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={hi} />
          <stop offset=".5" stopColor={color} />
          <stop offset="1" stopColor={lo} />
        </linearGradient>
      </defs>
      <path d="M6.7 5.4H4.3v1.3a3.4 3.4 0 0 0 3.3 3.4M17.3 5.4h2.4v1.3a3.4 3.4 0 0 1-3.3 3.4" fill="none" stroke={`url(#${id})`} strokeWidth="1.7" strokeLinecap="round" />
      <path d="M6.4 3h11.2v4.6c0 3.5-2.5 6.2-5.6 6.2S6.4 11.1 6.4 7.6z" fill={`url(#${id})`} />
      <path d="M10.9 13.6h2.2v3.2h-2.2z" fill={lo} />
      <rect x="7.6" y="16.6" width="8.8" height="1.6" rx=".8" fill={color} />
      <rect x="6.8" y="18" width="10.4" height="3.2" rx="1" fill={`url(#${id})`} />
      <path d="M8.9 4.8v2.6c0 1.6.8 3 2 3.8" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.1" strokeLinecap="round" />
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
        {g.art ? <GameArt sources={[g.art.capsule, g.art.header]} alt="" className="gr-img" />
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
