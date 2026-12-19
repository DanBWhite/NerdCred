import { asAdmin } from '../_util'
import { markSeen } from '@/lib/analytics'
export const dynamic = 'force-dynamic'
// POST { area: 'errors' | 'flags' } clears that alert dot
export const POST = request => asAdmin(request, async (user, b) => (await markSeen(user.id, b.area), { ok: true }), { mod: true })
