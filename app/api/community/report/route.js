import { act } from '../_util'
import { report } from '@/lib/community'
export const dynamic = 'force-dynamic'
// POST { postId } — 3 reports from different members hide a post until an admin reviews it
export const POST = request => act(request, (user, b) => report(user, String(b.postId || '')))
