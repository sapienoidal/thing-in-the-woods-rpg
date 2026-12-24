# Porter

> **Game ID:** `porter` | **Rendering Style:** Orthographic 2D Grid (`OrthographicProjection`, 48×48, real-time continuous movement) | **Direct URL:** `/?game=porter`

An urban foot-courier route-optimization game built on the shared Grid Engine Studio 2D orthographic core. Carry fragile parcels across city blocks, optimize traffic light crossings and sun-vs-shade stamina drain, weave past friendly neighborhood dog walkers, and replay scenarios in a deterministic **"Groundhog Day"** loop to chase your fastest time and highest tip.

For platform setup, shared engine documentation, and CLI tooling, see the root [README.md](../../../README.md).

---

## 1. Scenario 1 POC: Maple Avenue Morning

- **Start:** Inside the lobby of **Maple Dispatch** (SE corner, **Sunny East Side** of Maple Avenue). Speak with **Mina** (`Space` / `E` / click) to pick up the fragile *Botanical Print Tube* and start the clock.
- **Route:** Travel north three blocks across **Cedar St**, **Birch St**, and **Elm St** through a leafy neighborhood with slow-moving cars and friendly pedestrians walking dogs.
- **Destination:** Enter **Shady Pines Studio** (NW corner, **Shaded West Side** of Maple Avenue) and deliver the parcel to **Arthur**.
- **Optimal Strategy:** Because you start on the sunny East side and finish on the shaded West side, crossing Maple Avenue **exactly once** when you hit a red light (taking the perpendicular E/W green light instead of waiting or zig-zagging) minimizes wasted East/West travel and preserves stamina on hot days.
- **Groundhog Day Loop:** Press **`R`** (or click **Restart Day**) at any time to reset traffic light phases, vehicles, dog walkers, and timers deterministically while tracking your persisted Best & Worst records (`Time`, `Payout`, `Tip`, `Fines`, `Grade: S / A / B / C / F`), with a one-click **Clear** button. Delivery results present bucketed NPC feedback (**Excellent**, **Good**, **Fair**, **Poor**, **Abysmal**), an **Expected vs. Actual** duration summary, and an itemized payout breakdown (`Base Fee + Tip − Condition Penalty − Traffic Fines = Total`).

---

## 2. Core Mechanics

- **Smooth Continuous Grid-Constrained Movement (Keyboard + Click/Tap Pathfinding):** Run fluidly with **`WASD`** / **Arrow Keys**, or **click/tap (or hold & drag)** any tile to pathfind efficiently around walls, doorways, trees, and furniture using `GridMap.findPath` + line-of-sight smoothing. Pathfinding intentionally treats all streets, red-light crosswalks, and open asphalt as equally walkable—so players must choose waypoints carefully if they want to obey lights, stay in shade, and avoid traffic. Tap your current tile to stop and rest; keyboard input immediately overrides tap navigation.
- **Real-Time Traffic & Near-Miss Retreat:** Slow-moving cars obey intersection lights. Stepping into moving traffic triggers a **Near Miss**—rapidly retreating you back to the sidewalk you crossed from and docking `-35%` parcel condition (reducing your tip and ruining delivery at `0%`).
- **Traffic Violation Fines:** Crossing a crosswalk against a **RED** light accrues a **`$0.50/s`** citation, and **jaywalking** (crossing open asphalt outside crosswalks or cutting through intersection centers) accrues **`$0.75/s`**—deducted directly from your net tip and blocking an `S` grade. Green & yellow clearing lights incur no fine.
- **Weather & Sun-vs-Shade Stamina:** Moving always drains stamina (base `-6.5/s`, slowing your jog as fatigue builds), while standing still replenishes it (`+10.5/s` in favorable zones, `+14/s` indoors). Unfavorable exposure zones—sunny sidewalks on **Hot** days, shaded sidewalks on **Cold** days, and exposed roadways—sharply increase movement drain (`-12.0` to `-15.5/s`) and throttle rest recovery (`+1.5` to `+2.5/s`).
- **Modular Indoor Cutaways & NPC Handoffs:** Stepping into `+d1` or `+o1` doorways smoothly fades building roofs to reveal lobbies and NPCs.

---

## 3. Previewing the Neighborhood Segment in Terminal

```bash
# Preview the 14x36 Maple Avenue corridor
npm run preview:map -- --game porter maple_avenue.segment.txt

# Preview with building roofs cut away to inspect lobbies
npm run preview:map -- --cutaway --game porter maple_avenue.segment.txt
```
