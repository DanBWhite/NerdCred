const MESSAGES = {
  'steam=linked': ['ok', 'Steam linked. Your library is syncing now — this can take a few minutes for big libraries.'],
  'steam=failed': ['warn', "Steam didn't confirm the sign-in. Please try connecting again."],
  'steam=taken': ['warn', 'That Steam account is already linked to another NerdCred user.'],
  'steam=claimed': ['ok', "Welcome! You were already on the leaderboard from your public Steam profile — it's yours now. Syncing the latest…"],
  'optout=done': ['ok', "Done. That Steam account has been removed from NerdCred's leaderboard and won't be added again."],
  'optout=member': ['warn', 'That Steam account belongs to a NerdCred member. Sign in to manage it.'],
  'optout=failed': ['warn', "Steam didn't confirm the sign-in, so nothing was removed. Please try again."],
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
