import { notFound, redirect } from 'next/navigation'
import IgdbGame from '@/components/IgdbGame'
import GameGallery from '@/components/GameGallery'
import { gameMedia } from '@/lib/gameMedia'
import { igdbGame, igdbConfigured } from '@/lib/igdb'
import { steamVersionOf } from '@/lib/series'
import { query } from '@/lib/db'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import GameArt from '@/components/GameArt'
import DifficultyBadge from '@/components/DifficultyBadge'
import { difficultyFor } from '@/lib/difficulty'
import GameAchievements from '@/components/GameAchievements'
import GameGuide from '@/components/GameGuide'
import DeviceCompat from '@/components/DeviceCompat'
import AddOnDeals from '@/components/AddOnDeals'
import WishButton from '@/components/WishButton'
import AdSlot from '@/components/AdSlot'
import GameCommunity from '@/components/GameCommunity'
import { gameVideos, redditLink, gameBoardStatus, listThreads, posterStatus } from '@/lib/community'
import { Chevron } from '@/components/Icons'
import { isWished } from '@/lib/wishlist'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'
import { gamePage } from '@/lib/gamepage'
import { psCatalogFor } from '@/lib/psDeals'
import { releasedOn } from '@/lib/releasedOn'
import { myDevices } from '@/lib/retro'
import { systemSupport, SUPPORT_LABEL } from '@/lib/emuTiers'
import { xboxFor } from '@/lib/xboxStore'
import { storeGame } from '@/lib/storeGame'
import { gameMetadata, gameJsonLd } from '@/lib/seo'
import { siteUrl } from '@/lib/session'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }) {
  const { platform, id } = await params
  const g = platform === 'igdb'
    ? (igdbConfigured() ? await igdbGame(id).catch(() => null) : null)
    : await gamePage(platform, decodeURIComponent(id), null).catch(() => null)
  if (!g && ['nintendo', 'xbox-store', 'ps-store'].includes(platform)) {
    const s = await storeGame(platform, decodeURIComponent(id)).catch(() => null)
    if (!s) return { title: 'Game · NerdCred' }
    const sale = s.store.discount ? ` ${s.store.discount}% off` : ''
    return { title: `${s.g.name}${sale ? ` —${sale} on ${{ nintendo: 'Nintendo Switch', xbox: 'Xbox', ps: 'PlayStation' }[s.kind]}` : ''} · NerdCred`,
      description: `${s.g.name} on ${s.store.consoles.join(' and ') || ({ nintendo: 'Nintendo Switch', xbox: 'Xbox', ps: 'PlayStation' }[s.kind])}: ${s.store.now}${sale ? ` (${s.store.discount}% off ${s.store.was})` : ''}. About the game, screenshots and where to buy it on NerdCred.`,
      alternates: { canonical: `/game/${platform}/${id}` } }
  }
  if (!g) return { title: 'Game · NerdCred' }
  if (platform === 'igdb') {
    // Games known only from IGDB: their own page, but a short description from IGDB's data
    const desc = `${g.name}${g.platforms?.length ? ` on ${g.platforms.slice(0, 4).join(', ')}` : ''}: where to find it, series and details on NerdCred.`
    return { title: `${g.name} · NerdCred`, description: desc, alternates: { canonical: `/game/igdb/${id}` } }
  }
  return gameMetadata(g)
}

