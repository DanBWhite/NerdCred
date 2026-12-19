import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'About · NerdCred',
  description: 'NerdCred turns every achievement you unlock on Steam and PlayStation into one score. Built by an independent, self-funded founder in the US.',
}

const CONTACT = 'hello@nerdcred.app'

export default async function About() {
  const user = await currentUser()
  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active="explore" />
      <main className="legal about">
        <h1>About NerdCred</h1>
        <p className="lede">
          One score for every achievement you've ever unlocked. Across every platform you play on.
        </p>

        <h2>What it is</h2>
        <p>
          NerdCred is a cross-platform achievement tracker. Link your Steam and PlayStation accounts and every unlock
          becomes <b>cred</b>. Rarer achievements are worth more, and finishing a game to 100% earns a bonus. You level up
          from <i>Newbie</i> to <i>Mythic Nerd</i>, compare scores with friends, and get suggestions for what to play
          next, picked from your own library: games you're closest to finishing, the missing entries in series you play,
          and popular games in your favourite genres.
        </p>

        <h2>Why we built it</h2>
        <p>
          Trophies and achievements are scattered across platforms that don't talk to each other. Hours of effort sit in
          separate lists that nobody sees. NerdCred puts it all in one place, gives it a score that reflects how hard
          it was, and makes it something to share.
        </p>

        <h2>Who's behind it</h2>
        <p>
          NerdCred is an independent, self-funded project, founded in December 2026 in the United States by Dan, a
          lifelong gamer and achievement hunter. It's early days. Xbox, GOG, and books and movies are on the roadmap,
          and early members help decide what comes next.
        </p>

        <h2>How it works</h2>
        <ul>
          <li>We only look up gaming data for people who sign in and connect their own accounts.</li>
          <li>Steam data comes from the official Steam Web API. PlayStation support is in Beta.</li>
          <li>You can delete your account and all your data at any time. See our <a href="/privacy">privacy policy</a>.</li>
        </ul>

        <h2>Contact</h2>
        <p>
          Questions, ideas, partnerships or press: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
        </p>

        <div className="about-cta">
          <a className="btn-primary" href={user ? '/' : '/api/auth/login'}>{user ? 'Go to my dashboard' : 'Get my cred'}</a>
        </div>
      </main>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
