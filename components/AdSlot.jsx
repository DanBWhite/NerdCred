import AdUnit from './AdUnit'
import AdPreview from './AdPreview'
import { adsLive, adsenseClient, adsenseSlot, AD_SIZES } from '@/lib/ads'

// A clearly labelled ad spot. Real AdSense once it's configured; otherwise nothing,
// unless this browser has opened /ads/preview (then grey boxes show the layout).
export default function AdSlot({ kind }) {
  const size = AD_SIZES[kind]
  const sizes = size.mobile ? [[size, 'ad-desk'], [size.mobile, 'ad-mob']] : [[size, '']]
  if (!adsLive()) return <AdPreview kind={kind} sizes={sizes.map(([s, c]) => ({ w: s.w, h: s.h, label: s.label, cls: c }))} />
  return (
    <div className={`ad-slot ad-${kind}`} aria-label="Advertisement">
      <div className="ad-tag">Advertisement</div>
      {sizes.map(([s, c]) => (
        <div key={c || 'one'} className={`ad-box live ${c}`} style={{ width: s.w, maxWidth: '100%', minHeight: s.h }}>
          <AdUnit client={adsenseClient()} slot={adsenseSlot()} w={s.w} h={s.h} />
        </div>
      ))}
    </div>
  )
}
