'use client'
import { useRef, useState } from 'react'

// Deals filters behind a "Filters" button: it opens a pop-up with every filter but Platform (which stays as store
// bubbles on the page). Pick what you want; closing the pop-up (Done, ×, Esc or tapping outside) applies the picks
// by reloading /deals, and the page shows them as removable pills. Price ranges stack (tap to toggle each).
// f = the current filters; groups = [{ key, label, options: [[value, text]], multi }]; count = filters on now
export const dealsHref = next => {
  const q = Object.entries(next)
    .map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : v])
    .filter(([k, v]) => v && v !== '0' && !(k === 'sort' && v === 'discount')).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')
  return q ? `/deals?${q}` : '/deals'
}

export default function DealFilters({ f, groups, count = 0 }) {
  const ref = useRef(null)
  const [draft, setDraft] = useState(f)
  const open = () => { setDraft(f); ref.current?.showModal() }
  const apply = () => {
    const before = dealsHref(f), after = dealsHref(draft)
    if (after !== before) window.location.assign(after)
  }
  const set = (key, value) => setDraft(d => ({ ...d, [key]: value }))
  const toggle = (key, value) => setDraft(d => {
    const list = d[key] || []
    return { ...d, [key]: list.includes(value) ? list.filter(x => x !== value) : [...list, value] }
  })
  return (
    <>
      <button type="button" className={`chip deal-filters-btn${count ? ' on' : ''}`} onClick={open} aria-haspopup="dialog">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
        Filters{count ? ` · ${count}` : ''}
      </button>
      {/* Closing it any way (Done, ×, Esc, outside) applies the picks */}
      <dialog ref={ref} className="deal-modal" aria-label="Deal filters" onClose={apply}
        onClick={e => { if (e.target === ref.current) ref.current.close() }}>
        <div className="deal-modal-body">
          <div className="deal-modal-head">
            <h2>Filters</h2>
            <button type="button" className="deal-modal-x" onClick={() => ref.current.close()} aria-label="Close and apply">×</button>
          </div>
          {groups.map(g => g.multi ? (
            <div key={g.key} className="deal-modal-group">
              <span className="flabel">{g.label}</span>
              <div className="deal-modal-chips">
                {g.options.map(([v, t]) => {
                  const on = (draft[g.key] || []).includes(v)
                  return <button key={v} type="button" className={`chip${on ? ' on' : ''}`} aria-pressed={on} onClick={() => toggle(g.key, v)}>{t}</button>
                })}
              </div>
            </div>
          ) : (
            <label key={g.key} className="deal-modal-group">
              <span className="flabel">{g.label}</span>
              <select value={String(draft[g.key] ?? '')} onChange={e => set(g.key, e.target.value)}>
                {g.options.map(([v, t]) => <option key={v} value={String(v)}>{t}</option>)}
              </select>
            </label>
          ))}
          <div className="deal-modal-foot">
            <button type="button" className="clear" onClick={() => setDraft(d => ({ store: d.store, sort: d.sort, price: [] }))}>Reset</button>
            <button type="button" className="btn-primary" onClick={() => ref.current.close()}>Done</button>
          </div>
        </div>
      </dialog>
    </>
  )
}
