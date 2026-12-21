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
- v9 (2026-12-21, after the user review of Sprint 9; built in Sprint 10):
  - The flow starts from cFMS, not from a queue. The tally clerk opens a container in the CFS Import Tally screen, opens a cargo item (Tally – Cargo), and taps a new "Generate location plan" button at the bottom of that per-item screen. That opens the map for all the cargo unstuffed from the container. The live queue and the "Next event" clock are hidden; the prototype opens on a mock of the cFMS tally screens (§2, §3).
  - "Destination" is renamed POD (port of discharge) everywhere. POD is the grouping key; FDEST is shown as information only (§2, §3, §4).
  - The map shows only the useful choices: while the lot's POD areas have a slot that fits, only those slots are offered; then unclaimed areas; shared areas last (§2, §3).
  - The "Placed" button is removed. The clerk places cargo only by tapping the slot on the map and confirming. The card names the recommended slot as plain text (§2, §3).
  - Map colours are simplified: black = no room (occupied, full or blocked), green = a slot this cargo can go into, blue = the recommended slot. Other free slots are neutral. POD bands under each area stay (§3).
  - A placed lot can be moved: re-entering the container's map, the clerk selects the lot, taps a new slot and confirms (§2).
  - Booking numbers are never shown, and the "n bookings" count is removed. The export job still drives grouping (§3).
  - Correcting a wrongly marked slot is, in production, the sorting clerk's job, not the tally clerk's. The prototype keeps "Something wrong with this slot?" as is (§2).
  - Review change (after the Sprint 10 walkthrough, folded into Sprint 10): the Tally – Cargo mock is rebuilt to look like the real cFMS screen. It is a pop-up over the dimmed tally list, with the header table, the photo buttons, the item fields and the T1–T21 package breakdown. Generate location plan sits next to Save, in cFMS blue, so it isn't mistaken for a second Save. The BKG line is shown on this mock only, because it copies a cFMS screen; booking numbers still never appear on our own screens (§2, §3).
  - Review change 10c (after the 10b walkthrough, folded into Sprint 10): the map shows only what matters to the selected lot. Any slot it can't go into is black, whether full or just not offered (no more grey), and black slots carry no text. POD bands and area outlines show only under areas with a blue or green slot; landmarks (DOCK, STAGE, OFFICE, KIOSK, HRS) stay. "Why this slot?" leaves the lot card; instead, tapping a slot shows a short AI remark in the slot sheet explaining the choice. In the prototype the remark is written from the rules engine's result (no model call) (§2, §3).

1. Purpose

Build a clickable, local-only prototype that demonstrates the baseline AI-assisted cargo location planning concept for CFS. It will be demoed live (screen-share or in person) to Wei Min (Head of IT) and to warehouse users for touch-and-feel feedback.

This is not production software and will not integrate with real cFMS. Fidelity goal: it should feel real enough that a reviewer can genuinely interact with it and form an opinion, not just click through static screens.

2. The narrative the demo must tell

Allocation is live and happens during tally. There is no reliable list the day before of which containers will be unstuffed. When a container is unstuffed, the tally clerk records each cargo item in cFMS (CFS Import Tally): its quantity, condition and cargo type (general, oversized, long length). From there the clerk asks for a location for that container's cargo.

The user is the tally clerk, standing on the floor with a landscape tablet. The screens must be clean, with big tap targets and very little text. The prototype is tally-clerk-only for now.

The flow the demo walks through:

1. CFS Import Tally (mock of the cFMS screen). The clerk picks the container being unstuffed (in the prototype, from the containers in the dummy data). The screen lists every cargo item unstuffed from it, as cFMS does: B/L, POD, quantity, weight and M3, FDEST, consignee, and the tally status and cargo type.
2. Tally – Cargo (mock of the per-item cFMS screen, a pop-up over the tally list). The clerk opens one cargo item. In the bottom button row, next to Save, is the new "Generate location plan" button, added by this project.
3. Place cargo. Generate location plan opens the floor map for all the cargo unstuffed from that container, not only the one item. The system groups the container's cargo into lots (cargo with the same POD and export job goes together) and recommends one slot per lot, worked out by the real rules engine (§5) against the latest slot state. The lot containing the item the clerk came from is selected first.
   - One lot is selected at a time. Tapping another lot card switches to it, and after a placement the next unplaced lot is selected.
   - On the map, the selected lot's recommended slot is blue, and the other slots it can go into are green. While the lot's POD areas still have a slot that fits, only slots in those areas are offered; areas no POD holds are offered only when they are full, and another POD's area only as a last resort.
   - Placing: the clerk taps the slot on the map where the cargo goes (normally the recommended one) and confirms "Put <lot> here" in the slot sheet. There is no separate Placed button.
   - Why this slot: when the clerk taps a slot, the slot sheet shows a short note (AI-generated in production, labelled just "Note") explaining the choice (for example why it's recommended, or why another slot is a better fit). It's not on the lot card.
4. When every lot of the container is placed, the clerk goes back to the tally screen. The placements are recorded in cFMS straight away and become part of the live slot state, so the next container's recommendations take them into account (for example, the next lot of the same export job is recommended next to the first).

Moving a placed lot. If cargo ended up somewhere other than where it was recorded, the clerk re-enters the container's map (Generate location plan again). Placed lots show their current slot; the clerk selects one, taps the new slot and confirms "Move <lot> here".

Live slot state. The map always shows the latest location state from cFMS (simulated in the prototype). If a slot is wrongly marked, it can be corrected from the slot sheet ("Something wrong with this slot?"):
- Actually occupied
- Partly available (enter the free CBM)
- Blocked (reason: uncleared cargo / equipment / damage / reserved)
- Actually free

The correction takes effect immediately, including on the recommendations for the container in hand. In production this correction is done by the sorting clerk, not the tally clerk; the prototype keeps it in the slot sheet for the demo.

Data issues are shown on the lot itself. A lot whose cargo has no POD is tagged "POD not set" and placed by cargo type only. POD Singapore (SGSIN) means local cargo, which never has an export job. Any other POD means transshipment cargo; if it has no export job number, the export job simply hasn't been opened yet. Neither case is flagged.

A separate Rules view (read-only, linked from the header) lists the active allocation rules, in order, in plain language.

Superseded flows. Sprints 1–6 built a batch, next-day flow; Sprints 7–9 built a live queue driven by unstuffing-start events. Both are replaced by the flow above. Their code may be reused (the rules engine, the map, the slot sheet); the queue screen is kept in the code but hidden.

3. Screens to build

Landscape tablet layout. Big tap targets, minimal text, no dense tables on our own screens.

Header. App name and a link to the Rules view. No clock and no "Next event".

CFS Import Tally (mock). A simplified copy of the cFMS screen, in its styling (navy header bar "CFS IMPORT TALLY", container line, two columns "Tally" and "Cargo List"). One row per cargo item: on the left the cargo type and item number with the tally status (e.g. OK); on the right a teal block with B/L, POD / Qty, WT / M3, FDEST, CNEE. A container selector at the top switches between the dummy containers. Tapping an item opens Tally – Cargo. Only what the demo needs is reproduced; the other cFMS fields are not.

Tally – Cargo (mock). A close copy of the per-item cFMS screen, laid out as in the real one (screenshot from the user, 2026-12-21). It is a pop-up over the dimmed CFS Import Tally list, with a light-blue "TALLY – CARGO" bar and a close ×.
- Fixed at the top:
  - The header table: ITEM n, then BKG, B/L, CNEE and a yellow REMARKS line.
  - Rows for POD / M3 / WT, then cargo type, QTY and PKG TYPE, with the manifest (MN) and actual (ACT) columns.
  - INSTR TO CLERK, the tally status (e.g. OK), and the "Take or Upload Photo" bar with its seven photo buttons.
- Scrolls inside the pop-up: Actual Item No, Actual Package Type, Description, Marking, Class / Before / Battery checkboxes, Additional Marking, Cargo Remarks, Port Mark, IPPC Stamp (NULL / Yes / No), and the Package Breakdown T1–T21 with a total.
- Fixed at the bottom:
  - Row 1: the green Save, with Generate location plan next to it in the empty right half. Generate is in cFMS blue so it isn't read as a second Save, with a small note that it opens the plan for all cargo in the container.
  - Row 2: ‹‹ Prev | Next ›› | Back →.

What responds:
- Back and × return to the tally list.
- Prev / Next step through the container's items.
- Save shows "Saved (mock)".
- Generate location plan opens the map.

Everything else looks real but doesn't respond. Each item gets believable dummy values for these fields. The BKG line is shown here because this copies a cFMS screen; booking numbers never appear on the map screens.

Place cargo. Opened from Generate location plan.
- Left: the floor-plan map, whole floor, coloured as described under "Floor-plan map".
- Right: one card per cargo lot. Each card shows the export job (or "Export job not opened" / "Local cargo"), the POD, the CBM, the cargo type where it matters, and "Recommended: CB2-02" as plain text. A placed lot shows "✓ In CB2-02". A "POD not set" tag where it applies. No "Why this slot" link: the explanation is in the slot sheet. The selected card is highlighted; tapping a card selects it, including a placed one (to move it). No Placed button.
- A back control returns to the tally screen. When all lots are placed the screen says so.

Slot sheet. Opened by tapping any slot on the place-cargo map. Nothing is placed until the clerk taps the button in it, so a mis-tap on the map is harmless. What it shows depends on the slot:
- A slot the selected lot can go into: a short **note** (one or two lines, labelled just "Note": the clerk doesn't need to know it is AI-generated) explaining the choice, then a big "Put <lot> here" button ("Move <lot> here" if the lot is already placed), and below it a small "Something wrong with this slot?" link. Examples:
  - Recommended slot: "Best fit. CB2 is held by IDJKT, and this slot sits next to the rest of EJ-2412-007."
  - Another green slot: "Fine for IDJKT cargo, in IDJKT's own area. CB2-02 is a closer fit."
  - In the prototype the remark is built from the rules engine's reasons (the same logic that picked the slot), with no model call. In production a model would write it from the same rule results.
- A slot it can't go into: a one-line reason (for example "Holds MYPKG cargo: different PODs never share a slot", "Too small: 8 of 11.5 CBM", or "MYPKG's own area still has room"), and the same small link.
- Holding cargo placed today: what is in it.
- When every lot of the container is placed and none is selected: the sheet goes straight to the correction.
"Something wrong with this slot?" opens the correction inside the same sheet: what is actually there (the four corrections in §2), then a one-tap reason, then Save. A corrected slot offers Undo.

Floor-plan map, one component:
- Drawn from the users' layout plan ("CFS Layout plan (002).docx"): the building outline on its 12 m column grid, the dock along the north wall (truck bays), and each zone drawn in its real position.
- Allocatable zones are divided into slots. Non-storage areas are drawn for orientation but are never allocation targets: STAGE, KIOSK, the office, and HRS.
- Colours, kept deliberately simple:
  - With a lot selected, only three colours:
    - Blue: the recommended slot, with its id and free CBM.
    - Green: another slot the lot can go into, with its id and free CBM ("14 CBM free" for a partly filled slot).
    - Black: every other slot (full, blocked, or free but not offered). It carries no text at all.
    - The one exception: when moving a placed lot, its current slot keeps its id and a blue outline.
  - With no lot selected (e.g. all placed), full slots are black with no text. Slots with room are white with their id and free CBM, and the slots holding this container's lots show the lot label.
- POD bands and area outlines appear only under areas that contain a blue or green slot. Other areas get neither. The export-job outline shows for the selected lot's job. Landmarks (DOCK, STAGE, OFFICE, KIOSK, HRS) stay hatched and labelled for orientation.
- Tapping a black slot still opens the slot sheet: the reason it's not available, plus the correction link.
- The legend: Recommended, Can go here, Not available. There are no POD chips.
- Built as plain SVG driven by a coordinates table (see §10).

Rules view. A static read-only list:
1. Zone eligibility — long-length cargo → Long Length Storage (LL); over-height / odd-size cargo → Odd Size (ODD); local cargo (POD Singapore) → Local Cargo (LC); all other cargo → Cargo Bay (CB) or 2 Tier Rack (2TR).
2. Lot fits slot — each lot takes one slot that can hold its cargo (by CBM); cargo for different PODs never shares a slot.
3. POD & job grouping — each area is held by one POD. A lot goes to an area already held by its POD; otherwise to an area no POD holds; it shares another POD's area only when nothing else fits, and the screen says so. Within the area, lots of the same export job go in adjacent slots. Lots with no export job yet go to their POD's area without a job group. Lots with no POD are placed by cargo type only, never claim an area, and never go into a partly filled slot.
4. Tie-breaker between suitable slots — placeholder, "to be defined with users".

Not shown: booking numbers or booking counts, the assignment table, the rule trace, the Reviewer panel, the Ask AI panel, the live queue and the "Next event" clock.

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
- Slots: each allocatable zone is divided into slots along the column grid, named by zone (e.g. CB2-03). Each slot has an id, zone, map coordinates, max CBM, current status (free / occupied / partly available, with available CBM), and an approximate m² for reference. Capacity is in CBM to match the booking data. Occupied and partly available slots may record the POD of the cargo already there. That cargo holds its area for that POD.
- HRS is drawn but never allocated to. There is no dangerous-goods rule in this baseline.
- Open question, recorded rather than decided: the two LL areas in the truck-bay strip at the top of the plan may be outdoor/covered LL storage or a labelling slip. They are shown as LL in the prototype, and this needs confirming with users.

Containers and cargo items. Each cargo item (one B/L, called a booking in the engine) carries a POD (port of discharge, a UN/LOCODE such as MYPKG; may be missing), an FDEST (final destination, shown for information), an export job number (may be missing), quantity and package type, weight, M3, consignee, and the cargo type and tally status recorded at tally. Booking numbers are kept in the data but never shown. There is no outgoing container number. The dataset covers:
- One LCL container with 2–3 bookings consolidated into one lot.
- One LCL container carrying cargo for two PODs, so it splits into two lots.
- One export job whose lots come from two different incoming containers that unstuff at different times, so the second is suggested next to the first and they are drawn as one job group.
- Lots with a POD but no export job yet.
- One cargo item with no POD.
- Partly available slots holding another POD's cargo, so "different PODs never share a slot" is visible.
- One long-length booking that must go to LL, one over-height / odd-size booking that must go to ODD, and one local cargo booking (POD Singapore, SGSIN) that must go to LC.

Demo order. The containers are listed in the tally screen's container selector in an order that makes the happy flow demoable end to end (the first EJ-2412-007 container before the second) without any container running out of space. The scripted event timeline from Sprint 7 is no longer used.

5. Rules engine, and the parked AI flow

The rules engine is real, not cosmetic. It implements the ordered rules (zone eligibility → lot fits slot → POD & job grouping → tie-breaker) against the dummy data and the live slot state, including the clerk's corrections and every lot placed so far. Suggestions are computed per container, when it is opened, not as a whole-day plan. The "why this slot" line comes from the same logic and is not hard-coded.

Parked in v6: "AI suggests reallocation". The simulated Ask AI flow built in Sprints 4–6 (one box, rehearsed prompts, understood / checked / suggestion cards, rules-validated, never whole-plan replanning) is not shown to the clerk. The code stays in the repo for when a planner role or an override assistant returns. Its design is recorded in Sprints/04 and Sprints/06.

6. Explicitly out of scope for this prototype
- No real cFMS integration, no login/auth, no backend/database. The cFMS tally screens and the live slot state are simulated.
- No live model or API call.
- No planner, reviewer, office or sorting-clerk role. Tally-clerk-only.
- No next-day or whole-day plan, and no multi-day or vessel-level transshipment planning.
- No outgoing container numbers. They are assigned on the day of packing.
- Parked for the happy-flow version: Ask AI, Hold: no space, splitting one lot across two slots, and warnings when an export job is linked to an already-placed lot. (Moving a placed lot is in scope from v9.)
- No full copy of the cFMS tally screens: the mocks reproduce only what the demo needs.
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
- Blue is only for actions and the suggested slot. POD colours stay on the chips and the area bands.

9. Status

Sprints 1–6 built and committed the batch, next-day flow (see the Sprints/ folder). v6 (live, clerk-only, simplified screens) is built as Sprint 7 (Sprints/07-live-clerk-flow.md); the decisions made while building it are listed there. v7 (one tap flow on the map, no "Other" mode) is built as Sprint 8 (Sprints/08-map-tap-flow.md). v8 (no placed-today list on the queue, no card accent, a fixed type scale) is built as Sprint 9 (Sprints/09-queue-cleanup.md). v9 (start from the cFMS tally screens, POD naming, black/green/blue map, no Placed button, moving placed lots) is built as Sprint 10 (Sprints/10-tally-entry-and-map.md) and is awaiting review; the decisions made while building it are listed there. This includes review change 10b, a closer copy of the Tally – Cargo screen. Review change 10c (black-only map, AI remark in the slot sheet) is built too. The earlier open point about demarcating bookings on the map is closed: booking numbers are not shown. README.md is the handoff: how to run it and the demo script.

10. Production context — Oracle APEX

The real application's front end is built in Oracle APEX. The prototype's UI patterns, especially the floor-plan map, must be things that can be rebuilt in APEX.

The map should therefore be built as plain SVG shapes positioned from a coordinates table (one row per zone/slot: x, y, width, height, zone, status). Status colours and click behaviour should be simple. Do not use React-only map or diagram libraries.

In APEX this maps to a Dynamic Content region or a Template Component rendering SVG from a SQL query, with clicks opening a modal dialog page via a Dynamic Action. APEX's built-in Map region is for geographic maps and is not the right fit for an indoor floor plan. The "Generate location plan" button on the cFMS Tally – Cargo page would open the place-cargo page for that container.
