CFS AI-Assisted Cargo Location Planning — Prototype Brief

Use this as the opening prompt for a fresh Claude Code session (it starts with zero memory of the discussion that produced this brief, so it needs to be self-contained).

Revision log
- v1: original brief.
- v2 (2026-12-09, after Sprint 1 review):
  - The home-screen steps are explicit daily user checkpoints, not a demo device.
  - The warehouse model is rebuilt from the users' real layout plan, "CFS Layout plan (002).docx" (§3, §4).
  - Available space is shown as a floor-plan map instead of zone cards (§3).
  - Verify-space gains a correction feedback loop.
  - The production front end is Oracle APEX, so the map must be buildable there (§10).
- v3 (2026-12-09, after Sprint 3 review):
  - The AI reallocation feedback starts from one plan-level "Ask AI" box, not from selecting a container first. The reviewer can name a slot, a container or an area (§5).
  - One message may affect several containers, but only those in the slots or areas it names, and each suggested move is accepted separately. This is still not whole-plan replanning (§5, §6).
  - The AI flow is a visible, simulated demonstration: what the AI understood, what it checked, what it suggests, shown on the map. The rules engine validates every suggestion (§5).
  - Approval stays individual, with an "Approve & next" step so the reviewer doesn't have to re-select each container.
- v4 (2026-12-10, after reviewing the finished build):
  - A container that no slot can take can be put on "Hold: no space" with a reason, so the rest of the plan can still be approved and recorded.
- v5 (2026-12-21, after the user walkthrough; built in Sprint 6):
  - The outgoing container number is dropped from planning. It is assigned only on packing day, after the export job is opened in cFMS (§4).
  - Cargo is grouped by two keys: the final transshipment destination (on the import booking) and the export job number (exists only once an export job has been opened and linked to the import booking, so it is often missing) (§5).
  - Each physical area (CB1, 2TR2 …) is held by one destination. Areas are shared between destinations only when nothing else fits, and the screen says so. Within an area, lots of the same export job go in adjacent slots and are drawn on the map as a labelled group (§3).
  - The unit of allocation is the cargo lot: the bookings from one incoming container that share a destination and export job (§2, §4).
  - Locations are labelled by export job and destination, not by container (§3).
  - "Different destinations never share a slot" replaces the import/export rule. Rule 3, destination & job grouping, sits before the placeholder tie-breaker (§3).
- v6 (2026-12-21, UI simplification; to be built in Sprint 7):
  - There is no next-day list of containers to unstuff. A container's cargo needs a location when its unstuffing start time is recorded in cFMS, on the day. The batch flow (retrieve next-day data → confirm data → verify space → generate plan → review → record) is replaced by a live, one-container-at-a-time flow (§2).
  - The user is the tally/sorting clerk on the floor, on a landscape tablet. Clerk-only for now: there is no planner or reviewer role in the prototype (§2, §3).
  - "Confirm data" and "Verify space" are no longer steps. The map always shows the latest slot state pulled from cFMS, and the clerk can correct any slot at any time (§2, §3).
  - The screens are simplified to two: a live queue and a place-cargo screen. The assignment table, reason column and rule trace are removed; "why this slot" is one line behind a tap (§3).
  - Happy flow first. The Ask AI panel, Hold: no space, overwrite-after-recording and the export-job-linked-later case are parked, not shown (§5, §6).
- v7 (2026-12-21, after the Sprint 7 walkthrough; built in Sprint 8):
  - Placing cargo in a slot other than the suggested one no longer needs an "Other" mode. The map always outlines the slots the selected lot is allowed into, and tapping any slot opens one slot sheet. From the sheet the clerk can put the lot there (if allowed), see why not (if not), or report a problem with the slot. Correcting a slot is a secondary action from that sheet, not what a tap does by default (§2, §3).
- v8 (2026-12-21, after the Sprint 8 review; built in Sprint 9):
  - The "Placed today" list is removed from the live queue. The clerk doesn't need it: placed cargo is visible on the map, the record lives in cFMS, and moving placed cargo is parked. The lot card's "✓ Placed in …" is the confirmation. No count replaces it. The queue becomes one column: Needs location, then Arrived – not started (§2, §3).
  - The Needs location cards lose their blue accent (left bar and blue border); the Place button is the only blue on the card (§3, §8).
  - A fixed type scale and hierarchy rules apply to every screen (§8).

1. Purpose

Build a clickable, local-only prototype that demonstrates the baseline AI-assisted cargo location planning concept for CFS. It will be demoed live (screen-share or in person) to Wei Min (Head of IT) and to warehouse users for touch-and-feel feedback.

This is not production software and will not integrate with real cFMS. Fidelity goal: it should feel real enough that a reviewer can genuinely interact with it and form an opinion, not just click through static screens.

