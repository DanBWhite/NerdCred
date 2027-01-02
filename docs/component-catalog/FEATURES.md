# NerdCred features

Every feature in plain words: what it does, the rules and limits built into it, and what you can control as an admin. Updated in every PR that adds or changes a feature.

---

## Accounts & sign-in
- Sign in with Amazon Cognito (email). Passwords never touch NerdCred.
- **Founding Hunter** badge for the first 100 members.
- **Delete my data** (privacy page) removes the account and everything linked to it, including community posts.
- **Banned** members are signed out everywhere and see "This account has been suspended" if they try to sign in.
- **Admin controls:** /admin/members: promote to **Moderator** (can review flagged posts) or **Admin** (everything), **Ban** with an optional reason, **Unban**. You can't change your own account there; members in the Cognito `admins` group can't be banned from the page.

## Platforms & syncing
- **Steam**: link via Steam sign-in; full library, achievements and global rarity. Nightly refresh.
- **PlayStation** (out of Beta, Dec 2026): enter your PSN name and tap **Link now**: trophies show straight away as **unverified** (they don't count toward cred, leaderboards or community posting). To count them, put a `NERD-XXXXXX` code in "About me" and tap Check, now or later from Platforms. Verifying claims the account back from anyone who linked it unverified (their link and its trophies are removed); a verified account can't be linked by anyone else. Needs NerdCred's own PSN token (`/nerdcred/psn-npsso`, renew ~every 2 months).
- **Xbox**: tap **Connect Xbox** (Platforms), sign in with your own Xbox account on OpenXBL's "Sign in with Xbox" page, and you're sent back linked. Games, achievements, each achievement's rarity (% of players) and your progress per game come in, Xbox 360 games included; the Achievements page shows Gamerscore and Mythics. **Limit:** OpenXBL allows about 150 requests an hour shared by all members, so a sync only re-reads games with new unlocks (or not read for 30 days), most recently played first; a big first sync carries on by itself an hour later (and the nightly refresh) until done. No top trophy for Xbox (Microsoft has Mythics). Your Xbox key is stored encrypted. **Admin setup:** an OpenXBL app (xbl.io) whose callback is `https://nerdcred.app/api/auth/xbox/callback`, its public key saved as `/nerdcred/openxbl-public-key` (plain String); without it Xbox shows "Coming soon".
- **Coming soon:** GOG. (Apple was dropped: Game Center has no web API, only inside apps on the device. Google Play Games is the same: per-game only, nothing a website can read.)
- **Rules:** we only ever look up data for people who linked their own account (Steam terms §2).

## Your pages
- **Profile** (titles, avatar and linked platforms in one page, from the avatar menu), Achievements, Games and Wish list are separate pages. The phone menu (☰) lists Achievements, Games and Wish list; Profile and Platforms are reached from your avatar.
- **100% completions** lives inside Achievements (Unlocked | 100% completions).

## Achievements page
- **By game** (default): your games with achievements, unfinished first. Tap one to see what's left (easiest first) right there, then your unlocked ones. **Recent unlocks** keeps the newest-first list; **100% completions** lists finished games.
- **Source**: a centred row of platform icons (All + each linked platform, like Deals) narrows the list and the 100% view; **Show** and **Sort** drop-downs sit centred right below it.
- The header shows your **Total NerdCred**, level, achievements and 100%s. Pick PlayStation and it becomes PlayStation's own card: PSN level, progress to next level, total trophies, and platinum / gold / silver / bronze counts. Pick Steam for your Steam level, achievements and 100%s. Platform levels arrive with each sync.

## Wish list across platforms
- Own a game on PlayStation but want it on Steam too? Its game page shows **Wish list on Steam** (when Steam sells a game with the same name and you don't own it there). The usual heart still hides on games you own on that same platform.

## Franchise pages
- Series come from **IGDB** when it knows the game (exact, any platform, e.g. *Metal Gear* includes Konami's remakes), else from the name. The franchise page lists the rest of the series on every platform, with today's Steam price where it's on Steam.
- Each **Franchise cred** shows art from a game in the series in a round medal (ringed gold once you've finished the series). We use the games' own art, never drawn copies of publisher logos.
- Tap a **Franchise cred** on the dashboard to see that series: your games in it (with progress) and the ones you don't own yet, with today's Steam price and sale, a Steam link, and search links for PlayStation Store, Xbox and Nintendo. Steam is the price source for now (IGDB later for console-only games).

## Your games (/me/games)
- Every game box in a list is the same size (rows share one height); a 100% game only adds the platinum outline.
- Rows styled like the PlayStation app: no box around them (PlayStation platinums get a platinum outline and bar; other 100% games get gold), just the game art, name, % complete and a thin progress bar (gold when complete). Sort is a drop-down. PlayStation games show your platinum / gold / silver / bronze counts; Steam games show achievements unlocked.
- Filter by platform (shown once you have 2+ linked), by progress (all, in progress, 100%). Sorted by **recently played** by default, then most played, closest to 100%, A–Z.
- **Platinums**: only appears with PlayStation picked. Lists games where you earned the platinum trophy; those cards wear a 🏆 Platinum badge. Trophy types arrive with each PlayStation sync (existing members get them on their next sync).
- **Mythics**: only appears with Xbox picked. Xbox Mythics come at 100%, so this shows completed Xbox games.

## RetroAchievements
- **What it is:** achievements for classic games played on emulators (retroachievements.org). Read through RetroAchievements' official Web API with NerdCred's own key (`/nerdcred/retroachievements-api-key`); without the key it shows "Coming soon".
- **Linking (/link/retro):** type your RetroAchievements username, then prove it's yours by pasting a short code (NERD-XXXXXX) into your RetroAchievements **profile motto** and tapping Check (the code lasts a day; remove it afterwards). There's no "Sign in with RetroAchievements", and nothing is read until the account is verified. One NerdCred member per RetroAchievements account.
- **Game page and game lists (Games, Achievements, cred card):** retro games show **hardcore x/N** (what counts) and **softcore y/N** (every unlock, any mode, the way RetroAchievements counts softcore) instead of one achievements number.
- **Hardcore only counts:** only achievements earned in **hardcore** mode count toward cred, leaderboards, your card and progress, and they get a small gold flame. Softcore unlocks still show on the game page and Achievements page ("Unlocked in softcore · earn it in hardcore to count"), with no flame and no cred. The Achievements summary shows hardcore points, hardcore achievements and masteries, plus a softcore line (unlocks, points, completed games) that doesn't count. Earning a softcore one again in hardcore moves it over on the next sync.
- **Syncing:** every game you've played that has achievements: hardcore and softcore unlocks (kept apart), rarity % (earned ÷ players), badges, and your hardcore and softcore points, masteries and completions. Up to 150 game lists per sync (most recent first, unchanged games skipped); the rest load on the next one. Sync button on Profile and the dashboard; re-synced nightly with the other platforms.
- **Catalogue:** every game that has an achievement set, on every system, saved nightly (subsets and test sets left out). It's how the site lists classics: only games you can actually earn achievements in.
  - **Search** shows classics with sets (labelled with the system and "RetroAchievements"), folded into one row with the other versions of the same game (see One row per game in search).
  - **Game pages** (`/game/retro/<id>`) work for any game with a set, not just ones members played: achievements with rarity, your progress, and a **Where to get it** card in place of Where to buy (no wish-list heart): the official version on Steam, the PlayStation Store or the Xbox Store when one is sold under the same name (with price), **collections that may include it** (collection / anthology / classics / trilogy / compilation / legacy / origins in the name, up to 2 per store, labelled "may include this game"; for a numbered game the collection only needs the series name — "Contra III" → any Contra collection — otherwise it must name the game itself — "Star Wars: The Force Unleashed" → "Force Unleashed", so other Star Wars collections don't show), and **physical copies** through eBay, PriceCharting (price guide) and Amazon searches for the title and system. Never ROM sites; no homebrew for now; affiliate links later. When an official version or collection is **on sale**, it's listed first and a pill near the top of the page says "-50% On sale in <collection> on <store> · <price>" (taps down to Where to get it).
  - **Retro Corner** adds "Earn RetroAchievements on your <device>": classics with a set, player-rated great on that handheld first (EmuReady), then topped up from systems the device runs great (biggest sets first).
  - **Will it run? (system tiers, no API):** each system has a weight (light: 8/16-bit, Game Boy family, PS1 and the rest; mid: N64, PSP, Dreamcast, Saturn, DS/DSi, Arcade, 3DO, Jaguar; heavy: PS2, GameCube, Wii) and each handheld's chip a power (Adreno 650/740/750/830 and Steam Deck: light + mid run great, heavy should run; Unisoc T820 Anbernics: light great, mid should run, heavy no claim). Retro Corner shows **Classic systems on your <device>** as Works great / Should run chips with how many games have sets; your own RetroAchievements games on Works great systems join the **Works great on your <device>** row (no player report needed); retro game pages show "Works great on your Retroid Pocket Nova" (or "Should run") for each of your devices. Heavy systems are never "Works great": player reports stay the word there. Logic in `lib/emuTiers.js`.

- **ProtonDB on game pages:** for Steam games, the "On your devices" box (shown to anyone with a Retro Corner device) adds a "PC handhelds & Linux" row with ProtonDB's player tier (Platinum / Gold / Silver / Bronze / Borked) and report count, linked to ProtonDB, credited in the box (ODbL). Saved 3 days in compat_cache; free, no key.
## PlayStation sync
- One game failing (timeout, PlayStation rate limit, hidden title) no longer stops the whole sync: the other games finish, and the status says how many couldn't be read ("will retry on the next sync"). Rate limits and server hiccups are retried twice (4s, 8s) first.

## PlayStation DLC
- PlayStation splits trophies into the base game and DLC packs. NerdCred shows the base game first on a game page; each DLC pack sits underneath in its own collapsed box ("DLC · pack name · 2/8").
- **Progress and 100% count the base game only**, so a game is complete when you have every base trophy (which includes the platinum), even if you skipped the DLC. DLC trophies still earn cred one by one.
- Pack names and groups arrive with each PlayStation sync (existing members get them on their next sync).

## Accent colour
- **RetroAchievements gold** (#f5b335) is a colour choice too, and the automatic colour turns gold when RetroAchievements is your main platform.
- The site tints to your main platform (most achievements) unless you pick a colour in the profile menu. The choice is mirrored to an `nc_accent` cookie so every page is sent already tinted (no flicker between colours when you click around).

## Cred, levels & leaderboards
- Each achievement is worth `10 + (100 − % of players who have it) × 0.9` cred; **+300** for finishing a game to 100% (Sony's platinum points; was +100).
- **Top trophies:** every game finished to 100% earns its platform's top trophy, all the same slim metal cup in their own colour: **Platinum** (PlayStation, ice blue), **Full Steam** (Steam, cobalt), **Good Old Glory** (GOG, amethyst), **Epic Legend** (Epic, ruby), **Pixel Perfect** (RetroAchievements, aqua). Xbox has none on purpose (Microsoft is adding its own); Xbox games still get the +300. Shown on finished game rows (instead of the achievement count) and on About. Names and colours live in `lib/topTrophy.js`.
- Level = √(cred ÷ 40) + 1. Titles (all end in Nerd): Newbie Nerd, Apprentice Nerd, Adept Nerd, Loremaster Nerd, Expert Nerd, Arch Nerd, Grand Nerd, Mythic Nerd.
- Leaderboards: friends (via invite links); global and Steam boards unlock at 50 members.
- **Admins are hidden from public rankings:** global and platform boards, the landing page's top hunters, profile rank and "Rank #N worldwide" (an admin sees "Admins are hidden from the rankings"). Friends boards still include them.
- **Test friend accounts:** a member with `mirror_of` set gets a copy of that member's games and achievements (verified platforms only), refreshed after every sync of the source and nightly, so any platform the source adds later shows up too. Their platforms strip shows the source's linked accounts. Set up by hand in the database; used for the admin's test friend "Rayden".

## Recommendations ("Next up")
- Three tabs: **Almost there** (closest to 100%), **Finish the series** (series detected by game names), **Because you play <genre>** (your top genre by playtime → popular games in it you don't own).
- Up to 12 picks per tab in one sideways-scrolling row; tiles are the same size as other game tiles (two per screen on a phone).
- Database only; AI picks are parked in Follow-ups.

## Game pages
- Breadcrumb, art, genres, your progress and cred left.
- **Where to buy / On sale now** (collapsed box): Steam price, regular price, % off, store links (Steam, Humble, Fanatical, Green Man Gaming; PlayStation Store for PS games). Affiliate IDs not added yet.
- **Achievements**: your unlocked / still to get / all; collapsed "Nothing unlocked yet 0/N" if you have none. Works for any Steam game (list fetched at most weekly).
- **▶ Guide** on locked achievements: a saved YouTube guide (needs the YouTube key) plus search links.
- **♡ Wish list** button (hidden on games you own).
- **Community** section (see below).

## Search
- Type 2+ letters: NerdCred's own games (incl. synced PlayStation games) + Steam store search, with price and % off. Soundtracks/artbooks filtered out. IGDB can be added later (Follow-ups).

## Wish list
- ♡ any game; /me/wish list shows price and % off, biggest discounts first.
- **Rule:** a game is removed automatically once it shows up in your library (after each sync and nightly).

## Deals (Steam + PlayStation Store + Xbox Store + Nintendo eShop)
- **Critic scores on every store:** Steam deals use Steam's Metacritic score; PlayStation, Xbox and Nintendo deals use IGDB's critic score (average of professional reviews, at least 3), matched by exact name, fetched nightly for new deals and refreshed every 30 days. So Best rated, the score filter and Critics' picks include all stores. Tile tooltip says which source.
- **Every deal opens a NerdCred page first:** Nintendo → /game/nintendo/<nsuid>, Xbox Store listings → /game/xbox-store/<productId>, PlayStation Store deals not matched to a member's game → /game/ps-store/<productId>. The page matches the game on IGDB by name (saved 30 days) for the description, release date, developer, genres and screenshots; lists the price on every store we know (the store you came from first) with a button to buy there; and has the game guide. No achievements (Nintendo has none; RetroAchievements classics keep their own pages). Unknown to IGDB: the store's own name and art. Nintendo pages are in the sitemap.
- **Square deal tiles:** every tile is square; the picture shows whole (no crop) and the space around a tall or wide picture is a soft blurred copy of the same art.
- **Nintendo eShop (US):** every game on sale (about 10,000), read nightly from the public store search nintendo.com uses (no account, no key of ours; unofficial, so it can break if Nintendo changes its site; then Nintendo simply shows no games). Nintendo is a Platform chip on Deals (name in red, with our own red "N" badge; Nintendo's logo isn't used), with Switch 2 and Switch console filters; deal tiles show the same red N with the other stores; tiles use Nintendo's square art (no crop) and link to the game on nintendo.com. A game on sale on Nintendo and another store shows once, with both; Switch and Switch 2 editions share one tile. **No adult content:** erotic or suggestive titles (the shared word list in lib/adult.js, e.g. hentai, waifu, lewd, uncensored) and games Steam marks adult-only are left out.
- Rows: Biggest discounts, Popular games on sale, Critics' picks (Metacritic 80+); All deals with sorts and filters (discount, price, critic score, genre).
- **Filters at the top:** **Platform** stays as store bubbles (All, Steam, PlayStation, Xbox; Nintendo and GOG "soon"). Tap to add or remove each one, so you can pick any mix (Steam + PlayStation, PlayStation + Xbox…); stores not picked are left out; none picked (or All) shows every store. Every other filter sits behind a **Filters** button (it shows how many are on, e.g. "Filters · 3") that opens a **pop-up** (centred on desktop, a bottom sheet on phones): **Console** (tap-to-toggle chips, pick as many as you like, e.g. PS5 + Xbox Series X|S; follows the platforms picked: Steam → PC; PlayStation → PS5, PS4; Xbox → PC, Series X|S, Xbox One; changing platform resets it; a game on several stores shows the price of the store that sells that console's version), **Price** (the PlayStation Store's ranges as tap-to-toggle chips; stack as many as you like), **Difficulty** (Easy 1–3 / Hard 4–6 / Brutal 7–10, the platinum / 100% score; games without achievement data drop out), **Game Pass** (with All or Xbox: only sale games also in Game Pass), **Discount**, **Critic score**, **Genre** and **Sort**. Closing the pop-up (Done, ×, Esc or tapping outside) applies the picks; **Reset** clears them. What's picked shows as **pills** next to the Filters button; tap a pill's × to remove it, or **Clear all**.
- **Rows mix both stores:** Biggest discounts and Popular take turns between Steam, PlayStation and Xbox. **Popularity:** Steam by most played (then NerdCred members who own it); PlayStation by the store's own **Best Selling** order (last 30 days), saved nightly as each deal's rank; Xbox by the store's own **Most Popular** order among games on sale. Critics' picks stays Steam-only: the PlayStation and Xbox lists have no critic scores.
- Tiles keep their size; the price sits right under the name, so tiles without a score or genre have no gap.
- **One tile per game:** a game on sale on both stores shows once, with the best discount as the headline and a small chip per store ("Steam -50%", "PS Store -40%", "Xbox -30%"), best first. Each tile has a round **store icon** above the title for every store it's on sale at (Steam, PlayStation, Xbox; best deal first), and a green **Game Pass** flag on the art when it's in Game Pass. No per-store % tags. An Xbox game opens the Xbox Store. Tapping goes to the game page, which lists each store's price; a PlayStation game we don't have a page for opens the PlayStation Store.
- **PlayStation Store deals:** the store's US "All Deals" list (about 9,000 items: games, editions, bundles, add-ons), read **once a night**, logged out with no account, 100 items a page with a pause between pages, from the same unofficial endpoint the store's website uses (no permission from Sony, like the trophy sync). The Deals page lists full games only; editions, bundles and add-ons show on game pages. Not shown: critic scores and genres for PlayStation-only games, sale end dates.
- **Xbox Store deals:** read logged out with no account from the public browse service the Xbox website's game catalogue uses (no permission from Microsoft), sorted by Most Popular, 25 games a page with a pause between pages. **Every night:** just the games on sale (about 3,600, ~4 minutes). **Sundays (and by hand, `nerdcred-job xbox-store`):** the whole catalogue (about 18,000 games, ~18 minutes) for regular prices. **Game Pass:** the store's two public Game Pass lists (console ~630, PC ~520 games), read with every run. A sale missing from a full nightly sale list is over: the game goes back to its regular price.
- **Rules:** Steam refreshed from Steam's specials every 6 hours and nightly; a sale not seen for 36 hours is treated as over. A full PlayStation pass drops anything no longer on sale.

## Community
- **Hunting board** (/community) for everyone; each game gets its own board once **20 NerdCred members** play it (progress bar until then).
- Game pages show the game's **most-watched YouTube videos** (saved, refreshed monthly) and a **Find it on Reddit** link (no Reddit API, just a link).
- **Who can post:** signed-in members with a linked **Steam or verified PlayStation** account who have ticked **"I'm 13 or older"** and accepted the rules.
- **Limits:**
  - Word filter blocks slurs (add more words with the `BLOCKED_WORDS` setting).
  - Accounts younger than 7 days can't post links and can post 3 times an hour (others 20).
  - Titles 4–120 characters; posts up to 5,000 characters.
- **Reports:** any member can report a post (tap twice). **3 reports from different members hide the post** (and the whole thread if it's the first post) until a moderator looks.
- **Admin/moderator controls:** /admin/community lists reported and hidden posts: **Restore** (unhides, clears reports) or **Delete** (post, or the whole thread if it's the first post). New flags put a red dot on your avatar.

## Admin dashboard (/admin, admins only)
- Alerts for new flagged posts and new errors (red dot on your avatar; **Mark seen** clears it).
- Tiles: members, new this week, visitors and page views (today, 7 days), errors (24h), reported posts, banned.
- Visitors chart: daily (30 days) or weekly (12 weeks).
- Most viewed games, most clicked things, top pages (7 days).
- Errors from the server and from browsers, grouped, with stack traces.
- **Rules:** analytics are first-party (no Google Analytics, no tracking cookies); bots ignored; events kept 120 days, errors 90 days.

## Ads (built, off until AdSense approves)
- **Affiliate site verification:** `app/layout.js` carries Impact's `impact-site-verification` meta tag (Green Man Gaming's affiliate network) so Impact can confirm we own nerdcred.app. Public value, not a secret.
- Desktop: right rail 300×600 + footer 728×90. Phones: one 300×250 after "Where to buy" / Deals rows + footer 320×100.
- Turn on by saving `/nerdcred/adsense-client` and `/nerdcred/adsense-slot` in Parameter Store and redeploying. /ads/preview shows grey boxes in your browser.

## Titles & avatars (/me/profile)
- **Grouped titles:** titles sit in sections that open on tap: Cred levels, Games, Series, Genres, Rarity, each with a count. The section with the title you're wearing starts open. Games has a drop-down to pick one game when you have more than 6.
- **Level ladder:** the Cred levels section shows every level title, lowest first (Newbie Nerd → Mythic Nerd), with the level and cred each needs; reached ones can be worn, higher ones are greyed out, and yours is marked "You're here".
- **Profile picture filter:** shows the 60 rarest icons across every game by default; a drop-down picks one game to see all of its icons (up to 500 unlocked icons loaded).
- **Titles are earned automatically** and you pick one to wear:
  - **Level**: every level title up to yours (Newbie Nerd … Mythic Nerd).
  - **Genre**: 100+ unlocked achievements in games of a Steam genre: RPG → Nerd Wizard, Action → Nerd Knight, Adventure → Nerd Explorer, Strategy → Nerd General, Simulation → Space Nerd, Racing → Racing Nerd, Sports → Sports Nerd, Indie/Casual/MMO → Indie/Casual/Raid Nerd.
  - **Series**: every game you own in a series (2+) at 100% → "<Series> Completionist".
  - **Game**: a game at 100% → "<Game> Master".
  - **Rarity**: an achievement fewer than 1% of players have → Rare Hunter; 10 of them → Ultra-Rare Hunter.
- **Profile picture**: the icon of any achievement you've unlocked, or your initial. (The pixel nerd was removed in Dec 2026; old choices are ignored, not deleted.)
- **Rules:** you can only wear titles and icons you've actually earned (checked on the server). Your title and picture show in the menu, on your dashboard, on Explore, on leaderboards and on your community posts.
- Titles show as a trophy in the title's colour.
- **Nothing linked yet:** Platforms moves up to sit right under your profile card as a highlighted "Link your first platform" block (bigger heading in the accent colour, a line saying nothing counts until you link), with Steam, PlayStation and Xbox ahead of the coming-soon platforms. Each row's button just says **Connect** (the platform's name is on the row). Once anything is linked it goes back to the bottom of the page.

## Cred card (sharing)
- A friend's card shows "You and <name> are friends" with Compare and Your friends buttons instead of Add friend.
- Your **cred card** shows your avatar, name, title, level, Total Nerd Cred, Founding Hunter badge, achievements, games, 100% completions and platinums, plus up to **3 favourite achievements** you pin: search your games (platinums and 100% at the top), tap one to open its achievements, and star the ones you want.
- **My cred** now opens with your card (in your chosen background), plus your rank and progress to the next level, and equal-width **Share my card** / **Customize my card** buttons.
- Pick one of 6 backgrounds (Midnight, Neon, Sunset, Forest, Gold, Retro grid) at **My cred card** (avatar menu, or "Customize my card" on My cred).
- **Share my card** (My cred or the card page) opens your phone's share sheet, or copies the link. The link is `nerdcred.app/card/<your invite code>`: anyone with it sees your card; visitors get **Sign up and compare with me**, which signs them up and adds you as friends (same as your invite link).
- **Public profile:** the card link also shows your **rank** among all members, then **every game you've unlocked something in** (newest unlocks first): tap a game to see the achievements you have and the ones still to get. Signed-in visitors get **Add friend** and **Compare with me** (you vs them: cred, rank, achievements, games at 100%, level; the better number is highlighted). Games from a PlayStation link you haven't verified are never shown.
- **Keep my profile private** (My cred card): off by default. When on, your card link shows only your card.

## Search (every platform)
- Up to **20 results** (was 8); the drop-down shows about 8 at a time and scrolls for the rest. Sources: your synced games (10), Steam store (15), RetroAchievements (6).
- **One row per game in search:** versions with the same name (Steam, IGDB, each RetroAchievements console) fold into one result whose label lists every console ("NDS · PS2 · PS3 · X360 · RetroAchievements · 41 achievements"). It opens the version you can buy: Steam, then a PlayStation/Xbox game, then one with a PlayStation/Xbox Store price, then the RetroAchievements set (most achievements), then the IGDB page. Prices show without a store name under them, and a PlayStation or Xbox Store price only appears on results that are on that store's consoles (never on RetroAchievements classics).
- **Released on** pills on every game page (Steam, PlayStation, Xbox, RetroAchievements): each console the game came out on, from IGDB (saved a week); RetroAchievements systems if IGDB has nothing.
- Search covers every platform through **IGDB**: PlayStation, Xbox, Nintendo, PC and retro. Results show their platforms and year; a game sold on PlayStation or Xbox also shows its consoles (PS5 / PS4 / XSX / XB1) and "Game Pass" when it's included, and, when there's no Steam price, the **PlayStation Store** or **Xbox Store** price (labelled). Games that are on Steam open the full Steam page (achievements, prices); others open an info page with developer, series, modes, release date and **where to find it** (PlayStation Store, Xbox, Nintendo); when IGDB lists PS5 or PS4 and the game is in the PlayStation catalogue, the PlayStation Store link becomes a row with its consoles, price and View button. Achievements come from linked Steam, PlayStation and Xbox accounts.

## Look and feel
- **Friends page:** Your friends (ranked by cred) and Friends just earned work like My cred: 4 on desktop (2 across), 2 on phones, Show more opens the rest in place.
- **Menu order (Discover):** Deals, Free games, Hunters, Explore, Retro Corner (members). Community is hidden from the menu until the site has more members; its page still works and admins reach it from the profile menu. Signed out: Deals, Free games, Hunters, Explore, How it works.
- **Pull to refresh in the installed app:** when NerdCred is added to the Home Screen (or installed on desktop) it opens as its own app, where iPhone has no pull-to-refresh. Pulling down from the very top shows a teal circle; let go past the mark to reload, early to snap back. Not shown in a normal browser tab, inside pop-ups or the menu.
- **One page width on desktop:** every app page (My cred, Explore, Games, Achievements, Platforms, Wish list, Friends, Community, Retro Corner, Hunt, Free games, handhelds, game pages, Deals) is at most 1280 px wide with 48 px each side, matching Home. Text pages (About, Privacy, Handhelds guide) keep a narrower reading column. Phones unchanged.
- **Your platforms on desktop:** one row of equal tiles filling the card, all the same height; long names or messages end in "…"; Sync now sits full-width at the bottom of each tile.
- **Desktop header (same layout as phones):** menu button on the left opens the side drawer (every page with its icon and name), the NerdCred logo is centred, and a search icon sits on the right next to the profile menu. Search opens as a panel under the header, lined up on the right, about half the screen wide (up to 760 px). Phones unchanged.
- Game art everywhere is **square** with small rounded corners and **no borders or boxes**, like the PlayStation Store: Explore and home rows, deals, dashboard picks, challenges and the game page header. Names and prices sit under the art. On phones, rows show two big tiles per screen with 16px gaps. Square crops use Steam's tall cover art (or PlayStation's square icon), so nothing gets squashed.

## Free games order
- **Grouped by store:** one section per store with its own grid and a count: Epic Games Store, GOG, Steam, Prime Gaming, Ubisoft, EA app, Battle.net, Humble, Fanatical, IndieGala, consoles, any other store, then PC, itch.io and Mobile last. Inside each, the biggest usual price (the most money saved) first, then the soonest to end. Phone games are included (labelled Mobile, or under Epic for Epic's mobile store). **No adult content:** giveaways whose title or description use adult/erotic wording are skipped, and games Steam marks "Adult Only Sexual Content" are dropped (matched by name).

## Explore, About, Privacy
- **My cred vs Explore:** My cred (`/`) is you: signed out it's the pitch, signed in your dashboard. **Explore** is for finding your next game.
- **For you** (signed in): *Because you play* your top franchise, *More from* the studio you play most, and *More* of your favourite style (e.g. Stealth). Built from **IGDB** game info for everything you own, PlayStation included; Steam store data fills a row IGDB can't.
- **Around the world:** **Trending games** across every platform (IGDB; Steam's chart if IGDB is quiet), Multiplayer, Single-player and Indie picks (Steam's most played first, skipping games you own), then the other world rows.
- **Can you get these too?** (Explore, signed-in visitors only): the rarest Steam achievements NerdCred hunters unlocked this week (else month, else ever), one per achievement, **no member names**: a challenge, not a leaderboard. Top hunters (with names) still waits for 50 members.
- **Explore rows** (in this order): Trending games (Steam's live most-played chart, updated hourly; becomes all stores once IGDB is connected), **Most popular deals** (signed-out visitors see it here, right after Trending games; members see it lower down), Can you get these? (signed in only), Trending on NerdCred, **Trending achievements** (unlocked by the most NerdCred hunters this week, else this month, else ever; any platform), **Latest Metacritic scores** (the newest released games with a Metacritic score, taken from Steam's store pages, so Steam games only), **Most popular deals** (Steam's most-played games on sale first, then games members own or wish for, then best rated).
- /explore: the public landing page, with your cred card when signed in. **Trending on NerdCred** shows this week's most-unlocked games; if it's quiet, this month's, then members' all-time favourites. **Can you get these?** keeps showing even if Steam fails for some games.
- Game art: if Steam's usual picture address is missing (common for newer games), NerdCred asks Steam's store for the real one instead of showing a blank tile.
- /about: the one-stop shop for nerds. /privacy: data, community, analytics, ads, YouTube, Steam and PlayStation notices.

## Game art and trophy icons
- Explore, Deals and Next up tiles use Steam's tall cover (2:3 portrait) at the usual tile width, so covers show whole instead of being cropped to a square. Game list rows keep square art. Each picture's shape is checked when it loads: in a tall tile a wide picture first tries the next source (a real tall cover), and if none is tall it is shown whole and centred, never cropped.
- Game page cover keeps its own shape (wide, tall or square), centred in its column.
- Trophy icons (platinum, gold, silver, bronze) are slim metallic cups of our own design, in a clean console-trophy style.
- PlayStation achievements header: level and "to next level" come from PlayStation's trophy summary, saved on each sync; until one has been saved it shows "–" and asks you to sync.
- **100% difficulty** on game pages: a hexagon badge with a 1–10 score from how far the rarest achievement drops off from the game's typical (median) one, not raw rarity, so story games where every trophy is "finish chapter X" score low even when many players quit. Median ÷ rarest: about 1.3× or less → 1, 10× → 5, 100× or more → 10 (log scale). 1–3 Easy (green), 4–6 Hard (yellow), 7–10 Brutal (red). Hidden when no rarity data.

## Adult content filter
- Free games and Nintendo deals (no store adult flag to read) use a shared word list on names and descriptions (lib/adult.js): hentai, erotic, nsfw, lewd, nude, uncensored, ecchi, waifu, harem and similar.
- Games Steam marks **"Adult Only Sexual Content"** (content descriptor 3) are hidden from Deals, Explore rows, Next up, latest scores and wish-list sale picks. IGDB results with the **Erotic** theme are dropped from search, Explore rows and Trending.
- Mature games stay (Call of Duty, Cyberpunk, The Witcher, Baldur's Gate): violence or some nudity isn't filtered, only adult-only sexual content.
- A game is flagged when its Steam store details are fetched, so newly seen games are covered once their details load.

## Day One Hunter
- Shown on your cred card ("⚡ Day One Hunter ×N"): the number of games where you unlocked an achievement in the first 7 days after release (Steam release date). Recognition only; it doesn't change cred.

## My cred: drop-downs (mini pages)
- The old "Today" box is gone. Below your card and platforms, My cred is a stack of sections; each shows **4 items, 2 across on desktop** (**2 on phones**), **Show more** opens up to 10 in place, then **See more** goes to its full page: **Next up for you** (count; closest to 100% covers "knock this out tonight") → Hunters, **Latest unlocks** → Achievements (recent unlocks), **On sale from your wish list** → Deals, **Franchise creds** (count) → Hunters, **Friends just earned** (last 14 days) → Friends.

## Achievements page controls
- One view: your games with achievements (tap one to see **still to get** and **unlocked**, both listed with counts). Filters: a centred row of **platform icons** (All / each linked platform, when you've linked 2+), then **Show** and **Sort** drop-downs centred right below. The Games page uses the same layout (Show adds Platinums with PlayStation picked, Mythics with Xbox; switching platform drops those back to All).
- The flat list of unlocks still opens from links into one game (`?game=`) and old `?view=recent` links; old `?view=completed` links open Show: 100%.

## Game tile size
- Every game row (Explore, Deals, Next up, "Can you get these?") uses the same tile: 150px wide, 2:3 tall; on phones about two and a half fit across so the next one peeks in.

## Explore: your styles
- "More <style>" rows: up to 3, for your top styles (themes and genres from what you play, most played first), not only the first.

## Logo
- The top bar shows the NerdCred hexagon badge (in your theme colour) beside the wordmark. Today the whole site is the games catalog, so every page shows the games badge: a D-pad with arrow tips. Future Books and Movies sections will switch to their own symbol (open book, play button); a tick version is spare.
- **App icon** (browser tab, bookmarks, phone home screen, sign-in page): "NC" in the header's neon font (Monoton), N white and C NerdCred teal (#2bd4ff), each with a soft glow, on near-black; no badge or trophy. Files: `app/icon.png` (tab, 512px, rounded), `app/apple-icon.png` (iPhone, 180px), `public/icon-192.png` and `public/icon-512.png` with `app/manifest.js` (Android). Drawn from the real font in a browser (the font file can't be turned into shapes here), so the icons are PNGs. Same for everyone.
- Tapping the logo goes to **My cred** when you're signed in, and to **Explore** when you're not.

## My cred layout
- Drop-downs on the dashboard (Your platforms, Show more / Show less) use the same larger arrow as game pages.
- **Your platforms** sits right under your cred card and starts collapsed: a row of platform logos, full colour when connected and a faint outline when not. Tap to open the usual details (sync now, connect). The arrow is always on the right (on phones it stays on the title line, logos wrap below). Open, it shows a small centred **Sync all now** button that syncs every linked platform at once and reloads when they've all finished; each platform keeps its own Sync now.
- **Franchise creds** are list rows like the achievements page: series art on the left (no circle or box), name and progress on the right; unearned ones are greyed.
- **Today**: wish-list sales, your latest unlocks and friends' unlocks use the same rows as the game list.
- Game list rows keep square art (96×96), cropped toward the top of tall covers where characters usually are.

## Explore speed
- Your "For you" rows stream in after the page appears, with grey placeholder rows while they load; every game picture shows a grey box until it arrives.
- Answers from IGDB are shared by topic (a series, a studio, a style) for 6 hours in `topic_cache` plus server memory, so the first fan of a series fetches it and everyone after gets it instantly. Calls go out in parallel, spaced 260ms apart to respect IGDB's ~4 per second limit.

## Guides
- **Game guide** on game pages (with achievements): a collapsed box; tap to see the top whole-game 100% guide video from YouTube, plus "More on YouTube" and "Search the web" links. The video is looked up once per game and shared by everyone for 30 days (one search from the daily YouTube budget).
- **Achievement guides** also work from the Achievements page now: open a game, then tap any achievement you still need (or its "▶ Guide") to see its guide video and links. The game's whole-game **Game guide** box is there too, under the list. You don't need to own a game to see guides on its page.

## Game page: PlayStation prices and DLC
- **Where to buy** also has an **Xbox Store** row for every game sold on Xbox (sale or regular price, consoles, and a **Game Pass** flag when it's included), matched by name like PlayStation; IGDB pages that list Xbox get the same row in place of the Xbox search link.
- **Where to buy** shows the PlayStation Store price next to Steam's for **every game sold on PlayStation**, on sale or not (on PlayStation game pages it's the headline price), with the discount when there is one. Sale prices come from the deals list; regular prices from the **PlayStation catalogue**: every PS5 and PS4 game in the US store (about 17,000 games, editions and bundles; no add-ons), read logged out each night in about 6 minutes and kept in our own database. Matched by name, so a game whose PlayStation name differs a lot from Steam's won't show.
- **DLC & add-ons** (only when some are on sale): a closed drop-down with an **On sale · up to -X%** banner and the count; opens to a scrolling list (picture, name, type, consoles, was/now price, **View →** to the PlayStation Store). Add-ons are matched to the game by its store title ID or by name ("Cyberpunk 2077: Phantom Liberty" → Cyberpunk 2077). Only discounted add-ons are known for now (we read the deals list, not every game's full catalog).

## Retro Corner (beta)
- In the menu as **Retro Corner · Beta**. The page opens with a short welcome-style intro ("Will it run on your handheld?", a three-point list with an icon for each point, one line of small print), shows your handhelds as chips with a "+ Add a device" drop-down to pick one or more grouped by brand (Retroid Pocket Nova / 6 / 5 / Mini; AYN Thor / Odin 3 / Odin 3 Portal / Odin 2 / Odin 2 Mini / Odin 2 Portal; Anbernic RG556 / RG406H / RG406V / RG Cube; AYANEO Pocket FIT / Pocket FIT Elite; Steam Deck), and for the chosen device shows **Works great on your <device>** (every game you have that works great, in the same sideways-scrolling row as the others, with a count) and three scrolling rows of up to 10 games you don't have yet, in this order: **Trending · works on your <device>** (Steam's chart right now), **Popular · works on your <device>** (most rated on IGDB, else Steam's chart) and **Best critic scores · works on your <device>** (Metacritic from Steam's store page, else IGDB's critic score). A row with no games is hidden.
- Game pages show an **On your devices** box (no longer marked Beta) (loads after the page). It's **open only when the game works on at least one of your devices** (Steam Deck Verified or Playable, or a Works great / Runs OK report) and its header then says **Works on <devices>** in green; otherwise it stays closed with "Not reported working on your devices yet" and opens on tap. Inside, a status per device you've added:
  - **Steam Deck:** Valve's official rating (Verified / Playable / Unsupported / not rated yet), saved 7 days.
  - **Android handhelds:** the best player report for that exact game from **EmuReady**, pooled across every handheld with the same graphics chip (Adreno 740: Retroid Pocket Nova / 6, AYN Thor, Odin 2 / Mini / Portal; Adreno 830: Odin 3 / Portal; Adreno 650: Retroid Pocket 5 / Mini), showing which handheld it came from (e.g. "Great · NetherSX2"), with a link to all reports; saved 1 day. Covers console emulation and PC games through apps like GameNative/GameHub.
- Recommendations: EmuReady reports rated Perfect or Great on any handheld with the same chip (up to 500 checked, shared by everyone on that chip). The nightly job refreshes the list for every chip a member has added, so the page opens instantly; visitors use a saved list up to 36 hours old; you still pick your own device, **only PC games you can buy** (Steam/GOG, played via GameNative/GameHub/DroidDeck); no console emulation (Switch, PS2…) and no Android games for now. Each opens our own game page (Steam or IGDB page with prices and where to buy); Steam Deck uses your 30 most-played Steam games (Verified first) and Steam's 40 most popular games that are Verified for the three rows.
- All answers are saved in the database (`compat_cache`); if a source is slow or down, the last saved answer is shown. EmuReady is called through its public read-only API at most once every 1.9 seconds (under its 100 requests / 3 minutes limit). A partner API key is a follow-up.

## Welcome (first visit)
- Signed-out visitors land on one screen first: **"All your games. One score."**, one button (**Link Steam or PlayStation**, which signs you in), "or just browse games", a sample cred card as the picture, and four tiles for what you unlock (your cred card, deals on your wish list, next achievements to chase, what runs on your handheld). The usual landing rows follow below (the old landing hero and the "Where do you rank?" sign-in box are hidden there, so the message isn't repeated; a "Where do you rank?" tile beside "Next achievements to chase" jumps to the leaderboard and a "Trending games" tile (next to "What runs on your handheld") jumps down to the Trending games row; a wide "Achievements from" strip shows the Steam, PlayStation, Xbox and GOG logos + more. The sample card uses real game art: a Minecraft avatar and The Last of Us / Elden Ring pins. Signed-out visitors don't see the two "Can you get these?" boxes).

## Hunters (Hunt Finder)
- **/hunt** ("Hunters" in the top bar and menu; also linked from Explore by a centred "Hunters: Find your next platinum" banner and the Achievements page). It opens with a welcome-style header ("Hunters: What to chase next" and tiles that jump to each part). Signed in, it then shows **Next up for you** (Almost there, Finish the series, Because you play …, each in its own card with a sideways-scrolling row of Explore-width tiles in portrait (box art), no extra tag) and **Franchise creds** (up to 20 series as a sideways row of portrait tiles; finished series get the platinum outline), then **Platinums to chase** in its own card: a plain list (one row per game, not a grid) of games ranked by how many players earned the top trophy, to find an easy platinum. PlayStation uses the platinum's earned rate; Steam and Xbox (no platinum) use the rarest achievement's rate, about how many players finished it (games with 5+ achievements, adult games hidden).
- Each row: rank, art, title, platform tags (PS5 / PS4 / PS3 / Vita / Steam), the % and, signed in, your progress ("You: 60%" or "You finished it"). Games you've finished get the platinum outline and that platform's trophy cup (no label) next to the console tag, in place of your %. The % on the right is labelled just "earned it" (it was "got the platinum" / "finished"). Tapping opens our game page.
- Drop-downs: **Platform** (All, PS5, PS4, PS3, Vita, Steam), **Difficulty** (Easy 1-3 (default), Hard 4-6, Brutal 7-10, Any; the same 100% difficulty hexagon as game pages, shown on each row), **Sort** (Most earned first (default), Most popular (Steam review count and NerdCred members who own it, on a log scale; PlayStation games by members), Rarest first, A–Z), and signed in **Show** (All games / Hide ones I finished). Up to 100 games. Changing a drop-down reloads only the list (and updates the address), not the page.
- **Not just members' games:** each night up to 40 popular Steam games nobody here owns are added (Steam's most-played chart first, then the most-reviewed games we know from the store and deals; adult games skipped), using Steam's public achievement percentages, so the list keeps growing on its own. PlayStation games still come from members' syncs (there's no public list of every PlayStation game). The PlayStation console comes from each sync (`games.console`); older games get it on their next nightly sync.

## Friends
- **/friends** (menu → You → Friends; "See more" from Friends just earned on My cred): your friends ranked by Nerd Cred (level, achievements, games at 100%; tap one to open their public profile), **Friends just earned** (last 30 days, up to 40), and your invite link with Share. Members only.
- **Platinum outline everywhere:** any game row at 100% (game list, Achievements, Hunters, profiles) has the platinum outline and bar, on every platform, now that each platform has its own top trophy (it used to be gold).
- **Tiles in sideways rows line up:** game names always take two lines (cut off with …) and descriptions one line, so prices and footers sit at the same height on every tile (Explore, Deals, Hunters, Retro Corner).
- Next up and Franchise creds tiles keep the portrait (2:3) size; a picture that isn't tall is shown whole and centred, never cropped.

## Look and sharing
- **Light mode:** the page is a pale lavender-grey (#eceaf5) so white cards stand off it, with a lavender-tinted shadow (a 90s beige was tried and dropped). The top bar has a faint pink → teal wash (no coloured line under it), and card section titles get a thin underline that fades out in the member's platform colour. On **Deals**, each section (Biggest discounts, Popular, Critics' picks, All deals) sits in its own white box, with the tiles in a faint lavender. Dark mode is unchanged.
- **Neon logo (header):** the top-left logo is a neon sign: "NERD" in white glass letters and "CRED" glowing in the member's platform colour (Monoton, self-hosted at build time), with a dark outline under the letters and a tight glow so the neon stays sharp and the hexagon badge as a neon tube with a white neon trophy centred inside (it replaced the D-pad, which read like a first-aid cross; white so it looks right in every platform colour). The glow takes the member's platform colour (the site accent: Steam blue, PlayStation blue, Xbox green, GOG purple; or the colour they picked), so it changes with their main platform. Light theme drops the glow. Only the header logo changed; other badges keep the flat look.
- **Share picture:** pasting a card link (`/card/<code>`) into Discord, X, iMessage and the like shows a 1200×630 picture made for that member: name in neon, level and title, rank, Nerd Cred, their top-trophy count (the platform with a top trophy where they've finished most games, in its colour), games at 100%, and their verified platforms, on the synthwave grid with scanlines. Private profiles and unknown links get a plain "All your games. One score." picture.

## About page (/about)
- Short and scannable: one-line intro, then cards with a highlighted heading (accent left edge) and two or three lines each: Link your platforms (Steam, PlayStation, Xbox, RetroAchievements; GOG soon), Earn cred (rarity, top trophies, hardcore-only RetroAchievements), Find your next hunt (incl. Deals from Steam / PlayStation / Xbox), Retro Corner, Show it off, Coming next. Then the top-trophy grid and two cards: Your data and Who's behind it (with the contact email).
- **Achievements page:** opening a game shows its achievements with a **Go to game page →** link at the top (and again at the bottom).
- **Signed out, top bar:** a small sun / moon button switches light and dark mode (the settings menu is for members), and **Sign in** sits on the far right.
- **Home page, Most popular deals:** the same mix as the Deals page's Popular row, so Steam, PlayStation and Xbox deals take turns (one tile per game with every store).
- **Welcome / signed-out wording** lists today's platforms: "Achievements from" Steam, PlayStation, Xbox and RetroAchievements (+ more); link prompts say Steam, PlayStation, Xbox or RetroAchievements; the footer credits Steam, PlayStation, Xbox, RetroAchievements and IGDB.
- **Community posting** is open to any member with a verified Steam, PlayStation, Xbox or RetroAchievements account.
- **Sign-in page** (Cognito managed login, Essentials plan we're already on, no extra cost): dark NerdCred colours, neon-blue buttons and links, the NC icon as logo and tab icon. Styled by `scripts/cognito_branding.py` (re-runnable); `templates/data.yaml` keeps `ManagedLoginVersion: 2`.
- **Platinums to chase, Platform drop-down:** after the platforms, a divider and your Retro Corner handhelds (only when you've added one). Picking one shows Steam games on the list that run great on it: EmuReady player reports for its chip, or Valve's Deck Verified / Playable for the Steam Deck.
- **Levels (MMO-style curve):** each level needs about 22% more cred than the one before. Level 2 ≈ 905 cred (~14 achievements), Apprentice Nerd (5) ≈ 5,000, Adept Nerd (10) ≈ 20,500, Loremaster Nerd (15) ≈ 62,500, Expert Nerd (20) ≈ 176,000, Arch Nerd (25) ≈ 482,000, Grand Nerd (30) ≈ 1.31M, Mythic Nerd (40) ≈ 9.6M. Scaled to real hunters (Dec 2026: the RetroAchievements #1 ≈ 4.8M cred, PlayStation's #1 ≈ 31M, the cross-platform #1 ≈ 116M ≈ level 52); levels keep going past 40.

## Search engines (SEO, Dec 31 2026)
- **robots.txt** (`app/robots.js`): crawl the public site; not `/api/`, `/me/`, `/admin`, `/link/`, `/ads/preview`. Points to the sitemap.
- **sitemap.xml** (`app/sitemap.js`, rebuilt daily): main pages, the 6 Easiest-platinums pages, every handheld page, every Steam / PlayStation / Xbox game with achievements, and every RetroAchievements game with a set (~12,700 game pages).
- **Game pages:** a real title ("ELDEN RING Achievements & Guide", "… Trophies & Guide" on PlayStation, "… RetroAchievements (Game Boy Advance)") and a description built from the page (how many achievements, rarest %, 100% difficulty, sale price); canonical address; share picture (game art); schema.org VideoGame (with price when on sale) and breadcrumb data.
- **Home, Deals, Hunters, Explore, Community:** keyword titles and descriptions plus canonical addresses (filters don't make duplicates). Retro Corner (sign-in only) is marked noindex.
- **Easiest platinums by platform** (`/hunt/ps5`, `/hunt/ps4`, `/hunt/ps3`, `/hunt/vita`, `/hunt/steam`, `/hunt/xbox`): public landing pages ("Easiest PS5 Platinums (2026)") with an intro, the full list easiest first (any difficulty), links to the other platforms, and ItemList data. Linked from Hunters and the footer.
- **Handheld pages** (`/handhelds` and `/handhelds/<device>`): public "What runs great on the Retroid Pocket Nova?" pages: an intro naming the chip and the systems it handles, Classic systems (Works great / Should run), Popular / Trending / Critics PC games that run on it, and classics with RetroAchievements; a sign-in prompt to see your own games. Linked from Retro Corner and the footer.
- **Footer** links Easiest platinums, Game deals and Handhelds on every page, so crawlers reach them.
- **Your part:** add nerdcred.app to Google Search Console (verify through Cloudflare DNS) and submit https://nerdcred.app/sitemap.xml.
- **Admin: You vs everyone else** (last 30 days): your page views (admin and test accounts, plus any browser ever signed in as one, so signed-out QA counts as yours), days you used it and views per active day, next to everyone else's page views, visitor-days and views per visit; a daily table; and a what-if line (100 members using it like you ≈ N views a day ≈ $X a month at ~$3 per 1,000 views).
- **Header logo:** NERD white and CRED in the member's colour, in the neon font with a soft glow and no outline (the dark outline made CRED look muddy).

## Free games (Dec 31 2026)
- **Free games page** (`/free-games`), linked only from the menus (profile menu and phone menu), not the dashboard. Cards for games you can claim free and keep right now on the Epic Games Store, Steam, GOG, Prime Gaming ("with Prime"), Humble, itch.io and other stores: art, store, usual price struck through, "Ends Sat Jan 3, 11:59 AM ET · 3 days left" (gold on the last day), and a **Claim on <store>** button to the giveaway page. Full games only (no DLC, loot or beta keys, no phone games). Soonest to end first; expired ones drop off.
- **Data:** GamerPower's free API (no key, no cost). Credit line "Free games data from GamerPower.com" is required and shown. Refreshed nightly and whenever the saved list is over 6 hours old (so Thursday's Epic game shows up the same day); kept in the database only. Job `free-games` refreshes by hand.
- Affiliate links for claim buttons can come later if stores offer them.
- **Desktop top bar:** nav links show as icons below 1500px wide (labels above), the Games / Books / Movies chips only from 1760px, and the search box, profile button and Sign in never get squeezed off screen.
- **Game page: About and screenshots** (every game page: Steam, PlayStation, Xbox, RetroAchievements, IGDB): an "About the game" summary (long ones show the first ~340 characters with Read more) and a horizontal, swipeable strip of up to 16 screenshots and artwork, each shown whole at its own shape (IGDB 720p, not its pre-cropped thumbnail size); tap one to open it full screen (arrows, swipe, Esc). From IGDB (matched by Steam id, the saved IGDB match, or exact name), saved 30 days per game in topic_cache; waits at most 3 s, else the page shows without them.
- **Desktop page width:** content is centred with room on both sides: dashboard and Explore up to 1280px (48px side padding), Deals 1240px, game pages 1180px (40px padding), profile pages 1100px. With an ad column the game / Deals layout is capped at 1480px.
