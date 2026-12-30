# Porter

> **Game ID:** `porter` | **Rendering Style:** Orthographic 2D Grid (`OrthographicProjection`, 48×48, real-time continuous movement) | **Direct URL:** `/?game=porter`

An urban foot-courier route-optimization game built on the shared Grid Engine Studio 2D orthographic core. Carry fragile parcels across city blocks, optimize traffic light crossings and sun-vs-shade stamina drain, weave past friendly neighborhood dog walkers, and replay scenarios in a deterministic **"Groundhog Day"** loop to chase your fastest time and highest tip.

For platform setup, shared engine documentation, and CLI tooling, see the root [README.md](../../../README.md).

---

## 1. Story Premise & Expanding Neighborhood

### Chapter 1 — Stranded on Maple Avenue (`$100` Bus Fare)
- **The Premise:** Your chaotic **Cousin Toby** landed a last-minute touring food-truck gig and begged you to apartment-sit his rundown 3-story walk-up (and feed his exotic animals) in **Port Mercer** before his landlord evicts him. He swore he'd wire the **$100** bus fare—then his phone died on the highway.
- **Starting at Cedar Street Bus Depot:** Begin stranded inside **Cedar Street Bus Depot** (East Cedar Street) with **50% Health** and **$1.00** in your pocket. Speak with **Wanda** at the ticket counter about the **$100** Port Mercer Express fare, read the **Maple Dispatch Hiring Poster** on the lobby wall (which drops a live compass waypoint straight to **Mina** at **Maple Dispatch**), grab a meal at **Cedar Corner Diner** once you scrape together a few bucks (or sniff out hidden neighborhood stash chests!), and hustle parcels until you can buy your ticket out of town.
- **Chapter 2 — Port Mercer Harbor District (Expanded East–West):** Once you purchase the **$100** unlimited round-trip bus pass from Wanda, use the **🚌 Use Bus Ticket → Port Mercer (Ch. 2)** button (in the header, mobile drawer, sidebar goal card, or Wanda's/Hector's depot dialogs) to ride freely back and forth between Maple Avenue and **Port Mercer**:
  - **East–West Industrial Sprawl (`50×36`):** Unlike Chapter 1's North–South corridor, Port Mercer stretches wide **West** into the **Rustbelt Junkyards** (**Rusty's Salvage & Junkyard**, chain-link fences `#fn`, crushed car piles `#jk`, cracked lots) and **East** into the **Smoggy Factory Belt** (**Harbor Foundry & Smelter**, smokestacks `#sm` emitting drifting translucent **stamina-draining vapor clouds**).
  - **Secret Underground Sewer Maze & Sealed East Factory (`pm_sewer_maze.segment.txt`):** Tucked in the Junkyard alley beside Rusty's (`(0, 15)`), a **Sewer Access Hatch** drops into a winding brick-and-drainage underground labyrinth (hiding 2 sewer stash chests) whose far exit ladder emerges *inside* the otherwise inaccessible fenced-off **Sealed East Factory Compound** (`x = 22..30, y = 22..26`) containing **3 secret cash stash chests** (`$7`, `$8`, `$10`).
  - **Margo's Traveling Food Cart:** A mobile street-food cart (`FoodCartSystem`) patrols Port Mercer's clean sidewalks and crosswalks—actively avoiding the Canal St corner thug and East factory smog—pausing politely whenever you approach or tap to buy tacos, steamed bao, Ginger-Mint Smog Coolers, or backup Critter Chow (tracked live on the minimap as a teal `C` pin).
  - **Cousin Toby's 3-Story Walk-Up (`port_mercer.segment.txt` → `toby_floor2.segment.txt` → `toby_floor3.segment.txt`):** Uses shared stairwell portals (`*pu` / `*pd`) to climb from the NW Dock St lobby up through the 2nd-floor hallway to Toby's 3rd-floor apartment, where his hungry exotic pets (**Spike the Iguana & Pretzel the Python**) live in a terrarium (`pt_terrarium`).
  - **Sal's Corner Pet Food & Liquor:** Located across Foundry St on the SW side—buy **Exotic Critter Chow (`$5.50`)** to haul up to Toby's 3F terrarium (earning his **`$12.00`** apartment-sitting stipend per feeding), grab bodega snacks to heal, or take on local Port Mercer hustles (**Dockside Supply Run**, **Foundry Back-Alley Drop**, **West-End Salvage Run**, **Junkyard-to-Smelter Cross-Town**, and **Smog-Belt Return Express**).
  - **Grittier Street Hazards:** Port Mercer features **mean guard dogs** (`-10 HP` bite), a **corner thug** pacing Canal St NW (`-15 HP`, `-$3.00` cash, `-20%` parcel condition), **red-light runners** (cars that ignore red signals and surge through intersections), **cracked sidewalks (`-cr`)**, and **factory smog vapor clouds** (heavy stamina drain even while standing still).
  - **Chapter 2 Objective:** Keep Toby's exotic pets fed (`3` feedings) and save **`$150.00`** to buy the unlimited **Metro Midtown Rail Pass** from Hector at Port Mercer Terminal.