2. The narrative the demo must tell

Allocation is live and event-driven. There is no reliable list the day before of which containers will be unstuffed. When a container arrives, it waits. When unstuffing starts, the start time is recorded in cFMS, and from that moment the container's cargo needs a location. Allocation therefore happens one container at a time, through the day, as unstuffing starts.

The user is the tally/sorting clerk, standing on the floor with a landscape tablet. The screens must be clean, with big tap targets and very little text. The prototype is clerk-only for now.

The flow the demo walks through:

1. Live queue. The clerk sees containers in two groups:
   - Needs location: unstuffing has started. These are the ones to act on.
   - Arrived, not started: visible for context, not allocated yet.
   Containers whose cargo is all placed drop off the queue. There is no "placed today" list: placed cargo shows on the map, and the record lives in cFMS.
2. A new event arrives. In the prototype, a "Next event" control in the header simulates the cFMS feed: a container arrives, or its unstuffing starts. When unstuffing starts, the container moves into Needs location.
3. Place cargo. The clerk taps the container. The screen shows the floor map on the left and the container's cargo lots on the right. For each lot the system suggests one slot, worked out by the real rules engine (§5) against the latest slot state. Each lot shows its export job, destination, CBM and the suggested slot.
   - One lot is selected at a time: the first unplaced lot is selected automatically, tapping another lot card switches to it, and after a placement the next unplaced lot is selected.
   - On the map, the selected lot's suggested slot is emphasised, and every other slot it is allowed into has a light outline. Slots it is not allowed into are left as they are.
   - Placed: the clerk has put the cargo in the suggested slot. One tap records it. This is the happy path.
   - Somewhere else: the clerk taps the slot on the map where the cargo actually went. The slot sheet offers "Put <lot> here", which records it (see "Slot sheet" in §3). There is no separate "Other" mode.
   - Why this slot: one line, behind a tap, naming the rule that decided it (for example "Next to EJ-2412-007 in CB2, held by Jakarta").
4. When every lot of the container is placed, the clerk goes back to the queue. The container drops off the queue. Its placements are recorded and are part of the live slot state, so the next container's suggestions take them into account (for example, the next lot of the same export job is suggested next to the first).

A placed lot is "recorded in cFMS" straight away. There is no separate approve or record step.

Live slot state. The map always shows the latest location state from cFMS (simulated in the prototype). If what the clerk sees on the floor differs, they tap the slot and, from the slot sheet, choose "Something wrong with this slot?" to correct it, at any time:
- Actually occupied
- Partly available (enter the free CBM)
- Blocked (reason: uncleared cargo / equipment / damage / reserved)
- Actually free

The correction takes effect immediately, including on the suggestions for the container in hand. Corrected slots are visibly marked.

Data issues are shown on the lot itself, not in a separate check step. A lot whose booking has no final destination is tagged "Destination not set" and placed by cargo type only. Final destination Singapore means local cargo, which never has an export job. Any other destination means transshipment cargo; if it has no export job number, the export job simply hasn't been opened yet. Neither case is flagged.

A separate Rules view (read-only, linked from the header) lists the active allocation rules, in order, in plain language.

Superseded flow. Sprints 1–6 built a batch, next-day flow: retrieve next-day shipment data, confirm data, verify space, generate a whole plan, review it (approve / reassign / Ask AI / hold) and record it. That flow is replaced by the one above. Its code may be reused (the rules engine, the map, the slot correction), but its screens are not shown.

3. Screens to build

Landscape tablet layout. Big tap targets, minimal text, no dense tables.

Header. App name, the simulated clock, the "Next event" control, and a link to the Rules view.

Live queue. One column, two groups as in §2: Needs location (large tappable cards: container id, unstuffing start time, number of lots; plain white with a thin grey border, the Place button the only blue on the card), then Arrived – not started (quieter plain rows with arrival time). No placed-today list or count. This replaces the old Home screen, the step 1 result and the Approved/output view.

Place cargo. Opened from a Needs location card.
- Left: the floor-plan map, whole floor. For the selected lot: the suggested slot emphasised and its area highlighted, and a light outline on every other allowed slot.
- Right: one card per cargo lot. Each card shows the export job (or "Export job not opened" / "Local cargo"), destination, CBM, the suggested slot, and one main button: Placed. A "Destination not set" tag where it applies. A "Why this slot" line behind a tap. The selected card is highlighted; tapping a card selects it.
- A back control returns to the queue. When all lots are placed the screen says so and offers Back to queue.

