// A My cred drop-down: tap to open a short preview (2-3 items) with "See more" to the full page
export default function MiniSection({ title, subtitle, count, href, more = 'See more', children, track }) {
  return (
    <details className="card mini">
      <summary>
        <h3>{title}{subtitle ? <span>{subtitle}</span> : null}</h3>
        {count != null && <i className="mini-count">{count}</i>}
        <span className="mini-chev" aria-hidden="true">▾</span>
      </summary>
      <div className="mini-body">
        {children}
        {href && <a className="mini-more" href={href} data-track={track ? `mycred: ${track} more` : undefined}>{more} →</a>}
      </div>
    </details>
  )
}
