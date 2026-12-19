'use client'

import { useEffect, useRef } from 'react'

// One real AdSense unit (only rendered once ADSENSE_CLIENT + ADSENSE_SLOT are set).
export default function AdUnit({ client, slot, w, h }) {
  const ref = useRef(null)
  useEffect(() => {
    if (ref.current?.dataset.loaded) return
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); ref.current.dataset.loaded = '1' } catch {}
  }, [])
  return <ins ref={ref} className="adsbygoogle" style={{ display: 'block', width: '100%', height: h, maxWidth: w }}
    data-ad-client={client} data-ad-slot={slot} data-full-width-responsive="true" />
}
