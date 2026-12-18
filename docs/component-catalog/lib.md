# Server modules (`lib/`)

| Module | Key features | Queries / calls | Structure |
|---|---|---|---|
| **db.js** | Shared `pg` pool; runs migrations once per process under advisory lock `424242` | Postgres | `db()`, `query(text, params)`, `dbConfigured()` |
| **schema.js** | Ordered list of migrations (see [database.md](database.md)) | — | `MIGRATIONS = [{id, name, sql}]` |
| **session.js** | HS256 signed cookies `nc_session` (30 days) and `nc_oauth` (sign-in state) | — | `signToken`, `verifyToken`, `sessionCookie`, `siteUrl`, `authConfigured` |
| **cognito.js** | Cognito hosted sign-in with PKCE; verifies ID tokens with JWKS (node crypto, no libraries) | Cognito `/oauth2/token`, `/.well-known/jwks.json` | `authorizeUrl`, `exchangeCode`, `verifyIdToken`, `logoutUrl` |
| **users.js** | Creates/updates users from sign-in claims, assigns invite code and Founding badge | `users` | `upsertUserFromClaims`, `getUserById`, `currentUser`, `userFromRequest` |
| **friends.js** | Invite acceptance (adds friendship both ways), member count | `friendships`, `users` | `acceptInvite`, `memberCount`, constants |
| **steam.js** | Steam OpenID linking; full library sync (owned games, achievement schema refreshed weekly, global %, player unlocks); call counter | Steam Web API; `games`, `achievements`, `user_games`, `user_achievements`, `linked_accounts` | `steamLoginUrl`, `verifySteamResponse`, `steamApi`, `syncSteam`, `startSteamSync` |
| **psn.js** (new, Beta) | Signs in as NerdCred's own PSN account with the NPSSO token (cached access token, refresh token reuse); profile lookup by Online ID; trophy sync (titles, definitions refreshed weekly, earned trophies + rarity as global %); marks `private` on 403 | Sony auth (`ca.account.sony.com`), profile (`us-prof.np.community…`), trophies (`m.np.playstation.com`); same tables as Steam with `platform='playstation'` | `psnConfigured`, `lookupPsnProfile`, `isValidOnlineId`, `newVerifyCode`, `syncPlayStation`, `startPlayStationSync` |
| **art.js** (new) | Builds art URLs: Steam CDN by app id, PlayStation title icon | — | `steamArt(appid)`, `artFor(platform, externalId, iconUrl)` |
| **dashboard.js** | Levels/titles, leaderboards (members only), the whole dashboard payload | `user_cred`, `user_game_progress`, `linked_accounts`, `achievements`, `user_achievements`, `friendships` | `levelFor`, `leaderboard(scope, meId)`, `scopesFor`, `dashboardFor(user)` |
| **library.js** | `/me` pages: achievements (sort/filter/page), games (filters/sorts), platforms | same tables | `myAchievements`, `myGames`, `myPlatforms` |
| **landing.js** | Public page data with in-memory caches: most played on Steam (1h), rare challenges (12h), trending, rarest unlocks + top hunters (50+ members), site stats | Steam charts + store APIs; Postgres | `landingData()` and one function per section |
| **jobs.js** | Nightly refresh of linked **Steam and PlayStation** accounts, oldest first, skipping ones synced in the last 20h, within a Steam call budget | `linked_accounts`, `job_runs` | `refreshSteamPlayers`, `startJob`, `jobNames` |
| **data.js** | **Legacy** sample data (franchises, old API routes) | — | constants |

## Recommendations ("Next up")
Database-only for now (AI version parked in [Follow-ups](../FOLLOWUPS.md)). `dashboardFor` picks your 3 started-but-unfinished games closest to 100% (ties: most recently played) and shows the cred still available: remaining achievements' cred + the 100 completion bonus.