Slot sheet. Opened by tapping any slot on the place-cargo map. Nothing is placed until the clerk taps the button in it, so a mis-tap on the map is harmless. What it shows depends on the slot:
- Allowed for the selected lot (the suggested slot or another allowed one): a big "Put <lot> here" button, and below it a small "Something wrong with this slot?" link.
- Not allowed for the selected lot: a one-line reason from the rules (for example "Holds Port Klang cargo: different destinations never share a slot", or "Too small: 8 of 11.5 CBM"), and the same small link.
- Holding cargo placed today: what is in it, with no actions.
- When every lot of the container is placed: the sheet goes straight to the correction.
"Something wrong with this slot?" opens the correction inside the same sheet: what is actually there (the four corrections in §2), then a one-tap reason, then Save. A corrected slot offers Undo.

Floor-plan map, one component:
- Drawn from the users' layout plan ("CFS Layout plan (002).docx"): the building outline on its 12 m column grid, the dock along the north wall (truck bays), and each zone drawn in its real position.
- Allocatable zones are divided into slots. Non-storage areas are drawn for orientation but are never allocation targets: STAGE, KIOSK, the office, and HRS.
- Each slot shows its id and status colour. A slot holding a placed lot shows it by export job and destination (e.g. "EJ-2412-007 · Jakarta"). The incoming container is not shown on the map.
- Each area shows which destination holds it. Lots of the same export job are outlined together with the job number as a label. An area shared by two destinations is marked as shared.
- The legend is reduced to destination colours, plus the dock marker.
- Built as plain SVG driven by a coordinates table (see §10).

Rules view. A static read-only list:
1. Zone eligibility — long-length cargo → Long Length Storage (LL); over-height / odd-size cargo → Odd Size (ODD); local cargo (final destination Singapore) → Local Cargo (LC); all other cargo → Cargo Bay (CB) or 2 Tier Rack (2TR).
2. Lot fits slot — each lot takes one slot that can hold its cargo (by CBM); cargo for different destinations never shares a slot.
3. Destination & job grouping — each area is held by one final destination. A lot goes to an area already held by its destination; otherwise to an area no destination holds; it shares another destination's area only when nothing else fits, and the screen says so. Within the area, lots of the same export job go in adjacent slots. Lots with no export job yet go to their destination's area without a job group. Lots with no destination are placed by cargo type only, never claim an area, and never go into a partly filled slot.
4. Tie-breaker between suitable slots — placeholder, "to be defined with users".

Not shown in v6: the assignment table, the reason column and 4-step rule trace, the Reviewer panel (approve, approve & next, reassign picker, hold, overwrite), the Ask AI panel, and the corrections log.

4. Dummy data (illustrative, not real)

Build a small, fixed dataset. There is no need for a backend or persistence beyond in-memory / localStorage.

Warehouse layout, modelled on "CFS Layout plan (002).docx":
- Building: 8 column bays east–west (14 m + 7 × 12 m) and 4 rows north–south (13.6 m, 15.4 m, 15.4 m, 16 m). The dock (truck bays with levellers) is along the north wall. Office top-left; a central dividing wall.
- Zones, in their positions on the plan:
  - Cargo Bay (CB) × 3 and 2 Tier Rack (2TR) × 3 — general storage.
  - Odd Size (ODD) × 2.
  - Long Length Storage (LL): two strips just inside the dock, plus two areas shown in the truck-bay strip (see open question below).
  - Local Cargo (LC) × 4.
  - Staging Area (STAGE) × 2, KIOSK × 3, and High Risk Storage (HRS, 80 m²) — non-allocatable.
- Slots: each allocatable zone is divided into slots along the column grid, named by zone (e.g. CB2-03). Each slot has an id, zone, map coordinates, max CBM, current status (free / occupied / partly available, with available CBM), and an approximate m² for reference. Capacity is in CBM to match the booking data. Occupied and partly available slots may record the destination of the cargo already there. That cargo holds its area for that destination.
- HRS is drawn but never allocated to. There is no dangerous-goods rule in this baseline.
- Open question, recorded rather than decided: the two LL areas in the truck-bay strip at the top of the plan may be outdoor/covered LL storage or a labelling slip. They are shown as LL in the prototype, and this needs confirming with users.

Containers/bookings. Each booking carries a final transshipment destination (may be missing) and an export job number (may be missing). There is no outgoing container number. The dataset covers:
- One LCL container with 2–3 bookings consolidated into one lot.
- One LCL container carrying cargo for two destinations, so it splits into two lots.
- One export job whose lots come from two different incoming containers that unstuff at different times, so the second is suggested next to the first and they are drawn as one job group.
- Lots with a destination but no export job yet.
- One booking with no final destination.
- Partly available slots holding another destination's cargo, so "different destinations never share a slot" is visible.
- One long-length booking that must go to LL, one over-height / odd-size booking that must go to ODD, and one local cargo booking (final destination Singapore) that must go to LC.