- **Chapter 3 — Metro Midtown Downtown (Implemented):** Ride the Express Rail freely into a dense skyscraper downtown built around **big multi-suite towers** and **triple 4-lane expressways with fast traffic**:
  - **Triple 4-Lane Expressways:** **Midtown Express Ave** (4-lane N–S with double-yellow median & ~2× speed traffic) intersecting **Exchange Blvd** and **Central Pkwy** (both 4-lane E–W express boulevards with unpredictable high-speed sports-car flyers and rush-hour red-light runners).
  - **Big Multi-Suite Skyscrapers:** **Pinnacle Financial Tower** (`Suites 401–403`), **Vanguard Corporate Tower** (`Suites 501–503`, including Toby's landlord **Hollis** in **Suite 501** to deliver Toby's signed lease renewal), **Skyline Press Hub**, **Midtown Galleria Atrium**, **Grand Central Rail Terminal** (Elena), and **Midtown Deli & Espresso** (Nadia).
  - **Underground Subway Concourse (`midtown_subway.segment.txt`):** Four corner stairwell portals (`*pd` / `*pu`) drop you below the 4-lane expressways into a traffic-free, weather-proof pedestrian concourse linking the NW, NE, SW, and SE plazas (plus commuters, a wandering subway thug, Vera's rolling cart, and a hidden `$10` Subway Kiosk cash chest).
  - **Chapter 3 Objective:** Renew Cousin Toby's lease at Vanguard Suite 501 and save **`$200.00`** to purchase the unlimited **Estate Gala Shuttle Pass** from Elena at Grand Central Rail Terminal.
- **Chapter 4 — Hawthorne Botanical Estate & Park Gala (Implemented):** Toby's lease is safe—and he immediately triple-booked his mobile catering food truck at the **Hawthorne Botanical Estate Gala**! Ride freely across all 4 chapters once the `$200` Estate Pass is unlocked:
  - **Botanical Estate Grounds (`34×38`, `botanical_estate.segment.txt`):** Lush striped estate lawns, flagstone walks, trimmed boxwood hedge mazes (`#hg`, hiding 2 gala tip stash chests), marble fountains (`#ft`), and 6 venues: **Toby's Mobile Catering Food Truck** (Cousin Toby in person—serving discounted staff snacks & dispatching gala courses), **Estate Shuttle Gatehouse** (Gwen), **Rose Garden Wedding Pavilion** (Camille), **Moonlight Jazz Gazebo** (Miles), **Palm Court Conservatory** (Lady Beatrice), and **Orchid Banquet Hall** (Chef Henri).
  - **Unsignalized Golf Carts & Fragile Catering Trays:** Private estate carriage drives (**South Carriage Way**, **Conservatory Loop**, and **Promenade Drive**) have **no traffic lights or city citations**—just continuous golf carts and catering shuttles requiring pure Frogger timing. Fragile tiered cakes & champagne towers take **1.5× condition damage** on near misses and wobble (`-8%` condition) if you squeeze right into strolling gala guests!
  - **Underground Catering Prep Kitchen (`estate_prep_kitchen.segment.txt`):** Four wide walk-around service stairwells (`(13,9)`, `(20,9)`, `(13,29)`, `(20,29)`) drop below the estate into a stainless-steel catering prep tunnel linking all four corners (dodging scurrying prep chefs and a frantic Sous-Chef pushing a rolling pan rack, plus a hidden `$12` Cold Pantry Petty Cash chest).
  - **Chapter 4 Objective (Truck Reputation):** Instead of saving up for another ticket, raise **Cousin Toby's Mobile Catering Truck Reputation** to **`100 / 100 ★` (5-Star Gala Caterer)** by landing high-grade catering runs (`S: +28 ★`, `A: +20 ★`, `B: +12 ★`, `C: +6 ★`, `F: +2 ★`).

### Hybrid Job Loop & Progression

Porter combines **in-world job chaining** with **Groundhog Day time-attack replays**:

- **First Courier Run — Maple Avenue Morning:** Head south from Cedar Bus Depot into **Maple Dispatch** (SE corner, Sunny East Side). Click/tap **Mina** (or press `Space`/`E`) to pick up the fragile *Botanical Print Tube* and deliver north across **Cedar St**, **Birch St**, and **Elm St** to **Arthur** at **Shady Pines Studio** (NW corner, Shaded West Side).
- **In-Person NPC Job Dialogs & Free Roam:** Full job details (parcel, destination, expected duration, base pay + tip, hazards, and live `A → B` minimap route preview) are only presented when standing next to the NPC offering that job. Upon completing a delivery, the recipient shows your receipt alongside:
  - **📦 Outbound Parcel (Available Here):** Since you are already standing next to this NPC, you see full contract details and can accept directly (e.g., Arthur hands off **East Elm Express** to **Clara** at **Elm Street Bakery**).
  - **💡 Word on the Street (Hot Tips):** Rumors about jobs offered by *other* NPCs elsewhere in town—selecting one drops you into **Free Roam** with a tracked waypoint on your minimap so you physically navigate there and talk to that NPC in person to hear full details and accept.
  - **🚶 Free Roam & 📋 Past Runs:** Step out into Free Roam anytime (no clock ticking) to visit any NPC marked with a gold beacon, or open **Past Runs & Leads** to deterministically replay completed runs and chase per-job **Best & Worst** records (`Time`, `Payout`, `Tip`, `Fines`, `Grade: S–F`).
- **Expanding Universe:** Accepting jobs in new areas clears the contradicted perimeter barricades (`#cn` / `=bz`) using higher-precedence `RealmManager` expansion regions (`east_elm_annex.segment.txt`, `west_birch_annex.segment.txt`, and `north_grand_tower.segment.txt`), permanently opening those blocks on your map while keeping vehicle spawn/despawn buffers off-screen.
- **Diner Lunch Runs, 4-Lane Grand Blvd & Metro Commerce Tower:** **Gus** at **Cedar Corner Diner** runs a tabbed counter (**🍽️ Counter Menu** ↔ **🥡 Lunch Deliveries**) dispatching hot lunch orders north across **Grand Blvd**—a busy **4-lane express boulevard** (two westbound lanes + two eastbound lanes moving ~2.1–2.5× faster than neighborhood traffic, plus unpredictable **high-speed sports-car flyers** that blast through green windows after the piled-up throng clears, punishing reckless red-light Frogger dashes)—to **Metro Commerce Tower**, a large 12×12 multi-room office interior with reception lobby, corridors, doorway plaques, and **5 numbered suites (`101`, `102`, `201`, `202`, `203`)** where you must locate the right room number (stepping up to the wrong suite prompts a friendly redirect).
- **Tabbed Dialogs & Spacious Sidebar HUD:**
  - **NPC Dialog Tabs:** Post-delivery dialogs separate **📦 Delivery Result** (duration, payout breakdown, improvement notes) and **🗺️ What's Next** (outbound parcels & street tips) into clean tabs; when talking to an NPC outside of a delivery handoff, available jobs/tips or counter menus appear directly as the primary content.
  - **Top Sidebar Card (`Active Delivery` / `Free Roam` ↔ `Map`):** Shows live delivery metrics during a run or universal courier details (`Bank`, `Zones`, `Leads`, `Health`, `Stamina`) in Free Roam, paired with a full-width **Neighborhood Map** tab (which auto-peeks route previews and `NEW ZONE` highlights when hovering any job offer or lead).
  - **Bottom Sidebar Card (`Records` ↔ `Courier Log`):** Displays per-job Best/Worst stats during a run or aggregated **Universal Best & Worst** stats in Free Roam alongside a **View Past Runs & Leads** button, sharing generous vertical space via tabs with the **Courier Log**.

---

## 2. Core Mechanics

- **Smooth Continuous Grid-Constrained Movement (Keyboard + Click/Tap Pathfinding):** Run fluidly with **`WASD`** / **Arrow Keys**, or **click/tap (or hold & drag)** any tile to pathfind efficiently around walls, doorways, trees, and furniture using `GridMap.findPath` + line-of-sight smoothing. Pathfinding intentionally treats all streets, red-light crosswalks, and open asphalt as equally walkable—so players must choose waypoints carefully if they want to obey lights, stay in shade, and avoid traffic. Tap your current tile to stop and rest; keyboard input immediately overrides tap navigation.
- **Real-Time Traffic, Health & Eat-to-Heal Diner:** Slow-moving cars obey intersection lights (except at broken flashing-yellow signals). Stepping into moving traffic triggers a **Near Miss**—rapidly retreating you to the curb, docking **`-28` Health** in every mode (including Free Roam), `-12` Stamina, and **`-35%` parcel condition** while carrying a delivery (ruining delivery at `0%`). Health does **not** regenerate passively—visit **Gus** at **Cedar Corner Diner** (open from the start on **West Cedar Street**, best HP-per-dollar value) or **Benny** at **Elm Street Bakery's Pastry Counter** (once East Elm is open; convenient north-side stop beside **Clara's** delivery/job counter, at pricier boutique HP/cost ratios) and buy food from your Bank Balance to restore Health and Stamina. Low health (`< 50%`) introduces a slight limp, and hitting `0%` Health (from traffic or exhaustion) transports you to the **nearest unlocked food vendor** (Cedar Corner Diner or Elm Street Bakery), charges your bank for their cheapest item, and restores only that item's HP so you must eat more to regain full strength.
- **Universal Bank Balance & Traffic Fines:** All completed delivery payouts accumulate in a persisted **Bank Balance** (`💵 Bank`). Crossing a crosswalk against a **RED** light accrues **`$0.50/s`** and **jaywalking** accrues **`$0.75/s`**—deducted on the delivery receipt during active runs, and deducted **directly from your Bank Balance in real time** during Free Roam. Green & yellow clearing lights and broken intersections incur no fine.
- **Weather & Sun-vs-Shade Stamina:** Moving always drains stamina (base `-6.5/s`, slowing your jog as fatigue builds), while standing still replenishes it (`+10.5/s` in favorable zones, `+14/s` indoors). Unfavorable exposure zones—sunny sidewalks on **Hot** days, shaded sidewalks on **Cold** days, and exposed roadways—sharply increase movement drain (`-12.0` to `-15.5/s`) and throttle rest recovery (`+1.5` to `+2.5/s`). Keep moving at **`0` stamina** and exhaustion drains your **Health** (`-3.5 HP/s`, or `-5.5 HP/s` in weather penalty zones).
- **Modular Indoor Cutaways & NPC Handoffs:** Stepping into `+d1` or `+o1` doorways smoothly fades building roofs to reveal lobbies and NPCs.

