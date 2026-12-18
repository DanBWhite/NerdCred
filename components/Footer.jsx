export default function Footer({ signedIn }) {
  return (
    <footer className="footer">
      NerdCred · game data and art from Steam. Not affiliated with Valve.
      <div className="footer-small">
        <a href="/privacy">Privacy policy</a>
        {signedIn && <> · <a href="/privacy#delete">Delete my data</a></>}
      </div>
    </footer>
  )
}
