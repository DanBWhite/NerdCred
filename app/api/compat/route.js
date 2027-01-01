import { NextResponse } from 'next/server'
import { userFromRequest } from '@/lib/users'
import { myDevices } from '@/lib/retro'
import { gameOnDevice, deckRating, protonRating } from '@/lib/compat'

export const dynamic = 'force-dynamic'

// GET /api/compat?name=<game>&appid=<steam appid> -> how the game runs on each of your Retro Corner devices,
// plus ProtonDB's player reports for Steam games (shown alongside, for anyone with a device)
export async function GET(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ devices: [] })
  const u = new URL(request.url)
  const name = (u.searchParams.get('name') || '').slice(0, 120)
  const appid = u.searchParams.get('appid')
  const out = []
  const devices = await myDevices(user.id)
  for (const d of devices) {
    if (d.kind === 'deck') {
      const rating = appid ? await deckRating(appid) : null
      out.push({ key: d.key, device: d.name, kind: 'deck', status: rating || 'unknown' })
    } else {
      out.push({ key: d.key, kind: 'emuready', ...(await gameOnDevice(d.key, name) || { device: d.name, status: 'unknown' }) })
    }
  }
  const protondb = devices.length && appid ? await protonRating(appid) : null
  return NextResponse.json({ devices: out, protondb })
}
