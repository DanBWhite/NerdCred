import PlatformLogo from './PlatformLogo'

// Source filter as a centred row of platform chips (logo + name), like the Deals page: "All" plus each platform
// you've linked. Plain links, so it works without JavaScript. hrefFor(id) builds the link ('' = All).
const NAMES = { steam: 'Steam', playstation: 'PlayStation', xbox: 'Xbox', gog: 'GOG', retro: 'RetroAchievements' }
const COLORS = { steam: '#66c0f4', playstation: '#3d8bff', xbox: '#3ddc84', gog: '#a855f7', retro: '#f5b335' }

export default function PlatformPicker({ linked, value, hrefFor, track }) {
  if (linked.length < 2) return null
  return (
    <nav className="plat-picker" aria-label="Platform">
      <a className={`chip${!value ? ' on' : ''}`} href={hrefFor('')} aria-current={!value ? 'true' : undefined}
        data-track={track ? `${track}: platform all` : undefined}>All</a>
      {linked.map(id => (
        <a key={id} className={`chip plat-chip${value === id ? ' on' : ''}`} href={hrefFor(id)} aria-current={value === id ? 'true' : undefined}
          data-track={track ? `${track}: platform ${id}` : undefined}>
          <PlatformLogo id={id} color={COLORS[id]} linked size={16} title={NAMES[id] || id} />{NAMES[id] || id}
        </a>
      ))}
    </nav>
  )
}
