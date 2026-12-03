# Here Be Dragons: handover and progress log

The single document to read before continuing work, in any chat or account.
Last updated at **build 120** (30 Nov 2026). Keep this file current: add to the
build log and move items in "Now and next" as work lands.

## 0. Now and next (read this first)

**State at build 124** (builds 106–120 by the chat on `ccr-e09247f0-shm8l1`, see SOLVED and Latest below and section 9; 121–124 by the chat on `ccr-bfa84763-vakviw`: a taller map on phones only, upright and sideways; tablets untouched). Live at https://beermarkus-tech.github.io/Ports/. 151 tests pass
(`npm test`). Working branch of the last chat: `ccr-bfa84763-vakviw`, everything merged into
`main` (main deploys). The owner plays the 1650 game, mostly the Chinese house (house
"Harbour & Sons", settlement at Tamsui), on an Android tablet/phone, at 4× speed.

### SOLVED (build 109): why the owner's captains lost money
The owner sent an export of Harbour & Sons (1677). `tools/owner-save.sim.ts` (run each captain's
ship alone for a year from the save; also with other areas via `AREAS="Ship=reg1+reg2;..."`)
found two causes:
1. **Stray cargo (a bug, fixed):** three captains carried cargo for ports outside their area,
   years overdue (Ban Hin 170 t, Soon Lee 100 t for 16 years, Guan Seng 70 t), loaded before they
   got their current area. It blocked the hold and, because the hold wasn't empty, the "don't sail
   empty for nothing" rule never applied: Ban Hin shuttled empty Bandar Abbas ⇄ Madras (2,623 nm)
   for years. Fix: `handOnStrayCargo` in game.ts runs at every port call on orders: cargo for
   ports outside the orders is handed on to another carrier (half pay if still on time, nothing
   if late), logged. Owner's four captains together: −516k → **+664k a year** (Soon Lee 537k →
   1.29M, Guan Seng −93k → +259k, Ban Hin −1.06M → −70k). Verified in the browser on the save.
2. **Thin regions:** inside the East Indies only 8 of 42 port pairs have regular trade (China
   seas 27 of 56, Persia & India 9 of 30): spices/pepper/tin go OUT of the region. Captains alone
   in such a region sail half their legs empty (Kim Eng −698k). Lanes fix it (measured): Kim Eng
   China⇄Indies +1.50M, Indies⇄India +1.48M; Ban Hin India⇄Indies +0.91M, India⇄China +0.58M;
   Guan Seng China⇄Indies +0.81M. Advice given to the owner: put the Indies and India captains on
   lanes. Possible later work (not agreed): warn in the area picker when a region has little
   internal trade, or add intra-region demand (country trade) in sail-world.py.

### Latest (builds 107–108, the chat on branch `ccr-e09247f0-shm8l1`)
- The owner restored an earlier game (1 Jul 1676: cash Tls 6.66M, loan only 194k). June there:
  freight 226k vs upkeep 218k, wages 73k, victuals 55k, fees 12k → **−113k with almost no
  interest**. So the debt is NOT the cause: captain-run freight doesn't cover running costs;
  the owner's own-account trading carries the house. Per ship (90 days): Soon Lee (China seas)
  +205k, Guan Seng ≈ +16k, Kim Eng (Indies) −75k, Ban Hin (Persia & India) −212k.
- Captains never leave their area (o.stops = the area's charted ports; repairs where they
  are). What differs is region size: average leg China Seas & Japan 732 nm (4.7 days),
  Persia & India 1,149 nm (up to 2,623), East Indies 1,272 nm, East Africa & Arabia 1,666 nm,
  Guinea & Cape 3,037 nm (2 ports), Brazil 390 nm (2 ports). Long legs = weeks of upkeep and
  wages per cargo. Candidate fixes to discuss: smaller regions (split India/Indies), pay that
  covers long legs, or captains preferring short legs.
