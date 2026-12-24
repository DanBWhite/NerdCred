'use client'

import { useRef } from 'react'

// Horizontally scrolling row with arrow buttons (swipe on touch screens).
export default function Rail({ title, subtitle, children, id }) {
  const ref = useRef(null)
  const scroll = dir => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: 'smooth' })
  return (
    <section className="rail" id={id}>
      <div className="rail-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="rail-arrows">
          <button onClick={() => scroll(-1)} aria-label="Scroll left">‹</button>
          <button onClick={() => scroll(1)} aria-label="Scroll right">›</button>
        </div>
      </div>
      <div className="rail-track" ref={ref}>{children}</div>
    </section>
  )
}
