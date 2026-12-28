import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'
import TopTrophy from '@/components/TopTrophy'
import { TOP_TROPHIES, COMPLETE_BONUS } from '@/lib/topTrophy'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'About · NerdCred',
  description: 'The one-stop shop for nerds: track your games, movies and books, see what is trending, get recommendations, and turn your achievements into cred to show off to your friends.',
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
          The one-stop shop for nerds. Track it, discover what's next, and show your friends how big of a nerd you truly are.
        </p>

        <h2>Everything you're into, in one place</h2>
        <p>
          Games, movies and books all live in separate apps that don't talk to each other. NerdCred brings them together:
          one place to keep track of what you've played, watched and read, see what's trending right now, and get
          recommendations that actually fit your taste.
        </p>

        <h2>Built for achievement hunters</h2>
        <p>
          Gaming is where it starts. Link your Steam and PlayStation accounts and every achievement you've unlocked
          becomes <b>cred</b>. Rare ones are worth more, and finishing a game to 100% earns a bonus. NerdCred also helps
          you find your next hunt: the games you're closest to finishing, the easiest achievements you're still missing,
          the next game in a series you love, and what's on sale.
        </p>

        <h2>A top trophy on every platform</h2>
        <p>
          Finish any game to 100% and you earn that platform's top trophy, worth +{COMPLETE_BONUS} cred wherever you play.
          PlayStation has its Platinum; everywhere else gets one just as shiny.
        </p>
        <div className="tt-grid">
          {Object.entries(TOP_TROPHIES).map(([platform, t]) => (
            <div key={platform}><TopTrophy platform={platform} size={44} /><b>{t.name}</b><span>{({ playstation: 'PlayStation', steam: 'Steam', gog: 'GOG', epic: 'Epic', retroachievements: 'RetroAchievements' })[platform]}</span></div>
          ))}
        </div>

        <h2>Show it off</h2>
        <p>
          Level up from <i>Newbie</i> to <i>Mythic Nerd</i>, climb the leaderboard with your friends, and prove once and
          for all who the biggest nerd in your group is.
        </p>

        <h2>What's coming</h2>
        <ul>
          <li><b>Movies and books:</b> track what you've watched and read, see what's trending, and earn cred for it too.</li>
          <li><b>More platforms:</b> Xbox and GOG alongside Steam and PlayStation.</li>
          <li><b>Achievement guides:</b> videos and member tips for the achievement you're hunting right now.</li>
        </ul>

        <h2>Who's behind it</h2>
        <p>
          NerdCred is an independent, self-funded project, founded in December 2026 in the United States by Dan, a
          lifelong gamer and achievement hunter who built the site he always wanted. Early members help decide what
          comes next.
        </p>

        <h2>How it works</h2>
        <ul>
          <li>We only look up gaming data for people who sign in and connect their own accounts.</li>
          <li>Steam data comes from the official Steam Web API, PlayStation from Sony's trophy service and Xbox through OpenXBL.</li>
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
