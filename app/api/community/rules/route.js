import { act } from '../_util'
import { acceptRules } from '@/lib/community'
export const dynamic = 'force-dynamic'
// POST { over13: true, rules: true }
export const POST = request => act(request, async (user, b) => (b.over13 === true && b.rules === true ? (await acceptRules(user.id), { ok: true }) : { error: 'Tick both boxes to continue.' }))
