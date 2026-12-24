import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import { currentUser } from '@/lib/users'
import { movieRows, tmdbConfigured } from '@/lib/movies'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Movies (beta) · NerdCred' }

const IMDB_LISTS = [
  ['IMDb Top 250', 'https://www.imdb.com/chart/top/'],
  ['Most popular on IMDb', 'https://www.imdb.com/chart/moviemeter/'],
  ['Coming soon', 'https://www.imdb.com/calendar/'],
]

export default async function Movies({ searchParams }) {
  const user = await currentUser()
  const sp = await searchParams
  const rows = await movieRows(sp?.like).catch(() => null)
  return (
    <>
      <Nav user={user} canSignIn active="movies" />
      <main className="me movies">
        <div className="me-head">
          <h1>Movies <span className="beta-tag">Beta</span></h1>
          <p>Early look at NerdCred for film fans: what's trending, what's great, and more like the movies you pick. Movie cred is coming later.</p>
        </div>
        {!rows ? (
          <section className="card">
            <h3>Coming soon</h3>
            <p className="muted">Recommendations are switching on shortly. Meanwhile, browse on IMDb:</p>
            <div className="guide-links">{IMDB_LISTS.map(([l, u]) => <a key={u} href={u} target="_blank" rel="noopener noreferrer">{l} ↗</a>)}</div>
          </section>
        ) : rows.map(r => (
          <section key={r.id} className="movie-row">
            <h2 className="explore-sec">{r.title}{r.subtitle && <span className="muted small"> · {r.subtitle}</span>}</h2>
            {r.pick && (
              <div className="card movie-pick">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.pick.poster && <img src={r.pick.poster} alt="" />}
                <div><b>{r.pick.title}</b> {r.pick.year && <span className="muted">({r.pick.year})</span>}
                  <p className="muted small">{r.pick.overview}</p>
                  {r.pick.imdb && <p><a href={`https://www.imdb.com/title/${r.pick.imdb}/`} target="_blank" rel="noopener noreferrer">Open on IMDb ↗</a></p>}
                </div>
              </div>
            )}
            <div className="rail-track">
              {r.items.map(m => (
                <a key={m.id} className="capsule" href={m.href} title={`More like ${m.title}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {m.poster ? <img className="capsule-img" src={m.poster} alt={m.title} loading="lazy" /> : <div className="capsule-img art-fallback"><span>{m.title}</span></div>}
                  <div className="capsule-info"><div className="capsule-name">{m.title}</div><div className="capsule-meta">{m.year}{m.rating ? ` · ★ ${m.rating}` : ''}</div></div>
                </a>
              ))}
            </div>
          </section>
        ))}
        {rows && <p className="muted small">Tap a movie for more like it. {tmdbConfigured() ? 'This product uses the TMDB API but is not endorsed or certified by TMDB.' : 'Movie data from Wikidata (CC0).'} IMDb links open IMDb.</p>}
      </main>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
