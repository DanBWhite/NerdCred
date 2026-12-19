import { NextResponse } from 'next/server'
import { userFromRequest } from '@/lib/users'
import { addToWishlist, removeFromWishlist, myWishlist } from '@/lib/wishlist'

export const dynamic = 'force-dynamic'

const valid = b => ['steam', 'playstation'].includes(b?.platform) && /^[\w.-]{1,40}$/.test(String(b?.externalId || ''))

export async function GET(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  return NextResponse.json({ items: await myWishlist(user.id) })
}

// POST {platform, externalId, name} adds; DELETE {platform, externalId} removes
export async function POST(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  const b = await request.json().catch(() => null)
  if (!valid(b) || !b.name) return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  await addToWishlist(user.id, b.platform, String(b.externalId), b.name)
  return NextResponse.json({ wished: true })
}

export async function DELETE(request) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  const b = await request.json().catch(() => null)
  if (!valid(b)) return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  await removeFromWishlist(user.id, b.platform, String(b.externalId))
  return NextResponse.json({ wished: false })
}
