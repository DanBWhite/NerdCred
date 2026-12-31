import { NextResponse } from 'next/server'
import { userFromRequest } from '@/lib/users'
import { huntList, isDevicePick, HUNT_PLATFORMS, HUNT_SORTS, HUNT_DIFFICULTY } from '@/lib/hunt'

export const dynamic = 'force-dynamic'

// GET ?platform=&sort=&hide=done — the Hunters page's Easy platinums list (your progress when signed in)
export async function GET(request) {
  const sp = new URL(request.url).searchParams
  const platform = HUNT_PLATFORMS.some(([id]) => id === sp.get('platform')) || isDevicePick(sp.get('platform')) ? sp.get('platform') : 'all'
  const sort = HUNT_SORTS.some(([id]) => id === sp.get('sort')) ? sp.get('sort') : 'easiest'
  const difficulty = HUNT_DIFFICULTY.some(([id]) => id === sp.get('difficulty')) ? sp.get('difficulty') : 'easy'
  const user = await userFromRequest(request).catch(() => null)
  const games = await huntList({ platform, sort, difficulty, userId: user?.id || null, hideDone: Boolean(user) && sp.get('hide') === 'done' })
  return NextResponse.json({ games })
}
