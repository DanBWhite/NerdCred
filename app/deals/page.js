import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import GameArt from '@/components/GameArt'
import WishButton from '@/components/WishButton'
import AdSlot from '@/components/AdSlot'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'
import { dealsPage, SORTS, PLATFORMS } from '@/lib/deals'
import { query } from '@/lib/db'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Deals · NerdCred', description: 'Games on sale right now: biggest discounts, popular games and critics’ picks, with filters by price, discount, score and genre.' }

const OFF = [[0, 'Any'], [25, '25%+'], [50, '50%+'], [75, '75%+'], [90, '90%+']]
const UNDER = [[0, 'Any'], [5, 'Under $5'], [10, 'Under $10'], [20, 'Under $20'], [40, 'Under $40']]
const SCORE = [[0, 'Any'], [70, '70+'], [80, '80+'], [90, '90+']]

function DealCard({ d, wished, signedIn }) {
  return (
    <a className="deal" href={d.href} data-track="deal card">
      <div className="deal-art">
        <GameArt sources={[d.art.capsule, d.art.header]} alt={d.name} className="art-img" want="portrait" />
        <span className="disc deal-badge">-{d.discount}%</span>
        {signedIn && <span className="deal-heart"><WishButton platform="steam" externalId={d.appid} name={d.name} initial={wished} compact /></span>}
      </div>
      <div className="deal-body">
        <b className="deal-name">{d.name}</b>
        <div className="deal-meta">
          {d.metacritic ? <span className={`mc ${d.metacritic >= 75 ? 'good' : d.metacritic >= 50 ? 'ok' : 'bad'}`} title="Metacritic">{d.metacritic}</span> : null}
          {d.genres.map(g => <em key={g}>{g}</em>)}
        </div>
        <div className="deal-price"><s>{d.was}</s><b>{d.price}</b></div>
      </div>
    </a>
  )
}

export default async function Deals({ searchParams }) {
  const sp = await searchParams
  const user = await currentUser()
  const data = await dealsPage(sp)
  const f = data.filters
  const wished = new Set(user ? (await query(`SELECT external_id FROM wishlist WHERE user_id = $1 AND platform = 'steam'`, [user.id])).rows.map(r => r.external_id) : [])
  const href = change => {
    const next = { ...f, ...change }
    const q = Object.entries(next).filter(([k, v]) => v && !(k === 'sort' && v === 'discount')).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')
    return q ? `/deals?${q}` : '/deals'
  }
  const filtered = f.off || f.under || f.score || f.genre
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

        <div className="plat-chips">
          {PLATFORMS.map(p => p.live
            ? <span key={p.id} className="chip on">{p.label}</span>
            : <span key={p.id} className="chip soon" title="Coming soon">{p.label} <i>soon</i></span>)}
        </div>

        {!filtered && data.rows.map(r => (
          <section className="deal-row" key={r.id}>
            <h3>{r.title}{r.subtitle && <span>{r.subtitle}</span>}</h3>
            <div className="deal-rail">
              {r.items.map(d => <DealCard key={d.appid} d={d} wished={wished.has(d.appid)} signedIn={Boolean(user)} />)}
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
              {chips('Price', 'under', UNDER)}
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
            ? <p className="card empty">{filtered ? 'No deals match those filters right now. Try widening them.' : 'Loading today’s deals from Steam. Check back in a minute.'}</p>
            : <div className="deal-grid">{data.deals.map(d => <DealCard key={d.appid} d={d} wished={wished.has(d.appid)} signedIn={Boolean(user)} />)}</div>}
          <p className="muted small">Prices from the Steam store (US). PlayStation, Xbox, Nintendo and GOG deals are coming.</p>
        </section>
      </main>
      <aside className="rail"><AdSlot kind="rail" /></aside>
      </div>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
