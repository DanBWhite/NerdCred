'use client'

import { useEffect, useRef, useState } from 'react'

// Horizontal strip of screenshots, each shown whole at its own shape; tap one to open it full screen (arrows / swipe / Esc)
export default function GameGallery({ images = [], name }) {
  const [open, setOpen] = useState(-1)
  const dlg = useRef(null)
  const touch = useRef(null)
  const show = i => { setOpen(i); dlg.current?.showModal?.() }
  const close = () => { dlg.current?.close?.(); setOpen(-1) }
  const step = d => setOpen(i => (i + d + images.length) % images.length)
  useEffect(() => {
    if (open < 0) return
    const onKey = e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  if (!images.length) return null
  return (
    <section className="card gp-gallery" aria-label={`${name} screenshots`}>
      <div className="gal-strip">
        {images.map((im, i) => (
          <button key={im.thumb} type="button" className="gal-thumb" onClick={() => show(i)} aria-label={`Open screenshot ${i + 1} of ${images.length}`}>
            <img src={im.thumb} alt="" loading="lazy" height="180" width={im.w && im.h ? Math.round(180 * im.w / im.h) : undefined} />
          </button>
        ))}
      </div>
      <dialog ref={dlg} className="gal-dialog" onClose={() => setOpen(-1)} onClick={e => { if (e.target === dlg.current) close() }}
        onTouchStart={e => { touch.current = e.touches[0].clientX }}
        onTouchEnd={e => { const dx = e.changedTouches[0].clientX - (touch.current ?? 0); if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1) }}>
        {open >= 0 && (
          <>
            <img src={images[open].full} alt={`${name} screenshot ${open + 1}`} className="gal-full" />
            <button type="button" className="gal-nav gal-prev" onClick={() => step(-1)} aria-label="Previous"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg></button>
            <button type="button" className="gal-nav gal-next" onClick={() => step(1)} aria-label="Next"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></button>
            <button type="button" className="gal-close" onClick={close} aria-label="Close"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
            <span className="gal-count">{open + 1} / {images.length}</span>
          </>
        )}
      </dialog>
    </section>
  )
}
