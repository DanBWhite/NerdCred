import { asAdmin } from '../_util'
import { updateMember } from '@/lib/analytics'
export const dynamic = 'force-dynamic'
// POST { userId, action: 'role' | 'ban' | 'unban', role?, reason? } — admins only
export const POST = request => asAdmin(request, (user, b) => updateMember(user, String(b.userId || ''), b))
