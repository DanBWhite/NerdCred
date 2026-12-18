export default function Footer({ signedIn }) {
  return (
    <footer className="footer">
      NerdCred · game data and art from Steam and PlayStation. Not affiliated with Valve or Sony Interactive Entertainment.
      <div className="footer-small">
        <a href="/privacy">Privacy policy</a>
        {signedIn && <> · <a href="/privacy#delete">Delete my data</a></>}
      </div>
    </footer>
  )
}
