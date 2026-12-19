import { act } from '../_util'
import { createThread } from '@/lib/community'
export const dynamic = 'force-dynamic'
// POST { gameId?: uuid, title, body } -> { id }
export const POST = request => act(request, (user, b) => {
  const gameId = b.gameId && /^[0-9a-f-]{36}$/i.test(b.gameId) ? b.gameId : null
  return createThread(user, { gameId, title: b.title, body: b.body })
})
