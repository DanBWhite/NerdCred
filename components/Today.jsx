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
      </div>
      {t.sales.length > 0 && (
        <div className="today-block">
          <span className="today-kicker">On sale from your wish list</span>
          <div className="game-list">
            {t.sales.map(s => (
              <a key={s.href} className="game-row" href={s.href} data-track="today: sale">
                <div className="gr-art"><GameArt sources={[s.art?.capsule, s.art?.header]} alt="" className="gr-img" want="portrait" /></div>
                <div className="gr-body">
                  <div className="gr-name">{s.name}</div>
                  <div className="gr-meta"><span className="disc">-{s.discount}%</span> <s>{s.was}</s> <b className="today-price">{s.price}</b></div>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
      {[['Your latest unlocks', t.mine, false], ['Friends just earned', t.friends, true]].map(([label, list, who]) => list.length > 0 && (
        <div className="today-block" key={label}>
          <span className="today-kicker">{label}</span>
          <div className="game-list">
            {list.map((u, i) => (
              <a key={i} className="game-row" href={u.href}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <div className="gr-art gr-square">{u.icon ? <img className="gr-img" src={u.icon} alt="" /> : null}</div>
                <div className="gr-body">
                  <div className="gr-name">{who ? `${u.who}: ${u.name}` : u.name}</div>
                  <div className="gr-meta">{u.game}{pct(u.percent)} · {ago(u.at)}</div>
                </div>
              </a>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}
