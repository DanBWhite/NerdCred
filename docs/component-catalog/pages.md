# Pages (`app/`)

All pages are server components with `dynamic = 'force-dynamic'` (rendered per request) unless noted.

## `/` — `app/page.js`
- **Signed out:** `WelcomeHero` then the landing rows (`Landing hero={false}`) built from `landingData()`.
- **Signed in:** the dashboard — `ScoreHero`, `Platforms`, then `MiniSection` drop-downs (Next up → /hunt, Latest unlocks → /me/achievements?view=recent, On sale from your wish list → /deals, Franchise creds → /hunt, Friends just earned → /friends; 4 shown (2 across) on desktop and 2 on phones, up to 10 with Show more, from `todayFor` (10 each) and `dashboardFor`), `Leaderboard`, `Trending`, `Notice`, `AccentSync`.
- **Queries:** `dashboardFor(user)` and `leaderboard('friends')` from `lib/dashboard.js`; `landingData()` from `lib/landing.js`.
- **Structure:** reads the session with `currentUser()`, picks one of the two layouts. Search params (`?friend=added`, `?steam=linked`, `?psn=linked`, …) drive the `Notice` banner.

## `/explore` — `app/explore/page.js` (new)
- **Key features:** **discovery**, separate from My cred. Signed in: **For you** rows from your library: *Because you play <your top franchise>* (rest of the series from Steam, with prices; link to the franchise page), *More from <the studio you play most>*, *More <your most specific genre>* (broad ones like Action skipped). Then **Around the world**: Trending games, **Multiplayer**, **Single-player**, **Indie**, plus the existing rows (Can you get these?, trending achievements, Metacritic, deals, rare unlocks). Signed out: the world rows with a sign-in prompt. No home-page hero.
- **Queries:** `landingData()`, `forYou(userId)` and `worldRows(userId)` from `lib/discover.js` in parallel (each fails soft to an empty list).
- **Structure:** `Nav active="explore"` → `Landing mode="explore" intro={heading + For you DiscoverRows} extraRows={world DiscoverRows}` → `Footer`. The signed-out home page (`/`) keeps `Landing mode="home"` with the hero.

## `/me/achievements`, `/me/games`, `/me/platforms` — `app/me/*/page.js`
- **Key features:** library views behind the dashboard's stat chips.
  - Achievements: views **By game** (default: `AchGameList`, sort drop-down Closest to 100% / Recently played / Most unlocked / A–Z, unfinished first), **Recent unlocks** (`?view=recent`, the flat list; also `?game=`), **100% completions**. Header (`AchSummary`) with your NerdCred totals, swapped for a platform's own numbers when a **Source** platform icon (`PlatformPicker`: All / each linked platform, shown with 2+ linked) is picked; two views, **Unlocked** (sort recent/rarest, filter by game, 100 per page; the game name opens the game page) and **100% completions** (`?view=completed`: games with every achievement, 🏆/★ badge). The dashboard's 100% chip links here.
  - Games: `?series=<key>` turns it into a franchise page (your games in the series + "More … games" from Steam with price, discount, Steam link and PlayStation/Xbox/Nintendo search links). Compact rows (`GameRow`, trophy counts for PlayStation). **Platform** icons (`PlatformPicker`, only when 2+ platforms are linked), then **Show** / **Sort** drop-downs (`FilterSelects`) centred below; show all / in progress / completed, plus **Platinums** when PlayStation is picked (games where you earned the platinum, 🏆 badge) and **Mythics** when Xbox is picked (Xbox Mythics are earned at 100%, so it shows completed Xbox games); sort drop-down (`SortSelect`): **recently played (default)**, most played (PlayStation shares no playtime, so it falls back to most unlocked and is labelled "Most trophies earned" there), closest to 100%, A–Z. Each card opens the game page.
  - Platforms: now a section at the bottom of **Profile** (`/me/profile#platforms`, `PlatformsSection`); `/me/platforms` redirects there. Each linked account, sync status, **SyncButton**, PlayStation Beta tag and PSNProfiles link, and for unverified PlayStation links an **Unverified** tag with a "Verify to count toward cred" link.
