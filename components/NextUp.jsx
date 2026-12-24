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
  // Each group is its own card (Almost there · Finish the series · Because you play …)
  if (shown.length === 0) return <section className="card nextup" id={id}><h3>Next up for you</h3><p className="empty">{EMPTY.almost}</p></section>
  return (
    <div className="nu-cards" id={id}>
      {shown.map(group => (
        <section className="card nextup nu-group" key={group.id}>
          <h3>{group.title} <span>{group.subtitle} · {group.items.length}</span></h3>
          {/* Same tiles as Explore's rows: square art, name and one line under it, cred and price at the bottom */}
          <div className="nu-row rail-track">
            {group.items.map(r => (
              <a className="capsule nu-tile" key={r.id} href={r.href} data-track={`recommendation: ${group.id}`}>
                {r.art ? <GameArt sources={[r.art.capsule, r.art.header, r.art.icon].filter(Boolean)} alt={r.gameName} className="capsule-img" want="portrait" /> : <div className="art-fallback capsule-img" />}
                <div className="capsule-info">
                  <div className="capsule-name">{r.gameName}</div>
                  <div className="capsule-meta">{r.reason}</div>
                  <div className="nu-foot">
                    {r.cred ? <span className="pts">+{r.cred.toLocaleString()} cred</span> : <span />}
                    <PriceTag price={r.price} />
                  </div>
                </div>
              </a>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

const EMPTY = {
  almost: 'Connect a platform and sync to see which games you’re closest to finishing.',
  series: 'Own two or more games from the same series and we’ll show you what’s next.',
  genre: 'We’re still learning your favourite genres — check back after your next sync.',
}
