// The NerdCred badge: a hexagon in the theme colour, with a symbol for the part of the site you're in.
// main: tick (My cred, profile, card) · games: controller · books: open book · movies: play button
const HEX = '20,2 35.6,11 35.6,29 20,38 4.4,29 4.4,11'

export const SECTION_FOR = {
  dashboard: 'main', profile: 'main', card: 'main',
  explore: 'games', deals: 'games', library: 'games', achievements: 'games', wishlist: 'games', game: 'games',
}

export default function BrandBadge({ section = 'main', size = 26 }) {
  return (
    <svg className="brand-badge" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <polygon points={HEX} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      {section === 'games' ? (
        <g stroke="currentColor" strokeLinecap="round">
          <rect x="10.5" y="15" width="19" height="11" rx="5.5" fill="none" strokeWidth="2.6" />
          <line x1="13.8" y1="20.5" x2="18" y2="20.5" strokeWidth="2.2" />
          <line x1="15.9" y1="18.4" x2="15.9" y2="22.6" strokeWidth="2.2" />
          <circle cx="24.6" cy="19.4" r="1.4" fill="currentColor" stroke="none" />
          <circle cx="22.8" cy="22.2" r="1.4" fill="currentColor" stroke="none" />
        </g>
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
