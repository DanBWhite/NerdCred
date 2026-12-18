# UI components (`components/`)

"Client" = `'use client'` (runs in the browser). Everything else renders on the server.

| Component | Type | Key features | Data / calls | Used by |
|---|---|---|---|---|
| **Nav** | server | Logo (→ `/explore` when signed in), Dashboard / Explore / Library links with `active` underline, category pills, search box, ProfileMenu or Sign in | props `user`, `canSignIn`, `active` | every page |
| **ProfileMenu** | client | Avatar dropdown: Light/Dark switch, accent colour picker (auto/steam/xbox/playstation/gog), Founding badge, privacy link, sign out | localStorage `nerdcred-theme`, `nerdcred-accent` | Nav |
| **AccentSync** | client | Saves your main platform so "auto" accent matches it | localStorage `nerdcred-main` | dashboard, explore |
| **CredSummary** (new) | server | Compact cred card: welcome + Founding badge, cred, level/title, rank, main platform, progress bar, 3 stat links, dashboard + invite buttons | `dashboardFor().profile` | Explore |
| **ScoreHero** | server | Big cred number, level bar, stat chips that link to `/me/*` | `dashboardFor().profile` | dashboard |
| **Platforms** | server | Card per platform: linked/connect, counts, progress, sync status, **SyncButton**, Beta tag for PlayStation; PlayStation connect → `/link/playstation` | `dashboardFor().platforms` | dashboard |
| **SyncButton** (was SteamSync) | client | "Sync now" for any platform; polls status every 3s; reloads when done | `/api/sync/[platform]` | Platforms, /me/platforms |
| **PsnLinkFlow** (new) | client | Step 1 enter PSN Online ID → step 2 show code (tap to copy) + where to paste it → Check → linked | `/api/link/playstation/start`, `/verify` | /link/playstation |
| **FranchiseCreds** | server | Franchise cards (sample data for now) | `data.franchises` | dashboard |
| **NextUp** | server | "Next up" recommendations: games closest to 100% with cred left to earn | `dashboardFor().recommendations` (DB query) | dashboard |
| **Leaderboard** | client | Scope tabs (Friends / Global / Steam), your row highlighted, invite CTA, "global unlocks at 50 members" note | `/api/leaderboard?scope=` | dashboard |
| **InviteButton** | client | Share sheet or copy of your invite link; `compact` style | `navigator.share` / clipboard | Leaderboard, CredSummary |
| **Trending** | server | Feed of recent unlocks (you + friends) and the week's most-hunted game | `dashboardFor().trending` | dashboard |
| **Notice** | server | One-line banners from query params (friend added, Steam/PSN linked, account deleted, auth errors) | `searchParams` | dashboard |
| **Landing** | server | Hero, "Most played on Steam" rail, "Can you get these?" rare challenges, trending, sign-in nudge, top hunters/rarest (at 50 members), final CTA. `signedIn` swaps CTAs; `summary` slot shows CredSummary | `landingData()` | `/`, `/explore` |
| **Rail** | client | Horizontal scroller with arrow buttons | children | Landing |
| **GameArt** | client | Image with fallback chain (header → capsule → icon → placeholder) | `sources` | many |
| **MeShell** | server | Layout for `/me/*` (Nav active=library, back link, title, Footer) | — | /me pages |
| **Footer** | server | Credits (Steam/Valve, PlayStation/Sony), privacy + delete links | — | all pages |

Styles for all of these live in `app/globals.css`, grouped by `/* ==== Section ==== */` headers. Platform accents use `[data-accent=steam|xbox|playstation|gog]`.
