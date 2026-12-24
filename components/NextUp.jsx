'use client'

import { useState } from 'react'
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
export default function NextUp({ groups = [], id }) {
  const firstWithItems = groups.find(g => g.items.length)?.id || groups[0]?.id
  const [tab, setTab] = useState(firstWithItems)
  const group = groups.find(g => g.id === tab) || groups[0]
  if (!group) return null
  return (
    <section className="card nextup" id={id}>
      <div className="nu-head">
        <h3>Next up for you <span>{group.subtitle}</span></h3>
        <div className="seg nu-tabs" role="tablist">
          {groups.map(g => (
            <button key={g.id} role="tab" aria-selected={g.id === tab} className={g.id === tab ? 'on' : ''} onClick={() => setTab(g.id)}>
              {g.title}{g.items.length ? <i>{g.items.length}</i> : null}
            </button>
          ))}
        </div>
      </div>
      {group.items.length === 0 ? (
        <p className="empty">{EMPTY[group.id]}</p>
      ) : (
        <div className="next">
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
      )}
    </section>
  )
}

const EMPTY = {
  almost: 'Connect a platform and sync to see which games you’re closest to finishing.',
  series: 'Own two or more games from the same series and we’ll show you what’s next.',
  genre: 'We’re still learning your favourite genres — check back after your next sync.',
}
