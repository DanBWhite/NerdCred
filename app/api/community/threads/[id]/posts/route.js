import { act } from '../../../_util'
import { reply } from '@/lib/community'
export const dynamic = 'force-dynamic'
// POST { body } -> { id }
export async function POST(request, { params }) {
  const { id } = await params
  return act(request, (user, b) => reply(user, id, b.body))
}