- **Queries:** `myAchievements`, `myGames`, `myPlatforms` in `lib/library.js`.
- **Structure:** each is its own page (Profile (titles, avatar **and linked platforms**), Achievements, Games, Wish list) wrapped in `MeShell` (Nav with Library active, back link, heading, footer; no shared tab row). Redirects to sign-in if signed out.

## `/me/wishlist` — `app/me/wishlist/page.js` (new)
- **Key features:** your wish list as cards (art, platform, achievement count, price with % off, "Where to buy"), biggest discounts first, heart to remove. Games leave the list automatically once they're in your library. Tab in the library, link in the profile menu and phone menu.
- **Queries:** `myWishlist()` in `lib/wishlist.js` → `wishlist`, `games`, `achievements`, `steam_store`, `user_games`.

## `/link/playstation` — `app/link/playstation/page.js` (new, Beta)
- **Key features:** explains how PlayStation linking works and hosts the 2-step **PsnLinkFlow**. Shows "not switched on yet" when no PSN token is configured.
- **Queries:** none directly; `psnConfigured()` checks `PSN_NPSSO`.

## `/game/[platform]/[id]` — `app/game/[platform]/[id]/page.js`
- **`/game/igdb/<id>`:** games found through IGDB search (any platform). If IGDB knows the Steam version it redirects to `/game/steam/<appid>`; otherwise it renders `IgdbGame` (info + where to find it). 404 when IGDB isn't configured or the id is unknown. When IGDB lists PS5/PS4, the page also looks the name up in `ps_store_catalog` (`psCatalogFor`) and passes the match to IgdbGame as `ps`.
- **Wish list on Steam:** for a game you own on another platform (PlayStation), if Steam sells one with the same name (`steamVersionOf`) and you don't own it there, a `WishButton` labelled "Wish list on Steam" sits next to the title.
- **Key features:** the game page, its own page type (no library tabs). Opened from search, recommendations, the Achievements list (game name) and the Games list. Works for any Steam game, owned or not.
  1. **Breadcrumb**: My cred › Library › *Game* (or › Explore when you don't own it; Explore › *Game* when signed out).
  2. **Header**: art, platform, Steam most-played rank, genres, **♡ wish list button** (hidden if you own the game; sign-in link when signed out); if you own it, achievements done, % complete, cred earned, **cred left** and a progress bar.
  3. **On sale now / Where to buy** (`#sale`): a collapsed box (`<details>`) whose bar shows the % off, current price, regular price and number of stores; tap to open Steam's price and the store links (Steam, Humble, Fanatical, Green Man Gaming; PlayStation Store for PS games). Plain links for now; affiliate IDs get added in `lib/store.js`.
  5. **Community** (`GameCommunity`, `#community`): most-watched YouTube videos (saved per game), a Reddit search link, and the game's discussion board, which opens at 20 NerdCred players (progress bar until then).
  4. **Achievements** (`GameAchievements`): if you own it, tabs Unlocked / Still to get (easiest first) / All, with icon, description, cred, % of players and unlock date. If you don't (or you're signed out), the game's full list easiest first, with the total cred available. Hidden for games with no achievements.
- **Queries:** `gamePage()` in `lib/gamepage.js` → `games`, `user_game_progress`, `user_games`, `achievements` LEFT JOIN `user_achievements` (up to 500), `steam_store` (fetches Steam `appdetails` on demand if missing or older than a day).
- **Structure:** `platform` is `steam` (id = app id) or `playstation` (id = npCommunicationId). 404 for anything else or unknown games. Page title is the game name.

- Retro pages: an **on sale** pill under the difficulty badge when an official version or collection is discounted (`g.sale`), linking to `#get` (Where to get it).

- **Released on** pills under the genres: every console the game came out on (`releasedOn`, waits at most 2.5 s, else hidden).

