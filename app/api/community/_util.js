import { NextResponse } from 'next/server'
import { userFromRequest } from '@/lib/users'

const REASONS = {
  signin: 'Sign in first.',
  link: 'Link Steam, PlayStation, Xbox or RetroAchievements to join the conversation.',
  rules: 'Please confirm you’re 13+ and accept the community rules first.',
}

// Runs a community action for the signed-in user and turns { error } into a friendly 4xx.
export async function act(request, fn) {
  const user = await userFromRequest(request)
  if (!user) return NextResponse.json({ error: REASONS.signin, reason: 'signin' }, { status: 401 })
  const body = await request.json().catch(() => ({}))
  const result = await fn(user, body)
  if (result?.error) return NextResponse.json({ error: REASONS[result.error] || result.error, reason: REASONS[result.error] ? result.error : undefined }, { status: 400 })
  return NextResponse.json(result || { ok: true })
}
