import GameArt from './GameArt'
import { whereToFind } from '@/lib/series'

// Game page for a game we only know from IGDB (consoles, Nintendo, retro…): info and where to find it.
// No achievements here: those come from linked platforms (Steam, PlayStation, Xbox, RetroAchievements) only.
export default function IgdbGame({ g, ps = null, xbox = null, nintendo = null, signedIn, gallery = null, lead = null, guide = null }) {
  // A PlayStation Store match (from the nightly catalogue) replaces the plain PlayStation search link
  const links = whereToFind(g.name).filter(l => !(ps && l.id === 'playstation') && !(xbox && l.id === 'xbox') && !(nintendo && l.id === 'nintendo'))
  // The store the visitor came from (lead) goes first
  const stores = [nintendo && ['Nintendo eShop', nintendo], ps && ['PlayStation Store', ps], xbox && ['Xbox Store', xbox]].filter(Boolean)
    .sort((a, b) => (b[0] === lead) - (a[0] === lead))
  return (
    <>
      <section className="gp-hero card">
        <div className="gp-art igdb-cover">
          <GameArt sources={[g.cover, nintendo?.image, xbox?.image].filter(Boolean)} alt={g.name} className="art-img" />
        </div>
        <div className="gp-info">
          <div className="gp-plat">{g.platforms.join(' · ') || 'Game'}{g.released ? ` · ${g.released.slice(0, 4)}` : ''}</div>
          <div className="gp-title"><h1>{g.name}</h1></div>
          {g.genres.length > 0 && <div className="gp-genres">{g.genres.map(x => <span key={x}>{x}</span>)}</div>}
          <dl className="igdb-facts">
            {g.developers.length > 0 && <><dt>Developer</dt><dd>{g.developers.join(', ')}</dd></>}
            {g.publishers.length > 0 && <><dt>Publisher</dt><dd>{g.publishers.join(', ')}</dd></>}
            {g.series && <><dt>Series</dt><dd>{g.series}</dd></>}
            {g.modes.length > 0 && <><dt>Modes</dt><dd>{g.modes.join(', ')}</dd></>}
            {g.released && <><dt>Released</dt><dd>{new Date(g.released + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</dd></>}
            {g.rating != null && <><dt>Rating</dt><dd>{g.rating}/100 on IGDB</dd></>}
          </dl>
          <p className="gp-not-owned">{signedIn
            ? 'No achievements to show: NerdCred tracks achievements from linked Steam, PlayStation, Xbox and RetroAchievements accounts.'
            : 'Sign in and link Steam, PlayStation, Xbox or RetroAchievements to track your achievements.'}</p>
        </div>
      </section>
      {g.summary && <section className="card igdb-summary"><h3>About</h3><p>{g.summary}</p></section>}
      {gallery}
      <section className="card igdb-where">
        <h3>Where to find it</h3>
        {stores.length > 0 && (
          <ul className="stores igdb-ps">
            {stores.map(([store, o]) => (
              <li key={store}>
                <span className="st-name">{store}<small className="muted"> · {o.consoles.join(' · ')}</small>{o.gamePass ? <em className="st-pass">Game Pass</em> : null}</span>
                <span className="st-price">{o.discount ? <em className="disc">-{o.discount}%</em> : null} {o.now}{o.discount ? <s className="muted small"> {o.was}</s> : null}</span>
                <a className="st-go" data-track={`store: ${store}`} href={o.url} target="_blank" rel="noopener noreferrer sponsored">View →</a>
              </li>
            ))}
          </ul>
        )}
        <div className="igdb-links">
          {links.map(l => <a key={l.id} className="btn-ghost" href={l.href} target="_blank" rel="noopener" data-track={`igdb ${l.id}`}>{l.label} ↗</a>)}
        </div>
        <p className="muted small">{stores.length ? 'Prices from the stores (US), refreshed daily. ' : ''}{g.igdbId ? <>Game info from <a href={`https://www.igdb.com/games/${g.slug || ''}`} target="_blank" rel="noopener">IGDB.com</a>.</> : null}</p>
      </section>
      {guide}
    </>
  )
}
