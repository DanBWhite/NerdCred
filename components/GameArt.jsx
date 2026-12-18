'use client'

import { useState } from 'react'

// Game artwork with graceful fallbacks: tall capsule -> wide header -> coloured tile with the name.
export default function GameArt({ sources = [], alt, className = '' }) {
  const [i, setI] = useState(0)
  const src = sources.filter(Boolean)[i]
  if (!src) {
    return <div className={`art-fallback ${className}`} aria-label={alt}><span>{alt}</span></div>
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={src} alt={alt} loading="lazy" decoding="async" onError={() => setI(n => n + 1)} />
  )
}
