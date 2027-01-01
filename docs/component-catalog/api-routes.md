# API routes (`app/api/`)

| Route | Method | Auth | What it does | Queries / calls |
|---|---|---|---|---|
| `/api/auth/login` | GET | — | Starts Cognito sign-in with PKCE; state in `nc_oauth` cookie | `lib/cognito.authorizeUrl` |
| `/api/auth/callback/cognito` | GET | — | Exchanges code, verifies ID token (RS256/JWKS), upserts user, sets `nc_session`, accepts pending invite | Cognito token + JWKS; `users`, `friendships` |
| `/api/auth/logout` | GET | — | Clears session, redirects to Cognito logout | — |
| `/api/link/steam` | GET | member | Redirects to Steam OpenID | — |
| `/api/link/steam/callback` | GET | member | Verifies OpenID response, stores Steam ID, starts sync | Steam OpenID; `linked_accounts` |
| `/api/link/playstation/start` | POST `{onlineId}` | member | Validates the PSN name, finds the account, refuses if another member has it **verified**; lookup failures return 424 with a JSON message (not 502, which Cloudflare replaces), issues/reuses a `NERD-XXXXXX` code (valid 1 day) | PSN profile API; `linked_accounts`, `psn_link_requests` |
| `/api/link/playstation/verify` | POST | member | Re-reads the profile, checks the code is in **About me**, links it as **verified** via `linkPsnAccount` (evicts another member's unverified link), deletes the request, starts sync. Returns `{verified:false, error}` if not there yet | PSN profile API; `psn_link_requests`, `linked_accounts` |
| `/api/link/playstation/quick` (new) | POST | member | Links the account found by `/start` straight away as **unverified** (keeps the request so they can verify later), starts sync. 409 if another member holds it; never downgrades a verified link | `psn_link_requests`, `linked_accounts`; `linkPsnAccount`, `startPlayStationSync` |
| `/api/link/xbox` (new) | GET | member | Sends the member to OpenXBL's "Sign in with Xbox" page and sets a 15-minute `nc_xbox` cookie naming them (so someone else's sign-in link can't attach an Xbox to your account). Not set up → home with `?xbox=unavailable` | `xboxLoginUrl` |
| `/api/auth/xbox/callback` (new) | GET `?code=` | member | Where OpenXBL returns members. Checks the `nc_xbox` cookie, claims the code, links the Xbox (refuses one linked to another member: `?xbox=taken`), starts the first sync, returns home with `?xbox=linked` (`failed` on any error), shown by **Notice** | OpenXBL claim; `linked_accounts`; `claimXbox`, `linkXboxAccount`, `startXboxSync` |
| `/api/sync/[platform]` | GET / POST | member | GET: sync status. POST: start a sync (202). `platform` = `steam`, `playstation` or `xbox`, anything else 404 | `linked_accounts`; `startSteamSync` / `startPlayStationSync` / `startXboxSync` |
| `/api/leaderboard?scope=` | GET | member (401 otherwise) | Rows for `friends`, `global`, `steam` (global ones only at 50+ members) | `user_cred`, `users`, `friendships` |
| `/api/account/delete` | POST | member | Deletes the user (cascades to everything they own), clears session, 303 to `/?account=deleted` | `users` |
| `/api/jobs/[job]` | POST | `x-job-token` header | Runs a background job (`steam-refresh`) | `lib/jobs.js` |
| `/api/search?q=` | GET | — | Game search (2+ characters): NerdCred's catalogue first (incl. synced PlayStation games), then Steam's store search. Up to 8 results with link, image, platform, achievement count, price/% off. Cached 10 min per term | `games`, `achievements`, `user_games`; Steam `store.steampowered.com/api/storesearch` (no key) |
| `/api/guides/[achievementId]` | GET | — | One achievement's guide: the saved YouTube video, or a live search if none is saved and today's quota allows; always returns free search links. `busy: true` when out of quota | `guide_videos`, `achievements`, `games`, `api_quota`; YouTube Data API `search.list` |
| `/api/wishlist` | GET / POST / DELETE | member | GET your list; POST `{platform, externalId, name}` adds; DELETE `{platform, externalId}` removes | `wishlist` (+ `steam_store` for prices) |
| `/ads/preview` | GET | — | Turns grey ad placeholders on for this browser (cookie, 30 days) and opens Deals; `?off=1` turns them off | — |
| `/ads.txt` | GET | — | AdSense authorised-seller line once `ADSENSE_CLIENT` is set | env |
| `/api/community/rules` | POST `{over13, rules}` | member | Records that you're 13+ and accept the rules (required to post) | `users.community_ok_at` |
| `/api/community/threads` | POST `{gameId?, title, body}` | member + linked account + rules | New thread on the Hunting board or an open game board; filter, link and rate limits apply | `forum_threads`, `forum_posts` |
| `/api/community/threads/[id]/posts` | POST `{body}` | same | Reply | `forum_posts`, `forum_threads` |
| `/api/community/report` | POST `{postId}` | member | One report per member; 3 hide the post (and its thread if it's the first post) | `forum_reports`, `forum_posts` |
| `/api/community/moderate` | POST `{postId, action}` | admin | `restore` or `delete` | same |
| `/api/track` | POST `{kind, path, target?, visitor, message?, stack?}` | — | Records a page view / click (`data-track`) or a browser error; ignores bots, 60 events/min per visitor | `events`, `error_log` |
| `/api/admin/alerts` | GET | moderator/admin | New errors (admins) and flagged posts since you last looked (drives the red dot) | `error_log`, `forum_posts`, `forum_reports`, `admin_seen` |
| `/api/admin/seen` | POST `{area}` | moderator/admin | Clears the `errors` or `flags` dot | `admin_seen` |
| `/api/admin/members` | POST `{userId, action, role?, reason?}` | admin | `role` (member/moderator/admin), `ban`, `unban` | `users` |
| `/api/art/steam/[appid]` | GET | — | 302 to the header image Steam's store reports for a game (saved in `steam_store.header_image`, fetched once if missing). Backup for newer games whose art lives at hashed URLs | `steam_store`; Steam `appdetails` |
| `/api/profile` | POST `{title?, avatar?}` | member | Wear an earned title (`title` key or null) and/or set your profile picture (`{type:'icon', achievementId}` from your unlocked achievements, or null). Everything is checked against what you've earned | `users`, achievements |
| `/api/health` | GET | — | `{ok, db}` for the deploy health check | `SELECT 1` |
| `/api/recommendations`, `/api/trending` | GET | — | **Legacy** sample data from `lib/data.js`; unused by the UI (see Follow-ups) | — |
| `/api/card/[code]/game` (new) | GET `?game=<id>` | anyone | A member's achievements in one game for their public profile (`{left, unlocked}`); 404 if their profile is private, they're banned, or the game is on an unverified link | `gameAchievementsFor`, `unverifiedPlatforms` |
| `/api/card` | GET `?game=<id>` / POST | member | GET: your unlocked achievements in one game (for picking favourites). POST: save your cred card: `{ theme?, pins?, private? }` (up to 3 achievement ids you've unlocked). 400 with a message if invalid | `saveCard` |
| `/api/me/game-achievements` (new) | GET `?game=<id>` | member | Your achievements in one game you own: `{ left, unlocked }`; 404 if it isn't in your library | `gameAchievementsFor` |
| `/api/guides/game` (new) | GET `?name=` | public | Whole-game guide: top YouTube 100% guide (shared 30 days via `topic_cache`, uses the daily YouTube budget) + search links | `gameGuideFor` |
| `/api/me/devices` (new) | GET/POST/DELETE `{device}` | signed in | Your Retro Corner devices | `setDevice`, `myDevices` |
| `/api/compat` (new) | GET `?name=&appid=` | signed in | How a game runs on each of your devices | `gameOnDevice`, `deckRating` |
| `/api/hunt` (new) | GET `?platform=&sort=&difficulty=&hide=done` | anyone | Easy platinums list for Hunters (`{ games }`), with your progress when signed in | `huntList` |
- `GET /api/compat` also returns `protondb: { tier, total, link } | null` for Steam games (only when the user has a device).
