import './globals.css'
import { adsenseClient } from '@/lib/ads'

export const metadata = {
  title: 'NerdCred',
  description: 'Every achievement, every platform, one score. Track your games and compete with friends.',
}

// Runs before the page paints so the saved theme never flashes the wrong colours.
const themeScript = `
try {
  var t = localStorage.getItem('nerdcred-theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  var a = localStorage.getItem('nerdcred-accent');
  var m = localStorage.getItem('nerdcred-main');
  if (m) document.documentElement.dataset.main = m;
  if (a && a !== 'auto' && a !== 'nerdcred') document.documentElement.dataset.accent = a;
  else if ((!a || a === 'auto') && m) document.documentElement.dataset.accent = m;
} catch (e) {}
`

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {adsenseClient() && <script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient()}`} crossOrigin="anonymous" />}
      </head>
      <body>{children}</body>
    </html>
  )
}
