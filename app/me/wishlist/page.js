import { redirect } from 'next/navigation'
import MeShell from '@/components/MeShell'
import GameArt from '@/components/GameArt'
import WishButton from '@/components/WishButton'
import { currentUser } from '@/lib/users'
import { myWishlist } from '@/lib/wishlist'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Wish list · NerdCred' }

export default async function Wishlist() {
  const user = await currentUser()
  if (!user) redirect('/api/auth/login')
  const items = await myWishlist(user.id)
  const onSale = items.filter(i => i.price?.discount).length
  return (
    <MeShell user={user} active="wishlist" title="Wish list"
      subtitle={items.length ? `${items.length} game${items.length === 1 ? '' : 's'}${onSale ? ` · ${onSale} on sale now` : ''} · games leave the list once they're in your library` : null}>
      {items.length === 0 ? (
        <div className="card empty-state">
          <p>Your wish list is empty. Tap the <b>♡</b> on any game page to save it here. We'll show you when it goes on sale.</p>
          <a className="btn-primary" href="/explore">Find games</a>
        </div>
      ) : (
        <div className="wish-grid">
          {items.map(g => (
            <a className="card wish-card" key={`${g.platform}:${g.externalId}`} href={g.href}>
              <div className="wish-art">
                {g.art && <GameArt sources={[g.art.capsule, g.art.header].filter(Boolean)} alt={g.name} className="art-img" />}
                <div className="wish-heart"><WishButton platform={g.platform} externalId={g.externalId} name={g.name} initial compact /></div>
              </div>
              <div className="wish-body">
                <b>{g.name}</b>
                <em>{g.platform === 'playstation' ? 'PlayStation' : g.platform === 'xbox' ? 'Xbox' : 'Steam'}{g.achievements ? ` · ${g.achievements} achievements` : ''}</em>
                <div className="wish-foot">
                  {g.price ? (
                    <span className="price">{g.price.discount ? <span className="disc">-{g.price.discount}%</span> : null}{g.price.was && <s>{g.price.was}</s>}<b>{g.price.text}</b></span>
                  ) : <span className="muted small">See where to buy</span>}
                  <span className="wish-go">Where to buy →</span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </MeShell>
  )
}
