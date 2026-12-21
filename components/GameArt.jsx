'use client'

import { useState } from 'react'

// Game artwork with graceful fallbacks: tall capsule -> wide header -> coloured tile with the name.
// Last resort for Steam games: /api/art/steam/<appid> redirects to the image address Steam's store gives us
// (newer games keep art at hashed URLs our guessed CDN paths miss).
// Steam games try their IGDB cover first (/api/art/cover/<appid>, 404 until it's known), then Steam's own art.
function withSteamBackup(sources) {
  const list = sources.filter(Boolean)
  const appid = list.map(s => /\/apps\/(\d+)\//.exec(s)?.[1]).find(Boolean)
  return appid ? [`/api/art/cover/${appid}`, ...list, `/api/art/steam/${appid}`] : list
}

// fit="contain": show the whole picture inside the (square) box, centred, on a blurred copy of itself, so cover
// art is never cropped off-centre.
export default function GameArt({ sources = [], alt, className = '', hideOnFail = false, fit = 'cover' }) {
  const [i, setI] = useState(0)
  const src = withSteamBackup(sources)[i]
  if (!src) {
    if (hideOnFail) return null
    return <div className={`art-fallback ${className}`} aria-label={alt}><span>{alt}</span></div>
  }
  if (fit === 'contain') {
    return (
      <span className={`art-fit ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="art-fit-bg" src={src} alt="" aria-hidden="true" loading="lazy" decoding="async" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="art-fit-img" src={src} alt={alt} loading="lazy" decoding="async" onError={() => setI(n => n + 1)} />
      </span>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={src} alt={alt} loading="lazy" decoding="async" onError={() => setI(n => n + 1)} />
  )
}
