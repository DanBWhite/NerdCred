import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'
import TopTrophy from '@/components/TopTrophy'
import { TOP_TROPHIES, COMPLETE_BONUS } from '@/lib/topTrophy'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'About · NerdCred',
  description: 'Every achievement from Steam, PlayStation, Xbox and RetroAchievements in one place, turned into cred. Deals, Retro Corner and leaderboards with friends.',
}

const CONTACT = 'hello@nerdcred.app'

export default async function About() {
  const user = await currentUser()
  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active="explore" />
      <main className="legal about">
        <h1>About NerdCred</h1>
        <p className="lede">Every achievement you've earned, from every platform, in one place. Then turn it into cred.</p>

        {/* Short, scannable cards: a highlighted heading and a few lines each */}
        <div className="about-cards">
          <section className="about-card">
            <h2>Link your platforms</h2>
            <div className="about-plats">
              <span className="chip">Steam</span><span className="chip">PlayStation</span><span className="chip">Xbox</span>
              <span className="chip">RetroAchievements</span><span className="chip soon">GOG · soon</span>
            </div>
            <p>Connect your own accounts and your achievements sync in. Nightly, or tap Sync any time.</p>
          </section>

          <section className="about-card">
            <h2>Earn cred</h2>
            <ul>
              <li>Every achievement is worth <b>cred</b>. Rarer ones are worth more.</li>
              <li>Finish a game to 100% for its platform's <b>top trophy</b>: +{COMPLETE_BONUS} cred.</li>
              <li>RetroAchievements counts <b>hardcore</b> unlocks. Softcore ones still show.</li>
            </ul>
          </section>

          <section className="about-card">
            <h2>Find your next hunt</h2>
            <ul>
              <li>Games you're closest to finishing, and the easiest achievements you're missing.</li>
              <li>The next game in a series you love, plus what's trending.</li>
              <li><b>Deals</b> from Steam, the PlayStation Store and the Xbox Store, Game Pass included.</li>
            </ul>
          </section>

          <section className="about-card">
            <h2>Retro Corner</h2>
            <ul>
              <li>Add your handheld (Retroid, AYN, Anbernic, AYANEO, Steam Deck).</li>
              <li>See which games and classic systems run great on it.</li>
              <li>Find classics that earn RetroAchievements.</li>
            </ul>
          </section>

          <section className="about-card">
            <h2>Show it off</h2>
            <ul>
              <li>Level up from <i>Newbie Nerd</i> to <i>Mythic Nerd</i> and wear titles you've earned.</li>
              <li>Climb the leaderboard with friends.</li>
              <li>Share your cred card anywhere.</li>
            </ul>
          </section>

          <section className="about-card">
            <h2>Coming next</h2>
            <ul>
              <li>GOG, plus movies and books.</li>
              <li>Achievement guides and member tips.</li>
            </ul>
          </section>
        </div>

        <h2>A top trophy on every platform</h2>
        <div className="tt-grid">
          {Object.entries(TOP_TROPHIES).map(([platform, t]) => (
            <div key={platform}><TopTrophy platform={platform} size={44} /><b>{t.name}</b><span>{({ playstation: 'PlayStation', steam: 'Steam', gog: 'GOG', epic: 'Epic', retroachievements: 'RetroAchievements' })[platform]}</span></div>
          ))}
        </div>

        <div className="about-cards two">
          <section className="about-card">
            <h2>Your data</h2>
            <ul>
              <li>We only read data for people who link their own accounts.</li>
              <li>Official sources: the Steam Web API, Sony's trophy service, OpenXBL for Xbox, RetroAchievements' Web API.</li>
              <li>Delete your account and data any time. See the <a href="/privacy">privacy policy</a>.</li>
            </ul>
          </section>
          <section className="about-card">
            <h2>Who's behind it</h2>
            <p>An independent, self-funded project started in December 2026 by Dan, a lifelong achievement hunter. Early members help decide what's next.</p>
            <p>Questions, ideas or press: <a href={`mailto:${CONTACT}`}>{CONTACT}</a></p>
          </section>
        </div>

        <div className="about-cta">
          <a className="btn-primary" href={user ? '/' : '/api/auth/login'}>{user ? 'Go to my dashboard' : 'Get my cred'}</a>
        </div>
      </main>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
