import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Privacy policy · NerdCred' }

export default async function Privacy() {
  const user = await currentUser()
  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} />
      <main className="legal">
        <h1>Privacy policy</h1>
        <p className="muted">Last updated December 18, 2026</p>

        <p>
          NerdCred turns your game achievements into a score. This page explains what we store, why, who can see
          it, and how to delete it. In short: we only ever look up your gaming data <b>after you sign in and connect
          an account yourself</b>, and you can delete everything at any time.
        </p>

        <h2>What we store</h2>
        <ul>
          <li><b>Your NerdCred account:</b> your email address and a display name, provided by our sign-in service (Amazon Cognito). Your password is handled by Amazon Cognito; we never see it.</li>
          <li><b>Your linked Steam account</b> (only if you connect it): your Steam ID, Steam display name and avatar, the games you own and your playtime, and which achievements you've unlocked and when. We get this from the Steam Web API, only for accounts that have been connected by their owner.</li>
          <li><b>Your linked PlayStation account</b> (only if you connect it): your PSN Online ID, account ID and avatar, your trophy list and when you earned each trophy. While linking, we read your public "About me" once or twice to check the code you added, and we don't keep it. NerdCred reads this using its own PlayStation account, the same way sites like PSNProfiles do; Sony doesn't provide an official API for this.</li>
          <li><b>Game information</b> that isn't about you: game names, achievement names and icons, and how rare each achievement is across all players.</li>
          <li><b>Friends:</b> who you've connected with through an invite link.</li>
          <li><b>Cookies:</b> one sign-in cookie to keep you logged in, and short-lived cookies during sign-in and invites. Your light/dark and colour choices are saved only in your own browser. We don't use advertising or tracking cookies.</li>
        </ul>

        <h2>Why we store it</h2>
        <p>
          To calculate your cred, level and rank, show your dashboard, keep your data up to date (we re-sync linked
          accounts about once a day), and show leaderboards. We don't sell your data or use it for advertising.
        </p>

        <h2>Who can see it</h2>
        <ul>
          <li><b>Your friends</b> on NerdCred see your display name, cred, level and recent unlocks on their Friends leaderboard.</li>
          <li><b>Other members</b> can see your display name, cred, level and rank on the global leaderboard, and your notable unlocks on the home page, once NerdCred has at least 50 members.</li>
          <li>Your email address, Steam ID and PlayStation account ID are never shown to anyone.</li>
        </ul>

        <h2>Where it's stored</h2>
        <p>
          On Amazon Web Services in the <b>United States</b> (US East, N. Virginia region). Sign-in is handled by
          Amazon Cognito in the same region. The site is served through Cloudflare.
        </p>

        <h2>How long we keep it</h2>
        <p>
          For as long as you have a NerdCred account. If you delete your data, it's removed from our database
          immediately; encrypted backups of the database are kept for up to 7 days and then deleted.
        </p>

        <h2 id="delete">Delete your data</h2>
        {user ? (
          <form action="/api/account/delete" method="post" className="delete-form">
            <p>
              This permanently deletes your NerdCred profile, your linked accounts, your games and achievements, and
              your friendships. You'll be signed out. You can sign up again later and re-link your platforms.
            </p>
            <button type="submit" className="danger-btn">Delete my NerdCred data</button>
          </form>
        ) : (
          <p>Sign in, then come back to this page to delete your data. You can also unlink your platforms at any time by deleting your data.</p>
        )}

        <h2>Site analytics</h2>
        <p>
          We count page views and clicks on our own servers to see which features people use. Your browser keeps a random
          visitor number (not linked to your name or email) so we can count unique visitors; we don't use third-party analytics
          or tracking cookies for this. Browser errors are logged so we can fix them. This data is deleted after 120 days.
        </p>
        <h2>Community</h2>
        <p>
          You must be 13 or older to post. Posts on the Hunting board and game boards are public and show your display name.
          To keep spam out, only members with a linked, verified gaming account (Steam, PlayStation, Xbox or RetroAchievements) can post, new accounts can’t post links for a week,
          and posts reported by three members are hidden until we review them. Deleting your account deletes your posts.
        </p>
        <h2>Advertising</h2>
        <p>
          NerdCred may show a small number of ads from Google AdSense to cover hosting costs. Google and its partners may use
          cookies to show ads based on your visits to this and other sites. You can turn off personalised ads at{' '}
          <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>, and learn more in{' '}
          <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">how Google uses data in ads</a>.
          NerdCred never shares your email, linked accounts or achievements with advertisers.
        </p>
        <h2>YouTube</h2>
        <p>
          Achievement guide videos are found with the YouTube API Services and play in YouTube's privacy-enhanced embedded
          player. By watching them you agree to the <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube Terms of Service</a>,
          and Google's <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a> applies to the player.
          NerdCred sends YouTube only the game and achievement name, never anything about you.
        </p>
        <h2>PlayStation</h2>
        <p>
          PlayStation support uses Sony's unofficial trophy endpoints. NerdCred is not affiliated with or endorsed by
          Sony Interactive Entertainment. PlayStation and PSN are trademarks of Sony Interactive Entertainment Inc.
        </p>
        <h2>Steam</h2>
        <p>
          NerdCred uses the Steam Web API. NerdCred is not affiliated with or endorsed by Valve Corporation. Steam and
          the Steam logo are trademarks of Valve Corporation. Game art belongs to its respective publishers.
        </p>

        <h2>Contact</h2>
        <p>
          Questions or requests: open an issue at{' '}
          <a href="https://github.com/DanBWhite/NerdCred/issues">github.com/DanBWhite/NerdCred</a>.
        </p>
      </main>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
