'use client'

import { useEffect, useRef, useState } from 'react'

// Game artwork with graceful fallbacks: tall capsule -> wide header -> coloured tile with the name.
// Last resort for Steam games: /api/art/steam/<appid> redirects to the image address Steam's store gives us
// (newer games keep art at hashed URLs our guessed CDN paths miss).
function withSteamBackup(sources) {
  const list = sources.filter(Boolean)
  const appid = list.map(s => /\/apps\/(\d+)\//.exec(s)?.[1]).find(Boolean)
  return appid ? [...list, `/api/art/steam/${appid}`] : list
}

// Tall game tiles (Explore rows, deals) and square list thumbnails: a wide picture there would be cropped badly
const PORTRAIT = /\b(capsule-img|wide-img|challenge-art|gr-img)\b/   // gr-img: square list thumbnails prefer a tall cover too

export const shapeOf = (w, h) => {
  const r = w / h
  return r > 1.15 ? 'landscape' : r < 0.87 ? 'portrait' : 'square'
}

// Each picture is checked once it loads and tagged shape-landscape / shape-portrait / shape-square, so CSS can
// centre it whole for its own shape. In a tall tile a wide picture first tries the next source (a real tall cover);
// if none is tall, the last one is shown whole and centred instead of cropped.
export default function GameArt({ sources = [], alt, className = '', hideOnFail = false, want }) {
  const [i, setI] = useState(0)
  const [shape, setShape] = useState(null)
  const ref = useRef(null)
  const list = withSteamBackup(sources)
  const src = list[i]
  const portrait = want === 'portrait' || PORTRAIT.test(className)

  const measure = el => {
    if (!el?.naturalWidth) return
    const s = shapeOf(el.naturalWidth, el.naturalHeight)
    if (portrait && s === 'landscape' && i < list.length - 1) { setI(n => n + 1); return }
    setShape(s)
  }
  // A picture that finished loading before the page came alive fires no load event: check it here
  useEffect(() => { setShape(null); if (ref.current?.complete) measure(ref.current) }, [src]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!src) {
    if (hideOnFail) return null
    return <div className={`art-fallback ${className}`} aria-label={alt}><span>{alt}</span></div>
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={ref} className={`${className}${shape ? ` shape-${shape}` : ''}`} src={src} alt={alt} loading="lazy" decoding="async"
      onLoad={e => measure(e.currentTarget)} onError={() => setI(n => n + 1)} />
  )
}
