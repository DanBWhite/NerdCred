import { NextResponse } from 'next/server'
import { userFromRequest } from '@/lib/users'
import { setDevice, myDevices } from '@/lib/retro'
import { deviceByKey } from '@/lib/devices'

export const dynamic = 'force-dynamic'

// Retro Corner: GET your devices; POST {device} adds; DELETE {device} removes
export async function GET(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  return NextResponse.json({ devices: (await myDevices(user.id)).map(d => d.key) })
}
async function change(request, on) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  const b = await request.json().catch(() => null)
  if (!deviceByKey(b?.device)) return NextResponse.json({ error: 'Unknown device' }, { status: 400 })
  await setDevice(user.id, b.device, on)
  return NextResponse.json({ ok: true })
}
export const POST = request => change(request, true)
export const DELETE = request => change(request, false)
