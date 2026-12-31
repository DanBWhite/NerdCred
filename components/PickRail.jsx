import GameArt from './GameArt'
import Rail from './Rail'
import { steamArt } from '@/lib/art'

// A scrolling row of up to 10 game tiles (same tiles as Explore); used by Retro Corner and the handheld pages
export default function PickRail({ title, subtitle, items, extra }) {
  if (!items?.length) return null
  return (
    <Rail title={title} subtitle={subtitle}>
      {items.map((g, i) => (
        <a className="capsule" key={`${g.name}-${i}`} href={g.href}>
          <GameArt sources={[g.appid && steamArt(g.appid).capsule, g.art].filter(Boolean)} alt={g.name} className="capsule-img" />
          {extra?.(g)}
          <div className="capsule-info">
            <div className="capsule-name">{g.name}</div>
            <div className="capsule-meta">{g.label}</div>
          </div>
        </a>
      ))}
    </Rail>
  )
}
