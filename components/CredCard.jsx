import UserAvatar from './UserAvatar'
import { pctText } from '@/lib/format'

const n = x => Number(x || 0).toLocaleString()
const pct = p => (p == null ? '' : `${pctText(p)}% of players`)

// The shareable cred card (also used small on the dashboard)
// `links` (on My cred): stat tiles link to your pages; `children` renders inside the card under the stats.
export default function CredCard({ card: c, links = false, children = null }) {
  const Tile = ({ href, value, label }) => links && href
    ? <a href={href}><b>{n(value)}</b><span>{label}</span></a>
    : <div><b>{n(value)}</b><span>{label}</span></div>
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
        <div className="cc-label">Total Nerd Cred{c.founding && <em>★ Founding Hunter</em>}{c.dayOne > 0 && <em className="cc-dayone" title="Unlocked achievements in the first week after a game's release">⚡ Day One Hunter{c.dayOne > 1 ? ` ×${c.dayOne}` : ''}</em>}</div>
        <div className="cc-big">{n(c.cred)}</div>
      </div>
      <div className="cc-stats">
        <Tile href="/me/achievements" value={c.achievements} label="Achievements" />
        <Tile href="/me/games" value={c.games} label="Games" />
        <Tile href="/me/achievements?view=completed" value={c.completions} label="100%" />
        {c.platinums > 0 && <Tile href="/me/games?platform=playstation&show=platinum" value={c.platinums} label="Platinums" />}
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
      {children}
      <footer className="cc-foot">nerd<b>cred</b>.app</footer>
    </article>
  )
}