- Retro pages, signed in: "Works great / Should run on your <device>" chips for each of your handhelds (`systemSupport`).

## `/deals` — `app/deals/page.js` (new)
- **Key features:** games on sale from Steam, the PlayStation Store and the Xbox Store (Nintendo and GOG shown as "soon"), one tile per game. Top filters: Platform bubbles, then a **Filters** button (`DealFilters`) that opens a pop-up with Console, Price (stacks), Difficulty, Game Pass, Discount, Critic score, Genre and Sort, with the picks as removable pills beside it. The old "All deals → Filters" panel and sort chips are gone. Without filters: rows for **Biggest discounts**, **Popular games on sale** (Steam most-played + NerdCred members' games and wish lists) and **Critics' picks** (Metacritic 80+). Then **All deals** with sorts (biggest discount, most popular, best rated, lowest price) and filters (discount %, price, critic score, genre) as plain links, so filtered views can be shared. Cards show art, % off, old/new price, Metacritic, genres, and a ♡ wish list button when signed in. Linked from the nav (tag icon) and the phone menu.
- **Queries:** `dealsPage(filters)` in `lib/deals.js` → `steam_store` (+ `wishlist`, `user_games` for popularity), `ps_store_offers`, `xbox_store`; your `wishlist` for hearts.

## `/community` — `app/community/page.js` (new)
- **Key features:** the site-wide **Hunting board** (threads, newest activity first, + New thread), list of open **game boards** (games with 20+ NerdCred players), collapsible community rules. Shows a gate instead of the post box when you can't post yet (sign in / link a platform / accept rules + 13+).
- **Queries:** `listThreads(null)`, `openGameBoards()`, `posterStatus()` in `lib/community.js`.

## `/community/t/[id]` — thread page (new)
- **Key features:** breadcrumb (Community › game board › thread), posts with author, Founding badge, time, **Report** (tap twice); reply box or the gate. Admins also see hidden posts.
- **Queries:** `getThread()`, `posterStatus()`.

## `/admin` — admin dashboard (new, admins only, 404 for others)
- **Key features:** alert strip (new flagged posts, new errors, "Mark seen"); stat tiles (members, new this week, visitors/views today and 7 days, errors 24h, reported posts, banned); visitors chart (daily 30 days or weekly 12 weeks: bars = unique visitors, line = page views); most viewed games, most clicked things, top pages (7 days); flagged posts; errors grouped by message with stack traces.
- **Queries:** `overview`, `traffic`, `topGames`, `topClicks`, `topPages`, `recentErrors`, `alerts` in `lib/analytics.js`; `moderationQueue` in `lib/community.js`.

## `/admin/members` — members (new, admins only)
- **Key features:** search by name/email; each member shows email, join date, cred, posts, platforms; change role (Member / Moderator / Admin); Ban (optional reason) / Unban. You can't change your own account; Cognito-group admins can't be banned here.
- **Queries:** `listMembers`, `updateMember` (via `/api/admin/members`).

## `/admin/community` — moderation (admins and moderators, 404 for others)
- Reported and hidden posts with **Restore** (clears reports, unhides) and **Delete** (removes the post, or the whole thread if it's the first post).

## `/about` — `app/about/page.js` (new)
- **Key features:** the pitch ("the one-stop shop for nerds": games, movies and books in one place, trends, recommendations, achievement hunting, showing off to friends), what is coming, who is behind it (independent, self-funded, founded December 2026 in the US), how data is handled, contact email `hello@nerdcred.app`, and a sign-in / dashboard button. Linked from the footer, the mobile menu and the profile menu.
- **Queries:** `currentUser()` only.

## `/me/profile` — Profile & titles (new; replaces the old /mockup/titles)
- **Key features:** preview of your picture and worn title; **Your titles** (tap to wear); **Profile picture** (any unlocked achievement's icon, rarest first); **Almost there** (titles you're closest to, with progress). Linked from the profile menu, the phone menu, the library tabs and the dashboard hero.
- **Queries:** `titlesFor()`, `iconChoices()` in `lib/titles.js`; saves via `/api/profile`.

## `/privacy` — `app/privacy/page.js`
- **Key features:** what we collect (account, Steam, PlayStation), what's public, deletion (button posts to `/api/account/delete`), Steam and PlayStation trademark notices.

## `/invite/[code]` — `app/invite/[code]/route.js`
- Route handler, not a page. Signed in: accepts the invite (`acceptInvite`) and redirects `/?friend=added`. Signed out: stores the code in the `nc_invite` cookie and sends you to sign in; the Cognito callback accepts it afterwards.

## `app/layout.js`
- Global HTML shell. The theme is rendered on the server from the `nc_theme` cookie; an inline script also applies `nerdcred-theme`, `nerdcred-accent` and `nerdcred-main` from localStorage before paint and keeps the cookie in sync (so every page load, including Deals sort/filter links, keeps your theme). Loads `globals.css` and, when configured, the AdSense script.

## `/card/[code]` — `app/card/[code]/page.js`
- **Key features:** someone's shared **cred card** (code = their invite code), then their **public profile** unless they turned on *Keep my profile private*: rank among members, and every game they've unlocked something in (tap to open the achievements, unlocked and still to get). Visitors get **Sign up and compare with me** (signed out) or **Add friend** + **Compare with me** (signed in), through `/invite/<code>`; signed-in visitors also see a **You vs them** table. The owner sees **Customize it**. Games on an unverified PlayStation link are left out. Link previews (Open Graph) show name, cred, level and stats. 404 for unknown codes or banned members.
- **Queries:** `cardFor({ code })`, `rankFor(userId)`, `unverifiedPlatforms(userId)`, `myGames(userId, { sort: 'unlocked_recent' })`, `currentUser()`; the viewer's own `cardFor` + `rankFor` for the comparison.
- **Structure:** `Nav` → `CredCard` → rank → call to action → `Compare` → `AchGameList source=/api/card/<code>/game` → `Footer`.

## `/me/card` — `app/me/card/page.js` (new)
- **Key features:** edit your card (background, up to 3 pinned achievements) with a live preview, **Share my card** and **Open my card**.
- **Queries:** `cardFor({ userId })`, `pinChoices(userId)`.
- **Structure:** `MeShell active="profile"` → preview (`CredCard`, `ShareCard`) + `CardEditor`.

## `/hunt` — `app/hunt/page.js`
- **Key features:** Hunters: signed in, `NextUp` (id next-up) and `FranchiseCreds` (id franchises) on top, then Easy platinums (id platinums): games by how many players earned the platinum (PlayStation) or finished it (Steam, rarest achievement), as a list with rank, art, platform tags, %, and your progress when signed in. Platform / Sort / Show drop-downs. Public.
- **Queries:** `huntList(...)`, `recommendationsFor(userId)` (signed in), `currentUser()`.
- **Structure:** `Nav` → welcome-style header (tiles jump to each part) → `NextUp` → `FranchiseCreds` → card with `HuntList` (client: drop-downs fetch `/api/hunt`, no page reload) → `Footer`. Linked from `/explore` and `/me/achievements`.

## `/friends` — `app/friends/page.js` (new)
- **Key features:** your friends by cred (links to their `/card/<code>` profile), friends' unlocks in the last 30 days, invite link (`ShareCard`). Members only (redirects to sign-in).
- **Queries:** `friendsOf(userId)`, `friendsActivity(userId, { limit: 40, days: 30 })`, `currentUser()`.
- **Structure:** `MeShell active="friends"` → three cards.

## `/card/[code]/opengraph-image` — `app/card/[code]/opengraph-image.js` (new)
- **Key features:** the link-preview picture for a member's card (1200×630 PNG, built per request with `next/og`): neon trophy badge + wordmark, name, level/title, rank, Nerd Cred, top-trophy count, games at 100%, verified platforms, nerdcred.app. Private or unknown → generic picture. The root layout's `metadataBase` (from `SITE_URL`) makes its address absolute (https://nerdcred.app/…), so Discord and X can fetch it.
- **Queries:** `cardFor({code})`, `rankFor(userId)`, `cardPreviewExtras(userId)` in `lib/card.js` (`linked_accounts` verified, `user_game_progress` completions by platform → `topTrophyFor`).

## `/link/retro` — `app/link/retro/page.js` (new)
- **Key features:** Connect RetroAchievements (`RetroLinkFlow`): username, then a code in your profile motto. "Not switched on yet" without `RA_API_KEY`.
- **API:** `POST /api/link/retro/start` (`raProfile`, saves `ra_link_requests`), `POST /api/link/retro/verify` (checks the motto, `linkRaAccount`, `startRetroSync`); `/api/sync/retro` (Sync button).

## `/game/retro/<id>`
- **Key features:** any RetroAchievements game with a set (`ensureRetroGame` saves it and reads its list weekly): system, achievements with rarity, your progress; "Play it with RetroAchievements" card instead of Where to buy; no wish-list heart.

## App icon and manifest — `app/icon.png`, `app/apple-icon.png`, `app/manifest.js`
- Next.js serves these automatically: `/icon.png` (tab icon), `/apple-icon.png` (iOS home screen) and `/manifest.webmanifest` (name NerdCred, standalone, dark theme, icons `/icon-192.png` and `/icon-512.png` from `public/`).

## `/retro` — Retro Corner (system tiers)
- Below the rails, **Classic systems on your <device>**: Works great / Should run chips per RetroAchievements system with game counts, from `systemsFor` (lib/retro.js, lib/emuTiers.js). The Earn RetroAchievements row is topped up from great systems.

## `/about` — `app/about/page.js`
- Rewritten as scannable cards (`.about-cards` / `.about-card`) with today's platforms; top-trophy grid; Your data and Who's behind it cards; CTA button.

## `/hunt/[platform]` — `app/hunt/[platform]/page.js` (new)
- Public landing page per platform (`HUNT_PAGES` in lib/hunt.js: ps5, ps4, ps3, vita, steam, xbox). `huntList` easiest first, any difficulty, 100 games; HuntList for filters; ItemList JSON-LD; links to the other platforms.

## `/handhelds` and `/handhelds/[device]` — `app/handhelds/` (new)
- Index of every device by brand; per-device page from `deviceRecommendations(null, key)` (no personal data): SystemTiers, PickRails (popular, trending, critics, RetroAchievements), breadcrumb JSON-LD, sign-in CTA to Retro Corner.

## `robots.txt` and `sitemap.xml` — `app/robots.js`, `app/sitemap.js` (new)
- See FEATURES → Search engines.

## `/free-games` — `app/free-games/page.js` (new)
- `listFreeGames()` cards (store, title, worth, ends, Claim button), GamerPower credit; linked from ProfileMenu and MobileNav; in the sitemap.
- `app/layout.js` `<head>`: Impact site-verification meta tag (`name="impact-site-verification"`, `value` attribute as Impact requires).
- /me/profile: builds `ladder` from `LEVEL_TITLES` + `levelFloor`, loads up to 500 icons (`iconChoices(user.id, 500)`).
- /free-games: store sections from `byStore(listFreeGames())`, each `.free-store-group` with an `h2` and its own `.free-grid`.
- /friends: Your friends and Friends just earned are `MiniSection`s (first 4 / rest); friend rows keep their rank (`friendRows(list, start)`).
- /game/nintendo/[nsuid], /game/xbox-store/[productId], /game/ps-store/[productId]: store game pages (`storeGame`) rendered with `IgdbGame` (new props `nintendo`, `lead`, `guide`) + `GameGallery` + `GameGuide`; breadcrumb Deals. Sitemap adds up to 15,000 Nintendo pages (capped at 50,000 total).
- /card/[code]: checks `friendships` (viewer → owner); friends see "You and X are friends" instead of the Add friend call to action.
