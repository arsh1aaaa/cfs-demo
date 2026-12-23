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
- v10 (2026-12-21, Joseph's review of Sprint 10; built in Sprint 11):
  - Map colours: the recommended slot is **green**; the other slots the lot can go into are **white** (no colour); everything else stays black. Green for "other options" read as a second recommendation (§2, §3).
  - The slot sheet's button reads **Confirm** ("Confirm move" for a placed lot) instead of "Put <lot> here" (§2, §3).
  - The export job is shown in the **cFMS job format**, e.g. **Job# ICS010241200007**, so reviewers recognise it: on the lot card, in the slot sheet (above the note and button), on the map's job outline and in the map hint (§3, §5).
- v11 (2026-12-21, new user requirements after Sprint 11; built in Sprint 12):
  - **Find cargo.** A search box on the map finds cargo by **export booking number** or **export job number**. The matching slots are highlighted: one booking → its slot; one job → every slot holding any of its bookings (1 to n slots) (§2, §3).
  - **Slot contents.** Tapping a slot that holds cargo lists the bookings inside it (§3).
  - **Location map without a container.** A "Location map" button on the cFMS tally screen opens the map for finding cargo and viewing slots, with no container to place (§2, §3).
  - **Booking numbers are now shown**, in search results and the slot contents list only; still not on the lot cards or map labels. This replaces v9's "never shown" (§3).
  - **Number formats follow cFMS samples:** the export job is **ECS** (ECS010 + YY + MM + 5-digit sequence, e.g. ECS010261200007; the ICS prefix belongs to the import side), and each cargo item gets an **export booking** in the format G + SIN + POD's 3-letter location code + YY + MM + 5-digit sequence, e.g. GSINJKT261200101 (sample from cFMS: GSINUKB260900552) (§4).
  - **Cargo already in the warehouse is seeded** with dummy jobs and bookings, including the sample job ECS010260800046 (5 bookings in 3 slots, POD Kobe, JPUKB, one of them GSINUKB260900552), so search works before anything is placed (§4).
- v12 (2026-12-22, user testing feedback; to be built in Sprint 13):
  - **Overview-mode map colours.** When no lot is selected (after all lots are placed, or when browsing the map without a container), the map colours change: **white** = slot has cargo in it (occupied or partly available); **green** = slot is completely empty. This replaces the previous black/white scheme (black = full, white = has room). Tapping any white slot shows its contents (job numbers and booking numbers) in the slot sheet. The map becomes an overview of what is where, rather than showing what is full (§3).
  - **Find mode** keeps its own colours (amber for matched slots). The placing-mode colours (green = recommended, white = can go, black = not available) are unchanged (§3).
- v13 (2026-12-22, meeting feedback; to be built in Sprint 14):
  - **Phone layout for the tally clerk.** The tally clerk uses a phone, not a tablet. Below a breakpoint (≤ 768 px) the place-cargo and location-map screens switch to a stacked layout: a compact lot strip at the top (expandable to see all cards) and a full-width map below. The warehouse map is split into two tabs, **West** and **East**, along the central dividing wall (the site is two separate buildings). Each half is pinch-to-zoom. The slot sheet slides up as a bottom sheet. The tablet layout (≥ 769 px, side-by-side map + lot cards, single map) stays as-is (§2, §3).
  - **CFS menu mock and CFS - Cargo Tracking.** The prototype's landing page becomes a mock of the cFMS Operations menu (a grid of coloured gear-icon tiles matching the real cFMS). Only two tiles respond: **CFS Tally - Import** opens the existing CFS Import Tally mock (the tally clerk's entry point), and **CFS - Cargo Tracking** opens the Location Map in browse mode (the office staff's entry point for finding cargo by export booking). The other tiles are drawn but inert (§2, §3).
  - **Confirmed:** the Generate location plan button stays on the CFS Tally – Import → Tally – Cargo page (the import side), since the tally clerk is dealing with imported containers. Office staff enter through CFS - Cargo Tracking and mainly search export bookings. Neither changes existing functionality (§2).
- v14 (2026-12-22, user feedback on forklift corrections; to be built in Sprint 15):
  - **Update cargo location.** When the forklift driver drops cargo at a different location than what was assigned, the tally clerk needs to correct the record. The entry point is the same: CFS Tally – Import → container → cargo item → Generate location plan. But if the container's lots are already placed, the view is different: the map highlights where each lot currently is (its assigned slot), and the lot card shows the current location. The clerk selects a lot and taps **Update Location** to enter free-pick mode: all slots become tappable with no rules colouring (no green/white/black, no recommendations). The clerk taps the slot where the cargo actually ended up, confirms, and the record is updated. No rules engine — the cargo is already physically there (§2, §3).
- v15 (2026-12-23, tally clerk view refinements; to be built in Sprint 16):
  - **Phone map: stacked maps replace tabs.** The two half-maps (West and East) scroll vertically instead of switching with tabs. Fewer taps for the clerk (§3).
  - **Search hidden from place-cargo view.** The "Find booking or job no." input appears only in browse mode (Location Map). The clerk placing cargo from a specific container does not need it (§3).
  - **Booking numbers replace export job ID.** Lot cards, strip bar, hint text and the slot sheet show booking number(s) + destination + CBM instead of "Job# ECS…". The export job drives the allocation logic but the clerk does not need to see it; they enter through cFMS for a specific booking (§2, §3).
  - **Multi-slot placement.** When a lot's cargo does not fit in one slot, the clerk places it across multiple slots one at a time. Each confirmation records the CBM for that slot; a progress indicator shows placed vs remaining CBM; the rules engine re-runs for the remaining amount. "Splitting one lot across two slots" moves from out-of-scope to in-scope (§2, §3, §6).
  - **Map hides non-cargo areas in place-cargo view.** Dock, staging, office, HRS and kiosk are hidden; only warehouse cargo areas (CB, 2TR, ODD, LC, LL) are shown. Building outline, central wall, column grid and compass stay. Browse/Location Map mode keeps everything (§3).

1. Purpose

Build a clickable, local-only prototype that demonstrates the baseline AI-assisted cargo location planning concept for CFS. It will be demoed live (screen-share or in person) to Wei Min (Head of IT) and to warehouse users for touch-and-feel feedback.

This is not production software and will not integrate with real cFMS. Fidelity goal: it should feel real enough that a reviewer can genuinely interact with it and form an opinion, not just click through static screens.

2. The narrative the demo must tell

Allocation is live and happens during tally. There is no reliable list the day before of which containers will be unstuffed. When a container is unstuffed, the tally clerk records each cargo item in cFMS (CFS Import Tally): its quantity, condition and cargo type (general, oversized, long length). From there the clerk asks for a location for that container's cargo.

Two users (v13): the **tally clerk** on the floor with a phone (portrait, responsive layout: the map splits into West and East halves, pinch-to-zoom), and **office staff** at a desk (tablet or desktop, the existing landscape layout). The screens must be clean, with big tap targets and very little text.

The flow the demo walks through:

1. CFS Import Tally (mock of the cFMS screen). The clerk picks the container being unstuffed (in the prototype, from the containers in the dummy data). The screen lists every cargo item unstuffed from it, as cFMS does: B/L, POD, quantity, weight and M3, FDEST, consignee, and the tally status and cargo type.
2. Tally – Cargo (mock of the per-item cFMS screen, a pop-up over the tally list). The clerk opens one cargo item. In the bottom button row, next to Save, is the new "Generate location plan" button, added by this project.
3. Place cargo. Generate location plan opens the floor map for all the cargo unstuffed from that container, not only the one item. The system groups the container's cargo into lots (cargo with the same POD and export job goes together) and recommends one slot per lot, worked out by the real rules engine (§5) against the latest slot state. The lot containing the item the clerk came from is selected first. The map hides non-cargo areas (dock, staging, office, HRS, kiosk) so the clerk sees only warehouse cargo areas (v15).
   - One lot is selected at a time. Tapping another lot card switches to it, and after a placement the next unplaced lot is selected.
   - Each lot card shows its booking number(s), destination and CBM (v15). The export job ID is not shown to the clerk.
   - On the map, the selected lot's recommended slot is green, and the other slots it can go into are white. While the lot's POD areas still have a slot that fits, only slots in those areas are offered; areas no POD holds are offered only when they are full, and another POD's area only as a last resort.
   - Placing: the clerk taps the slot on the map where the cargo goes (normally the recommended one) and taps "Confirm" in the slot sheet. There is no separate Placed button.
   - Multi-slot placement (v15): when a lot's CBM exceeds any single slot's available CBM, the clerk places it across multiple slots one at a time. Each confirmation records the CBM for that slot; a progress indicator shows how much is placed vs remaining; the rules engine re-runs for the remaining CBM to recommend the next slot. The lot is done when all CBM is placed.
   - Why this slot: when the clerk taps a slot, the slot sheet shows a short note (AI-generated in production, labelled just "Note") explaining the choice (for example why it's recommended, or why another slot is a better fit). It's not on the lot card.
4. When every lot of the container is placed, the clerk goes back to the tally screen. The placements are recorded in cFMS straight away and become part of the live slot state, so the next container's recommendations take them into account (for example, the next lot of the same export job is recommended next to the first).

Finding cargo (v11). On the map, the clerk can search by export booking number or export job number (any part, from 4 characters; matches are listed to tap). Choosing one highlights the slots holding that cargo: one slot for a booking, every slot holding any of the job's bookings for a job. Tapping a slot that holds cargo lists the bookings inside it. The map can also be opened without a container, from a "Location map" button on the cFMS tally screen, just to find cargo and look into slots.

Moving a placed lot. The clerk re-enters the container's map (Generate location plan again). Placed lots show their current slot; the clerk selects one, taps the new slot and confirms "Confirm move". The rules engine still applies (green/white/black colouring).

Updating a cargo location (v14). When all of a container's lots are already placed and the clerk opens Generate location plan, the map highlights where each lot currently is. This covers the scenario where the forklift driver drops cargo at a different location than what was assigned. The clerk selects a lot and taps "Update Location" to enter free-pick mode: all slots become tappable with no rules colouring, because the cargo is already physically there and the clerk is correcting the record to match reality. The clerk taps the actual slot and confirms.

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

Landscape tablet layout (≥ 769 px). Big tap targets, minimal text, no dense tables on our own screens. Phone layout (≤ 768 px, v13): stacked, with the map split into two vertically scrolling halves, West on top and East below (v15, replaces tabs).

CFS Operations menu (v13, the new landing page). A mock of the cFMS Operations menu: a 4-column grid of tiles, each with a coloured gear icon and a label, matching the real cFMS styling. Two tiles respond: **CFS Tally - Import** (opens the existing CFS Import Tally mock) and **CFS - Cargo Tracking** (opens the Location Map browse mode). The rest are drawn but inert.

Header. App name and a link to the Rules view. No clock and no "Next event". The cFMS tally mock's bar also gets a "Location map" button (v11).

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

Everything else looks real but doesn't respond. Each item gets believable dummy values for these fields. The BKG line is shown here because this copies a cFMS screen; from v15, booking numbers appear on the lot cards and slot sheet (replacing the export job ID), and in search results and slot contents (v11).

Place cargo. Opened from Generate location plan.
- Tablet (≥ 769 px): left: the floor-plan map, whole floor. Right: one card per cargo lot.
- Phone (≤ 768 px, v13/v15): top: a compact lot strip (the selected lot's card; tap to expand all cards). Below: the map, split into two vertically scrolling halves (West on top, East below — v15, replaces tabs), each showing half the warehouse, full-width. The slot sheet slides up as a bottom sheet over the map.
- Right (tablet) / lot strip (phone): one card per cargo lot. Each card shows the booking number(s) (e.g. GSINJKT261200101; all bookings listed if more than one), the POD destination chip, the CBM, the cargo type where it matters, and "Recommended: CB2-02" as plain text (v15, replaces export job ID). Local cargo shows "Local cargo"; lots with no POD show "POD not set". A placed lot shows "✓ In CB2-02". On phone, the strip bar shows the first booking number + "+N" if more than one, for compactness. No "Why this slot" link: the explanation is in the slot sheet. The selected card is highlighted; tapping a card selects it, including a placed one (to move it). No Placed button.
- **Multi-slot placement (v15).** When a lot's CBM exceeds the available CBM of any single slot, the clerk places it across multiple slots. After each confirmation, the lot card shows a progress indicator ("8 of 20 CBM placed") and lists the slots used so far. The rules engine re-runs for the remaining CBM. Slots already holding part of this lot are highlighted on the map. The lot is done when all CBM is placed.
- A back control returns to the tally screen. When all lots are placed the screen says so.
- **Update location mode (v14).** When all lots are already placed on entry (the container was processed earlier), each lot card shows its current slot and an "Update Location" action. Tapping it enters free-pick mode: the map drops all rules colouring (no green/white/black) and all slots become tappable. The lot's current slot is highlighted. The clerk taps the slot where the cargo actually is and confirms. No rules engine — the clerk is correcting the record to match where the forklift actually put the cargo.
- **No search box in place-cargo view (v15).** The search is only in the Location Map (browse mode).

Location map (v11). The same map screen opened from the "Location map" button on the cFMS tally screen, with no container: no lot cards and nothing to place. The right panel says "Find cargo" with the search box results; the map shows the overview-mode colours (white = has cargo, green = completely empty); tapping a slot shows its contents (job numbers and booking numbers) and the correction link.

Slot sheet. Opened by tapping any slot on the place-cargo map. Nothing is placed until the clerk taps the button in it, so a mis-tap on the map is harmless. What it shows depends on the slot:
- At the top of the sheet, under the slot id: the lot it is for, showing the booking number(s) with the POD chip (v15, replaces "Job#: ECS…"). Local cargo shows "Local cargo"; a lot with no POD shows "POD not set".
- A slot the selected lot can go into: a short **note** (one or two lines, labelled just "Note": the clerk doesn't need to know it is AI-generated) explaining the choice, then a big "Confirm" button ("Confirm move" if the lot is already placed), and below it a small "Something wrong with this slot?" link. Examples:
  - Recommended slot: "Best fit. CB2 is held by IDJKT, and this slot sits next to the rest of EJ-2412-007."
  - Another green slot: "Fine for IDJKT cargo, in IDJKT's own area. CB2-02 is a closer fit."
  - In the prototype the remark is built from the rules engine's reasons (the same logic that picked the slot), with no model call. In production a model would write it from the same rule results.
- A slot it can't go into: a one-line reason (for example "Holds MYPKG cargo: different PODs never share a slot", "Too small: 8 of 11.5 CBM", or "MYPKG's own area still has room"), and the same small link.
- **Slot contents** (v11): any slot holding cargo lists the bookings inside it, one row each: export booking no., export job no. (or "Job not opened"), POD, quantity and package type, and M3. In find mode, the searched bookings are highlighted in the list. When a lot is selected for placing, the list sits under the slot status, above the Note and the Confirm button.
- When every lot of the container is placed and none is selected: the sheet goes straight to the correction.
"Something wrong with this slot?" opens the correction inside the same sheet: what is actually there (the four corrections in §2), then a one-tap reason, then Save. A corrected slot offers Undo.

Floor-plan map, one component:
- Drawn from the users' layout plan ("CFS Layout plan (002).docx"): the building outline on its 12 m column grid, the dock along the north wall (truck bays), and each zone drawn in its real position.
- On phone (v13/v15): the map is split at the central dividing wall into **West** and **East**, shown as two vertically scrolling halves (West on top, East below — v15, replaces tabs). On tablet the full map is shown as one piece, as before.
- Allocatable zones are divided into slots. Non-storage areas are drawn for orientation but are never allocation targets: STAGE, KIOSK, the office, and HRS.
- **Tally clerk view (v15):** in place-cargo mode, the map hides non-cargo areas (dock/truck bays, staging, office, HRS, kiosk) and crops the viewBox tighter. Only warehouse cargo areas are shown (CB, 2TR, ODD, LC, LL). The building outline, central wall, column grid and compass stay. In browse/Location Map mode (office staff), everything remains visible.
- Colours, kept deliberately simple:
  - With a lot selected, only three colours:
    - Green: the recommended slot, with its id and free CBM. It pulses, and its area has a green dashed outline.
    - White: another slot the lot can go into, with its id and free CBM ("14 CBM free" for a partly filled slot).
    - Black: every other slot (full, blocked, or free but not offered). It carries no text at all.
    - The one exception: when moving a placed lot, its current slot keeps its id and a blue outline.
  - With no lot selected (overview mode, e.g. all placed, or browsing without a container):
    - Green: a completely empty slot, with its id and total CBM.
    - White: a slot that has cargo in it (occupied or partly available), with its id. Tapping it opens the slot sheet showing the job numbers and booking numbers inside.
    - Partly available slots are white (they have cargo), not green; the free CBM is shown in the slot sheet.
    - Slots holding this container's lots show the lot label.
- POD bands and area outlines appear only under areas that contain an offered (green or white) slot. Other areas get neither. The export-job outline shows for the selected lot's job. In browse/Location Map mode, landmarks (DOCK, STAGE, OFFICE, KIOSK, HRS) stay hatched and labelled for orientation; in place-cargo mode they are hidden (v15).
- Tapping a black slot still opens the slot sheet: the reason it's not available, plus the correction link.
- The legend changes by mode: with a lot selected, Recommended / Can go here / Not available; in overview mode, Has cargo / Empty; in find mode, Found / Has cargo / Empty. There are no POD chips.
- Built as plain SVG driven by a coordinates table (see §10).

Rules view. A static read-only list:
1. Zone eligibility — long-length cargo → Long Length Storage (LL); over-height / odd-size cargo → Odd Size (ODD); local cargo (POD Singapore) → Local Cargo (LC); all other cargo → Cargo Bay (CB) or 2 Tier Rack (2TR).
2. Lot fits slot — each lot takes one or more slots that can hold its cargo (by CBM; v15 allows multi-slot placement when no single slot has enough room); cargo for different PODs never shares a slot.
3. POD & job grouping — each area is held by one POD. A lot goes to an area already held by its POD; otherwise to an area no POD holds; it shares another POD's area only when nothing else fits, and the screen says so. Within the area, lots of the same export job go in adjacent slots. Lots with no export job yet go to their POD's area without a job group. Lots with no POD are placed by cargo type only, never claim an area, and never go into a partly filled slot.
4. Tie-breaker between suitable slots — placeholder, "to be defined with users".

Not shown: the export job ID on the lot cards or in the clerk-facing UI (v15, replaced by booking numbers); booking counts; the assignment table; the rule trace; the Reviewer panel; the Ask AI panel; the live queue and the "Next event" clock.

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

Containers and cargo items. Each cargo item (one B/L, called a booking in the engine) carries a POD (port of discharge, a UN/LOCODE such as MYPKG; may be missing), an FDEST (final destination, shown for information), an export job number in the cFMS format, ECS010 + YY + MM + a 5-digit sequence, e.g. ECS010261200007 (may be missing), an export booking number in the cFMS format, G + SIN + the POD's 3-letter location code + YY + MM + a 5-digit sequence, e.g. GSINJKT261200101 (none for local cargo or cargo with no POD), quantity and package type, weight, M3, consignee, and the cargo type and tally status recorded at tally. Booking numbers appear only in search results and slot contents (v11). There is no outgoing container number. The dataset covers:
- One LCL container with 2–3 bookings consolidated into one lot.
- One LCL container carrying cargo for two PODs, so it splits into two lots.
- One export job whose lots come from two different incoming containers that unstuff at different times, so the second is suggested next to the first and they are drawn as one job group.
- Lots with a POD but no export job yet.
- One cargo item with no POD.
- Partly available slots holding another POD's cargo, so "different PODs never share a slot" is visible.
- Existing cargo in some occupied slots (from earlier days), with dummy jobs and bookings so search and slot contents work from the start. It includes the cFMS sample job ECS010260800046: 5 bookings in 3 slots, POD Kobe (JPUKB), one of them the sample booking GSINUKB260900552.
- One long-length booking that must go to LL, one over-height / odd-size booking that must go to ODD, and one local cargo booking (POD Singapore, SGSIN) that must go to LC.

Demo order. The containers are listed in the tally screen's container selector in an order that makes the happy flow demoable end to end (the first container of job ECS010261200007 before the second) without any container running out of space. The scripted event timeline from Sprint 7 is no longer used.

5. Rules engine, and the parked AI flow

The rules engine is real, not cosmetic. It implements the ordered rules (zone eligibility → lot fits slot → POD & job grouping → tie-breaker) against the dummy data and the live slot state, including the clerk's corrections and every lot placed so far. Suggestions are computed per container, when it is opened, not as a whole-day plan. The "why this slot" line comes from the same logic and is not hard-coded.

Parked in v6: "AI suggests reallocation". The simulated Ask AI flow built in Sprints 4–6 (one box, rehearsed prompts, understood / checked / suggestion cards, rules-validated, never whole-plan replanning) is not shown to the clerk. The code stays in the repo for when a planner role or an override assistant returns. Its design is recorded in Sprints/04 and Sprints/06.

6. Explicitly out of scope for this prototype
- No real cFMS integration, no login/auth, no backend/database. The cFMS tally screens and the live slot state are simulated.
- No live model or API call.
- No planner, reviewer, office or sorting-clerk role. Tally-clerk-only.
- No next-day or whole-day plan, and no multi-day or vessel-level transshipment planning.
- No outgoing container numbers. They are assigned on the day of packing.
- Parked for the happy-flow version: Ask AI, Hold: no space, and warnings when an export job is linked to an already-placed lot. (Moving a placed lot is in scope from v9; splitting a lot across multiple slots is in scope from v15.)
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

Sprints 1–6 built and committed the batch, next-day flow (see the Sprints/ folder). v6 (live, clerk-only, simplified screens) is built as Sprint 7 (Sprints/07-live-clerk-flow.md); the decisions made while building it are listed there. v7 (one tap flow on the map, no "Other" mode) is built as Sprint 8 (Sprints/08-map-tap-flow.md). v8 (no placed-today list on the queue, no card accent, a fixed type scale) is built as Sprint 9 (Sprints/09-queue-cleanup.md). v9 (start from the cFMS tally screens, POD naming, black/green/blue map, no Placed button, moving placed lots) is built as Sprint 10 (Sprints/10-tally-entry-and-map.md) and is awaiting review; the decisions made while building it are listed there. This includes review change 10b, a closer copy of the Tally – Cargo screen. Review change 10c (black-only map, AI remark in the slot sheet) is built too. Sprint 10 is committed. v10 (Joseph's review: green recommended / white options, Confirm button, cFMS job numbers) is built as Sprint 11 (Sprints/11-josephs-review.md); the decisions made while building it are listed there (committed). v11 (find cargo by booking or job number, slot contents, a Location map entry, ECS job and GSIN booking formats, seeded existing cargo) is built as Sprint 12 (Sprints/12-find-cargo.md) and is awaiting review; the decisions made while building it are listed there. The earlier open point about demarcating bookings on the map is closed: booking numbers are not shown. v12 (overview-mode map colours: white = has cargo, green = empty; replaces black = full, white = has room) is built as Sprint 13 (Sprints/13-overview-map.md) and is awaiting review. v13 (phone layout with West/East map split, CFS menu mock with CFS - Cargo Tracking for office staff) is built as Sprint 14 (Sprints/14-phone-and-menu.md) and is awaiting review. v14 (update cargo location: when all lots are already placed, free-pick mode with no rules to correct the record after the forklift drops cargo at a different location) is built as Sprint 15 (Sprints/15-update-cargo-location.md) and is awaiting review. v15 (tally clerk view refinements: booking numbers replace export job ID, multi-slot placement, map hides non-cargo areas, phone stacked maps replace tabs, search hidden from place-cargo) is planned as Sprint 16 (Sprints/16-tally-clerk-refinements.md). README.md is the handoff: how to run it and the demo script.

10. Production context — Oracle APEX

The real application's front end is built in Oracle APEX. The prototype's UI patterns, especially the floor-plan map, must be things that can be rebuilt in APEX.

The map should therefore be built as plain SVG shapes positioned from a coordinates table (one row per zone/slot: x, y, width, height, zone, status). Status colours and click behaviour should be simple. Do not use React-only map or diagram libraries.

In APEX this maps to a Dynamic Content region or a Template Component rendering SVG from a SQL query, with clicks opening a modal dialog page via a Dynamic Action. APEX's built-in Map region is for geographic maps and is not the right fit for an indoor floor plan. The "Generate location plan" button on the cFMS Tally – Cargo page would open the place-cargo page for that container.
