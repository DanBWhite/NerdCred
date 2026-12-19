import { asAdmin } from '../_util'
import { alerts } from '@/lib/analytics'
export const dynamic = 'force-dynamic'
// GET -> { errors, flags, hidden } new since you last looked (moderators see flags only)
export const GET = request => asAdmin(request, async user => {
  const a = await alerts(user.id)
  return user.is_admin ? a : { errors: 0, flags: a.flags, hidden: a.hidden }
}, { mod: true })
