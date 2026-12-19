import { NextResponse } from 'next/server'
import { userFromRequest } from '@/lib/users'

export async function asAdmin(request, fn, { mod = false } = {}) {
  const user = await userFromRequest(request)
  if (!user || !(mod ? user.is_mod : user.is_admin)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const body = request.method === 'GET' ? {} : await request.json().catch(() => ({}))
  const result = await fn(user, body)
  if (result?.error) return NextResponse.json(result, { status: 400 })
  return NextResponse.json(result || { ok: true })
}
