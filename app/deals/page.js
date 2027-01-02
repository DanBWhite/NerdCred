import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import DealCard from '@/components/DealCard'
import WishButton from '@/components/WishButton'
import AdSlot from '@/components/AdSlot'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'
import { dealsPage, SORTS, PLATFORMS, consolesFor, PRICE_RANGES, DEAL_DIFFICULTY } from '@/lib/deals'
import { query } from '@/lib/db'
import PlatformLogo from '@/components/PlatformLogo'
import DealFilters from '@/components/DealFilters'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Game Deals Today: Steam, PlayStation & Xbox Sales · NerdCred',
  description: 'Games on sale right now on Steam, the PlayStation Store, the Xbox Store and the Nintendo eShop: biggest discounts, popular games, Game Pass and critics’ picks, with filters by price, discount, score and genre.',
  alternates: { canonical: '/deals' },
}

const OFF = [[0, 'Any'], [25, '25%+'], [50, '50%+'], [75, '75%+'], [90, '90%+']]
const SCORE = [[0, 'Any'], [70, '70+'], [80, '80+'], [90, '90+']]

export default async function Deals({ searchParams }) {
  const sp = await searchParams
  const user = await currentUser()
  // The deals and your wish list (for the hearts) don't depend on each other: ask for both at once
  const [data, wishedIds] = await Promise.all([
    dealsPage(sp),
    user ? query(`SELECT external_id FROM wishlist WHERE user_id = $1 AND platform = 'steam'`, [user.id]).then(r => r.rows.map(x => x.external_id)) : [],
  ])
  const f = data.filters
  const wished = new Set(wishedIds)
  // Wish-list heart over each card, for members
  const heart = d => user && d.appid && <span className="deal-heart"><WishButton platform="steam" externalId={d.appid} name={d.name} initial={wished.has(d.appid)} compact /></span>
  const href = change => {
    const next = { ...f, ...change }
    const q = Object.entries(next)
      .map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : v])
      .filter(([k, v]) => v && !(k === 'sort' && v === 'discount')).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')
    return q ? `/deals?${q}` : '/deals'
  }
  const filtered = f.off || f.price.length || f.score || f.genre || f.diff || f.pass || f.console.length
  // Drop-downs (Platform stays as bubbles above them)
  const consoles = consolesFor(f.store)
  const groups = [
    { key: 'console', label: 'Console', multi: true, options: consoles.map(c => [c.id, c.name]) },
    { key: 'price', label: 'Price', multi: true, options: PRICE_RANGES },
    { key: 'diff', label: 'Difficulty', options: [['', 'All'], ...DEAL_DIFFICULTY] },
    ...(!f.store.length || f.store.includes('xbox') ? [{ key: 'pass', label: 'Game Pass', options: [['', 'Any'], ['1', 'In Game Pass']] }] : []),
    { key: 'off', label: 'Discount', options: OFF },
    { key: 'score', label: 'Critic score', options: SCORE },
    ...(data.genres.length ? [{ key: 'genre', label: 'Genre', options: [['', 'Any'], ...data.genres.map(g => [g, g])] }] : []),
    { key: 'sort', label: 'Sort', options: Object.entries(SORTS).map(([k, x]) => [k, x.label]) },
  ]
  // The picks, as pills (tap to remove)
  const label = (opts, v) => (opts.find(([k]) => String(k) === String(v)) || [])[1]
  const pills = [
    ...f.console.map(id => ({ key: `console-${id}`, text: consoles.find(c => c.id === id)?.name, href: href({ console: f.console.filter(x => x !== id) }) })),
    ...f.price.map(k => ({ key: `price-${k}`, text: label(PRICE_RANGES, k), href: href({ price: f.price.filter(x => x !== k) }) })),
    f.diff && { key: 'diff', text: label(DEAL_DIFFICULTY, f.diff), href: href({ diff: '' }) },
    f.pass && { key: 'pass', text: 'In Game Pass', href: href({ pass: '' }) },
    f.off && { key: 'off', text: `${label(OFF, f.off)} off`, href: href({ off: 0 }) },
    f.score && { key: 'score', text: `Critic ${label(SCORE, f.score)}`, href: href({ score: 0 }) },
    f.genre && { key: 'genre', text: f.genre, href: href({ genre: '' }) },
  ].filter(Boolean)

  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active="deals" />
      <div className="with-rail">
      <main className="deals-page">
        <div className="me-head">
          <h1>Deals</h1>
          <p>Games on sale right now, updated through the day. Tap one for prices and where to buy.</p>
        </div>

        {/* Platform (store) bubbles: tap to add or remove each one (any mix; none = All). Changing them resets the
            console; the Console drop-down follows the platforms picked (Steam: PC; PlayStation: PS5, PS4; Xbox: Series X|S, Xbox One, PC). */}
        <div className="deal-top-filters">
          <div className="fgroup">
            <span className="flabel">Platform</span>
            <a className={`chip${!f.store.length ? ' on' : ''}`} href={href({ store: [], console: [], pass: '' })}>All</a>
            {PLATFORMS.map(p => {
              if (!p.live) return <span key={p.id} className="chip soon plat-chip" title="Coming soon"><PlatformLogo id={p.id} color={p.color} size={16} title={p.label} />{p.label} <i>soon</i></span>
              const on = f.store.includes(p.id)
              const next = on ? f.store.filter(s => s !== p.id) : PLATFORMS.map(x => x.id).filter(id => id === p.id || f.store.includes(id))
              return <a key={p.id} className={`chip plat-chip plat-${p.id}${on ? ' on' : ''}`} aria-pressed={on}
                  href={href({ store: next, console: [], pass: !next.length || next.includes('xbox') ? f.pass : '' })}
                  aria-label={`${on ? 'Remove' : 'Add'} ${p.label} deals`}>
                  <PlatformLogo id={p.id} color={p.color} linked size={16} title={p.label} />{p.label}
                </a>
            })}
          </div>
        </div>
        {/* Every other filter lives behind the Filters button (a pop-up); what's picked shows as pills you tap to remove */}
        <div className="deal-pills">
          <DealFilters f={f} groups={groups} count={pills.length} />
          {pills.length > 0 && <>
            {pills.map(p => <a key={p.key} className="chip on deal-pill" href={p.href} aria-label={`Remove ${p.text}`}>{p.text} <i aria-hidden="true">×</i></a>)}
            <a className="clear" href={f.store.length ? `/deals?store=${f.store.join(',')}` : '/deals'}>Clear all</a>
          </>}
        </div>

        {!filtered && data.rows.map(r => (
          <section className="deal-row" key={r.id}>
            <h3>{r.title}{r.subtitle && <span>{r.subtitle}</span>}</h3>
            <div className="deal-rail">
              {r.items.map(d => <DealCard key={d.key} d={d} track="deal card" extra={heart(d)} />)}
            </div>
          </section>
        ))}

        <AdSlot kind="inline" />

        <section className="deal-all" id="all">
          <div className="deal-all-head">
            <h3>{filtered ? `${data.deals.length} deals` : 'All deals'}<span>{SORTS[f.sort].label}</span></h3>
          </div>
          {data.deals.length === 0
            ? <p className="card empty">{filtered ? 'No deals match those filters right now. Try widening them.' : 'Loading today’s deals. Check back in a minute.'}</p>
            : <div className="deal-grid">{data.deals.map(d => <DealCard key={d.key} d={d} track="deal card" extra={heart(d)} />)}</div>}
          <p className="muted small">Prices from Steam, the PlayStation Store, the Xbox Store and the Nintendo eShop (US), refreshed daily. A game on sale in more than one shows once, with every store. Game Pass marks games you can also play with a Game Pass subscription. Scores: Metacritic for Steam games, IGDB's critic score for the rest. GOG deals are coming.</p>
        </section>
      </main>
      <aside className="rail"><AdSlot kind="rail" /></aside>
      </div>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
