'use client'

// One row of drop-downs (e.g. Source and Sort) that submit a plain GET form, keeping other params as hidden fields
export default function FilterSelects({ fields, keep = {} }) {
  return (
    <form method="get" className="filter-selects">
      {Object.entries(keep).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      {fields.map(f => (
        <label key={f.name}>
          <span>{f.label}</span>
          <select name={f.name} defaultValue={f.value} onChange={e => e.target.form.submit()}>
            {f.options.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
      ))}
      <noscript><button type="submit">Go</button></noscript>
    </form>
  )
}
