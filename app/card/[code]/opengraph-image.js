import { ImageResponse } from 'next/og'
import { cardFor, rankFor, cardPreviewExtras } from '@/lib/card'
import { NEON_TROPHY } from '@/components/BrandBadge'

// The picture that pops up when someone pastes a NerdCred card link into Discord, X, iMessage and the like:
// built on the fly for each member (1200×630). Name, cred, rank, level, their top-trophy count in their main
// platform's colour, and the platforms they've linked, on the neon synthwave look. Private profiles get the plain logo.
export const alt = 'NerdCred card'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const dynamic = 'force-dynamic'

const n = x => Number(x || 0).toLocaleString('en-US')
const PINK = '#ff4fa3'

function Badge({ color, px }) {
  const hex = '20,2 35.6,11 35.6,29 20,38 4.4,29 4.4,11'
  const dpad = NEON_TROPHY
  return (
    <svg width={px} height={px} viewBox="0 0 40 40">
      <polygon points={hex} fill="none" stroke={color} strokeWidth="2.6" strokeLinejoin="round" />
      <polygon points={hex} fill="none" stroke="#fff" strokeWidth=".9" strokeLinejoin="round" />
      <path d={dpad} fill="none" stroke={PINK} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <path d={dpad} fill="none" stroke="#fff" strokeWidth=".7" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

function Frame({ color, children }) {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', position: 'relative', color: '#fff',
      background: 'linear-gradient(180deg, #0b0420 0%, #1d0b3a 58%, #3a0d4f 100%)', fontFamily: 'sans-serif' }}>
      {/* neon grid floor */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 118, display: 'flex',
        backgroundImage: `linear-gradient(90deg, rgba(255,79,163,.35) 2px, transparent 2px), linear-gradient(0deg, rgba(255,79,163,.35) 2px, transparent 2px)`,
        backgroundSize: '60px 34px' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 118, height: 3, display: 'flex', background: PINK, boxShadow: `0 0 18px ${PINK}` }} />
      {/* CRT scanlines */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,.22) 0px, rgba(0,0,0,.22) 1px, transparent 1px, transparent 4px)' }} />
      <div style={{ position: 'absolute', top: 40, left: 56, display: 'flex', alignItems: 'center', gap: 14 }}>
        <Badge color={color} px={54} />
        <span style={{ fontSize: 30, letterSpacing: 6, fontWeight: 700, textShadow: `0 0 12px ${color}` }}>NERDCRED</span>
      </div>
      {children}
      <div style={{ position: 'absolute', right: 56, bottom: 30, display: 'flex', fontSize: 24, color: '#ffd0ea', letterSpacing: 2 }}>nerdcred.app</div>
    </div>
  )
}

export default async function Image({ params }) {
  const { code } = await params
  const c = await cardFor({ code }).catch(() => null)
  if (!c || c.private) {
    return new ImageResponse(
      <Frame color="#2bd4ff">
        <div style={{ display: 'flex', flexDirection: 'column', margin: 'auto', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 76, fontWeight: 800, textShadow: '0 0 24px #2bd4ff' }}>All your games. One score.</span>
          <span style={{ fontSize: 30, color: '#cfe3ff' }}>Steam · PlayStation · Xbox</span>
        </div>
      </Frame>, size)
  }
  const [rank, extra] = await Promise.all([rankFor(c.userId).catch(() => null), cardPreviewExtras(c.userId).catch(() => ({ platforms: [], top: null }))])
  const color = extra.top?.color || '#2bd4ff'
  return new ImageResponse(
    <Frame color={color}>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 150, marginLeft: 56, marginRight: 56, gap: 6 }}>
        <span style={{ fontSize: 88, fontWeight: 800, lineHeight: 1.05, textShadow: `0 0 6px #fff, 0 0 26px ${color}`, display: 'flex' }}>{c.name}</span>
        <span style={{ fontSize: 30, color: '#d9d2ff', display: 'flex' }}>Level {c.level} {c.title}{rank ? ` · #${n(rank.rank)} of ${n(rank.members)}` : ''}</span>
        <div style={{ display: 'flex', gap: 22, marginTop: 26, alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 64, fontWeight: 800, color, textShadow: `0 0 18px ${color}` }}>{n(c.cred)}</span>
            <span style={{ fontSize: 22, color: '#bdb6e0', letterSpacing: 3 }}>NERD CRED</span>
          </div>
          {extra.top && (
            <div style={{ display: 'flex', flexDirection: 'column', marginLeft: 30 }}>
              <span style={{ fontSize: 64, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
                <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke={extra.top.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4" /><path d="M12 13v4M8 20h8" />
                </svg>{n(extra.top.count)}
              </span>
              <span style={{ fontSize: 22, color: '#bdb6e0', letterSpacing: 3 }}>{extra.top.name.toUpperCase()}</span>
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', marginLeft: 30 }}>
            <span style={{ fontSize: 64, fontWeight: 800 }}>{n(c.completions)}</span>
            <span style={{ fontSize: 22, color: '#bdb6e0', letterSpacing: 3 }}>AT 100%</span>
          </div>
        </div>
        {extra.platforms.length > 0 && (
          <div style={{ display: 'flex', gap: 12, marginTop: 30 }}>
            {extra.platforms.map(p => (
              <span key={p} style={{ display: 'flex', fontSize: 22, padding: '6px 16px', borderRadius: 999, border: '2px solid rgba(255,255,255,.35)', background: 'rgba(11,4,32,.6)' }}>{p}</span>
            ))}
          </div>
        )}
      </div>
    </Frame>, size)
}