// Game page: breadcrumb → header (art, progress) → where to buy (collapsible) → your achievements.
export default async function GamePage({ params }) {
  const { platform, id } = await params
  const user = await currentUser()
  // Games we know from a store's sale list: Nintendo eShop and Xbox Store listings (details from IGDB when it knows them)
  if (['nintendo', 'xbox-store', 'ps-store'].includes(platform)) {
    const s = await storeGame(platform, decodeURIComponent(id)).catch(err => { console.error('[store game] failed', platform, id, err.message); return null })
    if (!s) notFound()
    const media = await gameMedia({ platform: s.g.igdbId ? 'igdb' : platform, externalId: s.g.igdbId || id, name: s.g.name }).catch(() => ({ images: [], summary: null }))
    const g = s.g.summary || !media.summary ? s.g : { ...s.g, summary: media.summary }
    return (
      <>
        <Nav user={user} canSignIn={authConfigured()} active="deals" />
        <div className="with-rail">
          <main className="game-page">
            <nav className="crumbs" aria-label="Breadcrumb"><span><a href="/deals">Deals</a><i>›</i></span><b aria-current="page">{g.name}</b></nav>
            <IgdbGame g={g} ps={s.ps} xbox={s.xbox} nintendo={s.nintendo} lead={{ nintendo: 'Nintendo eShop', xbox: 'Xbox Store', ps: 'PlayStation Store' }[s.kind]} signedIn={Boolean(user)}
              gallery={<GameGallery images={media.images} name={g.name} />} guide={<GameGuide name={g.name} />} />
          </main>
          <aside className="rail"><AdSlot kind="rail" /></aside>
        </div>
        <Footer signedIn={Boolean(user)} />
      </>
    )
  }
  // Games found through IGDB (any platform). If IGDB knows the Steam version, the full Steam page is better.
  if (platform === 'igdb') {
    const ig = igdbConfigured() ? await igdbGame(id).catch(err => { console.error('[igdb] game failed', id, err.message); return null }) : null
    if (!ig) notFound()
    if (ig.steamId) redirect(`/game/steam/${ig.steamId}`)
    // On PlayStation per IGDB? Its PlayStation Store price, from the nightly catalogue
    const ps = ig.platforms.some(x => /^PS[45]$|PlayStation [45]/i.test(x)) ? await psCatalogFor(ig.name).catch(() => null) : null
    const xbox = ig.platforms.some(x => /XONE|Series X|Xbox One|^XSX/i.test(x)) ? await xboxFor(ig.name).catch(() => null) : null
    return (
      <>
        <Nav user={user} canSignIn={authConfigured()} active="explore" />
        <div className="with-rail">
          <main className="game-page">
            <nav className="crumbs" aria-label="Breadcrumb"><span><a href="/explore">Explore</a><i>›</i></span><b aria-current="page">{ig.name}</b></nav>
            <IgdbGame g={ig} ps={ps} xbox={xbox} signedIn={Boolean(user)}
              gallery={<GameGallery images={(await gameMedia({ platform: 'igdb', externalId: ig.igdbId, name: ig.name }).catch(() => ({ images: [] }))).images} name={ig.name} />} />
          </main>
          <aside className="rail"><AdSlot kind="rail" /></aside>
        </div>
        <Footer signedIn={Boolean(user)} />
      </>
    )
  }
  const g = await gamePage(platform, decodeURIComponent(id), user?.id)
  if (!g) notFound()
  const ld = gameJsonLd(g, siteUrl())
  const p = g.progress
  // Every console it came out on (IGDB, saved a week); never blocks the page for long
  const consoles = await Promise.race([
    releasedOn(g).catch(() => []), new Promise(r => setTimeout(() => r([]), 2500)),
  ])
  // Summary and screenshots from IGDB (saved 30 days); never holds the page up for long
  const media = await Promise.race([
    gameMedia(g).catch(() => ({ summary: null, images: [] })), new Promise(r => setTimeout(() => r({ summary: null, images: [] }), 3000)),
  ])
  const summaryShort = media.summary && media.summary.length > 360 ? media.summary.slice(0, media.summary.lastIndexOf(' ', 340)) + '…' : null
  // Retro games: how it runs on each of your handhelds, from the system and the device's chip
  const onDevices = user && g.platform === 'retro' && g.console
    ? (await myDevices(user.id).catch(() => [])).map(d => ({ name: d.name, support: systemSupport(d, g.console) })).filter(d => d.support)
    : []
  const wished = user && !g.owned ? await isWished(user.id, g.platform, g.externalId) : false
  // Own it on PlayStation (say) but not on Steam? Offer the Steam version for the wish list
  let steamAlt = null
  if (user && g.owned && g.platform !== 'steam') {
    const match = await steamVersionOf(g.name).catch(() => null)
    if (match) {
      const { rows } = await query(
        `SELECT 1 FROM user_games ug JOIN games x ON x.id = ug.game_id WHERE ug.user_id = $1 AND x.platform = 'steam' AND x.external_id = $2`,
        [user.id, match.appid])
      if (!rows.length) steamAlt = { ...match, wished: await isWished(user.id, 'steam', match.appid) }
    }
  }
  const community = g.id ? await Promise.all([
    gameVideos(g.id, g.name, { live: Boolean(user) }), gameBoardStatus(g.id), listThreads(g.id, { limit: 20 }), posterStatus(user),
  ]) : null
  const crumbs = user
    ? [['My cred', '/'], [g.owned ? 'Library' : 'Explore', g.owned ? '/me/games' : '/explore']]
    : [['Explore', '/']]

  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active={g.owned ? 'library' : 'explore'} />
      <div className="with-rail">
      <main className="game-page">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
        <nav className="crumbs" aria-label="Breadcrumb">
          {crumbs.map(([label, href]) => <span key={href}><a href={href}>{label}</a><i>›</i></span>)}
          <b aria-current="page">{g.name}</b>
        </nav>

        <section className="gp-hero card">
          <div className="gp-art">
            <GameArt sources={[g.art?.capsule, g.art?.header, g.art?.icon].filter(Boolean)} alt={g.name} className="art-img" />
          </div>
          <div className="gp-info">
            <div className="gp-plat">{g.platform === 'playstation' ? 'PlayStation' : g.platform === 'xbox' ? 'Xbox' : g.platform === 'retro' ? `RetroAchievements${g.console ? ` · ${g.console}` : ''}` : 'Steam'}{g.popularRank ? ` · #${g.popularRank} most played on Steam` : ''}</div>
            <div className="gp-title">
              <h1>{g.name}</h1>
              {!g.owned && g.platform !== 'retro' && <WishButton platform={g.platform} externalId={g.externalId} name={g.name} initial={wished} signedIn={Boolean(user)} />}
              {steamAlt && <WishButton platform="steam" externalId={steamAlt.appid} name={steamAlt.name} initial={steamAlt.wished} label="Wish list on Steam" />}
            </div>
            <DifficultyBadge d={difficultyFor(g.achievements)} />
            {g.sale && (
              <a className="gp-retro-sale" href="#get">
                <em className="disc">-{g.sale.discount}%</em> On sale {g.sale.collection ? <>in <b>{g.sale.title}</b></> : 'now'} on {g.sale.store} · {g.sale.now}
              </a>
            )}
            {g.genres.length > 0 && <div className="gp-genres">{g.genres.slice(0, 5).map(x => <span key={x}>{x}</span>)}</div>}
            {consoles.length > 0 && (
              <div className="gp-consoles" aria-label="Released on">
                <span className="muted small">Released on</span>
                {consoles.map(c => <span key={c} className="chip">{c}</span>)}
              </div>
            )}
            {p ? (
              <div className="gp-progress">
                <div className="gp-nums">
                  {g.platform === 'retro' ? <>
                    {/* RetroAchievements: hardcore (counts toward cred) and softcore (every unlock, any mode) */}
                    <div><b>{p.unlocked}/{p.total}</b><span>hardcore</span></div>
                    <div><b>{p.unlocked + g.achievements.filter(a => a.softcoreAt).length}/{p.total}</b><span>softcore</span></div>
                  </> : <div><b>{p.unlocked}/{p.total}</b><span>achievements</span></div>}
                  <div><b>{Math.round(p.pct * 100)}%</b><span>complete</span></div>
                  <div><b>{p.earned.toLocaleString()}</b><span>cred earned</span></div>
                  <div><b className="accent">+{p.left.toLocaleString()}</b><span>cred left</span></div>
                </div>
                <div className="bar"><i style={{ width: `${Math.round(p.pct * 100)}%` }} /></div>
              </div>
            ) : (
              <p className="gp-not-owned">{user ? 'Not in your library yet.' : 'Sign in to see your progress.'}</p>
            )}
          </div>
        </section>

        {media.summary && (
          <section className="card gp-about">
            <h3>About the game</h3>
            {summaryShort ? (
              <details className="gp-about-more"><summary><p>{summaryShort}</p><span className="gp-more-link">Read more</span></summary><p>{media.summary}</p></details>
            ) : <p>{media.summary}</p>}
          </section>
        )}
        <GameGallery images={media.images} name={g.name} />

        {g.platform === 'retro' ? (
          // Retro games aren't sold in a store: point to the game on RetroAchievements (sets, leaderboards, how to play)
          <section className="card gp-buy gp-retro" id="get">
            <h3>Where to get it</h3>
            {g.buy?.digital?.length > 0 && (
              <>
                <p className="muted small">Official versions and collections on today’s stores</p>
                <ul className="stores">
                  {g.buy.digital.map(s => (
                    <li key={`${s.store}:${s.title || ''}`}>
                      <span className="st-name">{s.store}{s.kind === 'collection' ? <small className="muted"> · {s.title} (may include this game)</small> : s.consoles?.length ? <small className="muted"> · {s.consoles.join(' · ')}</small> : null}{s.gamePass ? <em className="st-pass">Game Pass</em> : null}</span>
                      <span className="st-price">{s.price?.discount ? <em className="disc">-{s.price.discount}%</em> : null} {s.price?.now}</span>
                      <a className="st-go" data-track={`store: ${s.store}`} href={s.url} target="_blank" rel="noopener noreferrer sponsored">View →</a>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="muted small">Physical copies</p>
            <ul className="stores">
              {g.buy?.physical?.map(s => (
                <li key={s.store}>
                  <span className="st-name">{s.store}{s.note ? <small className="muted"> · {s.note}</small> : null}</span>
                  <span className="st-price">Search</span>
                  <a className="st-go" data-track={`store: ${s.store}`} href={s.url} target="_blank" rel="noopener noreferrer sponsored">Search →</a>
                </li>
              ))}
            </ul>
            <p className="muted small">Achievements for this classic come from RetroAchievements: play it on a supported emulator signed in to your
              RetroAchievements account, then sync here. <a href={g.stores[0].url} target="_blank" rel="noopener noreferrer" data-track="store: RetroAchievements">Open on RetroAchievements ↗</a></p>
          </section>
        ) : (
          <details className="card gp-buy" id="sale">
            <summary>
              <h3>{g.price?.discount ? 'On sale now' : 'Where to buy'}</h3>
              <span className="gp-sum">
                {g.price?.discount ? <span className="disc">-{g.price.discount}%</span> : null}
                {g.price && <b>{g.price.now}</b>}
                {g.price?.discount ? <s>{g.price.regular}</s> : null}
                <em>{g.stores.length} store{g.stores.length === 1 ? '' : 's'}</em>
                <Chevron />
              </span>
            </summary>
            <div className="gp-buy-grid">
              {g.price ? (
                <div className="gp-price">
                  {g.price.discount ? <span className="disc big">-{g.price.discount}%</span> : null}
                  <div>
                    <div className="gp-now">{g.price.now}</div>
                    {g.price.discount ? <div className="gp-was">Usually <s>{g.price.regular}</s> on {g.price.store === 'Steam' ? 'Steam' : g.price.store === 'Xbox Store' ? 'the Xbox Store' : 'the PlayStation Store'}</div>
                      : <div className="gp-was">{g.price.free ? `Free to play on ${g.price.store}` : `Regular price on ${g.price.store}`}</div>}
                  </div>
                </div>
              ) : <p className="gp-was">No price available yet — check the stores.</p>}
              <ul className="stores">
                {g.stores.map(s => (
                  <li key={s.store}>
                    <span className="st-name">{s.store}{s.price?.gamePass ? <em className="st-pass" title="Included with Xbox Game Pass (console or PC)">Game Pass</em> : null}</span>
                    <span className="st-price">{s.price ? <>{s.price.discount ? <em className="disc">-{s.price.discount}%</em> : null} {s.price.now}</> : 'Check price'}</span>
                    <a className="st-go" data-track={`store: ${s.store}`} href={s.url} target="_blank" rel="noopener noreferrer sponsored">{s.price ? 'View' : 'Search'} →</a>
                  </li>
                ))}
              </ul>
            </div>
            <p className="muted small">Prices from Steam, the PlayStation Store and the Xbox Store (US), refreshed daily.</p>
          </details>
        )}
        {g.addOns?.length > 0 && <AddOnDeals items={g.addOns} />}
        <AdSlot kind="inline" />

        {user && <DeviceCompat name={g.name} appid={platform === 'steam' ? id : null} />}
        {g.achievements.length > 0 && <GameGuide name={g.name} />}
        {g.achievements.length > 0 && <GameAchievements items={g.achievements} owned={Boolean(p)} totalCred={g.totalCred} />}
        {community && <GameCommunity game={{ id: g.id, name: g.name }} videos={community[0]} reddit={redditLink(g.name)} board={community[1]} threads={community[2]} poster={community[3]} />}

      </main>
      <aside className="rail"><AdSlot kind="rail" /></aside>
      </div>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
