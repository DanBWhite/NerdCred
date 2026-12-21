import GameArt from './GameArt'
import { ago } from './ThreadList'

const pct = p => (p == null ? '' : ` · ${p < 1 ? p.toFixed(1) : Math.round(p)}%`)

// "Today" on My cred: fresh things each visit. Sections with nothing in them are left out.
export default function Today({ t }) {
  if (!t) return null
  const empty = !t.tonight && !t.mine.length && !t.friends.length && !t.sales.length
  if (empty) return null
  return (
    <section className="card today">
      <h3>Today</h3>
      <div className="today-grid">
        {t.tonight && (
          <a className="today-tonight" href={t.tonight.href} data-track="today: tonight">
            <span className="today-kicker">Knock this out tonight</span>
            <b>{t.tonight.gameName}</b>
            <span className="muted">{t.tonight.reason}</span>
            {t.tonight.cred ? <span className="pts">+{t.tonight.cred.toLocaleString()} cred to 100%</span> : null}
          </a>
        )}
        {t.sales.length > 0 && (
          <div className="today-block">
            <span className="today-kicker">On sale from your wish list</span>
            {t.sales.map(s => (
              <a key={s.href} className="today-row" href={s.href} data-track="today: sale">
                <GameArt sources={[s.art?.header]} alt="" className="today-art" />
                <span className="today-text"><b>{s.name}</b><span><span className="disc">-{s.discount}%</span> <s>{s.was}</s> {s.price}</span></span>
              </a>
            ))}
          </div>
        )}
        {t.mine.length > 0 && (
          <div className="today-block">
            <span className="today-kicker">Your latest unlocks</span>
            {t.mine.map((u, i) => (
              <a key={i} className="today-row" href={u.href}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {u.icon ? <img className="today-icon" src={u.icon} alt="" /> : <i className="today-icon" />}
                <span className="today-text"><b>{u.name}</b><span>{u.game}{pct(u.percent)} · {ago(u.at)}</span></span>
              </a>
            ))}
          </div>
        )}
        {t.friends.length > 0 && (
          <div className="today-block">
            <span className="today-kicker">Friends just earned</span>
            {t.friends.map((u, i) => (
              <a key={i} className="today-row" href={u.href}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {u.icon ? <img className="today-icon" src={u.icon} alt="" /> : <i className="today-icon" />}
                <span className="today-text"><b>{u.who}: {u.name}</b><span>{u.game}{pct(u.percent)} · {ago(u.at)}</span></span>
              </a>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
