import { redirect } from 'next/navigation'
import MeShell from '@/components/MeShell'
import CredCard from '@/components/CredCard'
import CardEditor from '@/components/CardEditor'
import ShareCard from '@/components/ShareCard'
import { currentUser } from '@/lib/users'
import { cardFor, pinGames, CARD_THEMES, MAX_PINS } from '@/lib/card'
import { siteUrl } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'My cred card · NerdCred' }

export default async function MyCard() {
  const user = await currentUser()
  if (!user) redirect('/api/auth/login')
  const [card, games] = await Promise.all([cardFor({ userId: user.id }), pinGames(user.id)])
  const url = `${siteUrl()}/card/${card.code}`
  return (
    <MeShell user={user} active="profile" title="My cred card" subtitle="Pick a background and up to 3 favourite achievements, then share it">
      <div className="card-edit">
        <div className="card-edit-preview">
          <CredCard card={card} />
          <div className="card-share"><ShareCard url={url} name={card.name} /><a href={url} className="btn-ghost">Open my card</a></div>
        </div>
        <CardEditor themes={CARD_THEMES} theme={card.theme} pinned={card.pins} games={games} max={MAX_PINS} private={card.private} />
      </div>
    </MeShell>
  )
}
