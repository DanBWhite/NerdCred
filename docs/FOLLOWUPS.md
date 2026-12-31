# Follow-ups

Things we've decided to come back to. Newest first within each category.


## Fast follow
Next up once NerdCred is making money or getting popular. No new spending until then.
- **Ask EmuReady for a partner API key (you)** (2026-12-23). Retro Corner uses EmuReady's public read-only API (kept under 100 requests / 3 minutes). Their docs say API access is for approved partners; contact them for a key, tell them how NerdCred credits and links EmuReady, then save the key as SecureString `/nerdcred/emuready-api-key` and send it as `x-api-key`.
- **Ask GameNative about their compatibility ratings** (2026-12-23). Their per-game, per-GPU ratings (gamenative.app/compatibility) have no public API or reuse terms; ask the developer (open source, Discord) for permission/an API so game pages can show them.
- **Get the IsThereAnyDeal API key (you)** (moved here from your phone reminders, 2026-12-21). Free: make an account on isthereanydeal.com, register an app in their developer section, then save the key in AWS Parameter Store as SecureString `/nerdcred/itad-api-key` (never paste it in chat). One key unlocks GOG deals, prices across ~30 stores, all-time lows, and **Deal history** below.
- **Deal history on game pages** (waits on that key). A collapsed "Deal history" box: tap to open a price graph from IsThereAnyDeal's history API (asked when opened, nothing stored on our side). Ranges like the Amazon price trackers: 1M, 3M, 6M, 1Y, All, opening on 3M.
- **Wish list sale alert emails**: email members when a game on their wish list goes on sale. Members turn it on from a small "Get alerts" button on the wish list page; tapping it opens a pop-up with short instructions (confirm your email, choose how often, how to turn it off). Sending would use Amazon SES (pennies per thousand emails) plus an unsubscribe link in every email.

## AI
- **AI-powered recommendations** (deferred 2026-12-18). Use an LLM to suggest what to play or chase next from a member's library, franchises and play style. For now, recommendations come from database queries only (see `lib/dashboard.js` → recommendations).

## Deals: more stores
Deals launched Steam-only (Dec 2026). To add:
- **PlayStation**: live (Dec 2026) from the PlayStation Store's own deals list, read nightly logged out (your decision: PlatPrices' free key is non-commercial only and Indie is $19/month). If Sony changes the endpoint or the persisted-query hash, the nightly log will show "PlayStation Store deals: 0 (…)". Next: sale badges in Platinums to chase; full DLC catalogs per game (not just discounted ones); sale end dates; other regions.
- **Xbox**: no official price feed. Check whether IsThereAnyDeal covers the Microsoft Store (PC); otherwise wait for a clean source.
- **Nintendo**: no official feed either; look for a licensed source before adding.
- **GOG**: covered by IsThereAnyDeal (free key). Also gives **all-time lows** for every PC store, for an "All-time low" row on Deals.

## Ads (waiting on you)
Slots are built: desktop right rail + footer, phones one in-page box + footer. Open nerdcred.app/ads/preview to see grey boxes in each spot; /ads/preview?off=1 hides them.
1. Sign up at adsense.google.com, add nerdcred.app. AdSense gives you a publisher ID (`ca-pub-…`).
2. In AdSense → Ads → By ad unit, create one **Display ad** (responsive) and copy its ad unit ID (digits).
3. In AWS Parameter Store (String, not secret): `/nerdcred/adsense-client` = publisher ID, `/nerdcred/adsense-slot` = ad unit ID. Re-run "Deploy NerdCred".
4. Google reviews the site (days to a couple of weeks). In AdSense, block sensitive categories and keep auto ads OFF so only our slots show.
5. Never click your own ads.