---

## 3. Previewing the Neighborhood Segments in Terminal

```bash
# Preview the Maple Avenue corridor
npm run preview:map -- --game porter maple_avenue.segment.txt

# Preview with building roofs cut away to inspect lobbies
npm run preview:map -- --cutaway --game porter maple_avenue.segment.txt

# Preview the North Grand Blvd 4-lane boulevard & Metro Commerce Tower interior
npm run preview:map -- --cutaway --game porter north_grand_tower.segment.txt

# Preview Chapter 2: Port Mercer, Cousin Toby's walk-up floors & underground Sewer Maze
npm run preview:map -- --cutaway --game porter port_mercer.segment.txt
npm run preview:map -- --game porter toby_floor2.segment.txt
npm run preview:map -- --game porter toby_floor3.segment.txt
npm run preview:map -- --game porter pm_sewer_maze.segment.txt

# Preview Chapter 3: Metro Midtown skyscrapers & underground Subway Concourse
npm run preview:map -- --cutaway --game porter metro_midtown.segment.txt
npm run preview:map -- --game porter midtown_subway.segment.txt

# Preview Chapter 4: Hawthorne Botanical Estate & Underground Prep Kitchen
npm run preview:map -- --cutaway --game porter botanical_estate.segment.txt
npm run preview:map -- --game porter estate_prep_kitchen.segment.txt
```
