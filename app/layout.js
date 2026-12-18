import './globals.css'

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
  if (a && a !== 'auto' && a !== 'nerdcred') document.documentElement.dataset.accent = a;
} catch (e) {}
`

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