## Store prices & affiliates
- **IGDB search switch**: done (key saved 2026-12-20). Rotate the client secret once (it was pasted in chat): Twitch console → New Secret → update `/nerdcred/igdb-client-secret` → redeploy.
- **Migrate game metadata from Steam to IGDB**: mostly done (search, game info for members' games, For you, franchises, Trending). Still on Steam on purpose: achievements, prices/deals, Metacritic (Steam's copy of it), "Can you get these?" (Steam's global unlock %), and the Multiplayer / Single-player / Indie rows (they show Steam prices). Could move those three rows to IGDB game modes once the query is checked against live data.
- **Explore: critic scores beyond Steam** (optional): OpenCritic's official API (small free tier) for PlayStation/Xbox/Nintendo exclusives. Metacritic has no API and its terms forbid scraping.
- **IGDB partnership before affiliates** (waiting on you): before turning on affiliate links, email partner@igdb.com (from hello@nerdcred.app) describing NerdCred and the affiliate links; wait for their OK; keep the "IGDB.com" credit visible.
- **Affiliate links** (deferred 2026-12-18). Apply to Humble, Fanatical, Green Man Gaming, Epic Support-A-Creator, Amazon Associates (console copies). Once approved, add the IDs in `storeLinks()` in `lib/store.js` and a "we may earn a commission" note on the game page. Affiliate IDs aren't secret.
- **IsThereAnyDeal prices** (needs a free API key → save as SecureString `/nerdcred/itad-api-key`). Adds prices across ~30 stores and the historical low, for a real "% off vs market" on the game page. Today only Steam's own price and sale % are shown.

## Platforms
- **RetroAchievements** (shown as "coming soon" since 2026-12-19): fan-made achievements for classic consoles (NES, SNES, N64, Game Boy, DS, Sega, PlayStation 1/2 and more), earned through emulators like RetroArch. Free public API at retroachievements.org: members link by RetroAchievements username plus their personal Web API key, or we use our own key with their username (check RA's API terms first). Unique angle, since modern Nintendo (Switch, Switch 2) has no achievements at all.
- **Xbox**: live through OpenXBL (Dec 2026). If more members join than ~150 requests/hour covers, OpenXBL's paid tier is $35 per 3 months for 5,000/hour (no spending until NerdCred is popular). Longer term, Microsoft's official Xbox sign-in needs enrolment in an Xbox developer program.
- GOG
- **PlayStation token**: saved 2026-12-19. Renew about every 2 months. The NerdCred PSN account must have finished its PlayStation Network setup (Online ID, terms), or lookups fail with "Needs to upgrade for PSN access".
- PlayStation: out of Beta (Dec 2026). Still worth considering a friend-request based verify as an alternative to the About me code.
- **IGDB** (needs a free Twitch developer key → SecureString `/nerdcred/igdb-client-id` + `/nerdcred/igdb-client-secret`): add as a search provider in `lib/search.js` (all platforms, incl. PlayStation games nobody has synced) and use it for complete series lists. Before launch: credit "IGDB.com" on the site, and because of affiliate links apply for IGDB's free commercial partnership.

## Product
- **Member tips** for achievements: members write tips, others upvote, good tips earn cred. Long-term guide content of our own (like TrueAchievements).
- **YouTube API key** (needs action): Google Cloud console → new project → enable "YouTube Data API v3" → Credentials → API key (restrict it to that API) → save as SecureString `/nerdcred/youtube-api-key` → redeploy.
- Books and movies categories (the nav already shows them as "soon")
- Franchise creds: earn a badge for finishing a whole series (series are detected by name today; IGDB would make them exact)
- Shareable cred cards (image for social posts)
- Discord bot
- Marketing plan from the research session (communities, share loops, 30-day plan)

## Housekeeping
- Legal review of the privacy policy
- Check for an orphaned EBS volume / Cognito pools from the first failed data-stack attempt
- Remove the legacy sample-data routes `/api/recommendations` and `/api/trending` and `lib/data.js` once nothing uses them

## Test friend "Rayden" (Dec 2026)
- The code is live (migration 27, `users.mirror_of`). Still to do when the owner is ready: create a Cognito user for Rayden with the owner's email plus "+rayden" (Cognito emails a temporary password; nothing stored by us), add a `users` row with that `cognito_sub`, display name Rayden and `mirror_of` = the admin's id, then run `refreshMirrorsOf(admin id)` once. Then test friends, Compare with me and the public profile.

## Code review (Dec 2026)
Suggestions from the cleanup PR that would change behaviour, so they weren't made there:
- **One title normaliser.** Four versions match game names slightly differently: `normName` (igdb.js, drops apostrophes: "assassins"), `normTitle` (compat.js, turns them into spaces: "assassin s"), a private `norm` in series.js (keeps ™-stripping only), and `seriesKey` (recommend.js). The same game can match in one place and not another. Pick one and use it everywhere (changes some matches).
- **Game page loads its data twice.** `generateMetadata` and the page each call `gamePage()` (and `igdbGame()` for IGDB pages). Wrap them in React's `cache()` per request, or build the title from a lighter query.
- **Retro Corner reads all of `steam_store`** on every visit (`popularityFor` in retro.js) to match names in JS; its IGDB chunks also run one after another. Match in SQL (a normalised-name column or index) and run the chunks a few at a time within IGDB's 4 requests/second.
- **Ties come back in any order.** Trending achievements (`ORDER BY hunters DESC, global_percent`) and the dashboard's recent unlocks have no final tie-breaker, so equal rows can swap between loads. Add `, a.id` (or the name) as the last sort key.
- **`JSON.parse` without a guard** in gamepage.js (`trophy_groups`) and library.js (`stats`): a bad value would throw and break the page. Use `fromJsonb` from db.js.
- **Legacy routes** `/api/recommendations` and `/api/trending` still serve sample data nobody reads (see Housekeeping); removing them changes public routes, so it was left out.
- **Test harness:** test2, test13, test14, test32, test35 and test41 fail on `main` too (they test removed pages/modules or old wording). Delete or update them so a red run means something.

## PlayStation trophy data for games no member owns (Dec 2026)
- Sony only returns trophy earned rates for games on the syncing account (tested: title trophy lists come back for any game but without percentages; the npTitleId lookup is empty for unplayed games; the apps lookup returns 503). So Platinums to chase grows with PlayStation members' syncs.
- **To do (owner):** email Exophase and PlayStationTrophies.org asking for permission or a data feed (drafts written Dec 24). No scraping without a yes.

## Creator outreach (Dec 2026)
- **After the new platforms are added (you):** send the creator messages. The list of 50 trophy hunters on X (profile, tier, a personal opening line, the full message, Status) is in the "NerdCred creator outreach" sheet among your artifacts. First change the card's display name from "admin", link your other platforms, then send by hand from your own X account, a few a day. Only PlatinumBro lists a business email. Check the Notes column (brand risk, possible competitors).

## PlayStation catalogue (Dec 2026)
- PlayStation-only games that IGDB doesn't return can't be searched yet: search could add catalogue names as results (they'd need a page: an IGDB lookup by name, or a simple store-only page).
- Matching is by name only (`normTitle`), so editions with very different names on Steam and PlayStation miss. A small alias table, or IGDB's PlayStation Store ids, would fix those.
- The catalogue has no add-ons (we skip them). The DLC drop-down still shows only add-ons on sale.

## Xbox Store (Dec 2026)
- Xbox-only games open the Xbox Store from Deals (no NerdCred page for them yet unless a member owns the game).
- No critic scores or genres for Xbox-only deals, so they skip Critics' picks and the genre filter.
- Game Pass is a yes/no flag (console or PC). Showing which tier (Ultimate, PC, Standard) and "leaving soon" would need the other Game Pass lists.
- Wish-list hearts are still Steam only.

## Logo (Dec 2026)
- Badge symbol: the neon trophy was picked (Dec 28): header, share picture and browser-tab icon (app/icon.svg, neon blue; the tab icon can't follow each member's colour).
- Seasonal "Cred": keep "Nerd" fixed and dress "Cred" for big releases (inspired by the game, never its real logo), with the plain neon version as the default.

## Wish list (Dec 29 2026)
- **Shareable wish list for gift ideas:** a public link to your wish list (like the card link), so friends and family can see what you want and where it's cheapest right now. Opt-in, with a "Share my wish list" switch; private by default. Show each game's best current price across Steam / PlayStation / Xbox and a buy link; maybe a link preview picture like the card. Needs PlayStation and Xbox hearts first (wish list is Steam-only today).

## Retro game prices (Dec 31 2026)
- **eBay prices on retro game pages (chosen):** show "from $X on eBay", the cheapest current Buy It Now listing for the title + system, using eBay's free Browse API (5,000 calls/day; active listings only, no sold prices). Needs: a free eBay Developers Program account, production access for the Buy APIs (eBay approves it), and the app's client ID and secret saved in Parameter Store (SecureString). Cache each game's price in our database for a day. PriceCharting (about $49/month) was passed over for now.
