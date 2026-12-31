import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import { currentUser } from '@/lib/users'
import { authConfigured } from '@/lib/session'
import { DEVICES, BRANDS, chipName } from '@/lib/devices'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Will It Run? Best Games for Retro Handhelds & Steam Deck · NerdCred',
  description: 'What runs great on Retroid Pocket, AYN Odin and Thor, Anbernic, AYANEO and Steam Deck: PC games players rate great, classic systems each chip handles, and games with RetroAchievements.',
  alternates: { canonical: '/handhelds' },
}

// Public index of every handheld page (for visitors and search engines)
export default async function Handhelds() {
  const user = await currentUser()
  return (
    <>
      <Nav user={user} canSignIn={authConfigured()} active="explore" />
      <main className="legal about handhelds">
        <h1>Will it run on your handheld?</h1>
        <p className="lede">Pick your device to see which PC games players rate great on it, which classic systems it emulates well, and classics you can earn RetroAchievements on.</p>
        {BRANDS.map(brand => {
          const list = DEVICES.filter(d => d.brand === brand)
          return list.length > 0 && (
            <section key={brand} className="about-card handheld-brand">
              <h2>{brand}</h2>
              <ul>{list.map(d => <li key={d.key}><a href={`/handhelds/${d.key}`}>{d.name}</a>{chipName(d) ? <span className="muted small"> · {chipName(d)}</span> : null}</li>)}</ul>
            </section>
          )
        })}
        <p className="muted small">PC game ratings from players on <a href="https://www.emuready.com" target="_blank" rel="noopener noreferrer">EmuReady</a> (pooled across handhelds with the same chip) and Valve's Steam Deck ratings. Classic-system tiers are based on how much power each system takes to emulate.</p>
      </main>
      <Footer signedIn={Boolean(user)} />
    </>
  )
}
