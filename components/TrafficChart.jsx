// Simple server-rendered bar chart: visitors (bars) and page views (line), last 30 days or 12 weeks.
export default function TrafficChart({ data, range }) {
  const W = 720, H = 200, P = 28
  const maxV = Math.max(1, ...data.map(d => d.views), ...data.map(d => d.visitors))
  const bw = (W - P * 2) / data.length
  const y = v => H - P - (v / maxV) * (H - P * 2)
  const label = d => new Date(d.bucket).toLocaleDateString('en-US', range === 'week' ? { month: 'short', day: 'numeric' } : { month: 'numeric', day: 'numeric' })
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${P + i * bw + bw / 2},${y(d.views)}`).join(' ')
  return (
    <svg className="traffic" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Visitors and page views">
      {[0, 0.5, 1].map(f => <line key={f} x1={P} x2={W - P} y1={y(maxV * f)} y2={y(maxV * f)} className="grid" />)}
      <text x={P} y={y(maxV) - 6} className="axis">{maxV}</text>
      {data.map((d, i) => (
        <g key={i}>
          <rect x={P + i * bw + 2} y={y(d.visitors)} width={Math.max(1, bw - 4)} height={H - P - y(d.visitors)} className="bar"><title>{`${label(d)}: ${d.visitors} visitors, ${d.views} views`}</title></rect>
          {(i % Math.ceil(data.length / 8) === 0 || i === data.length - 1) && <text x={P + i * bw + bw / 2} y={H - 8} className="axis" textAnchor="middle">{label(d)}</text>}
        </g>
      ))}
      <path d={line} className="views" />
    </svg>
  )
}
