import { act } from '../_util'
import { moderate } from '@/lib/community'
export const dynamic = 'force-dynamic'
// POST { postId, action: 'restore' | 'delete' } — admins only
export const POST = request => act(request, (user, b) => moderate(user, String(b.postId || ''), b.action))
