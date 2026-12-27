const MESSAGES = {
  'steam=linked': ['ok', 'Steam linked. Your library is syncing now — this can take a few minutes for big libraries.'],
  'steam=failed': ['warn', "Steam didn't confirm the sign-in. Please try connecting again."],
  'steam=taken': ['warn', 'That Steam account is already linked to another NerdCred user.'],
  'xbox=linked': ['ok', 'Xbox linked. Your achievements are syncing now. Big libraries load over a few hours, because Xbox limits how fast we can read.'],
  'xbox=failed': ['warn', "Xbox didn't confirm the sign-in. Please try connecting again."],
  'xbox=taken': ['warn', 'That Xbox account is already linked to another NerdCred member.'],
  'xbox=unavailable': ['warn', "Xbox linking isn't switched on yet. Please try again soon."],
  'friend=added': ['ok', "You're now friends! You'll see each other on your Friends leaderboard."],
  'friend=invalid': ['warn', "That invite link didn't work. It may be your own link, or it may have been mistyped."],
  'auth=banned': ['warn', 'This account has been suspended. If you think that’s a mistake, email hello@nerdcred.app.'],
  'account=deleted': ['ok', 'Your NerdCred data has been deleted. Sorry to see you go!'],
  'auth=failed': ['warn', 'Sign-in failed. Please try again.'],
  'auth=expired': ['warn', 'Your sign-in took too long. Please try again.'],
  'auth=unavailable': ['warn', "Sign-in isn't set up on this server yet."],
}

export default function Notice({ user, params, loadError, canSignIn, hideDefault }) {
  const key = Object.keys(MESSAGES).find(k => {
    const [name, value] = k.split('=')
    return params?.[name] === value
  })
  if (loadError) {
    return <div className="notice warn">Couldn't load your data right now. Showing nothing rather than guessing — try refreshing in a minute.</div>
  }
  if (key) {
    const [tone, text] = MESSAGES[key]
    return <div className={`notice ${tone}`}>{text}</div>
  }
  if (!user && !hideDefault) {
    return (
      <div className="notice">
        You're looking at sample data.
        {canSignIn && <> <a className="notice-cta" href="/api/auth/login">Sign in</a> and connect Steam to see your own cred.</>}
      </div>
    )
  }
  return null
}
