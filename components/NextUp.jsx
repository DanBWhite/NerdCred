'use client'

import GameArt from './GameArt'

export function PriceTag({ price }) {
  if (!price) return null
  return (
    <span className="price">
      {price.discount ? <span className="disc">-{price.discount}%</span> : null}
      {price.was && <s>{price.was}</s>}
      <b>{price.text}</b>
    </span>
  )
}

// Recommendations, grouped: Almost there · Finish the series · Because you play <genre>.
// Each group is its own row that scrolls sideways (no tabs).
export default function NextUp({ groups = [], id }) {
  const shown = groups.filter(g => g.items.length)
  return (
    <section className="card nextup" id={id}>
      <h3>Next up for you</h3>
      {shown.length === 0 ? <p className="empty">{EMPTY.almost}</p> : shown.map(group => (
        <div className="nu-group" key={group.id}>
          <h4>{group.title} <span>{group.subtitle} · {group.items.length}</span></h4>
          <div className="nu-row">
            {group.items.map(r => (
              <a className="rec" key={r.id} href={r.href} data-track={`recommendation: ${r.tag}`}>
                <div className="art">
                  {r.art && <GameArt sources={[r.art.capsule, r.art.header, r.art.icon].filter(Boolean)} alt={r.gameName} className="art-img" want="portrait" />}
                  <span className="tag">{r.tag}</span>
                </div>
                <div className="body">
                  <div className="ti">{r.gameName}</div>
                  <div className="de">{r.reason}</div>
                  <div className="rec-foot">
                    {r.cred ? <span className="pts">+{r.cred.toLocaleString()} cred</span> : <span />}
                    <PriceTag price={r.price} />
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}

const EMPTY = {
  almost: 'Connect a platform and sync to see which games you’re closest to finishing.',
  series: 'Own two or more games from the same series and we’ll show you what’s next.',
  genre: 'We’re still learning your favourite genres — check back after your next sync.',
}
