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

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Deals · NerdCred', description: 'Games on sale right now: biggest discounts, popular games and critics’ picks, with filters by price, discount, score and genre.' }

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
  const filtered = f.off || f.price.length || f.score || f.genre || f.diff || f.pass
  const chips = (label, key, opts) => (
    <div className="fgroup">
      <span className="flabel">{label}</span>
      {opts.map(([v, t]) => <a key={v} className={`chip${f[key] === v ? ' on' : ''}`} href={href({ [key]: v })}>{t}</a>)}
    </div>
  )

  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active="deals" />
      <div className="with-rail">
      <main className="deals-page">
        <div className="me-head">
          <h1>Deals</h1>
          <p>Games on sale right now, updated through the day. Tap one for prices and where to buy.</p>
        </div>

        {/* Platform (store) and Console filters. Picking a platform resets the console; the consoles offered
            follow the platform (Steam: PC; PlayStation: PS5, PS4; Xbox: Series X|S, Xbox One, PC; All: every one). */}
        <div className="deal-top-filters">
          <div className="fgroup">
            <span className="flabel">Platform</span>
            <a className={`chip${!f.store ? ' on' : ''}`} href={href({ store: '', console: '', pass: '' })}>All</a>
            {PLATFORMS.map(p => p.live
              ? <a key={p.id} className={`chip plat-chip${f.store === p.id ? ' on' : ''}`} href={href({ store: p.id, console: '', pass: p.id === 'xbox' ? f.pass : '' })} aria-label={`${p.label} deals`}>
                  <PlatformLogo id={p.id} color={p.color} linked size={16} title={p.label} />{p.label}
                </a>
              : <span key={p.id} className="chip soon plat-chip" title="Coming soon"><PlatformLogo id={p.id} color={p.color} size={16} title={p.label} />{p.label} <i>soon</i></span>)}
          </div>
          <div className="fgroup">
            <span className="flabel">Console</span>
            <a className={`chip${!f.console ? ' on' : ''}`} href={href({ console: '' })}>All</a>
            {consolesFor(f.store).map(c => <a key={c.id} className={`chip${f.console === c.id ? ' on' : ''}`} href={href({ console: c.id })}>{c.name}</a>)}
          </div>
          {/* Game Pass: on sale, and also included with a Game Pass subscription (console or PC) */}
          {(!f.store || f.store === 'xbox') && (
            <div className="fgroup">
              <span className="flabel">Game Pass</span>
              <a className={`chip${!f.pass ? ' on' : ''}`} href={href({ pass: '' })}>Any</a>
              <a className={`chip${f.pass ? ' on' : ''}`} href={href({ pass: '1' })} aria-pressed={Boolean(f.pass)}>In Game Pass</a>
            </div>
          )}
          {/* Price ranges stack: each tap adds or removes a range */}
          <div className="fgroup">
            <span className="flabel">Price</span>
            <a className={`chip${!f.price.length ? ' on' : ''}`} href={href({ price: [] })}>Any</a>
            {PRICE_RANGES.map(([k, t]) => {
              const on = f.price.includes(k)
              return <a key={k} className={`chip${on ? ' on' : ''}`} href={href({ price: on ? f.price.filter(x => x !== k) : [...f.price, k] })} aria-pressed={on}>{t}</a>
            })}
          </div>
          <div className="fgroup">
            <span className="flabel" title="How hard the platinum / 100% is, 1-10">Difficulty</span>
            <a className={`chip${!f.diff ? ' on' : ''}`} href={href({ diff: '' })}>All</a>
            {DEAL_DIFFICULTY.map(([k, t]) => <a key={k} className={`chip diff-${k}${f.diff === k ? ' on' : ''}`} href={href({ diff: k })}>{t}</a>)}
          </div>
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
            <h3>{filtered ? `${data.deals.length} deals` : 'All deals'}</h3>
            <div className="sorts">
              {Object.entries(SORTS).map(([k, s]) => <a key={k} className={`chip${f.sort === k ? ' on' : ''}`} href={href({ sort: k }) + '#all'}>{s.label}</a>)}
            </div>
          </div>
          <details className="filters" open={Boolean(filtered)}>
            <summary className="chip">Filters{filtered ? ' · on' : ''}</summary>
            <div className="filter-body">
              {chips('Discount', 'off', OFF)}
              {chips('Critic score', 'score', SCORE)}
              {data.genres.length > 0 && (
                <div className="fgroup">
                  <span className="flabel">Genre</span>
                  <a className={`chip${!f.genre ? ' on' : ''}`} href={href({ genre: '' })}>Any</a>
                  {data.genres.map(g => <a key={g} className={`chip${f.genre === g ? ' on' : ''}`} href={href({ genre: g })}>{g}</a>)}
                </div>
              )}
              {filtered && <a className="clear" href="/deals">Clear filters</a>}
            </div>
          </details>
          {data.deals.length === 0
            ? <p className="card empty">{filtered ? 'No deals match those filters right now. Try widening them.' : 'Loading today’s deals. Check back in a minute.'}</p>
            : <div className="deal-grid">{data.deals.map(d => <DealCard key={d.key} d={d} track="deal card" extra={heart(d)} />)}</div>}
          <p className="muted small">Prices from Steam, the PlayStation Store and the Xbox Store (US), refreshed daily. A game on sale in more than one shows once, with every store. Game Pass marks games you can also play with a Game Pass subscription. Nintendo and GOG deals are coming.</p>
        </section>
      </main>
      <aside className="rail"><AdSlot kind="rail" /></aside>
      </div>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
