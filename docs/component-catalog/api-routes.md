# API routes (`app/api/`)

| Route | Method | Auth | What it does | Queries / calls |
|---|---|---|---|---|
| `/api/auth/login` | GET | — | Starts Cognito sign-in with PKCE; state in `nc_oauth` cookie | `lib/cognito.authorizeUrl` |
| `/api/auth/callback/cognito` | GET | — | Exchanges code, verifies ID token (RS256/JWKS), upserts user, sets `nc_session`, accepts pending invite | Cognito token + JWKS; `users`, `friendships` |
| `/api/auth/logout` | GET | — | Clears session, redirects to Cognito logout | — |
| `/api/link/steam` | GET | member | Redirects to Steam OpenID | — |
| `/api/link/steam/callback` | GET | member | Verifies OpenID response, stores Steam ID, starts sync | Steam OpenID; `linked_accounts` |
| `/api/link/playstation/start` | POST `{onlineId}` | member | Validates the PSN name, finds the account, refuses if another member owns it, issues/reuses a `NERD-XXXXXX` code (valid 1 day) | PSN profile API; `linked_accounts`, `psn_link_requests` |
| `/api/link/playstation/verify` | POST | member | Re-reads the profile, checks the code is in **About me**, links the account, deletes the request, starts sync. Returns `{verified:false, error}` if not there yet | PSN profile API; `psn_link_requests`, `linked_accounts` |
| `/api/sync/[platform]` | GET / POST | member | GET: sync status. POST: start a sync (202). `platform` = `steam` or `playstation`, anything else 404 | `linked_accounts`; `startSteamSync` / `startPlayStationSync` |
| `/api/leaderboard?scope=` | GET | member (401 otherwise) | Rows for `friends`, `global`, `steam` (global ones only at 50+ members) | `user_cred`, `users`, `friendships` |
| `/api/account/delete` | POST | member | Deletes the user (cascades to everything they own), clears session, 303 to `/?account=deleted` | `users` |
| `/api/jobs/[job]` | POST | `x-job-token` header | Runs a background job (`steam-refresh`) | `lib/jobs.js` |
| `/api/health` | GET | — | `{ok, db}` for the deploy health check | `SELECT 1` |
| `/api/recommendations`, `/api/trending` | GET | — | **Legacy** sample data from `lib/data.js`; unused by the UI (see Follow-ups) | — |
