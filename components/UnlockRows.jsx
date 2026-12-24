import GameArt from './GameArt'
import { ago } from './ThreadList'

const pct = p => (p == null ? '' : ` · ${p < 1 ? p.toFixed(1) : Math.round(p)}%`)

// Recent unlocks as game rows (yours, or friends' with their name)
export function UnlockRows({ items, who = false }) {
  return (
    <div className="game-list">
      {items.map((u, i) => (
        <a key={i} className="game-row" href={u.href}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="gr-art">{u.icon ? <img className="gr-img" src={u.icon} alt="" /> : null}</div>
          <div className="gr-body">
            <div className="gr-name">{who ? `${u.who}: ${u.name}` : u.name}</div>
            <div className="gr-meta">{u.game}{pct(u.percent)} · {ago(u.at)}</div>
          </div>
        </a>
      ))}
    </div>
  )
}

// Wish-list games on sale
export function SaleRows({ items }) {
  return (
    <div className="game-list">
      {items.map(s => (
        <a key={s.href} className="game-row" href={s.href}>
          <div className="gr-art"><GameArt sources={[s.art?.capsule, s.art?.header]} alt="" className="gr-img" /></div>
          <div className="gr-body">
            <div className="gr-name">{s.name}</div>
            <div className="gr-meta"><span className="disc">-{s.discount}%</span> <s>{s.was}</s> <b className="today-price">{s.price}</b></div>
          </div>
        </a>
      ))}
    </div>
  )
}

// Next up picks as compact rows
export function PickRows({ items }) {
  return (
    <div className="game-list">
      {items.map(r => (
        <a key={r.id} className="game-row" href={r.href}>
          <div className="gr-art">{r.art ? <GameArt sources={[r.art.capsule, r.art.header, r.art.icon].filter(Boolean)} alt="" className="gr-img" /> : null}</div>
          <div className="gr-body">
            <div className="gr-name">{r.gameName}</div>
            <div className="gr-meta">{r.tag} · {r.reason}{r.cred ? ` · +${r.cred.toLocaleString()} cred` : ''}</div>
          </div>
        </a>
      ))}
    </div>
  )
}
