import { NextResponse } from 'next/server'
import { recordEvent, recordError } from '@/lib/analytics'
import { userFromRequest } from '@/lib/users'

export const dynamic = 'force-dynamic'

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor/i
const recent = new Map()          // visitor -> [timestamps], simple flood guard (60 events/min)

export async function POST(request) {
  if (BOT.test(request.headers.get('user-agent') || '')) return new NextResponse(null, { status: 204 })
  const b = await request.json().catch(() => null)
  if (!b || typeof b !== 'object') return new NextResponse(null, { status: 204 })
  const v = String(b.visitor || '').slice(0, 40)
  const now = Date.now(); const list = (recent.get(v) || []).filter(t => now - t < 60_000)
  if (list.length >= 60) return new NextResponse(null, { status: 204 })
  list.push(now); recent.set(v, list); if (recent.size > 5000) recent.delete(recent.keys().next().value)
  try {
    if (b.kind === 'error') await recordError({ source: 'browser', message: b.message, stack: b.stack, path: b.path })
    else {
      const user = await userFromRequest(request).catch(() => null)
      await recordEvent({ kind: b.kind, path: b.path, target: b.target, visitor: v, userId: user?.id })
    }
  } catch (err) { console.error('[track]', err.message) }
  return new NextResponse(null, { status: 204 })
}
