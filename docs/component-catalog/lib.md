# Server modules (`lib/`)

| Module | Key features | Queries / calls | Structure |
|---|---|---|---|
| **db.js** | Shared `pg` pool; runs migrations once per process under advisory lock `424242` | Postgres | `db()`, `query(text, params)`, `dbConfigured()` |
| **schema.js** | Ordered list of migrations (see [database.md](database.md)) | — | `MIGRATIONS = [{id, name, sql}]` |
| **session.js** | HS256 signed cookies `nc_session` (30 days) and `nc_oauth` (sign-in state) | — | `signToken`, `verifyToken`, `sessionCookie`, `siteUrl`, `authConfigured` |
| **cognito.js** | Cognito hosted sign-in with PKCE; verifies ID tokens with JWKS (node crypto, no libraries) | Cognito `/oauth2/token`, `/.well-known/jwks.json` | `authorizeUrl`, `exchangeCode`, `verifyIdToken`, `logoutUrl` |
| **users.js** | Creates/updates users from sign-in claims, assigns invite code and Founding badge | `users` | `upsertUserFromClaims`, `getUserById`, `currentUser`, `userFromRequest` |
| **friends.js** | Invite acceptance (adds friendship both ways), member count | `friendships`, `users` | `acceptInvite`, `memberCount`, constants |
| **steam.js** | Steam OpenID linking; full library sync (owned games, achievement schema refreshed weekly, global %, player unlocks), then store info for your most-played games; call counter | Steam Web API; `games`, `achievements`, `user_games`, `user_achievements`, `linked_accounts` | `steamLoginUrl`, `verifySteamResponse`, `steamApi`, `syncSteam`, `startSteamSync` |
| **psn.js** (new, Beta) | Signs in as NerdCred's own PSN account with the NPSSO token (cached access token, refresh token reuse); profile lookup by Online ID; trophy sync (titles, definitions refreshed weekly, earned trophies + rarity as global %); marks `private` on 403 | Sony auth (`ca.account.sony.com`), profile (`us-prof.np.community…`), trophies (`m.np.playstation.com`); same tables as Steam with `platform='playstation'` | `psnConfigured`, `lookupPsnProfile`, `isValidOnlineId`, `newVerifyCode`, `syncPlayStation`, `startPlayStationSync` |
| **art.js** (new) | Builds art URLs: Steam CDN by app id, PlayStation title icon | — | `steamArt(appid)`, `artFor(platform, externalId, iconUrl)` |
| **dashboard.js** | Levels/titles, leaderboards (members only), the whole dashboard payload | `user_cred`, `user_game_progress`, `linked_accounts`, `achievements`, `user_achievements`, `friendships` | `levelFor`, `leaderboard(scope, meId)`, `scopesFor`, `dashboardFor(user)` |
| **library.js** | `/me` pages: achievements (sort/filter/page), games (filters/sorts), platforms. Items carry a `gameHref`/`href` to the game page | same tables | `myAchievements`, `myGames`, `myPlatforms` |
| **landing.js** | Public page data with in-memory caches: most played on Steam (1h), rare challenges (12h), trending, rarest unlocks + top hunters (50+ members), site stats | Steam charts + store APIs; Postgres | `landingData()` and one function per section |
| **jobs.js** | Nightly refresh of linked **Steam and PlayStation** accounts, oldest first, skipping ones synced in the last 20h, within a Steam call budget; tops up store info for each refreshed Steam member, then refreshes the popular pool | `linked_accounts`, `job_runs` | `refreshSteamPlayers`, `startJob`, `jobNames` |
| **store.js** (new) | Public Steam store facts cached in `steam_store` (genres, price, regular price, % off, free?), the popular pool (Steam's top-100 most played), store links for "Where to buy" (affiliate hook goes here), money formatting. Slow on purpose: Steam allows ~200 store requests / 5 min | Steam `store.steampowered.com/api/appdetails` (no key), `ISteamChartsService/GetMostPlayedGames`; `steam_store`, `user_games`, `games` | `refreshStoreInfo`, `refreshPopularPool`, `refreshOwnedStoreInfo`, `ensurePopularPool`, `storeInfo`, `storeLinks`, `money`, `toArray` |
| **recommend.js** (new) | The three recommendation groups and your series list (see below) | `user_game_progress`, `user_games`, `achievements`, `user_achievements`, `steam_store` | `recommendationsFor(userId)`, `seriesKey(name)`, `gameHref` |
| **gamepage.js** | Data for the game page: game, your progress, every achievement with your unlock date (or not), Steam price, store links. Any Steam game (e.g. from search) is saved to `games` and its achievement list fetched from Steam at most once a week | see pages.md | `gamePage(platform, externalId, userId)` |
| **search.js** (new) | Game search across providers, merged and de-duplicated by platform + id, cached 10 min. Providers: `searchLocal` (our `games`), `searchSteamStore` (Steam store search). IGDB slots in as another provider later | `games`, `achievements`, `user_games`; Steam store search | `searchGames(q)` |
| **data.js** | **Legacy** sample data (franchises, old API routes) | — | constants |

## Recommendations ("Next up")
Database-only (the AI version is parked in [Follow-ups](../FOLLOWUPS.md)). `recommendationsFor` returns three groups, never repeating a game across groups:

1. **Almost there** — your started-but-unfinished games closest to 100% (ties: most played). Shows cred left + the 100 completion bonus.
2. **Finish the series** — groups your library by `seriesKey(name)`: lower-case, drop "The" and ™®, cut at ":" or " - ", then the first two words (three if the 2nd is a little word like "of"), stopping early at a number or roman numeral. So *Mega Man 11*, *Mega Man X Legacy Collection* and *Mega Man Legacy Collection 2* are all "mega man"; *Call of Duty: Black Ops III* is "call of duty". For each series with 2+ games: first a Steam game in that series you **don't own** (from the popular pool or anything cached), otherwise your closest unfinished one in it. Accurate full series lists need IGDB (follow-up).
3. **Because you play \<genre\>** — adds up your Steam playtime by genre (from `steam_store.genres`, ignoring "Free to Play" and "Early Access"), takes the top genre and its share, then the most-played Steam games in that genre you don't own.

Genres and prices arrive after a Steam sync (40 most-played owned games) and from the nightly job (popular pool). The first dashboard visit also kicks off a background pool refresh.
