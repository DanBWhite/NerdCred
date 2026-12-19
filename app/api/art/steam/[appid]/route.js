import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { refreshStoreInfo } from '@/lib/store'

export const dynamic = 'force-dynamic'

// GET /api/art/steam/<appid> -> 302 to the header image Steam's store reports for the game (saved in steam_store).
// Used by GameArt when the usual CDN paths 404, which happens for newer games with hashed art URLs.
export async function GET(request, { params }) {
  const { appid } = await params
  if (!/^\d{1,10}$/.test(appid)) return new NextResponse(null, { status: 404 })
  const find = async () => (await query('SELECT header_image FROM steam_store WHERE appid = $1', [appid])).rows[0]?.header_image
  let url = await find()
  if (!url) {
    // rows saved before we kept header_image look fresh, so mark them stale first
    await query(`UPDATE steam_store SET fetched_at = 'epoch' WHERE appid = $1 AND header_image IS NULL`, [appid])
    await refreshStoreInfo([appid], { limit: 1, delayMs: 0 }).catch(() => {})
    url = await find()
  }
  if (!url || !/^https:\/\/[a-z0-9.-]*(steamstatic|steampowered|akamaihd)\.(com|net)\//.test(url)) return new NextResponse(null, { status: 404 })
  const res = NextResponse.redirect(url, 302)
  res.headers?.set?.('Cache-Control', 'public, max-age=86400')
  return res
}
