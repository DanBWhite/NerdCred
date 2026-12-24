// Small line icons (24x24, currentColor)
const I = ({ children, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
export const HomeIcon = p => <I {...p}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h5v-6h4v6h5V10" /></I>
export const CompassIcon = p => <I {...p}><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></I>
export const LibraryIcon = p => <I {...p}><rect x="4" y="4" width="4" height="16" rx="1" /><rect x="10" y="4" width="4" height="16" rx="1" /><path d="M16.5 5.5l3.5 1-3.5 13.5-3.4-1" /></I>
export const TrophyIcon = p => <I {...p}><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4" /><path d="M12 13v4M8 20h8" /></I>
export const StarIcon = p => <I {...p}><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" /></I>
export const GamepadIcon = p => <I {...p}><rect x="3" y="7" width="18" height="11" rx="4" /><path d="M8 11v3M6.5 12.5h3" /><circle cx="15.5" cy="11.5" r=".8" /><circle cx="17.5" cy="13.5" r=".8" /></I>
export const CheckIcon = p => <I {...p}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.5 2.5L16 9.5" /></I>
export const LinkIcon = p => <I {...p}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></I>
export const MenuIcon = p => <I {...p}><path d="M4 7h16M4 12h16M4 17h16" /></I>
export const SearchIcon = p => <I {...p}><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></I>
export const CloseIcon = p => <I {...p}><path d="M6 6l12 12M18 6L6 18" /></I>
export const ShieldIcon = p => <I {...p}><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" /></I>
export const HeartIcon = ({ filled, ...p }) => <I {...p}><path d="M12 20s-7-4.4-9-8.6C1.6 8.4 3.4 5 6.8 5c2 0 3.3 1.1 4.2 2.4h2C13.9 6.1 15.2 5 17.2 5c3.4 0 5.2 3.4 3.8 6.4C19 15.6 12 20 12 20z" fill={filled ? 'currentColor' : 'none'} /></I>
export const Chevron = () => <span className="chev" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg></span>
export const TagIcon = p => <I {...p}><path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8.5" r="1.5" /></I>
export const ChatIcon = p => <I {...p}><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9.5h8M8 12.5h5" /></I>
export const RankIcon = p => <I {...p}><path d="M4 20v-6h4v6M10 20V8h4v12M16 20v-9h4v9" /></I>
