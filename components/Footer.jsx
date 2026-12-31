import AdSlot from './AdSlot'

export default function Footer({ signedIn }) {
  return (
    <>
    <AdSlot kind="footer" />
    <footer className="footer">
      NerdCred · game data and art from Steam, PlayStation, Xbox, RetroAchievements and IGDB. Not affiliated with Valve, Sony Interactive Entertainment, Microsoft or RetroAchievements.
      <div className="footer-small">
        <a href="/hunt">Easiest platinums</a> · <a href="/deals">Game deals</a> · <a href="/handhelds">Handhelds</a> · <a href="/about">About</a> · <a href="mailto:hello@nerdcred.app">Contact</a> · <a href="/privacy">Privacy policy</a>
        {signedIn && <> · <a href="/privacy#delete">Delete my data</a></>}
      </div>
    </footer>
    </>
  )
}
