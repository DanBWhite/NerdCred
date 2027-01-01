'use client'
import { useState } from 'react'

// A My cred section: shows 4 items on desktop (2 across) and 2 on phones; "Show more" opens up to 10 right here,
// then "See more" goes to the full page. first = items 1-4, rest = items 5-10 (both rendered on the server).
// On phones items 3-4 are hidden by CSS until opened, so a section with 3-4 items still gets a phone-only "Show more".
export default function MiniSection({ title, subtitle, count, href, first, rest, empty, track, firstCount = 0 }) {
  const [open, setOpen] = useState(false)
  const phoneMore = !rest && firstCount > 2
  return (
    <section className={`card mini${open ? ' open' : ''}`}>
      <div className="mini-head">
        <h3>{title}{subtitle ? <span>{subtitle}</span> : null}</h3>
        {count ? <i className="mini-count">{count}</i> : null}
      </div>
      {first || <p className="empty">{empty}</p>}
      {open && rest}
      <div className="mini-foot">
        {(rest || phoneMore) && <button type="button" className={`mini-toggle${phoneMore ? ' phone-only' : ''}`} onClick={() => setOpen(o => !o)} aria-expanded={open} data-track={track ? `mycred: ${track} ${open ? 'less' : 'more'}` : undefined}>{open ? 'Show less' : 'Show more'}<svg className={`mini-chev${open ? ' up' : ''}`} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></button>}
        {href && (open || !rest) && <a className="mini-more" href={href} data-track={track ? `mycred: ${track} see more` : undefined}>See more →</a>}
      </div>
    </section>
  )
}