- Build 108: the money card shows **Own trade** always (1650) and a **Last 3 months** column;
  each ship's 90 days now include the profit of goods she sold (ship.earnings with `trade:
  true`, from build 108 on) shown as "voyages X, own trade Y". **Export** button per game in
  ☰ Your games: shares (Android share sheet) or downloads `here-be-dragons-<name>-<date>.json`
  = {app, exported, build, info (SlotInfo), game (the stored GameState)}. To analyse one:
  `setEra(f.info.era, f.info.house); const g = migrate(f.game)` then step it like the captain
  simulation (never advance a whole year in one call). The owner was asked to send an export.

### (Earlier) The owner's company was far in debt; see SOLVED above

The owner's game (screenshots, June 1685): cash **−Tls 18.3M**, fleet of four junks worth only
Tls 727k (three ocean junks 320 t, one large ocean junk 550 t), all run by captains. A typical
month (May 1685, from the new "Where the money goes" card): freight Tls 254k; upkeep 166k,
interest 125k, victuals 121k, repairs 103k, wages 82k, fees 13k, incidents 13k →
**result −Tls 349k**. Last 90 days per ship: Ban Hin −239k, Kim Eng −170k, Guan Seng −63k,
Soon Lee +285k. The owner says all captains have **compact areas** except Guan Seng (the large
junk, on a lane East/West Africa–Brazil), so "spread the captains, compact areas" was NOT the
answer. The owner is going to **restore an earlier version from the cloud history** and watch
whether the debt itself (interest) is what sinks it. The owner also remarked that with this debt
the house really ought to be bankrupt (bankruptcy was removed in build 93 at the owner's request).

**The puzzle:** the captain simulation (tools/captain-economy.sim.ts, see below) says one
captain-run ship in a compact Chinese area earns about **Tls 1.2–1.4M a year** after wages,
upkeep, repairs and victuals. The owner's ships bring in about Tls 60k of freight a month each,
roughly a third of what the simulation needs to break even. Things to check next, in order:
1. **Get the owner's actual save** and run the simulation on it instead of a fresh `newGame()`.
   Ideas: a "Copy/Export game" button (a file the owner can attach), or read it from the cloud
   gist (needs the owner's token, only with their explicit consent). This is the key step.
2. Differences between the simulation and a real game: the simulation runs one ship alone in a
   fresh world (prices at 1.0); the owner has four captains for years, possibly in neighbouring
   areas (China/Indies share ports), markets flooded for a long time (recovery is 2 %/day now,
   was 1 %), events (plague in Canton in the screenshot: 3 extra days, double fees), ship age and
   condition, the monsoon (headwinds: up to ~60 % slower), uncharted ports, captains' homes.
3. The ships' freight per month vs. the simulation's: log each leg (revenue, days, empty legs,
   idle days) for one of the owner's ships.
4. Then decide with the owner: tune freight/upkeep, and/or the **creditors' settlement** idea
   (offered, not built): when debt is many times the house's worth for a year, creditors write
   off part (say half) in return for something real (the best ship, the settlement's dues for some
   years, or higher wages while the house's name recovers). The owner may also want bankruptcy
   back in some form; ask.

### What was done in this chat (builds 75–105; details in section 9)
- Harbour life (75), look at your settlement from anywhere (76), live settlement tab (77),
  harbour weather at its own real-time pace with cross-fades (79) and going on while paused (81).
- **The lighter side panel** (80, the "A Lighter Sidebar" proposal): four tabs Orders /
  settlement / Fleet / Company; Orders in the owner's order (82): ship stats → Where to (with the
  slim voyage plan card, 83) → Cargo that fits (three-way sort: pay per day / total / destination)
  → In the hold → Best buys (whole-load estimate, profit in thousands, 88–90) → the rest →
  Under your command; the tapped section stays put on screen; world news as a ticker over the map.
- Map fills its box on wide screens (84); full screen (manifest + ⛶ button, 95); "Start again"
  never wipes a game (96); cloud history: restore a game from an earlier gist version (94).
- Settlement: granary / yard / warehouse with their own room (87), swap timber↔tools at the jetty
  when the yard is full, sawmill rests at 80 % (85), "Bring on the next run" (80), salt/cured
  fish/tobacco buyers near the sites that make them (87, tests/buyers.test.ts).
- **The passage** (97, 101): the ship's log (src/sim/passage.ts) in Orders at sea and in the
  arrival report; "⛵ Watch her sail" (src/ui/passage-scene.ts): ship under sail, heel, flags and
  sails and clouds and rain all with the real wind, sky, moon phase, coasts, landfall, storms.
- Ships look different by type (102): picture size by tonnage, junk masts 2/3/4/5, a third tier
  and gunports on the great Dutch ships.
- **Economy** (91–104): markets recover 2 %/day; captains say when their area is flooded (Fleet
  "!"); port sizes (great ports absorb deliveries); no bankruptcy (victuals and repairs on credit);
  captains wait at most a day for cargo that pays the upkeep; 1650 wages a third of modern;
  big ships' upkeep about halved; "load for later ports" off; experienced captains: more bookings,
  freight +5/10 %, speed +3/6 %, wear −15/30 %; overdraft at 8 % (was 18 %); repairs at one day's
  upkeep a point; **"Where the money goes"** card at the top of Company.

### The captain simulation (how the numbers above were measured)
`tools/captain-economy.sim.ts` (not part of `npm test`; it takes minutes). Copy it to
`tests/zz-econ.test.ts`, run `npx vitest run tests/zz-econ.test.ts --reporter=verbose`, read the
`S ` lines, delete the copy. It hires a captain of each skill on one ship, assigns an area or lane,
and steps the game like the UI does (never past the next ship event; reports taken), 3 seeds × 2
years, victuals aboard valued at their price. IMPORTANT: advancing a whole year in one
`advance(g, 365)` call skips the captains' turns and gives nonsense. Last results (build 104):
fluyt China ★ +1.22M / ★★ +1.31M / ★★★ +1.39M a year; great junk China–Indies lane +1.97M /
+1.64M / +1.92M; fluyt North Sea +0.25M / +0.36M / +0.39M. Dutch big ships on the North Sea and
on the North Sea–Indies lane still lose (too little freight to fill 800–1,100 t): open.

### Next, in the owner's order (after the debt question)
1. **Festivals** (step 4 of the immersion plan): Chinese New Year, Lantern, Mid-Autumn; Dutch
   kermis, St Nicholas.
2. **Settlement pace**: founding → port should take about four game years; not measured yet.
3. Trim Orders further (the owner found it cluttered; the voyage card is done) and the Fleet tab.
4. Then (agreed ideas): commissions, chart workshop, cabinet of curiosities, shipyard (late),
   family house over generations.

**Open offers (don't build without a yes):** the creditors' settlement (above); own-account
trade for ★★★ captains; a shorter home-screen name; named people and letters at
the settlement; a year's chronicle; an ageing chart with sea monsters.

**Owner's standing preferences (this chat):** no toasts in the way (they now sit at the top and
let taps through); no automatic views (the passage only by button); the clock pauses on decisions;
show money in thousands (ƒ318k); keep explanations behind folds; Orders order as above.

**Cloud saves:** in use by the owner (the token works); "Earlier versions…" restored a game once.

**Known facts worth remembering:** captain posts = 2 + net-worth milestones (1M, 5M, 25M, 100M);
captains carry freight only; a settlement's port opens at 400 people + customs house; harbour
weather is visual only (real-time spells, WEATHER_SECONDS_PER_DAY in main.ts).

## 1. What this is

**Here Be Dragons** (called Deadweight until build 72) is a shipping-company game in the spirit of *Ports of Call*, built
as an installable offline PWA (Vite + TypeScript, no framework).

- Repository: `beermarkus-tech/Ports` (GitHub). Live: https://beermarkus-tech.github.io/Ports/
- Two eras, each in its own saved game: **Modern** (from 2000, steel and diesel) and
  **Age of Sail** (from 1650: the Dutch house from Amsterdam or the Chinese house from Amoy;
  monsoons, spice, fog of war, own-account trade, a settlement of your own).
- The owner plays on an Android device (and sometimes desktop) and reviews every build by
  playing it.

## 2. Working rules (the owner's standing instructions)

- **Deploy to main every time.** Develop on the session branch and push both:
  `git push -q origin <session-branch> && git push -q origin HEAD:main`.
  GitHub Actions (`.github/workflows/deploy.yml`) runs `npm test` and `npm run build`
  and publishes to GitHub Pages. Check the run finished green.
- **Report the build number after every deploy.** Build number = `git rev-list --count HEAD`
  (shown in the app header). The deploy workflow fetches full history for it.
- **Proposals first when asked.** When the owner says "make a proposal" or "no
  programming", do not change the app: write the proposal (often as a claude.ai
  Artifact page with mock-ups) and wait for approval.
- **Push back when something seems wrong**; the owner explicitly welcomes it.
- "Don't change code now" / "make a proposal" = no app changes. When the owner says "leave it as
  it was", undo uncommitted work at once (git checkout) and don't argue.
- **Before pushing to main, fetch it**: another chat may have pushed (cloud saves came that
  way). If main has commits you lack, merge (`git merge origin/main`), resolve, test, then push.
  Never force-push main.
- The game must work **offline** (installed PWA): keep everything it needs inside the app (no CDN fonts or scripts), and keep workbox clientsClaim/skipWaiting on.
- Keep the in-app **reload button** and the **build number**. No "skip to next
  arrival" button. The clock **pauses whenever a ship needs a decision**, and
  restarts by itself after dry dock / waiting / laying up.
- No toasts for arrivals; no bell "ping" on arrivals; sailing ships make a
  sails sound instead of a horn.
- The trade in enslaved people stays out of the game entirely.
- Commit messages end with the attribution lines the harness provides
  (`Co-Authored-By: …` and `Claude-Session: …`). Never put model names in commits or code.
- The owner plays on an **Android** device (phone/tablet), installed as a PWA: test touch, small
  screens and Android browser behaviour (backgrounding, GPU quirks).
- The game is called **Here Be Dragons** (renamed from Deadweight in build 72). Keep the
  `deadweight.*` localStorage keys and the gist file name: renaming them would lose saves.
- Write in plain, direct English in the UI. Use UK spellings in game text
  (harbour, colour) as the game already does.

## 3. How to run, test and verify

```
npm install
npm run dev          # local dev server
npm test             # vitest, 136 tests, all must pass
npm run build        # tsc + vite build into dist/
npx vite preview --port 4173 --strictPort   # serve dist/ (base is './', open http://localhost:4173/)
ERA=sail [HOUSE=chinese] npx tsx scripts/balance.ts 10 100 greedy   # balance bots (also: casual)
```

- Browser checks use Playwright (Chromium is preinstalled in the cloud container:
  `require('playwright')`, `chromium.launch()`, contexts with `serviceWorkers: 'block'`).
  Typical script: open `http://localhost:4173/`, click `#games`, start a game with
  `[data-action="slot-new"][data-era="sail"|"modern"]`, then interact.
- Performance: measure with CDP `Emulation.setCPUThrottlingRate {rate: 4}` and either
  long tasks, a timeline trace (`Tracing.start`), or time per step to the next frame
  measured inside the page. Beware: if the ship never leaves port the clock is paused
  and nothing moves, which makes "fast" results meaningless.
- After an era change the app reloads the page (`reloadForEra()` in main.ts).

## 4. Architecture

```
src/sim/   pure, deterministic simulation (seeded mulberry32 RNG in the state; actions clone)
  era.ts        EraConfig: start, currency, calendar, words, rules, fog (charts), trade flag;
                merchant houses of 1650 (HouseConfig: yards, ship list, port names, ship and
                captain names) and CHINESE_HOUSE; eraConfig(era, house)
  world.ts      World per era and house (worldFor(era, house)/setEra(era, house)/getWorld);
                one 1650 data set, each house its own World (yards, port names); Dijkstra routes, one search fills
                routes to all ports; fog-aware (uncharted lanes cost 1.6x)
  game.ts       actions and the clock (advance), voyages, arrivals, books, captains/orders,
                calls on the way (callsOnTheWay, detour, onTheWay, setPlannedDest, ONWAY)
  contracts.ts  boards and pay; economy.ts prices, events; ships.ts values, market, loans
  charts.ts     fog of war (Age of Sail): charted nodes, discovery, charts for sale
  guide.ts      the guide: chapters of steps (conditions on the game), updateGuide marks and reports
  settlement.ts the settlement: sites, buildings, stages, the daily rules (settlementDay),
                syncSettlementPort (puts the opened port into the world)
  weather.ts    deterministic harbour weather from climate (latitude, region, month)
  trade.ts      own-account trade and slow news (prices by the latest letter)
  wind.ts       prevailing winds and monsoon; captains.ts; save.ts (slots, migrations)
src/data/  modern world JSON; src/data/sail/ the 1650 world (generated by
           scripts/sail-world.py and scripts/sail-lanes.ts)
src/ui/
  main.ts (in src/) the App: panels, tabs, actions, render loop
  cloud.ts (in src/) cloud saves: GitHub gist sync
  map-gl.ts      world map on WebGL (PixiJS), see section 6 (the only map since build 49)
  map-globe.ts   the optional globe (build 60): sphere shader, 3D lines, view maths
  map.ts         types shared by the map and main.ts (LonLat, PortMarker, ShipMarker, WeatherCell)
  port-scene.ts / port-scene-sail.ts  harbour views (modern / 1650)
  harbour-life.ts what moves in the 1650 harbour (dockers, builders, visiting ships, boats)
  goods-icons.ts drawn icons for all 55 goods (engraved 1650, line-style modern)
  art.ts ship art (incl. junks); music.ts the music engine (Web Audio, all synthesised: lute,
  recorder, viol, pipa, zheng, xiao, wooden fish, gong) and the Dutch sarabande;
  music-nanyang.ts the Chinese house's piece; sound.ts effects (picks the piece per house),
  ambience.ts harbour background sound (synthesised), driven by sound.ts setAmbience
  docking-game.ts, minimap.ts, charts.ts (books), format.ts, update.ts, style.css
tests/     vitest suites (sim, economy, ships, orders, captains, docking, slots, sail, fog,
           trade, jettison, onway, guide, house, settlement, weather, cloud)
```