Event timeline. A fixed, scripted list of cFMS events for one day, played through by "Next event": each container has an arrival event and an unstuffing-start event, with times. A few containers have already arrived when the demo opens. The order is chosen so the happy flow is demoable end to end without any container running out of space.

5. Rules engine, and the parked AI flow

The rules engine is real, not cosmetic. It implements the ordered rules (zone eligibility → lot fits slot → destination & job grouping → tie-breaker) against the dummy data and the live slot state, including the clerk's corrections and every lot placed so far. Suggestions are computed per container, when it is opened, not as a whole-day plan. The "why this slot" line comes from the same logic and is not hard-coded.

Parked in v6: "AI suggests reallocation". The simulated Ask AI flow built in Sprints 4–6 (one box, rehearsed prompts, understood / checked / suggestion cards, rules-validated, never whole-plan replanning) is not shown to the clerk. The code stays in the repo for when a planner role or an override assistant returns. Its design is recorded in Sprints/04 and Sprints/06.

6. Explicitly out of scope for this prototype
- No real cFMS integration, no login/auth, no backend/database. The cFMS event feed and the live slot state are simulated.
- No live model or API call.
- No planner, reviewer or office role. Clerk-only.
- No next-day or whole-day plan, and no multi-day or vessel-level transshipment planning.
- No outgoing container numbers. They are assigned on the day of packing.
- Parked for the happy-flow version: Ask AI, Hold: no space, moving a lot after it is placed, splitting one lot across two slots, and warnings when an export job is linked to an already-placed lot.
- No scan-based confirmation, live space alerts, or self-service rule configuration.
- No dangerous-goods / high-risk allocation rule. HRS is drawn but not allocated.
- No deployment. It runs locally only (npm run dev).

7. Tech stack

React + Vite. Confirmed. This is a disposable demo, so optimise for fast iteration over long-term structure. See §10 for the constraint the production front end places on how the map is built.

8. Visual style

The real cFMS screenshots in this folder, image (1).png and image (2).png, are the primary reference for look, feel and colour scheme. The cFMS palette is:
- a dark navy/indigo icon rail
- a white top bar with a centred page title
- full-width coloured section header bars (green, pink/red)
- lavender panel/modal headers
- filled blue pill primary buttons and small bordered secondary buttons
- cream/orange callouts

v6 adds: the screens are for a landscape tablet used on the floor. Keep them clean: large touch targets (at least 44 px), few words, no dense tables, one primary action per card. The recorded state uses navy, not orange (orange means "on hold" in cFMS).

v8 adds a fixed type scale, used on every screen (tablet sizes, px):

| Level | Size / weight | Used for |
|---|---|---|
| Display | 28 / bold | The one thing to act on: the suggested slot ("CB2-02"); the clock |
| Title | 20 / bold | What the screen or card is about: container id, sheet title |
| Heading | 16 / semibold | Lot name (EJ-2412-007), button labels |
| Body | 15 / regular | Details: CBM, bookings, reasons, sheet text |
| Caption | 13 / regular, grey | Hints, legend, timestamps, "Tap to select" |
| Label | 12 / semibold, uppercase, grey | Section labels (NEEDS LOCATION, ARRIVED) |

Hierarchy rules:
- One dominant element per region. On a lot card it is the suggested slot.
- Contrast comes from weight and colour before size. Grey marks secondary text.
- Labels are never louder than the content they label.
- Blue is only for actions and the suggested slot. Destination colours stay on the chips.

9. Status

Sprints 1–6 built and committed the batch, next-day flow (see the Sprints/ folder). v6 (live, clerk-only, simplified screens) is built as Sprint 7 (Sprints/07-live-clerk-flow.md); the decisions made while building it are listed there. v7 (one tap flow on the map, no "Other" mode) is built as Sprint 8 (Sprints/08-map-tap-flow.md). v8 (no placed-today list on the queue, no card accent, a fixed type scale) is built as Sprint 9 (Sprints/09-queue-cleanup.md) and is awaiting review. An open point from the Sprint 7 review, how bookings and groups are demarcated on the map, is still parked. README.md is the handoff: how to run it and the demo script.

10. Production context — Oracle APEX

The real application's front end is built in Oracle APEX. The prototype's UI patterns, especially the floor-plan map, must be things that can be rebuilt in APEX.

The map should therefore be built as plain SVG shapes positioned from a coordinates table (one row per zone/slot: x, y, width, height, zone, status). Status colours and click behaviour should be simple. Do not use React-only map or diagram libraries.

In APEX this maps to a Dynamic Content region or a Template Component rendering SVG from a SQL query, with clicks opening a modal dialog page via a Dynamic Action. APEX's built-in Map region is for geographic maps and is not the right fit for an indoor floor plan. The cFMS unstuffing-start event would trigger a refresh of the queue region.
