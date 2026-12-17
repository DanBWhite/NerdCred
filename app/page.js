import Nav from '@/components/Nav'
import ScoreHero from '@/components/ScoreHero'
import Platforms from '@/components/Platforms'
import FranchiseCreds from '@/components/FranchiseCreds'
import NextUp from '@/components/NextUp'
import Leaderboard from '@/components/Leaderboard'
import Trending from '@/components/Trending'
import { LEADERBOARD } from '@/lib/data'

export default function Dashboard() {
  return (
    <>
      <Nav />
      <main className="grid">
        <div className="stack">
          <ScoreHero />
          <Platforms />
          <FranchiseCreds />
          <NextUp />
        </div>
        <aside className="stack">
          <Leaderboard initialScope="friends" initialRows={LEADERBOARD.friends} />
          <Trending />
        </aside>
      </main>
      <footer className="footer">NerdCred · sample data while platform syncing is built</footer>
    </>
  )
}
