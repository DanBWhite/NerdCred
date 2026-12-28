// The NerdCred badge: a hexagon in the theme colour, with a symbol for the part of the site you're in.
// games: D-pad with arrow tips (the whole site today) · books: open book · movies: play button · main: tick (spare)
const HEX = '20,2 35.6,11 35.6,29 20,38 4.4,29 4.4,11'

// Every page is part of the games catalog for now; Books and Movies sections will map to their own badge
export const SECTION_FOR = {}
export const DEFAULT_SECTION = 'games'

// neon: the header's neon-sign version (glass tubes: a coloured tube with a white-hot core, glowing in the
// member's platform colour via --accent; the trophy, centred and a little smaller, is a white tube with a white glow,
// so it looks right whatever the platform colour). Only the games badge has a neon version.
// A trophy, not the D-pad: a plus in a hexagon read like a first-aid sign. Our own chunky cup, not PlayStation's.
export const NEON_TROPHY = 'M15.52 13.28H24.48V17.12Q24.48 21.6 20 22.24Q15.52 21.6 15.52 17.12ZM15.52 14.56H12.64Q12.64 18.4 15.84 18.72M24.48 14.56H27.36Q27.36 18.4 24.16 18.72M20 22.24V24.8M16.8 26.72H23.2M17.76 26.72V24.8H22.24V26.72'
function NeonBadge({ size }) {
  const dpad = NEON_TROPHY
  return (
    <svg className="brand-badge neon" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <polygon points={HEX} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
      <polygon points={HEX} fill="none" stroke="#fff" strokeWidth=".9" strokeLinejoin="round" opacity=".85" />
      <path className="neon-trophy" d={dpad} fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

export default function BrandBadge({ section = DEFAULT_SECTION, size = 26, neon = false }) {
  if (neon && section === 'games') return <NeonBadge size={size} />
  return (
    <svg className="brand-badge" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <polygon points={HEX} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      {section === 'games' ? (
        <>
          <path d="M17 11h6v6h6v6h-6v6h-6v-6h-6v-6h6z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M20 12.2l1.6 2.2h-3.2zM20 27.8l1.6-2.2h-3.2zM12.2 20l2.2-1.6v3.2zM27.8 20l-2.2-1.6v3.2z" fill="var(--bg, #0b0d12)" />
        </>
      ) : section === 'books' ? (
        <path d="M20 15.5c-2.6-1.6-5.4-2-8.5-1.5v11.5c3.1-.5 5.9-.1 8.5 1.5c2.6-1.6 5.4-2 8.5-1.5V14c-3.1-.5-5.9-.1-8.5 1.5zM20 15.5v11.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
      ) : section === 'movies' ? (
        <path d="M16.5 13.5L27 20l-10.5 6.5z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      ) : (
        <polyline points="12,20 18,26 28,15" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  )
}
