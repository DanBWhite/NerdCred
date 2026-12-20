'use client'

import { useState } from 'react'

// Game artwork with graceful fallbacks: tall capsule -> wide header -> coloured tile with the name.
// Last resort for Steam games: /api/art/steam/<appid> redirects to the image address Steam's store gives us
// (newer games keep art at hashed URLs our guessed CDN paths miss).
function withSteamBackup(sources) {
  const list = sources.filter(Boolean)
  const appid = list.map(s => /\/apps\/(\d+)\//.exec(s)?.[1]).find(Boolean)
  return appid ? [...list, `/api/art/steam/${appid}`] : list
}

export default function GameArt({ sources = [], alt, className = '', hideOnFail = false }) {
  const [i, setI] = useState(0)
  const src = withSteamBackup(sources)[i]
  if (!src) {
    if (hideOnFail) return null
    return <div className={`art-fallback ${className}`} aria-label={alt}><span>{alt}</span></div>
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={src} alt={alt} loading="lazy" decoding="async" onError={() => setI(n => n + 1)} />
  )
}
