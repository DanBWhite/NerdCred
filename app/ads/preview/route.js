import { NextResponse } from 'next/server'
import { ADS_PREVIEW_COOKIE } from '@/lib/ads'
import { siteUrl } from '@/lib/session'

export const dynamic = 'force-dynamic'

// /ads/preview turns grey ad placeholders on for this browser; /ads/preview?off=1 turns them off.
export async function GET(request) {
  const off = new URL(request.url).searchParams.has('off')
  const res = NextResponse.redirect(`${siteUrl()}${off ? '/' : '/deals'}`, 303)
  res.cookies.set(ADS_PREVIEW_COOKIE, off ? '' : '1', { path: '/', maxAge: off ? 0 : 30 * 86400, sameSite: 'lax', secure: true, httpOnly: false })
  return res
}
