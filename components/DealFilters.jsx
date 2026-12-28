'use client'

// Deals filters as drop-downs (everything but Platform, which stays as store bubbles). Picking an option reloads
// the page with it; the picks show as pills under the row (rendered by the page). Price stacks: each pick adds a range.
// f = the current filters; groups = [{ key, label, options: [[value, text]], multi }]
export const dealsHref = next => {
  const q = Object.entries(next)
    .map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : v])
    .filter(([k, v]) => v && !(k === 'sort' && v === 'discount')).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')
  return q ? `/deals?${q}` : '/deals'
}

export default function DealFilters({ f, groups }) {
  const go = (key, value, multi) => {
    if (multi && !value) return
    const v = value === '0' ? '' : value          // "Any" discount / score
    const next = { ...f, [key]: multi ? [...(f[key] || []), v] : v }
    window.location.assign(dealsHref(next))
  }
  return (
    <div className="deal-selects">
      {groups.map(g => {
        const opts = g.multi ? g.options.filter(([v]) => !(f[g.key] || []).includes(v)) : g.options
        if (g.multi && !opts.length) return null
        return (
          <label key={g.key} className={`deal-select${!g.multi && f[g.key] && String(f[g.key]) !== String(g.options[0]?.[0]) ? ' on' : ''}`}>
            <span>{g.label}</span>
            <select value={g.multi ? '' : String(f[g.key] ?? '')} onChange={e => go(g.key, e.target.value, g.multi)}>
              {g.multi && <option value="">Add…</option>}
              {opts.map(([v, t]) => <option key={v} value={String(v)}>{t}</option>)}
            </select>
          </label>
        )
      })}
    </div>
  )
}
