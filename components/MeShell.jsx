import Nav from './Nav'
import Footer from './Footer'


// Frame for the /me pages. Each is its own page (reached from the menu), so there is no shared tab row.
// `active` picks the highlighted menu item: achievements, library (games), wishlist or profile.
export default function MeShell({ user, title, subtitle, children, active = 'library' }) {
  return (
    <>
      <Nav user={user} canSignIn active={active} />
      <main className="me">
        <a className="back" href="/">← Dashboard</a>
        <div className="me-head">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {children}
      </main>
      <Footer signedIn />
    </>
  )
}
