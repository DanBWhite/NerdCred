'use client'

import { useEffect, useState } from 'react'

// Grey placeholder ad boxes, only for browsers that opened /ads/preview.
export default function AdPreview({ kind, sizes }) {
  const [on, setOn] = useState(false)
  useEffect(() => { setOn(/(?:^|;\s*)nc_adpreview=1/.test(document.cookie)) }, [])
  if (!on) return null
  return (
    <div className={`ad-slot ad-${kind}`} aria-label="Advertisement placeholder">
      <div className="ad-tag">Advertisement</div>
      {sizes.map(s => (
        <div key={s.cls || 'one'} className={`ad-box ${s.cls}`} style={{ width: s.w, maxWidth: '100%', height: s.h }}><span>Ad · {s.label}</span></div>
      ))}
    </div>
  )
}