Saves live in localStorage (`deadweight.slots`, `deadweight.save.<id>`,
`deadweight.active`). `save.ts` migrates old saves (v1→v4, new ports, captains,
fog charts, trade samples).

## 5. Feature status (what exists)

Modern and shared:
- The guide (build 58): the header shows "N. Chapter · done/total" (tap: steps, hints, progress,
  net worth); a toast and a log line per step; a dialog with a few lines of story at a chapter's
  end; a new game opens with it; existing games take what they've done quietly (g.guide.done).
  Chapters: 1 First voyages (first cargo, 5 voyages, careen/dry dock, own-account profit in 1650),
  2 A small fleet (2nd ship, a ship 3x the first one's hold, worth 1M, a never-seen port in 1650),
  3 A charter to settle / A real company (a captain running a ship, 3 ships, worth 5M);
  1650 only: 4 A place of our own (found, 15 settlers landed, food for 30 days, jetty,
  storehouse), 5 It feeds itself (outpost, first harvest, well, village). Chapters can have
  `when`. Steps are defined in CHAPTERS in guide.ts.
- The Journal tab (build 62, was "Log"): the guide's current chapter with an "Open the guide"
  button, achievements (every chapter's steps with the date each was done, from g.guide.when;
  steps done before build 62 show "done"; net-worth milestones with dates), the record (stats)
  and the log. The guide also still opens from the bar under the cash.
- The settlement, step B part 1 (build 61; 1650 only; src/sim/settlement.ts):
  - The charter (hasCharter): guide steps captain + threeShips + worth5M done. Settlement tab
    (label "Charter" until founded, then the name; badge "!" when hungry).
  - Three sites per house: Chinese Tamsui, Bintan, Songkhla; Dutch Mauritius, St Helena (in
    place of the Cape, which is too near the VOC's own Cape story), Berbice. Each has fields the
    land allows, crop, forest, fever, storm months, charter fee, blurb/plus/minus (SITES).
  - Sites are ports with a `site` field generated by sail-world.py: in world.ports and
    world.siteList but NOT portList; routes never pass through them (Dijkstra skips sites unless
    the start); charts leave them out until founded; map views exist but are hidden until the
    settlement is founded. Lanes: PORT_LINKS in sail-lanes.ts.
  - Settlers sign on at the home port (Tls/ƒ300 each, 1 t of hold room); only so many are willing
    (30 at the start, +0.5 a day, max 40 waiting: `willing`). They go ashore on arrival; supply
    goods (rice, grain, timber, tools) bought on own account go into the stores on arrival (or by
    "Land" buttons later). Timber and tools lie in a yard (300 t, its own room: yardGoods), food
    in the store (150 t + 500 per storehouse), so food never blocks a building (build 63). The
    Settlement tab has a Land button per good aboard, plus "Land all that fits". New good: iron and tools (made in Amsterdam, London,
    Amoy, Canton).
  - Stages camp → outpost (40 people, jetty, storehouse, food 60 days) → village (120 people,
    well, and it feeds itself: food from its own fields and boats ≥ what everyone eats; build 64).
    Buildings (BUILDINGS): jetty, storehouse, houses, fields (1.5 t a day each, after 75 days),
    fishing boats (`fishery`, 1 t a day each, eaten fresh and never stored; SiteInfo.fishing sets
    how many: Bintan 5, St Helena 4, Mauritius 3, Tamsui 2, Songkhla/Berbice 1), well, sawmill,
    stockade; one project at a time, built by half the people. Every site can feed 120 from its
    own land and sea (a test checks it); Songkhla and Berbice grow a surplus (step C's first export).
  - Daily (settlementDay): harvests, sawmill timber, eating 0.045 t a person, hunger shrinks to a
    caretaker crew of 5 (never dies), growth when fed and housed, fever and storms monthly, rent
    to the local ruler booked in the month's books.
  - Step C (build 65): stages go on to town (250 people, wharf, market hall, 2 workshops; the
    sawmill counts) and port (400 people, customs house). Fields and boats allowed ×2 at village,
    ×3 at town/port. Workshops per site (SiteInfo.works; BUILDINGS with `makes` and `jobs`):
    Tamsui deerskins + salt pans, Bintan pepper, Songkhla tin mine, Mauritius salt pans, St Helena
    fish curing, Berbice tobacco + indigo (no sugar on purpose: plantations of the time used
    enslaved labour). They need 20 hands each beyond the first 80 people (`staffed`) and fill the
    store daily. loadFromSettlement() puts its goods aboard at cost 0 (s.shipped counts them).
  - The open port: World.setOpenPort() moves the site into portList (produces = products(s),
    demands = SiteInfo.buys), into the nearest region, out of siteIds (routes pass through), and
    clears the route cache; world.epoch keys trade.ts's nearest-producer cache. syncSettlementPort()
    in settlement.ts makes the world match the game: called by newGame, migrate (load) and when the
    stage becomes port. Map views and the voyage list de-duplicate the site. Own ships pay no port
    fee there. Harbour dues 1.5 a person a day (s.dues), booked against the rent in 'settlement'.
  - Guide chapters 6 Something to sell (workshop, ship 20 t, wharf, town) and 7 A port of our own
    (customs house, port opens, 100,000 in dues).
  - Harbour view: settlementTown() in port-scene-sail.ts (workshops with smoke, market hall,
    customs house; fishing boats moored in front) (tents → houses Chinese/Dutch style,
    fields, storehouse, well, sawmill, stockade); anchored until there is a jetty.
- Contracts with deadlines, fuel, repairs, ship market (12 classes), loans, ageing,
  dynamic economy (prices, oil, events, canal closures, strikes).
- Real-time world clock, fleet, auto-pause on decisions; arrival reports.
- Captains (hire, area = one region or a lane between two, skill 1–3, wages);
  premium jobs for ships you command; company books and charts per ship.
- Docking mini game (modern only); port view (modern and 1650).
- Save slots with a start screen; two eras.
- Jettison cargo (30% claim on charters; own goods lost at cost).
- Calls on the way: tags on cargo ("your destination", "on your way · +N nm",
  faded with distance when off course), up to 3 suggested stops in the voyage plan,
  "Go via" remembers the final destination. Rule: at most 15% longer **and** ≤ 500 nm.
- Map zoom (pinch, wheel, drag, double-tap, + / − / World), up to 8x, detailed
  coastline from 3x (world-atlas land-50m, lazy-loaded).
- Drawn goods icons everywhere goods are listed; cargo class shown as a coloured mark.
- Cloud saves through a secret GitHub gist (`src/cloud.ts`, tests `tests/cloud.test.ts`):
  a gist-scoped token per device (localStorage `deadweight.cloud`), entered under Your games.
  One gist, found by its description, file `deadweight-saves.json` = {games: [{info (SlotInfo
  with `uid`), data (gzip + base64 JSON), savedBy, savedAt}], deleted: tombstones}. Per game
  `decide()` compares local and cloud "last changed" times with the time both last agreed
  (`synced[uid]`): pull / push / conflict. Runs at launch, on return after > 1 min hidden,
  every 90 s when something changed, on hide, and with Sync now. The open game is never
  replaced without asking (the "Device or cloud?" dialog, newer copy preselected). Slots have a
  permanent `uid`; `saveGame` only moves `lastPlayed` when the stored game really changed. A new
  device's untouched starter game is dropped on connect. The `reloading` flag in main.ts stops
  saves while the page reloads into another era or house.

Age of Sail (1650): two merchant houses, picked when a game starts (each its own save).
- **Dutch house** (all 1650 games from before build 50 are Dutch): Amsterdam, jacht, guilders.
- **Chinese house** (build 50): a Hokkien house of Amoy (Koxinga's stronghold in 1650). Starts
  with the Kim Ho, a small Fujian junk, and Tls 150,000 (silver taels, written "Tls"). Knows the
  China seas, Japan and the Nanyang (to the Strait of Malacca); India, Africa, Europe and the
  Americas are uncharted. Charts for sale: a Gujarati rutter of the western seas (Malacca), a
  Company chart of the Cape route (Batavia), plus the three Spanish/Portuguese ones. Four junks
  (Fujian junk 100 t, ocean junk 320 t, large ocean junk 550 t, great junk 900 t), built at
  Amoy and Ayutthaya; only junks on its markets. Junks point higher into the wind (half the
  loss beating to windward) and spring leaks 40% less often (watertight compartments).
  Dejima is called Nagasaki. Hokkien ship and captain names. Its own music (build 51): an
  original piece in the pentatonic zhi mode on D (D E G A B), southern (Fujian) ensemble style:
  intro (gong, zheng sweep), the 16-bar tune on pipa with tremolo over the zheng's fifths, then
  on xiao (slides, grace notes) with the pipa in heterophony an octave below and the wooden fish;
  34 bars, ~2 min, looping; levels matched to the sarabande (RMS ~0.016 rendered offline). Own fog names ("The Western
  Ocean", "The Sea of the Franks"…). Freight pays factor 1.2 instead of 2 (short legs in rich
  seas): the bot ends 10 legs a little below the Dutch, earning a little more per day.
- Every 1650 good has buyers (build 52; the generator asserts it): tin, ivory and gold had none
  anywhere. Added (EXTRA_DEMANDS in scripts/sail-world.py): tin at Canton, Amoy, Surat; ivory at
  Canton, Amoy, Surat, Goa, Lisbon, Amsterdam; gold at Surat, Goa, Madras, Amsterdam; saltpetre
  and nutmeg at Amoy (and nutmeg at Canton); cinnamon at Batavia. Old saves' price news is
  back-filled for goods a port newly deals in (ensureTrade).
- 1650 sea lanes (build 55, scripts/sail-lanes.ts): the China seas by hand (Pearl River mouth,
  off Shantou and Amoy, the Pescadores, the Luzon Strait, west Luzon, Manila Bay, east of Hainan,
  off Hoi An, Cape Varella, the Goto islands for Nagasaki); offshore coast points for India
  (Konkan, Goa, Calicut, Madras, east Ceylon), Malacca–Singapore, the Mozambique Channel (Algoa,
  Natal, channel S/N, Cape Delgado, Comoros), Brazil (Sergipe, Alagoas), New Spain (Manzanillo),
  south of Sicily (Malta). Ports join the network in up to four directions plus neighbouring
  ports within 420 nm, or by hand (PORT_LINKS). Checks: `npx tsx scripts/route-check.ts`
  (routes that double back: 153 of 946 before, 3 after) and `npx tsx scripts/lane-land-check.ts`
  (lanes over land on the detailed coast; slow, ~5 min). Known leftovers, inherited from the
  modern lanes: Chile and California coasts, the Red Sea, short clips round Singapore, the Sunda
  Strait, SW Ceylon, Tsushima. Old saves chart new waypoints in known waters (chartNewWaypoints).
- New ports for both houses: Patani and Macassar (port id `macassar`: a sea-lane waypoint is
  already called `makassar`). Old Dutch saves gain them, charted.

The Dutch details:
- 42 ports, 26 goods, 6 ships (jacht, fluyt, large fluyt, pinas, East Indiaman,
  retourschip), no canals, wind and monsoon set speed, victuals in casks, careening,
  plague quarantines, guilders.
- Fog of war: Dutch knowledge of 1650; voyages of discovery; discovery boom;
  charts for sale (Goa, Manila, Portobelo); captains never sail uncharted.
- Own-account trade with slow news; dated prices. Since build 66: buying 300 t raises the price
  ~15% on average and selling a full hold of a costly good lowers it ~20–25% (TRADE_TUNING
  buyImpactLots 20, saleSoftening 5; saleFactor() integrates the fall down to the floor); the
  trade card and voyage plan show "≈ X/t for N t" for the whole lot; price news is sampled daily
  for 30 days, weekly before (hist).
- Parchment theme (light/dark), sail ship art, harbour view with region-specific
  towns and careening, background music with a ♪ toggle.

## 6. The WebGL map (build 48; the old map removed in build 49)

**Why:** the current map (section 7) can't zoom like Google Maps. During a gesture
it stretches the SVG layer and redraws the canvas coarsely; on release it redraws
crisply, then re-places names, re-renders fog and swaps in detail. The owner sees
those stages ("blotchy"). Decision: rebuild the map with **PixiJS (WebGL)**, keeping
the Equal Earth projection and both eras' looks. MapLibre was rejected (Mercator,
real-map look, hard to keep fog/night/art). Canvas raster tiles were rejected
(about the same effort, less headroom).

**Principles (the Google Maps way):**
- One renderer draws the complete frame every frame at the exact (fractional) zoom.
  No "stretch now, fix later", no commit phase.
- Geometry (land coarse + detailed, coast lines, graticule, lanes, sphere) is built
  once into GPU meshes in map units (projected with d3-geo `geoEqualEarth`, same
  `fitExtent` as today: W=1000, H=470); zoom/pan only changes the container transform.
- Coarse and detailed coastlines cross-fade by zoom (both resident), no swap.
- Ports, names, ship icons keep screen size (counter-scale per frame; cheap).
- Names: collision placement each frame (42 ports is cheap) with priorities (here,
  destination, cargo ports) and **fade in/out over ~150 ms**, never jump.
- Fog: one high-resolution texture (or blurred mesh) in map units, scaled on the GPU.
- Night shading, weather, routes (animated dashes), wakes, pulses, flashes: drawn
  in the same scene.
- Smooth input: pinch, wheel, drag with inertia; double-tap and buttons animate.
- Accessibility: invisible DOM buttons over ports (focus, Enter, aria-label), since
  the map becomes one canvas. Tapping a port picks the destination; tapping a ship
  selects it; hover highlights routes (desktop).

**Plan (two builds, the current map stays until the new one is at least as good):**
1. New `MapView` on PixiJS behind the same public API (see below): sea with waves,
   graticule, shallows, land (coarse + detailed), lanes (charted only; canals and
   closed canals), ports with names and prices/notes, zoom/pan/gestures, hit testing.
2. Ships (icons, wakes, fan-out in port), routes (primary/glow/secondary), fog with
   its texts, night, weather, pulses and flashes; remove the old SVG/canvas map.
   Re-run the perf checks (zoom steps per frame on a 4x-throttled CPU) and phone layout.

**What build 48 did (`src/ui/map-gl.ts`, class `GlMapView`, same public API):**
- PixiJS 8.22 (pinned). `Application` with `autoStart: false`; our own rAF loop draws only when
  something changed (view, labels fading, state) or, at most ~30 fps, while something animates
  (marching route, ready-ship halo, storms, effects).
- Own shaders on PixiJS `Mesh`es (GLSL without `#version`; Pixi adds the WebGL1/2 defines):
  - line shader: polylines with mitred normals are widened in the vertex shader by
    `uWidth` **screen pixels** (`uPxPerUnit` from a shared `view` uniform group), anti-aliased,
    dashes in screen pixels (`uDash`, `uDashShift` for the marching route). Used for coasts,
    graticule, lanes, canals, rim, routes, wakes.
  - fill shader (earcut triangulation, d3 winding: outer rings turn like the sphere outline):
    land with its top-to-bottom gradient, night (three stacked circles).
  - sea shader: radial gradient, wave marks from a repeating texture at constant screen size,
    and **shallows from a distance field** (distance to land, 2048×964 texture, computed once
    with a Felzenszwalb EDT). Halo width grows with √zoom so it stays smooth up close.
- Land 110m at start; land 50m loads in idle time and cross-fades in between 2x and 2.8x
  (both resident); the distance field is then rebuilt from the detailed coast. Max zoom 12x.
- Fog: the old SVG recipe (blur mask + turbulence) rasterised **once per chart change** into a
  2048-wide texture for the whole world; the GPU scales it.
- Overlay in screen pixels: port dots (Graphics, redrawn only when their look changes), names
  and notes (Pixi Text), ships (from the icon's SVG path), pulses, flash texts, fog names.
  Sizes: names `ui = clamp(s0, 0.8, 1.15)`, dots/ships `dot = clamp(s0, 0.62, 1.15)` where s0 is
  CSS px per map unit. (The old map scaled everything by s0, so names were ~4 px on a phone.)
- Crowded ports (Batavia/Bantam, Canton/Macau…): dots closer than MIN_GAP (12 units) are pushed
  apart at the world view; the push fades out as the zoom separates them (`nudgeShare`). Ships,
  routes, lanes, wakes and effects bend to the pushed dot within NUDGE_REACH (14 units) (line
  shader attribute `aNudge`, `disp()` for points), so a ship arrives exactly on its dot (build 53).
- Names: greedy placement in screen space whenever the view changes: here, destination, stops,
  cargo ports, strike/boom first, then the rest; each takes its current spot, the data's
  spot, then the other spots, the first that's clear of placed names, other dots, the map edge
  the buttons over the map (zoom, Port view) and ships in port, and nearer its own dot than any
  other (build 53). Ports that must show their name (here, destination, stops, cargo) and find no
  spot that reads as theirs (dense clusters at the world view: Amsterdam among London, Bergen,
  Danzig; Amoy on a phone) take one of the same eight spots further out with a leader line to the
  dot, outlined like the names and starting outside a ship in port (build 54). Note line dropped before the name is. No room:
  hidden (important ports always show). Names fade out/in over 150 ms, also when moving spot.
- Input: wheel, pinch, drag with inertia, double-tap / double-click, + − World (eased).
  Taps are hit-tested in JS (ships first, then dots, then names). Hover highlights (desktop).
  Invisible `.map-port-btn` buttons over the dots for keyboard and screen readers.
- GPU portability (build 59, after lines ran to the map's corner on the owner's Android phone):
  never set `mesh.geometry` to a geometry of another size; `swapMesh` builds a new Mesh in the
  old one's place (LineLayer/FillLayer `geometry` setters do this). Vertex attributes are packed
  as vec2/vec4 (aSideDist, aNudge), no float or vec3 attributes. SwiftShader in this container
  does not show such driver bugs: when the owner reports a phone-only glitch, ask for a screenshot.
- The globe (build 60, `map-globe.ts`; Globe/Map button in the zoom tools, choice remembered in
  localStorage `deadweight.mapMode`): orthographic. One shader over a square round the disc finds
  the Earth point under each pixel (inverse rotation), converts it with d3's Equal Earth formula
  (uProj = projection scale and translate) into flat-map units and samples the flat map's
  textures: land mask (canvas fill, 4096 wide, from the coarse then the detailed land), shallows
  distance field, wave tile, fog. Night is computed from the sun vector (three soft bands); limb
  darkening, rim and an atmosphere glow. Lines (coasts from topojson lon/lat rings, cut at the date
  line; graticule; lanes; routes as great-circle arcs; wakes) are 3D polylines (aPos/aPrev/aNext
  vec4, aSideDist vec2), widened on screen in the vertex shader and faded at the rim; same styles
  as the flat map. Overlay positions go through `lonlatScreen`/`portScreen` (flat map: projection +
  push apart; globe: globePoint; z for the far side); names need facing > 0.2, fog names > 0.45;
  ship heading on the globe from the wake. Gestures: drag rotates (with spin after a flick),
  pinch/wheel zoom about the centre, double tap turns that point to the middle and zooms in;
  + − World act on the globe. Clouds move to a screen-space container while the globe shows. No
  dot pushing on the globe. Perf (4x throttled, Playwright): ~2.8 ms JS + 2.9 ms submit a frame,
  as the flat map.
- `window.__map` is the live view, for Playwright checks. Two checks worth re-running after map
  changes (build 54): every port's ship-in-port position equals its dot at 1x/2x/4x/8x in all
  three worlds; and every visible name (without a leader line) is nearer its own dot than any
  other, desktop and phone, at several zooms.
- Measured (4x-throttled CPU, Playwright): ~2.3 ms JS + ~3.1 ms render submission per zoom
  frame. The container renders WebGL in software (SwiftShader), so whole-frame timings there
  are not representative; check on a real phone.

**Status:** the owner played it and approved it ("brilliant"). The old SVG/canvas map and its CSS
were removed in build 49; there is no fallback (the game is for the owner's own device). Without
WebGL the map shows a short note instead.

**Possible later polish:** WebGL context loss handling (now only `preventDefault`), crisper fog
up close.

**Public API main.ts uses today** (keep it so main.ts needs few changes):
`new MapView(container, world, onPortClick, onPortHover, onShipClick)`,
`updatePorts(markers)`, `setCharted(set|null)`, `setClosedCanals(ids)`,
`showRoutes(primary, secondary)`, `positionAlong(path, t)`, `portPosition(id)`,
`updateShips(markers)`, `updateWeather(cells)`, `setSun(lonlat)`, `setWaves(n)`,
`pulseAt(lonlat, kind)`, `flashAt(lonlat, text, kind)`, `resetZoom()`.
Types: `PortMarker` {id, name, fuelPrice, role: here|dest|cargo|via|normal, strike, boom},
`ShipMarker` {id, name, at, angle, offset, state, selected, family, icon, wake},
`WeatherCell`. Port label spots and dot spreading (ports < 12 units apart) are in map.ts.
The minimap in the port view (`minimap.ts`) is separate and can stay SVG.

Bundle note: PixiJS v8 adds roughly 400–500 KB minified; the PWA precaches it.
Check `vite-plugin-pwa` precache size limits after adding it.

## 7. The old map (builds 45–48, removed in build 49): lessons kept for reference

(The code is gone; it's in git history before build 49.)
- It was: a `<canvas class="map map-base">` painting sea (radial gradient), wave marks,
  graticule (dotted in 1650), shallows (blurred stroke), land (gradient + coast) and
  lanes via `Path2D` from d3 path strings, aligned with the SVG through
  `svg.getScreenCTM()`. Above it an `<svg class="map map-top">` holds fog (bitmap
  image + texts), night, weather, routes, wakes, ports, ships, effects.
- Zoom state `k, tx, ty` (unzoomed screen units); the SVG's `viewBox` shows the view.
  During a gesture: SVG gets a CSS transform, canvas redraws quickly (coarse coast, no
  shallows), at most once per frame; 160 ms after the last step `commitZoom()` sets the
  viewBox, port/ship counter-scales, crisp canvas; then `afterZoom()` re-places labels,
  re-renders the fog (PNG via `toBlob`) and loads the detailed coast at k ≥ 3.
- Performance lessons learned (keep in mind for the rewrite):
  - Live SVG filters (blur, turbulence) over the whole map are re-rendered every tick:
    rasterise once.
  - A CSS class collision (`.wave`) animated the sea pattern invisibly every frame.
  - Scaling a big SVG group makes the browser process the whole enlarged map;
    a viewBox change culls, but SVG still re-examines huge paths on each tick.
  - Marching-ant dashes on long paths are expensive when zoomed.

## 8. Other ideas and backlog (agreed, not built)

- Age of Sail: crew (hiring hands, scurvy, desertion), more houses (agreed with the owner: the
  English would feel like the Dutch; Spanish and Portuguese only differ if they start outside
  Europe, e.g. Spanish at Manila/Acapulco (a Pacific game), Portuguese at Macau/Goa; decide after
  the owner has played the Chinese house), smuggling into closed ports (later), sailing under
  another flag (later), Chinese-house events with time (Koxinga takes Zeelandia 1662, the Qing
  sea ban 1661–1683), time moving on (Cape colony 1652,
  Canton 1757, Cook 1770, clippers and steam), wars and privateers, a warping mini game.
- Decision events (storms: go round or push through; distress calls; pirates; strikes).
- **Immersion (owner's choices, Nov 2026):** proposal "Harbour life and the passage"
  (https://claude.ai/artifact/UNKCq9i6J38QcA8mqUosgb). Weather realistic (true to season),
  background sound on by default, the view at sea only by button, harbour first. Builds:
  1 weather + sound (done, build 71); 2 life in the harbour (dockers when loading, builders at the
  settlement, other ships, rowing boats; done, build 75); 3 the passage ("Watch her sail" view + daily ship's log);
  4 festivals (Chinese New Year, Lantern, Mid-Autumn; Dutch kermis, St Nicholas).
  Weather: weatherAt(port, day, month) is deterministic (3-day spells, storms by 2-day blocks);
  your settlement's storms come from its news (main.ts weatherHere). Sound: Ambience in
  ambience.ts (surf, wind, rain, gulls, creaks, temple/church bell via townBell, crickets on warm
  nights, hammering while building), under SoundBoard (setAmbience, ambientOn in localStorage
  deadweight.ambient). Thunder follows the scene's lightning.
  Harbour life (build 75): drawSailScene returns a LifeLayout (positions, the zoom transform,
  free edge berths, scaffold spot); PortScene keeps the still picture (`base`) and one loop draws
  base + HarbourLife + rain/snow. The loop runs only while something moves (50 ms with rain,
  70 ms for dockers/ships/boats, 160 ms for builders alone, none at night) and otherwise sleeps
  until the next visitor or boat is due; the visiting ship is drawn once into a sprite. Off with
  prefers-reduced-motion. Dockers start in HarbourLife.observe when the hold's tons change
  (same port: load/sell; arriving lighter: unloading). Purely visual (Math.random, not the sim).
- **The second loop (decided Nov 2026; steps A, B and C built in builds 58–65):**
  ideas page "After the Big Fleet" (https://claude.ai/artifact/5FTKiw5m84rwXHRWTmcncJ) and the
  proposal "A Settlement of Your Own" (https://claude.ai/artifact/HGquN7ATN8ctKYPCS2bRLo).
  Owner's verdicts: ONE settlement at a few chosen sites (not anywhere), fed by the own fleet until
  it becomes a port selling its own goods to the world; then commissions (once it makes something
  the world wants); chart workshop yes; wonders and the cabinet of curiosities kept in mind;
  family house over generations later, with the timeline; no politics; underwriting unsure;
  trading posts that only raise income: no; shipyard: late game. Plus a GUIDE: chapters of next
  steps so the game has a purpose beyond money ("money becomes the utility, not the goal").
  Proposal: guide (step A), founding and surviving camp→village with supply runs (step B),
  workshops and becoming a port (step C); three sites per house (Chinese: Tamsui, Bintan,
  Songkhla; Dutch: the Cape, Mauritius, Wild Coast of Guiana), leased from local rulers (no
  conquest). Owner's answers: three sites per house; the charter at three ships and a captain;
  hunger shrinks a settlement, never kills it; only nature for now (pirates later); growth about
  FOUR game years from founding to port; step A (the guide) first (done in build 58). Step B part 1 in build 61 (see section 5).
  Step C in build 65. NEXT: watch the pace (founding → port should take about four game years;
  tune willing settlers, growth, people needed); then commissions (now the settlement makes
  goods), chart workshop, cabinet of curiosities; supply runs only if still wanted; maybe
  own-account trade for ★★★ captains (offered to the owner).
- Harbour life in the modern port view (cranes, bunker barge, horn, tugs).
- Rivals (at the very end).
- Possibly: rescale victual cask prices (currently ƒ150–270 a cask; costs balance).
- A second Dutch 1650 music piece (courante or a Dutch song tune) to alternate with the sarabande.

## 9. Build log

| Build | What |
|---|---|
| 1–20 | Prototype to full modern game: contracts, fuel, voyages, world map, PWA, ship ladder, economy, world clock and fleet, graphics and sound, more ports, routes, port view, books |
| 21–29 | Routes that pay, captains instead of free automation, premium jobs, docking mini game, fixed ship tiles |
| 30 | Save slots and start screen |
| 31 | Age of Sail: the 1650 Dutch world (era engine, wind, victuals, parchment, sail art) |
| 32 | Fog of war (Acapulco, Callao added; charts for sale) |
| 33–34 | Own-account trade and slow news |
| 35 | Faster 1650 chart (fog rasterised, routes 100x faster), auto-placed port names |
| 36 | 1650 background music (sarabande) |
| 37 | Jettison cargo |
| 38 | Discovery messages name the goods |
| 39 | No arrival ping; sails sound instead of horn in 1650 |
| 40 | Drawn goods icons |
| 41 | 1650 harbour view |
| 42 | Captain's area editor shows what the lane carries |
| 43–44 | Calls on the way (15%, ≤ 500 nm), Go via, remembered destination |
| 45 | Map zoom; canvas background; wave-class bug fixed (map ~2x faster) |
| 46 | Smoother zoom (stretch during gesture, crisp after); still "blotchy", hence section 6 |
| 47 | Handover document and CLAUDE.md |
| 48 | The WebGL map (PixiJS): one renderer, exact zoom every frame, screen-width lines, distance-field shallows, fading names, inertia; zoom to 12x; old map as fallback |
| 49 | Old SVG map removed (map.ts keeps the shared types); stops on the way get their amber ring on the new map |
| 50 | The Chinese house: pick a house for a 1650 game; Amoy, junks (art for side view, harbour and map), taels, Chinese charts and fog names, Patani and Macassar added; market cards in 1650 no longer show $ |
| 51 | Music for the Chinese house: an original pentatonic piece for pipa, zheng, xiao, wooden fish and gong (the Dutch house keeps the sarabande) |
| 52 | Every 1650 good sells somewhere (tin, ivory, gold had no buyer); more Asian buyers for the Chinese house (ivory, tin, saltpetre, nutmeg, cinnamon) |
| 53 | Ships, routes and lanes meet the pushed-apart dots of crowded ports (Batavia/Bantam) at every zoom; names stay nearest their own dot |
| 54 | Names of crowded ports: never placed nearer another port's dot (Amoy, Canton, Amsterdam); where no spot works, a leader line joins name and dot. Ship and dot positions checked for every port, all worlds and zooms |
| 55 | Better 1650 sea routes: the China seas by hand (Amoy–Zeelandia 487→146 nm, Nagasaki via Goto), coast-following lanes in India, East Africa, Brazil, Mexico; routes that double back 153→3 of 946 |
| 56–57 | Handover: ideas for a second loop, the settlement and guide proposal |
| 58 | The guide: chapters of next steps in the header and a dialog (step A of the settlement plan) |
| 59 | Fix: on some phones lines from uncharted ports ran to the map's top-left corner (stale GPU buffers after swapping line data); lines are now rebuilt whole, and vertex data packed in pairs and fours |
| 60 | The globe: an optional 3D view (Globe/Map button), turned by finger, zoomed like the map; night as a real shadow, routes as arcs, fog, clouds, all on the sphere |
| 61 | The settlement, step B part 1: the charter, three sites per house, settlers (scarce), stores, buildings, camp → outpost → village, hunger, fever, storms, rent, guide chapters 4–5, the settlement's harbour view; new good iron and tools |
| 62 | The Journal tab (was Log): the guide, achievements with dates, your record, the log |
| 63 | Settlement: a yard for timber and tools with its own room; land what you choose, good by good |
| 64 | Settlement feeds itself: fields give 1.5 t a day, fishing boats (more where the land is poor), a village is one that feeds itself; boats in the harbour view |
| 65 | Step C: workshops, town and port stages, the settlement opens as a real port (board, market, dues), own goods loaded for nothing, guide chapters 6–7 |
| 66 | Own-account trade: gentler market impact (buyImpactLots 20, sales 5× softer than freight, a correct average down to the floor via saleFactor), outlooks show the average for the whole lot, daily price news for the last month |
| 67 | Sound and music pause when the app goes to the background or the screen turns off (AudioContext suspended on visibilitychange/pagehide), and resume on return |
| 68–69 | Cloud saves through a GitHub gist, with a device-or-cloud check at launch (merged with builds 48–67 from the other session) |
| 71 | Harbour life step 1: realistic weather in 1650 harbours (climate by place and month: monsoons, typhoons, cyclones, hurricanes, European winters; src/sim/weather.ts), rain/snow/lightning animated over a kept picture, and background sound for each harbour (src/ui/ambience.ts) with a Sound button in the port view |
| 72 | Renamed Here Be Dragons (was Deadweight): title, header, PWA name, README; storage keys stay `deadweight.*` and the gist file `deadweight-saves.json` (the old gist description is still found) so no save is lost |
| 73 | Readable buttons on the start screen: Rename/Delete on the parchment game cards in dark mode, and light text on the brown main buttons in the light 1650 theme |
| 74 | Handover brought up to date: section 0 (now and next), build table repaired, artifacts listed |
| 75 | Harbour life step 2 (1650): dockers carry sacks and casks over a gangway when you load, sell or unload; scaffolding and builders at the settlement's project; visiting merchants (junks in East Asia) warp in to a free berth and leave, also at your open settlement port; a ferry boat at an anchorage; rowing boats crossing. Hold shows own goods too. src/ui/harbour-life.ts |
| 76 | Look at your settlement from anywhere: "Look at …" button in the settlement tab opens its harbour picture, with or without a ship of yours there |
| 77 | The settlement tab refreshes as the days pass (people, stores, building progress; it was only redrawn on leaving and coming back); "1 day left" |
| 79 | Harbour weather keeps its own pace: spells follow a real-time clock (WEATHER_SECONDS_PER_DAY = 4 in main.ts, so about 12 s a spell) whatever the game speed, and go on while the clock waits; the season still follows the game date. Changes of weather or light cross-fade over 4 s (PortScene fadeFrom), rain and snow fade in and out |
| 80 | The lighter side panel: four tabs (Orders, settlement, Fleet, Company) instead of seven; ranked short lists, folds, three-way cargo sort (pay per day / total / destination), "Bring on the next run" for the settlement |
| 81 | The harbour goes on while the clock is stopped: the light (and the map's sun, clouds, waves) moves at the 1× pace and the weather by its own clock; harbour life already ran in real time |
| 82 | Orders reordered (owner's order): ship stats → Where to (with the voyage plan) → Cargo that fits → In the hold → Best buys → the rest → Under your command last; no "needs orders" card; the section you tap in stays put on screen across the redraw (`anchor`, data-anchor sections); hold/victuals/condition removed from the strip under the map (bigger map); world news as a one-line ticker above the map (#news-ticker, cycles every 7 s, tap for all) |
| 83 | The voyage plan card slimmed (owner): title, the four boxes (nm, days, victuals, ready), "Worth a call on the way" folded, the cast-off button (with the estimate only when the leg loses money), then the other ports for what's aboard; the ledger, victuals line and goods outlook are gone; only a late delivery, a strike there or a closed canal still shows, as one red line |
| 84 | On a wide screen the map fills its whole box, as the harbour view does: map-gl.ts scale fits the whole world (s0 = min(w/W, h/H)), the box in map units is vw × vh, clampView centres an axis that is smaller than the box and clamps one that is bigger, pointer units are px / s0; the first view zooms in to fill the box ("World" or − shows it all); CSS `.map-stack` drops its fixed aspect above 900 px (phones unchanged) |
| 85 | The full yard: swapAtSettlement (game.ts) lands timber or tools that don't fit by taking the other aboard ton for ton (a "Land … take … aboard" button in the landing box); the sawmill rests once the yard is 80% full (SETTLEMENT_TUNING.sawmillReserve 0.2, sawmillResting(); a note in the settlement tab). Owner hit the dead end: yard full of timber, ship full of tools |
| 86 | Food vs the store: the store holds the workshops' goods too, while food days count only rice and grain, so a full store hid a falling food stock. The Food gauge shows days and tons of rice/grain, the store gauge says "food and goods"; the workshops rest at 80% of the store (workshopReserve 0.2, workshopsResting()); swapAtSettlement also lands food by taking workshop goods aboard (storeGoods()); bringList counts food only (foodStock) |
| 87 | Three stores at the settlement: the granary (rice, grain; storehouses add to it), the yard (timber, tools), and a new warehouse for what the workshops make (200 t per workshop, SETTLEMENT_TUNING.perWorkshop; the workshops rest while it's full; inGranary/warehouseRoom/warehoused in settlement.ts; the 80% workshop rule and the food swap from build 86 are gone). A Warehouse list in the settlement tab with the two best known buyers per good. Data: salt had buyers only in the Baltic and America, so Asian and Indian Ocean salt pans (Tamsui, Mauritius) had none: salt demand added at Manila, Hoi An, Malacca, Batavia, Macassar, Banda, Mozambique, Zanzibar, the Cape; salt producers at Surat, Ayutthaya, Amoy (else the price counted from Portugal: ƒ1,450/t); cured fish (St Helena) also sells at Bahia, Recife, Elmina, the Cape; tobacco at Elmina. tests/buyers.test.ts: every site's workshop goods sell within 4,500 nm or at home |
| 88 | Best buys count the actual load (the room left): what it costs in all and on average (the price rises as you buy, goodsBuyQuote), what it fetches in all and on average at the two best known buyers (the price falls as you sell, saleFactor), and the estimated profit, which also ranks them |
| 89 | Best buys simpler (owner): the profit for the full load in thousands (+ƒ318k), and one line "Sells ≈ ƒ360k in Batavia (ƒ4,504/t) · ƒ352k in Surat (ƒ4,400/t)"; the cost line is gone |
| 90 | Best buys labelled: "profit for 80 t" under the green figure, "costs ƒ42k" on the buy buttons (the owner read the profit and the price as a discrepancy) |
| 91 | Markets recover twice as fast (ECONOMY.priceRecovery 0.01 → 0.02, as its comment always said: half-way in about 5 weeks). Captains flag a flooded area themselves: areaMarket() (economy.ts) averages the price levels of the goods an area's ports ship to one another; below 0.8 the captain's orders get `flooded` (one journal line), clear above 0.9; the Fleet tab shows "!", his fleet row and his Orders card quote him with a Change area button. No toasts (owner's rule). Proposed, waiting for a yes: scale a delivery's price drop by the port's size (big ports like Canton barely move) |
| 92 | Big ports absorb more: 1650 ports have a market `size` in sail/ports.json (3 great: Amsterdam, London, Lisbon, Venice, Danzig, Surat, Canton, Amoy, Batavia, Ayutthaya; 2 middling: Cádiz, Bergen, Mocha, Bandar Abbas, Goa, Calicut, Madras, Malacca, Bantam, Macassar, Hoi An, Manila, Macau, Havana, Cartagena, Veracruz, Portobelo, Bahia, Recife, Acapulco, Callao; 1 small: the rest and the settlements). recordDelivery divides a delivery's price drop by it, saleFactor (selling a lot) too; the modern era has no sizes (1) |
| 93 | No bankruptcy (owner): the company may go as far into the red as it must, paying the overdraft's 18% a year; victuals/fuel and repairs are always sold on credit (buyFuel, repair, captains' auto-repair), so no ship is ever stranded; ships, own goods and buildings still need cash or credit (spendable). Games that ended Bankrupt or Stranded carry on when loaded (save.ts migrate) |
| 94 | Cloud history: "Earlier versions…" in the Cloud saves card lists the saves gist's past versions (GitHub keeps every one; listRevisions/readRevision in cloud.ts, one per ten minutes shown, up to 1,000 read), shows the games in a chosen version (day, ships, worth, saved when and where) and restores one as a copy named "… (restored)" (new uid, importSlot), then opens it. For the owner, whose game was wiped by "Start again" after going bankrupt before build 93 |
| 95–96 | Real full screen: the manifest asks for `display: fullscreen` (display_override fullscreen → standalone), and a ⛶ button in the header toggles the Fullscreen API (navigationUI hide), remembered in deadweight.fullscreen and restored on the first tap of the next start. Safeguard: "Start again" (game over, or a fresh start) never wipes a game any more: the old one is saved and kept, the new one gets its own slot "… (again)" |
| 97 | The passage (step 3), first version. The ship's log: src/sim/passage.ts (pointAlong, shipsLog, windWords, placeWords, nearestPort, moonPhase): a line per day at sea from the voyage itself (miles by the wind at her position, adding up to the distance; the prevailing wind; "off Malacca"/position; the day's incidents), nothing saved; in Orders at sea (newest first, five shown) and folded in the arrival report; a captain's ship in his voice ("We made 141 miles…"). "⛵ Watch her sail": a map button while the selected ship is at sea (1650), view 'sea', src/ui/passage-scene.ts: the harbour's hull and rigging (drawShipAt) with set sails (square sails bellying, a lateen, a spritsail; battened sails for junks), heel by the wind on her beam, roll and swell, sky by the hour, clouds drifting, stars and the true moon phase, waves by wind, bow wave and wake, a coast on the horizon within 150 nm of a port and the landfall ahead in the last 120 nm, rain and lightning (thunder) on a storm day, squalls in the doldrums; about 20 fps, still under reduced motion; harbour sound at sea. HUD: ship → port, day n of m, the wind, knots, where |
| 98 | Captains that earn (owner: the company bled cash). A year's simulation (one captain-run ship of each type in its home region, stepped like the game) showed every 1650 captain-run ship losing money, ★★★ worst: they waited up to 5 days for better cargo, and wages were the modern ones (a ★★★ cost twice a fluyt's upkeep). Now: captains wait at most ORDERS.idleDaysBySkill (★ 1, ★★ 2, ★★★ 1 day; a ★★★ only when the best is below half the ship's upkeep a day); routes without a captain keep maxIdleDays 5; 1650 wages at CAPTAIN_TUNING.sailWageShare (⅓); old saves' 1650 captains cut on load (save.ts, flag sailWages; new games set it). Big ships (Indiamen, retourschips, great junks) lose money on regional areas: measuring lanes next |
| 99 | Big ships with economies of scale (1650 sail/ships.json dailyCost): East Indiaman ƒ4,200 → 2,200, retourschip 6,000 → 2,800, great junk 4,600 → 2,400, pinnace 2,600 → 1,800 (per ton of hold now the cheapest, the pinnace dearer for her guns). Measured a year with a captain: in Chinese waters Indiamen and great junks +ƒ0.7–1.6M (★/★★); Dutch big ships on the North Sea and the North Sea–Indies lane still lose (too little freight to fill 800–1,100 t there): open. ★★★ results scatter (one-year runs; unused victual stocks count as spent in that sum) |
| 100 | Toasts at the top and taps pass through them (pointer-events: none), so they never block the ship buttons; the ship buttons under the map: captains' ships first, your own to the right, each with its hold size |
| 101 | Watch her sail: flags, pennants and the junk's banner stream downwind (setFlagWind in port-scene-sail.ts: the wind along her course, cos of the angle; short on the beam; in harbour all flags now stream the same way, aft); sails belly downwind, close-hauled (wind forward of the beam) they belly aft and show narrower; clouds drift and rain slants with the wind relative to her; a junk's lowered harbour sails aren't drawn at sea (setUnderSail) |
| 102 | Captain skill: measured 4 seeds × 2 years, ★ out-earned ★★ and ★★★ even before wages; "load for later ports" (★★/★★★ only) was the cause (switched off: China fluyt ★★★ +0.76M → +1.00M, great junk lane ★★ +0.95M → +1.60M): ORDERS.loadLater false (the test switches it on to check the mechanism). Experienced captains get more bookings (CAPTAIN_TUNING.skillBooking ★★ ×1.1, ★★★ ×1.25). Ships look different: picture sizes 40–100% by tonnage (art.ts lengthFactor), junk masts by type 2/3/4/5 (junkMasts/junkSailShare in port-scene-sail.ts, also in harbour and at sea: DIMS nanyang 4, great 5), a third tier of sails on Indiamen and retourschips, red gunports on the pinnace, Indiaman and retourschip |
| 103 | Every captain waits at most a day, for cargo that pays the ship's upkeep (ORDERS.idleDaysBySkill all 1, bar = upkeep): measured, the ★ captains' rule earned most; the ★★★ "half the upkeep is enough" rule sailed with poor cargo. Skill now tells only in judgement (no misjudging), bookings (×1.1/×1.25) and victuals. All built in build 104 |
| 104 | Five economy fixes (owner: yes to all): the overdraft at the loan's 8% (RULES.overdraftDailyRate; it was 18%, a debt spiral without bankruptcy); 1650 repairs at a day's upkeep a point (sail/ships.json repairCostPerPoint = dailyCost, about half); "Where the money goes" at the top of Company (last month and this month so far by kind, largest costs first, and each ship's last 90 days less her captain's wages, worst first; moneyCard); the wind on the voyage plan (windLine: fair, or how much slower than the best season and from which month, by routeWind); a captain's skill at sea (seamanship(): freight ×1.05/×1.10, speed ×1.03/×1.06, wear ×0.85/×0.70 for ★★/★★★; CAPTAIN_TUNING.skillPay/Speed/Wear). tests/skill.test.ts |
| 105 | The header under the cash said "Overdraft · limit ƒ50k · 18%/yr": now "Overdraft · 8% a year" from RULES (the limit no longer applies to running costs). The owner's game (screenshot, Chinese house, Aug 1682): −Tls 11.4M, fleet worth Tls 1.26M; two ships laid up (still paying upkeep); three captains on areas reaching Elmina, the Cape and Bandar Abbas lose Tls 130–290k in 90 days, the one near home earns +270k |
| 106 | Handover: where the other chat stopped (the debt puzzle), the captain simulation |
| 107 | Handover header date fixed |
| 108 | Money card: own trade always shown, a Last 3 months column, each ship's own trade in her 90 days; Export a game as a file (share or download) |
| 109 | Captains hand on cargo for ports outside their area (it rode aboard for years, blocking holds and causing empty shuttles); tools/owner-save.sim.ts measures an exported game |
| 110 | Where to: every port is a button (card, border, › chevron, accent when tapped), in the short list and in Any other port |
| 111 | Full screen always, no ⛶ button (owner's wish): the installed app opens full screen (manifest); in a tab or an older install the first tap turns it on and the next tap after leaving brings it back |
| 112 | Tapping a ship (bottom strip or Fleet) turns the globe to face her, or pans the flat map to centre her at the same zoom (map-gl showShip/showPoint; a touch stops the pan) |
| 113 | New app icon for Here Be Dragons (a brass sea serpent rising from the waves on a chart, with a compass star; public/icons, drawn in SVG and rendered to PNG with Playwright); the old ship icon kept in docs/icons-deadweight/. World news laid over the top of the map (it no longer shrinks it); the map's top-corner buttons and the inset map move down a line while news shows (.map-wrap.has-news) |
| 114 | No pull-to-refresh in the app: overscroll-behavior none on html/body, contain on the scrolling panels (the ↻ button still reloads) |
| 115 | Six app icon proposals for the owner (docs/icon-proposals/, artifact https://claude.ai/artifact/AV4qT1r3hRCk5eGUMYBjta); the owner chose the wax seal with a bigger head (build 117) |
| 116 | Sea lanes fixed (both eras share src/data/sealanes.json; the 1650 lanes are generated by scripts/sail-lanes.ts): Cape Horn to Chiloé no longer crosses Tierra del Fuego (hornw, fuegow); Panama/Costa Rica (azuero, osa; peru–azuero; Portobelo and Cartagena may not link to them, NO_LINK); Lagos–Cape no longer crosses Namibia (skeleton, columbine); a direct Guinea–Brazil lane palmas–saoroque (Elmina–Recife 3,030 → 2,244 nm); Jamestown linked to the coast (chesapeake, hatteras; Boston–Jamestown 1,528 → 529 nm); Zanzibar/Pemba/Mafia waypoints. route-check: 0 hairpins. Remaining land touches are a few nm at harbour mouths and narrow straits |
| 117 | App icon: the owner's pick, a red wax seal with a large dragon's head in relief (public/icons/icon.svg = docs/icon-proposals/d2-seal.svg). Map button top left in the harbour view and at sea (where Port view / Watch her sail sit: one thumb to switch); the inset map moves below it. The ship strip keeps its scroll: its element is kept, redrawn only when changed and never while it is being scrolled (stripBusyUntil) |
| 118 | The seal's head redrawn as a proper dragon (the owner found it fish-like): long snout and hooked nose, open jaw with fangs, brow, swept-back horns, a spiky mane down an arched neck, a whisker (docs/icon-proposals/d3-seal.svg) |
| 119 | The seal on the icon 10% smaller on its beige paper (docs/icon-proposals/d4-seal.svg = public/icons/icon.svg); the owner is happy with it |
| 120 | Offline fixed: the service worker now takes control at once (workbox clientsClaim + skipWaiting; before, an installed or updated worker never controlled the running app, so reopening it offline on Android failed). Fonts kept with the app (public/fonts, latin + latin-ext woff2, precached) instead of Google Fonts, so a start never waits on a weak network. Cloud sync skips while offline and runs when the network returns. Verified: offline reload and a fresh offline start of a 1650 game with its fonts |
| 121 | Phone in landscape (orientation landscape, height ≤ 520 px): map and panel side by side (panel 300–340 px), a slim one-row header (no labels, guide bar or clock state), slim ship buttons without pictures, small map zoom buttons; the map fills the height (Pixel 7 landscape: 164 → 301 px tall). Portrait and desktop unchanged |
| 122 | Phone in landscape, more map: the page becomes a two-column grid (body grid, .layout display: contents): the map takes the whole left column top to bottom; the header moves into the right column above the panel, in two compact rows (date, speed, cash; menu buttons and the build number); ship buttons are single lines. Pixel 7 landscape: map 164 → 361 px tall |
| 123 | Builds 121–122 undone (the owner meant the map's flat shape on a phone held upright, not the phone turned sideways, and the landscape layout touched the tablet): the stylesheet is back to build 120. Instead, phones held upright only (max-width 600 px, portrait): `.map-stack` height 52svh instead of the 1000:470 shape (Pixel 7: 396 × 186 → 396 × 476); the map fills it and starts zoomed to fill. Tablets and wider screens unchanged |
| 124 | More map on phones only, both ways round (the owner saw no change in 123): upright phones (max-width 540 px, portrait) map 60svh high (412 × 915: 396 × 549); a phone turned sideways (landscape, max-height 500 px) gets the build 122 layout back (map the whole left column, header in two rows above the panel, single-line ship buttons; 915 × 412: map 563 × 361). Checked unchanged: tablet 1280 × 800, 800 × 1280 and a 7″ tablet 600 × 960 |

## 10. Proposals and artifacts (claude.ai, owner's account)

Private to the owner's account; the decisions they led to are recorded above.
- Port view proposal, Age of Sail proposal, cargo icons proposal
  (https://claude.ai/artifact/L62SyJugjfc5nfkDvTr3RZ), stops on the way mock-up
  (https://claude.ai/artifact/VSjBRS64dw8J6dW5BiNLxE).
- "After the Big Fleet" ideas for a second loop (https://claude.ai/artifact/5FTKiw5m84rwXHRWTmcncJ).
- "A Settlement of Your Own" proposal (https://claude.ai/artifact/HGquN7ATN8ctKYPCS2bRLo); note the
  Dutch sites became Mauritius, St Helena and Berbice (St Helena in place of the Cape).
- "Harbour Life and Passage" proposal (https://claude.ai/artifact/UNKCq9i6J38QcA8mqUosgb): weather,
  people, other ships, festivals, harbour sound; the view at sea and the ship's log.
- "A Lighter Sidebar" proposal and phone mock-up (https://claude.ai/artifact/UyQPsMQnQzSZVkABzJRxnF):
  seven tabs (about 16,000 px of scrolling on a phone) to four decision-first tabs (Orders, the
  settlement, Fleet, Company); top 3–5 ranked by the deciding number, explanations behind ⓘ, long
  lists folded, "Bring on the next run" for the settlement. Owner: yes to all, plus a three-way
  cargo sort toggle; built in build 80.
