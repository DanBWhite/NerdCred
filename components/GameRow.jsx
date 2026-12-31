import TopTrophy from './TopTrophy'
import { hasTopTrophy } from '@/lib/topTrophy'
import GameArt from './GameArt'

export const TROPHY_COLORS = { platinum: '#9fd4ff', gold: '#e6b84a', silver: '#c3c9d3', bronze: '#c9805a' }

// Lighten (amt > 0) or darken (amt < 0) a #rrggbb colour
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16), t = amt < 0 ? 0 : 255, p = Math.abs(amt)
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (t - v) * p))
  return `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`
}

// A slim metallic trophy (our own design, in a clean console-trophy style): narrow cup, thin handles,
// thin stem and base, with a cylindrical metal gradient and a bright highlight
export function Cup({ color, size = 22 }) {
  const id = `cup-${String(color).replace(/[^a-z0-9]/gi, '')}`
  const hi = shade(color, 0.6), lo = shade(color, -0.4), glint = shade(color, 0.85)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={lo} />
          <stop offset=".3" stopColor={hi} />
          <stop offset=".42" stopColor={glint} />
          <stop offset=".6" stopColor={color} />
          <stop offset="1" stopColor={lo} />
        </linearGradient>
      </defs>
      <path d="M7.7 4.4H6.2a1.7 1.7 0 0 0 0 3.4h1.9M16.3 4.4h1.5a1.7 1.7 0 0 1 0 3.4h-1.9" fill="none" stroke={`url(#${id})`} strokeWidth="1.1" strokeLinecap="round" />
      <path d="M7.4 2.8h9.2v3.6c0 3.1-2 5.6-4.6 5.6S7.4 9.5 7.4 6.4z" fill={`url(#${id})`} />
      <rect x="11.3" y="11.8" width="1.4" height="5.2" fill={`url(#${id})`} />
      <rect x="9.2" y="16.8" width="5.6" height="1.2" rx=".6" fill={`url(#${id})`} />
      <rect x="8.2" y="18.6" width="7.6" height="2.4" rx=".5" fill={`url(#${id})`} />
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
            g.complete && hasTopTrophy(g.platform)
              ? <TopTrophy platform={g.platform} size={18} label />
              : <span className="gr-meta">{g.total > 0 ? (g.softcore != null ? `Hardcore ${g.unlocked} / ${g.total} · Softcore ${g.softcore} / ${g.total}` : `${g.unlocked} / ${g.total} achievements`) : 'No achievements'}</span>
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
