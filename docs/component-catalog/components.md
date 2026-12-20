# UI components (`components/`)

"Client" = `'use client'` (runs in the browser). Everything else renders on the server.

| Component | Type | Key features | Data / calls | Used by |
|---|---|---|---|---|
| **Nav** | server | Desktop: logo (→ `/explore` when signed in), **My cred** (home) / Explore / Library / **Deals** links (category pills hide under 1360px) with icons and `active` underline (icons only 900–1180px), category pills, search box, ProfileMenu or Sign in. **Phones/tablets (≤900px), Humble-style:** ☰ menu + 🔍 on the left, logo centred, profile (or Sign in) on the right. The rest of this row: category pills, search box, ProfileMenu or Sign in | props `user`, `canSignIn`, `active` | every page |
| **ProfileMenu** | client | Red dot on the avatar + **Admin** / **Moderation** link with a count when there are new flags or errors (admins/moderators only). Avatar dropdown: **your pages** (My cred, Achievements, Games, Platforms, Explore), Light/Dark switch (saved to localStorage + `nc_theme` cookie), accent colour picker (auto/steam/xbox/playstation/gog), Founding badge, privacy link, sign out | localStorage `nerdcred-theme`, `nerdcred-accent` | Nav. "Profile, titles & platforms" is one link; no separate Platforms item |
| **AccentSync** | client | Saves your main platform so "auto" accent matches it. Also writes the `nc_accent` cookie, which the root layout reads to render `data-accent` on the server | localStorage `nerdcred-main` | dashboard, explore |
| **CredSummary** | server | Compact cred card: welcome + Founding badge, cred, level/title, rank, main platform, progress bar, 3 stat links, dashboard + invite buttons (same size, `.cs-btn`) | `dashboardFor().profile` | Explore |
| **ScoreHero** | server | Big cred number, level bar, stat chips that link to `/me/*` (number above label; on phones a 2-column grid that always fits inside the card) | `dashboardFor().profile` | dashboard |
| **Platforms** | server | Card per platform (Steam, Xbox, PlayStation Beta, GOG, RetroAchievements coming soon, Apple): linked/connect, counts, progress, sync status, **SyncButton**, Beta tag for PlayStation; PlayStation connect → `/link/playstation` | `dashboardFor().platforms` | dashboard |
| **SyncButton** (was SteamSync) | client | "Sync now" for any platform; polls status every 3s; reloads when done | `/api/sync/[platform]` | Platforms, /me/platforms |
| **PsnLinkFlow** | client | Step 1 enter PSN Online ID → step 2 **Link now** (unverified) or open **Verify with your About me** (code, tap to copy, Check) → linked | `/api/link/playstation/start`, `/quick`, `/verify` |
| **FranchiseCreds** | server | Your series (2+ owned games with the same series name): finished count and cred; gold medal when all are 100% | `dashboardFor().franchises` | dashboard |
| **NextUp** | client | Tabbed recommendations: **Almost there**, **Finish the series**, **Because you play <genre>**. Each card links to the game page and shows cred to gain and/or price with % off. Exports `PriceTag` | `dashboardFor().recommendations` (from `lib/recommend.js`) | dashboard |
| **Leaderboard** | client | Scope tabs (Friends / Global / Steam), your row highlighted, invite CTA, "global unlocks at 50 members" note | `/api/leaderboard?scope=` | dashboard |
| **InviteButton** | client | Share sheet or copy of your invite link; `compact` style or a custom `className` | `navigator.share` / clipboard | Leaderboard, CredSummary |
| **Trending** | server | Each row links to its game page. |
| **Trending (layout)** | server | Feed of recent unlocks (you + friends) and the week's most-hunted game | `dashboardFor().trending` | dashboard |
| **Notice** | server | One-line banners from query params (friend added, Steam/PSN linked, account deleted, auth errors) | `searchParams` | dashboard |
| **Landing** | server | Every game card (most played, Can you get these?, trending, rarest unlocks) links to its game page. Rows in order: **Trending games** (Steam's live most-played chart for now), Can you get these?, Trending on NerdCred, **Trending achievements**, **Latest Metacritic scores** (score badge + release date), **Most popular deals** (deal cards with % off, price, score; link to /deals) |
| **Landing (layout)** | server | Hero, "Most played on Steam" rail, "Can you get these?" rare challenges, trending, sign-in nudge, top hunters/rarest (at 50 members), final CTA. `signedIn` swaps CTAs; `summary` slot shows CredSummary | `landingData()` | `/`, `/explore` |
| **Rail** | client | Horizontal scroller with arrow buttons | children | Landing |
| **GameArt** | client | Image with fallback chain (header → capsule → icon → `/api/art/steam/<appid>` for Steam games → coloured placeholder) | `sources` | many |
| **MeShell** | server | Layout for `/me/*` (Nav active=library, back link, title, Footer). No shared tab row: each /me page is its own page, reached from the menus | — | /me pages |
| **SearchBox** (new) | client | Search-as-you-type (250 ms pause), dropdown of games with art, platform, achievement count and price; arrow keys + Enter; opens the game page | `/api/search` | Nav (desktop), MobileNav search bar |
| **MobileNav** | client | `MenuButton`: slide-in drawer from the left with your pages (My cred, Achievements, Games, Platforms), Explore, categories, privacy, Sign in when signed out; closes on Esc, tap outside or a link. `SearchButton`: search icon that opens a full-width SearchBox under the nav | — | Nav. The drawer no longer lists Profile & titles or Platforms (both live on the Profile page, reached from the avatar menu) |
| **PlatformsSection** (new) | server | The Platforms list (link, sync, verify, stats per platform) shown on the Profile page under `#platforms`; gets `myPlatforms()` rows from the page | — |
| **GameAchievements** | client | Locked achievements get a **▶ Guide** button that opens an embedded YouTube guide (privacy-enhanced player) plus YouTube / web search links. PlayStation DLC: base game first, then one collapsed **DLC** box per pack with its own x/y count |
| **GameAchievements (layout)** | client | If you have unlocked any: tabs Unlocked / Still to get (easiest first) / All, locked ones greyed. If none (not owned, signed out, or not started): a collapsed box "Nothing unlocked yet 0/N" with a drawn chevron that opens to the full list, easiest first. Rows never push the page wider than a phone screen; descriptions clamp to 2 lines on phones | `gamePage().achievements` | game page |
| **WishButton** (new) | client | Heart toggle for the wish list (optimistic, rolls back on error); `compact` round version on cards; sign-in link when signed out | `/api/wishlist` | game page, wish list page |
| **NerdSprite** (new) | server/client | Full-body 32×44 pixel nerd with shading and thin glasses, drawn in code; costumes `nerd`, `wizard`, `space`, `detective`, `explorer`, `racer`, `knight`, `sports`, `general`, `crown`; `crop="head"` for round avatars | — | profile, avatars |
| **UserAvatar** (new) | server/client | A member's avatar: chosen achievement icon → dressed nerd (head) → initial | user fields `avatar_icon`, `avatar_costume`, `avatar_tint` | menu, dashboard, Explore card, leaderboards, community |
| **ProfilePicker** (new) | client | Title grid, outfit / achievement-icon avatar picker, progress to next titles | `/api/profile` | /me/profile |
| **AdSlot** (new) | server | One labelled ad spot: `rail` (desktop ≥1280px, 300×600, sticky; the rail column is only reserved when an ad is actually showing, otherwise the page uses the full width with equal margins), `footer` (728×90 desktop / 320×100 phone, on every page via Footer), `inline` (phones only, 300×250, after Where to buy on game pages and after the rows on Deals). Real AdSense when configured, otherwise `AdPreview` | `lib/ads.js` | Footer, game page, Deals |
| **AdPreview** (new) | client | Grey striped placeholder boxes with sizes, only in browsers that opened `/ads/preview` | `nc_adpreview` cookie | AdSlot |
| **AdUnit** (new) | client | The actual `<ins class="adsbygoogle">` unit | Google AdSense | AdSlot |
| **GameCommunity** (new) | server | Community section on the game page: videos, Reddit link, board or "opens at 20 players" progress | props from `lib/community.js` | game page |
| **ThreadList** (new) | server | Thread rows (title, author, posts, last activity) | — | community pages, game page |
| **CommunityForms** (new) | client | `PostGate` (sign in / link / rules + 13+), `NewThreadForm`, `ReplyForm`, `ReportButton` (tap twice), `ModButtons`, `RULES` | `/api/community/*` | community pages, game page |
| **Tracker** (new) | client | In the root layout: page-view beacon, clicks on any `[data-track]` element, browser errors → `/api/track`. Random visitor id in localStorage | `/api/track` | every page |
| **TrafficChart** (new) | server | SVG bar (visitors) + line (views) chart | `traffic()` | /admin |
| **AdminBits** (new) | client | `SeenButton` (clear an alert), `MemberActions` (role select, ban with reason, unban) | `/api/admin/*` | /admin, /admin/members |
| **Icons** | server | Small line icons (Home, Compass, Library, Trophy, Gamepad, Check, Link, Menu, Search, Close, Shield, Heart) and the `Chevron` used by collapsible boxes using `currentColor` | — | Nav, ProfileMenu |
| **Footer** | server | Footer ad slot, then credits (Steam/Valve, PlayStation/Sony), About, Contact (mailto), privacy + delete links | — | all pages |

Styles for all of these live in `app/globals.css`, grouped by `/* ==== Section ==== */` headers. Platform accents use `[data-accent=steam|xbox|playstation|gog]`.
