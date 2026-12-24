import GameArt from './GameArt'
import Rail from './Rail'

const fmt = n => (n >= 999500 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n))

// mode 'home': the signed-out home page (hero + world). mode 'explore': discovery, no hero; `intro` (For you rows)
// goes first and `extraRows` (multiplayer / single-player / indie) after Trending games.
export default function Landing({ data, canSignIn, signedIn = false, summary = null, mode = 'home', intro = null, extraRows = null, hero = true }) {
  const { popular, challenges = [], trending, rarest, hunters, stats, scores = [], trendingAch = [], deals = [], everywhere = [] } = data
  const heroArt = popular.games.slice(0, 6)
  const cta = signedIn ? '/' : canSignIn ? '/api/auth/login' : '#'

  // Most popular deals: right after Trending games for signed-out visitors, lower down for members
  const dealsRail = deals.length > 0 && (
        <Rail title="Most popular deals" subtitle={<>Popular games on sale right now · <a href="/deals">See all deals →</a></>}>
          {deals.map(d => (
            <a className="deal" key={d.appid} href={d.href} data-track="explore deal">
              <div className="deal-art">
                <GameArt sources={[d.art.capsule, d.art.header]} alt={d.name} className="art-img" want="portrait" />
                <span className="disc deal-badge">-{d.discount}%</span>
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
          ))}
        </Rail>
      )

  return (
    <div className="landing">
      {summary}
      {intro}
      {/* ---------- Hero ---------- */}
      {mode === 'home' && hero && <section className="hero-x">
        <div className="hero-collage" aria-hidden="true">
          {heroArt.map(g => <GameArt key={g.appid} sources={[g.header]} alt="" className="collage-img" />)}
        </div>
        <div className="hero-x-inner">
          <div className="eyebrow">Achievement hunters, assemble</div>
          <h1>Every achievement.<br />Every platform.<br /><span>One score.</span></h1>
          <p>Link Steam or PlayStation and NerdCred turns every unlock into cred — rarer achievements are worth more. Climb the leaderboard and see what to chase next.</p>
          <div className="hero-actions">
            <a className="btn-primary" href={cta}>{signedIn ? 'Go to my dashboard' : 'Sign in free'}</a>
            {hunters.length > 0
              ? <a className="btn-ghost" href="#hunters">See the leaderboard</a>
              : <a className="btn-ghost" href="#how">How it works</a>}
          </div>
          {stats && stats.unlocks > 0 && (
            <div className="hero-stats">
              <div><b>{fmt(stats.hunters)}</b><span>hunters</span></div>
              <div><b>{fmt(stats.unlocks)}</b><span>achievements tracked</span></div>
              <div><b>{fmt(stats.games)}</b><span>games</span></div>
            </div>
          )}
        </div>
      </section>}

      {/* ---------- Trending games: every platform from IGDB when it has enough, else Steam's live chart ---------- */}
      {everywhere.length >= 6 ? (
        <Rail id="trending" title="Trending games" subtitle="What people are playing right now, on every platform">
          {everywhere.map(g => (
            <a className="capsule" key={g.key} href={g.href}>
              <GameArt sources={[g.cover, g.steamId ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${g.steamId}/library_600x900.jpg` : null].filter(Boolean)} alt={g.name} className="capsule-img" />
              <span className="capsule-rank">#{g.rank}</span>
              <div className="capsule-info">
                <div className="capsule-name">{g.name}</div>
                {g.platforms?.length ? <div className="capsule-meta">{g.platforms.slice(0, 3).join(' · ')}</div> : null}
              </div>
            </a>
          ))}
        </Rail>
      ) : (
      <Rail
        id="trending"
        title="Trending games"
        subtitle={popular.live ? 'Most played right now · live from Steam’s charts, updated hourly' : 'Fan favourites on Steam'}
      >
        {popular.games.map(g => (
          <a className="capsule" key={g.appid} href={`/game/steam/${g.appid}`}>
            <GameArt sources={[g.capsule, g.header]} alt={g.name} className="capsule-img" />
            <span className="capsule-rank">#{g.rank}</span>
            <div className="capsule-info">
              <div className="capsule-name">{g.name}</div>
              {g.players ? <div className="capsule-meta"><i className="live-dot" />{fmt(g.players)} playing</div> : null}
            </div>
          </a>
        ))}
      </Rail>
      )}

      {extraRows}

      {/* ---------- Most popular deals (signed out: here) ---------- */}
      {!signedIn && dealsRail}

      {/* ---------- Rare achievement challenges (Steam-wide, anonymous stats) ---------- */}
      {signedIn && challenges.length > 0 && (
        <Rail title="Can you get these?" subtitle="The rarest achievement in each of Steam’s most-played games">
          {challenges.map(c => (
            <article className="challenge" key={c.appid}>
              <a href={`/game/steam/${c.appid}`} className="challenge-link">
              <GameArt sources={[c.capsule, c.header]} alt={c.game} className="challenge-art" />
              <div className="challenge-body">
                {c.icon && <GameArt sources={[c.icon]} alt="" className="challenge-icon" />}
                <div className="challenge-text">
                  <div className="challenge-pct">Only {c.percent < 1 ? c.percent.toFixed(2) : c.percent.toFixed(1)}% of players</div>
                  <div className="challenge-name">{c.achievement}</div>
                  <div className="challenge-game">{c.game}</div>
                </div>
              </div>
              </a>
              <a className="challenge-cta" href={`/game/steam/${c.appid}`}>{signedIn ? 'Do you have it? →' : 'See the achievements →'}</a>
            </article>
          ))}
        </Rail>
      )}

      {/* ---------- Trending on NerdCred ---------- */}
      {trending.length > 0 && (
        <Rail title="Trending on NerdCred" subtitle={{ week: 'Most achievements unlocked by hunters this week', month: 'Most achievements unlocked by hunters this month', all: 'The games NerdCred hunters have unlocked the most in' }[trending[0]?.period || 'week']}>
          {trending.map((g, i) => (
            <a className="wide" key={g.appid} href={`/game/steam/${g.appid}`}>
              <GameArt sources={[g.capsule, g.header]} alt={g.name} className="wide-img" />
              <div className="wide-info">
                <span className="wide-rank">{i + 1}</span>
                <div>
                  <div className="wide-name">{g.name}</div>
                  <div className="wide-meta">{g.unlocks.toLocaleString()} unlocks · {g.hunters.toLocaleString()} hunter{g.hunters === 1 ? '' : 's'}</div>
                </div>
              </div>
            </a>
          ))}
        </Rail>
      )}

      {/* ---------- Trending achievements (members, any platform) ---------- */}
      {trendingAch.length > 0 && (
        <Rail title="Trending achievements"
          subtitle={{ week: 'Unlocked by the most hunters this week', month: 'Unlocked by the most hunters this month', all: 'Unlocked by the most NerdCred hunters' }[trendingAch[0].period]}>
          {trendingAch.map((a, i) => (
            <a className="tach card" key={`${a.href}-${a.name}`} href={a.href}>
              {a.icon ? <GameArt sources={[a.icon]} alt="" className="tach-icon" /> : <div className="tach-icon art-fallback" />}
              <div className="tach-body">
                <span className="tach-rank">#{i + 1}</span>
                <div className="tach-name">{a.name}</div>
                <div className="tach-game">{a.game}</div>
                <div className="tach-meta">{a.hunters.toLocaleString()} hunter{a.hunters === 1 ? '' : 's'}{a.percent != null ? ` · ${a.percent < 1 ? a.percent.toFixed(2) : a.percent.toFixed(1)}% of players` : ''}</div>
              </div>
            </a>
          ))}
        </Rail>
      )}

      {/* ---------- Latest Metacritic scores (Metacritic's score from Steam's store pages) ---------- */}
      {scores.length > 0 && (
        <Rail title="Latest Metacritic scores" subtitle="Newest releases with a critic score">
          {scores.map(g => (
            <a className="capsule score-card" key={g.appid} href={`/game/steam/${g.appid}`}>
              <GameArt sources={[g.capsule, g.header]} alt={g.name} className="capsule-img" />
              <span className={`mc big ${g.score >= 75 ? 'good' : g.score >= 50 ? 'ok' : 'bad'}`} title="Metacritic">{g.score}</span>
              <div className="capsule-info">
                <div className="capsule-name">{g.name}</div>
                <div className="capsule-meta">{new Date(g.released + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
              </div>
            </a>
          ))}
        </Rail>
      )}

      {/* ---------- Most popular deals (members: here) ---------- */}
      {signedIn && dealsRail}

      {/* ---------- Sign-in nudge ---------- */}
      {!signedIn && hero && <section className="nudge" id="how">
        <div>
          <h2>Where do <span>you</span> rank?</h2>
          <p>Sign in, connect Steam, and your whole library is scored in about a minute. Free, and no passwords shared with us. <b className="founding-note">The first 100 members get a permanent Founding Hunter badge.</b></p>
        </div>
        <ol className="steps">
          <li><b>1</b>Sign in</li>
          <li><b>2</b>Connect Steam</li>
          <li><b>3</b>See your cred</li>
        </ol>
        <a className="btn-primary" href={cta}>Get my cred</a>
      </section>}

      {/* ---------- Rare unlocks by members (no names, a challenge) + top hunters (names, from 50 members) ---------- */}
      {((signedIn && rarest.length > 0) || hunters.length > 0) && (
        <section className="duo" id="hunters">
          {signedIn && rarest.length > 0 && (
            <div className="card">
              <h3>Can you get these too?
                <span>{{ week: 'Rare unlocks by NerdCred hunters this week', month: 'Rare unlocks by NerdCred hunters this month', all: 'Rarest unlocks by NerdCred hunters' }[rarest[0].period]} · % of players who have it</span></h3>
              {rarest.map((r, i) => (
                <a className="rare" key={i} href={r.href}>
                  <GameArt sources={[r.header]} alt={r.game} className="rare-img" />
                  <div className="rare-text">
                    <div className="rare-title">{r.achievement}</div>
                    <div className="rare-meta">{r.game}</div>
                  </div>
                  <span className="rare-pct">{r.percent < 1 ? r.percent.toFixed(2) : r.percent.toFixed(1)}%</span>
                </a>
              ))}
            </div>
          )}
          {hunters.length > 0 && (
            <div className="card">
              <h3>Top hunters <span>All time</span></h3>
              {hunters.map(h => (
                <div className={`lrow${h.rank <= 3 ? ` r${h.rank}` : ''}`} key={h.rank}>
                  <span className="rank">{h.rank}</span>
                  <div className="who">
                    <div className="nm">{h.name}</div>
                    <div className="lv">{h.achievements.toLocaleString()} achievements · {h.completions} at 100%</div>
                  </div>
                  <span className="pts2">{h.cred.toLocaleString()}</span>
                </div>
              ))}
              {!signedIn && <a className="lrow me cta-row" href={cta}>
                <span className="rank">?</span>
                <div className="who"><div className="nm">Could this be you?</div><div className="lv">Sign in to find out</div></div>
                <span className="pts2">→</span>
              </a>}
            </div>
          )}
        </section>
      )}

      {!signedIn && (
        <section className="final-cta">
          <h2>Your trophies deserve an audience.</h2>
          <a className="btn-primary" href={cta}>Sign in free</a>
          <p>Xbox, GOG and more platforms are on the way.</p>
        </section>
      )}
    </div>
  )
}
