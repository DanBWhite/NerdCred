import UserAvatar from './UserAvatar'

const n = x => Number(x || 0).toLocaleString()
const pct = p => (p == null ? '' : `${p < 1 ? p.toFixed(2) : p.toFixed(1)}% of players`)

// The shareable cred card (also used small on the dashboard)
export default function CredCard({ card: c }) {
  return (
    <article className={`cred-card theme-${c.theme}`}>
      <header className="cc-top">
        <UserAvatar user={c.user} size={56} />
        <div className="cc-who">
          <b>{c.name}</b>
          <span>{c.title}</span>
        </div>
        <div className="cc-level"><small>LVL</small>{c.level}</div>
      </header>
      <div className="cc-cred">
        <div className="cc-label">Total Nerd Cred{c.founding && <em>★ Founding Hunter</em>}</div>
        <div className="cc-big">{n(c.cred)}</div>
      </div>
      <div className="cc-stats">
        <div><b>{n(c.achievements)}</b><span>Achievements</span></div>
        <div><b>{n(c.games)}</b><span>Games</span></div>
        <div><b>{n(c.completions)}</b><span>100%</span></div>
        {c.platinums > 0 && <div><b>{n(c.platinums)}</b><span>Platinums</span></div>}
      </div>
      {c.pins.length > 0 && (
        <div className="cc-pins">
          {c.pins.map(p => (
            <div className="cc-pin" key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.icon ? <img src={p.icon} alt="" /> : <i />}
              <div><b>{p.name}</b><span>{p.game}{p.percent != null ? ` · ${pct(p.percent)}` : ''}</span></div>
            </div>
          ))}
        </div>
      )}
      <footer className="cc-foot">nerd<b>cred</b>.app</footer>
    </article>
  )
}
