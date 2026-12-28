import { Chevron } from './Icons'

// Game page "DLC & add-ons" drop-down: the game's add-ons, expansions and currency packs on sale in the PlayStation
// Store. Starts closed (big games have dozens) with an "On sale" banner; opens to a scrolling list linking to the store.
export default function AddOnDeals({ items }) {
  const best = Math.max(...items.map(i => i.discount || 0))
  return (
    <details className="card collapsible addon-deals">
      <summary>
        <h3>DLC &amp; add-ons</h3>
        <span className="gp-sum">
          <span className="sale-banner">On sale{best ? ` · up to -${best}%` : ''}</span>
          <em>{items.length} item{items.length === 1 ? '' : 's'}</em>
          <Chevron />
        </span>
      </summary>
      <ul className="addon-list">
        {items.map(i => (
          <li key={i.productId}>
            {i.image ? <img src={`${i.image}${i.image.includes('?') ? '&' : '?'}w=120`} alt="" loading="lazy" /> : <span className="addon-img" />}
            <div className="addon-main">
              <b>{i.name}</b>
              <span className="muted small">{i.kindLabel}{i.consoles?.length ? ` · ${i.consoles.join(' / ')}` : ''}</span>
            </div>
            <div className="addon-price">
              {i.discount ? <em className="disc">-{i.discount}%</em> : null}
              {i.was && i.was !== i.now ? <s>{i.was}</s> : null}
              <b>{i.now}</b>
            </div>
            <a className="st-go" href={i.url} target="_blank" rel="noopener noreferrer sponsored" data-track="addon: ps store">View →</a>
          </li>
        ))}
      </ul>
      <p className="muted small">On sale in the PlayStation Store (US), refreshed daily.</p>
    </details>
  )
}
