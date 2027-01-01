import './globals.css'
import { Monoton } from 'next/font/google'
import { cookies } from 'next/headers'
import { adsenseClient } from '@/lib/ads'
import Tracker from '@/components/Tracker'
import PullToRefresh from '@/components/PullToRefresh'
import { siteUrl } from '@/lib/session'

// metadataBase: link previews (og:image and friends) point at the real site, read at request time from SITE_URL
export function generateMetadata() {
  return {
    metadataBase: new URL(siteUrl()),
    title: 'NerdCred: Achievement & Trophy Tracker for Steam, PlayStation, Xbox and RetroAchievements',
    description: 'Track every achievement and trophy from Steam, PlayStation, Xbox and RetroAchievements in one place. Find easy platinums, games on sale and what runs on your handheld, and earn cred.',
    alternates: { canonical: '/' },
    openGraph: { siteName: 'NerdCred', type: 'website', images: [{ url: '/icon-512.png', width: 512, height: 512 }] },
  }
}

const ACCENTS = ['steam', 'xbox', 'playstation', 'gog', 'retro']

// Runs before the page paints so the saved theme never flashes the wrong colours.
const themeScript = `
try {
  var t = localStorage.getItem('nerdcred-theme');
  if (t === 'light' || t === 'dark') {
    document.documentElement.dataset.theme = t;
    if (document.cookie.indexOf('nc_theme=' + t) < 0) document.cookie = 'nc_theme=' + t + '; path=/; max-age=31536000; samesite=lax; secure';
  }
  var a = localStorage.getItem('nerdcred-accent');
  var m = localStorage.getItem('nerdcred-main');
  if (m) document.documentElement.dataset.main = m;
  var acc = (a && a !== 'auto' && a !== 'nerdcred') ? a : ((!a || a === 'auto') && m) ? m : '';
  if (acc) document.documentElement.dataset.accent = acc; else delete document.documentElement.dataset.accent;
  if (document.cookie.indexOf('nc_accent=' + (acc || 'none')) < 0) document.cookie = 'nc_accent=' + (acc || 'none') + '; path=/; max-age=31536000; samesite=lax; secure';
} catch (e) {}
`

// The theme is kept in localStorage and mirrored to the nc_theme cookie, so the server can send
// every page already in the right theme (no flash, and nothing can fall back to dark).
// The neon NERDCRED wordmark in the header (self-hosted by Next at build time, no request to Google from visitors)
const neon = Monoton({ weight: '400', subsets: ['latin'], display: 'swap', variable: '--font-neon' })

export default async function RootLayout({ children }) {
  const jar = await cookies()
  const theme = jar.get('nc_theme')?.value === 'light' ? 'light' : 'dark'
  // Accent colour is mirrored to a cookie too, so every page arrives already tinted (no flip on navigation)
  const accentCookie = jar.get('nc_accent')?.value
  const accent = ACCENTS.includes(accentCookie) ? accentCookie : undefined
  return (
    <html lang="en" className={neon.variable} data-theme={theme} data-accent={accent} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Impact (Green Man Gaming affiliate network) site-ownership check: public by design, exactly as Impact gave it */}
        <meta name="impact-site-verification" value="ff458990-038b-42fc-bf40-40147e78a228" />
        {adsenseClient() && <script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient()}`} crossOrigin="anonymous" />}
      </head>
      <body><PullToRefresh />{children}<Tracker /></body>
    </html>
  )
}
