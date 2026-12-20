'use client'

// Sort as a drop-down: submits a plain GET form, keeping the other filters as hidden fields
export default function SortSelect({ value, options, keep = {} }) {
  return (
    <form method="get" className="sort-select">
      {Object.entries(keep).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <label>
        <span>Sort</span>
        <select name="sort" defaultValue={value} onChange={e => e.target.form.submit()}>
          {options.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <noscript><button type="submit">Go</button></noscript>
    </form>
  )
}
