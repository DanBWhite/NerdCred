// Web app manifest: name and icon when someone adds NerdCred to their phone's home screen
export default function manifest() {
  return {
    name: 'NerdCred',
    short_name: 'NerdCred',
    description: 'Your gaming achievements from every platform, in one place.',
    start_url: '/',
    display: 'standalone',
    background_color: '#07090f',
    theme_color: '#07090f',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  }
}
