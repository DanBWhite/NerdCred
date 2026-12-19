import './globals.css'
import { cookies } from 'next/headers'
import { adsenseClient } from '@/lib/ads'
import Tracker from '@/components/Tracker'

export const metadata = {
  title: 'NerdCred',
  description: 'Every achievement, every platform, one score. Track your games and compete with friends.',
}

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
  if (a && a !== 'auto' && a !== 'nerdcred') document.documentElement.dataset.accent = a;
  else if ((!a || a === 'auto') && m) document.documentElement.dataset.accent = m;
} catch (e) {}
`

// The theme is kept in localStorage and mirrored to the nc_theme cookie, so the server can send
// every page already in the right theme (no flash, and nothing can fall back to dark).
export default async function RootLayout({ children }) {
  const saved = (await cookies()).get('nc_theme')?.value
  const theme = saved === 'light' ? 'light' : 'dark'
  return (
    <html lang="en" data-theme={theme} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {adsenseClient() && <script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient()}`} crossOrigin="anonymous" />}
      </head>
      <body>{children}<Tracker /></body>
    </html>
  )
}
