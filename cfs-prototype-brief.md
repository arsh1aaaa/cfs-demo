CFS AI-Assisted Cargo Location Planning — Prototype Brief

Use this as the opening prompt for a fresh Claude Code session (it starts with zero memory of the discussion that produced this brief, so it needs to be self-contained).

Revision log
- v1: original brief.
- v2 (2026-12-09, after Sprint 1 review):
  - The home-screen steps are explicit daily user checkpoints, not a demo device (§2).
  - The warehouse model is rebuilt from the users' real layout plan, "CFS Layout plan (002).docx" (§3, §4).
  - Available space is shown as a floor-plan map instead of zone cards (§3).
  - Verify-space gains a correction feedback loop (§2, §3).
  - The production front end is Oracle APEX, so the map must be buildable there (§10).
- v3 (2026-12-09, after Sprint 3 review):
  - The AI reallocation feedback starts from one plan-level "Ask AI" box, not from selecting a container first. The reviewer can name a slot, a container or an area (§2, §3, §5).
  - One message may affect several containers, but only those in the slots or areas it names, and each suggested move is accepted separately. This is still not whole-plan replanning (§2, §5, §6).
  - The AI flow is a visible, simulated demonstration: what the AI understood, what it checked, what it suggests, shown on the map. The rules engine validates every suggestion (§5).
  - Approval stays individual, with an "Approve & next" step so the reviewer doesn't have to re-select each container (§2).
- v4 (2026-12-10, after reviewing the finished build):
  - A container that no slot can take can be put on "Hold: no space" with a reason, so the rest of the plan can still be approved and recorded. Previously one such container blocked the whole plan (§2, §3).
- v5 (2026-12-21, after the user walkthrough; built in Sprint 6):
  - The outgoing container number is dropped from planning. It is assigned only on packing day, after the export job is opened in cFMS, so it is not known the day before. The step 1 flag about an unconfirmed outgoing-container mapping was a false alarm and is removed (§2, §4).
  - Cargo is grouped by two keys. The first is the final transshipment destination, which is on the import booking. The second is the export job number, which exists only once an export job has been opened and linked to the import booking, so it is often missing the day before (§2, §5).
  - Each physical area (CB1, 2TR2 …) is held by one destination for the day. Areas are shared between destinations only when nothing else fits, and the plan says so. Within an area, lots of the same export job go in adjacent slots and are drawn on the map as a labelled group (§3).
  - The unit of allocation is the cargo lot, not the incoming container. A lot is the bookings from one incoming container that share a destination and export job. A container carrying cargo for two destinations becomes two lots in two slots (§2, §4).
  - Locations are labelled by export job and destination. The incoming container appears only as "Unstuffed from …" in the detail panel and the table (§3).
  - "Import and export never share a slot" is replaced by "different destinations never share a slot". A new rule 3, destination & job grouping, sits before the placeholder tie-breaker (§3, §5).

1. Purpose

Build a clickable, local-only prototype that demonstrates the baseline AI-assisted cargo location planning concept for CFS. It will be demoed live (screen-share or in person) to Wei Min (Head of IT) and to warehouse users for touch-and-feel feedback.

This is not production software and will not integrate with real cFMS. Fidelity goal: it should feel real enough that a reviewer can genuinely interact with it and form an opinion, not just click through static screens.

2. The narrative the demo must tell

Home screen — three sequential steps the user explicitly works through every day. Each step is gated: the next unlocks only once the user has run the previous step and confirmed its result.

This is the intended production workflow, not a demo-clarity device. Checking the shipment data and the available space before generating means plan generation, the expensive step, only runs on inputs a person has verified. That avoids wasted generation runs on bad data. That cost argument belongs in the pitch talk track, not on screen. The on-screen framing is data quality, for example: "Check the data and the space before generating — the plan is only as good as its inputs."

Step 1 — Retrieve next day's shipment data. This pulls the fixed dummy booking data and shows a concrete summary, not just a loading spinner. For example: "20 bookings from 7 incoming containers, for 4 destinations — 2 export jobs opened, 1 long-length, 1 odd-size, 1 booking with no final destination."

That last flag matters. Destination is what the plan groups cargo by, so a booking without one can only be placed by cargo type. Surfacing it here, before generation, is better than surprising the reviewer later. Final destination (a separate field on the import booking) also tells the cargo type. Final destination Singapore means local cargo, which never has an export job. Any other final destination means transshipment cargo, and if it has no export job number, the export job simply hasn't been opened yet. Neither case is flagged. The outgoing container number is not used at all: it is assigned only on the day of packing.

The user then clicks "Confirm data". Any flags are listed for acknowledgement. Acknowledging is enough; the user does not resolve or edit booking data in the prototype. Confirming unlocks step 2.

Step 2 — Verify available space. This shows the warehouse as a floor-plan map built from the users' layout plan. Every slot is colour-coded by status (free / partly available / occupied / blocked), and occupied vs. available CBM is summarised per zone type. This happens before any plan is generated, proving the system is reading real capacity, not guessing.

This step has a feedback loop, which is its whole purpose. The user can click any slot and correct what the system believes. The corrections are:
- Actually occupied
- Partly available (enter the free CBM)
- Blocked (reason: uncleared cargo / equipment / damage / reserved)
- Actually free (when the system shows occupied)

A reason is required and a note is optional. The map and the totals recompute immediately, and corrected slots are visibly marked as user-corrected. The user then clicks "Confirm space is correct", which unlocks step 3. Plan generation uses the corrected space, not the original reading.

Step 3 — Generate allocation plan. This runs the real rules engine (see §5) against the confirmed data and the corrected space. It produces the proposed location map, on the same floor-plan map, with a one-line reason next to each slot. The reason names the rule that placed the lot there: zone eligibility, fits slot, destination & job grouping, or tie-breaker.

The plan allocates cargo lots. A lot is the bookings from one incoming container that share a final destination and an export job (or have no job yet). Most containers are a single lot. A container carrying cargo for two destinations is split into two lots, each with its own slot. In the sections below, "container" in the review flow means a lot.

The reason code is a deliberate addition. It's the single best idea worth borrowing from the competing concept, and it directly reinforces the "AI recommends, human verifies" trust story.

Review flow, opened from the generated plan:

A Reviewer opens the location map showing the proposed plan. "Reviewer" is a generic label: who actually holds this role is still an open question with users, so don't let the demo pre-decide it.

The reviewer can:
- Approve a container as-is. Approval stays individual: the plan reaches "approved" only when every container has been approved one by one. To keep this quick, "Approve & next" approves and moves straight to the next container that needs review, with no re-selecting.
- Ask AI about a problem, from one plan-level box that needs no pre-selection. The reviewer types, or picks a suggested prompt, in the words they would use on the floor: "2TR3-03 is actually occupied", "EJ-2412-015 needs to be closer to the dock", "Forklift is down at 2TR3". They can name a slot, an export job, an incoming container or an area. The AI works out which container(s) are affected and suggests a reallocation for each, showing what it understood, what it checked and what it suggests. For each suggestion the reviewer can accept it, refine the request, or fall back to manual. A shortcut inside a container's panel pre-fills that container.
  - Scope: the AI only proposes moves for containers sitting in the slots or areas the reviewer names, or for the container the reviewer names. Each suggested move is accepted separately. The AI never re-optimises the rest of the plan, and it never displaces another container. Whole-plan conversational replanning ("move all oversized cargo to zone B") is a materially bigger feature that hasn't been designed or agreed, so the AI politely declines it.
  - A problem reported this way ("this slot is actually occupied", "forklift is down at 2TR3") is also recorded as a slot correction, using the same mechanism and the same log as step 2, with the reason "Reported during review". Problems known beforehand are caught in step 2.
- Manually reassign: pick the container, pick a different eligible slot, and get a conflict flag if the move would displace another container.

Hold: no space. When a container has no free slot the rules allow (not placed, or sitting in a slot reported unavailable), the reviewer can put it on hold with a required reason. A hold is a deliberate decision, not an approval:
- It is offered only while no free eligible slot exists. If one appears later, the hold no longer counts and the container must be placed.
- It can be released before the plan is recorded.
- Holding does not move or displace any other container.

Once every container is either individually approved or on hold, the plan moves to an "approved" state. It is framed generically as "recorded in cFMS", not "written to the export load plan". Show a short explanatory note alongside it: for export cargo this surfaces on the export load plan; for import/unstuffing cargo it would surface on the corresponding receiving/unstuffing record.

This nuance came out of evaluating a competing proposal. Export load plans only exist for outbound shipments, so "export load plan" can't be the universal end-state once import cargo is anywhere in the picture, even conceptually.

The reviewer can still manually overwrite a location after approval. This mirrors how staff today handwrite over a printed plan.

A separate Rules view (read-only) lists the active allocation rules, in order, in plain language.

3. Screens to build

Home / sequenced steps. Three explicit steps as in §2. Each step shows its result inline and has an explicit confirm action. Each step is disabled until its predecessor is confirmed. Step 2 embeds the floor-plan map and the slot-correction flow.

Floor-plan map, one component used in both Verify Space (step 2) and the Plan view:
- Drawn from the users' layout plan ("CFS Layout plan (002).docx"): the building outline on its 12 m column grid, the dock along the north wall (truck bays), and each zone drawn in its real position.
- Allocatable zones are divided into slots. Non-storage areas are drawn for orientation but are never allocation targets: STAGE, KIOSK, the office, and HRS.
- Each slot shows its id, status colour and capacity. In the Plan view it also shows the assigned lot, labelled by export job and destination (e.g. "EJ-2412-007 · Jakarta"; "Jakarta · export job not opened" for transshipment cargo without a job; "Singapore · local cargo" for local cargo), and the reason code. The incoming container is not shown on the map. It appears in the detail panel and table as "Unstuffed from DEMU…", for the team doing the unstuffing.
- In the Plan view, each area shows which destination holds it for the day. Lots of the same export job are outlined together with the job number as a label. An area shared by two destinations is marked as shared.
- A legend, plus the dock marker.
- In the Plan view it can also draw an AI suggestion: a dashed arrow from a container's current slot to the suggested slot, with the problem slot(s) marked.
- Built as plain SVG driven by a coordinates table (see §10).

Slot correction panel (step 2). Opened by clicking a slot. It offers the four corrections from §2 with a required reason and an optional note. Corrected slots show a "user-corrected" marker and are listed in a small corrections log for the session.

Plan / location map. The floor-plan map showing the proposed plan, with each slot's container, status (proposed / approved / free / occupied / blocked) and reason code, colour-coded by status.

Reviewer panel. Per-container actions:
- Approve, and Approve & next
- Hold: no space (only when no free slot can take the container), and Release hold
- Manual reassign (with slot-eligibility checking and a displacement warning)
- Ask AI about this container (shortcut into the plan-level AI flow)

Ask AI panel (Plan view). One plan-level box, with suggested prompts as clickable chips, free-text input, and the conversation shown as cards (see §5).

Rules view. A static read-only list:
1. Zone eligibility — long-length cargo → Long Length Storage (LL); over-height / odd-size cargo → Odd Size (ODD); local cargo (final destination Singapore) → Local Cargo (LC); all other cargo → Cargo Bay (CB) or 2 Tier Rack (2TR).
2. Lot fits slot — each lot takes one slot that can hold its cargo (by CBM); cargo for different destinations never shares a slot.
3. Destination & job grouping — each area is held by one final destination for the day. A lot goes to an area already held by its destination; otherwise to an area no destination holds; it shares another destination's area only when nothing else fits, and the plan says so. Within the area, lots of the same export job go in adjacent slots. Lots with no export job yet go to their destination's area without a job group. Lots with no destination are placed by cargo type only, never claim an area, and never go into a partly filled slot.
4. Tie-breaker between suitable slots — placeholder, "to be defined with users".

Approved / output view. Shows the plan once every container is approved or on hold. Held containers are listed as "Not placed" with the reason, and are not recorded as a location. It is framed as "recorded in cFMS" with the export-load-plan / receiving-unstuffing note from §2. A visible "overwrite manually" control stays available per container.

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
- Slots: each allocatable zone is divided into slots along the column grid, named by zone (e.g. CB2-03). Each slot has an id, zone, map coordinates, max CBM, current status (free / occupied / partly available, with available CBM), and an approximate m² for reference. Capacity is in CBM to match the booking data. Occupied and partly available slots may record the destination of the cargo already there (from yesterday). That cargo holds its area for that destination.
- HRS is drawn but never allocated to. There is no dangerous-goods rule in this baseline.
- Open question, recorded rather than decided: the two LL areas in the truck-bay strip at the top of the plan may be outdoor/covered LL storage or a labelling slip. They are shown as LL in the prototype, and this needs confirming with users.

Containers/bookings, covering every rule case. Each booking carries a final transshipment destination (may be missing) and an export job number (may be missing). There is no outgoing container number.
- One LCL container with 2–3 bookings consolidated into one slot.
- One LCL container carrying cargo for two destinations, so it splits into two lots.
- One export job whose lots come from two different incoming containers, so they are placed in adjacent slots and drawn as one job group.
- Lots with a destination but no export job yet.
- One booking with no final destination, to drive the flag in step 1.
- Partly available slots holding another destination's cargo, so "different destinations never share a slot" is visible.
- One long-length booking that must go to LL, not a regular slot.
- One over-height / odd-size booking that must go to ODD.
- One local cargo booking (final destination Singapore) that must go to LC. Local cargo has no export job.
- Transshipment lots (final destination not Singapore) both with and without an export job number.
- At least one slot-sizing edge case: a lot that just barely fits, and one that fits no free slot, to exercise the "no eligible slot" path.

The current-state space data should include a few slots the system believes are free but that make sense to correct in step 2. This keeps the feedback loop demoable.

5. "AI suggests reallocation" — a simulated flow, not a live model call

What the AI is for. The rules engine knows zones, sizes and space. It does not know what is happening on the floor: a broken forklift, a wet bay, a customer collecting first thing tomorrow. The AI's role in this concept is to read the reviewer's free-text description, turn it into constraints, ask the rules engine for legal options, and propose one with reasons. The demo should make the division of labour visible: the AI interprets the human context, the rules engine decides what is legal, the human decides.

Everything is scripted underneath, so the demo is reliable live and needs no API key. It must still look and behave like the real flow. Each response carries a small, quiet "Simulated AI response" note.

Entry point. One plan-level "Ask AI" box on the Plan view, with no container pre-selected. Suggested prompts are shown as clickable chips (these are the rehearsed phrases), and free text is matched by keywords plus the slot ids, container ids and area names found in the message. A shortcut in a container's panel pre-fills that container.

Each response is a card with three parts:
1. What I understood — the slot, container or area resolved from the message, the constraint extracted (slot unavailable / area unavailable / closer to dock), and which container(s) are affected.
2. What I checked — how many candidate slots were considered, how many passed the zone, fit and destination rules, and what the ranking was based on.
3. My suggestion — the recommended slot with the reason (in the destination's area, next to the same export job, spare CBM, distance to the dock), up to two alternatives, and the move drawn on the map as a dashed arrow. Actions: Accept, Show alternatives, Refine (type again; slots already suggested are excluded), Do it manually (opens the manual reassign picker), Dismiss.

Rehearsed prompts and what they do:
- "2TR3-03 is actually occupied" (a slot problem) → records the slot as occupied (same correction mechanism and log as step 2, reason "Reported during review"), finds the container in it, and suggests the next best eligible slot, preferring the same zone.
- "EJ-2412-015 needs to be closer to the dock" (an export job) → for each of the job's lots, suggests the nearest free eligible slot to the dock on the north wall. Suggestions keep the job's lots adjacent where possible, and say so when they can't. An incoming container id (DEMU…) is still understood and resolves to that container's lots.
- "Forklift is down at 2TR3, nothing can be racked there" (an area problem, affecting several containers) → marks that area's slots blocked (reason "Equipment") and gives one card per affected container. Suggestions are worked out in sequence, so two containers never get the same slot. Each card is accepted separately. Only containers in the named area move.
- "Move all oversized cargo to zone B" (whole plan) → politely declined: it needs a whole-plan replan, which is outside this flow.
- An unrecognised message → "I couldn't tell which slot or container you mean. Did you mean one of these?" with the suggested prompts, not a dead end.

Rules the AI must obey. Every suggestion comes from the same eligibility logic as the rules engine, so it can never be the wrong zone, overfill a slot, use a blocked or occupied slot, put two destinations in one slot, or use STAGE, KIOSK, HRS or the office. It prefers the lot's destination area and a slot next to the same export job, and says when it can't keep a job together. The AI never displaces another container: it only suggests free eligible slots. If none exist, it says so and offers manual reassign. The card states that the suggestion passed the rules check.

Accepting a suggestion applies it through the same reassign action as manual reassign: status goes back to proposed, with the reason "AI-suggested: <short reason>". The reviewer still has to approve it.

Scope boundary: moves are limited to the lots in the slots or areas the reviewer names, or the lots of the export job or container they name (see §2). This is not a whole-plan conversation.

The rules engine itself should be real, not cosmetic. Implement the actual ordered rules (zone eligibility → lot fits slot → destination & job grouping → tie-breaker) against the dummy data and the user-corrected space. The map should be genuinely computed, so a reviewer poking at edge cases gets a real (if simple) result, not a static picture. The reason code shown per slot (§2) should come from this same logic, not be separately hard-coded.

6. Explicitly out of scope for this prototype
- No real cFMS integration, no login/auth, no backend/database.
- No live model or API call. The AI flow is simulated (§5).
- No scan-based confirmation, live space alerts, or self-service rule configuration (enhancement-roadmap items, not baseline). The step-2 slot correction is a manual, user-initiated check. It is not a live space alert.
- No multi-day or vessel-level transshipment planning, and no multi-day optimisation. That is a larger, separately proposed concept, not this baseline; don't build toward it. Grouping next-day cargo by final destination and export job (v5) is in scope; planning the onward journey is not.
- No outgoing container numbers. They are assigned on the day of packing.
- No dangerous-goods / high-risk allocation rule. HRS is drawn but not allocated.
- No whole-plan natural-language replanning. A message can only move containers in the slots or areas it names, or the container it names, each accepted separately (§2, §5).
- No bulk "approve all": approval is individual.
- No deployment. It runs locally only (npm run dev).

7. Tech stack

React + Vite. Confirmed. This is a disposable demo, so optimise for fast iteration over long-term structure. See §10 for the constraint the production front end places on how the map is built.

8. Visual style

The real cFMS screenshots in this folder, image (1).png and image (2).png, are the primary reference for look, feel and colour scheme. Where they conflict with the notes below, the screenshots win. The cFMS palette is:
- a dark navy/indigo icon rail
- a white top bar with a centred page title
- full-width coloured section header bars (green, pink/red)
- lavender panel/modal headers
- a numbered horizontal stepper
- filled blue pill primary buttons and small bordered secondary buttons
- dense tables with light grey headers
- cream/orange callouts

Earlier notes, now secondary: light pastel rounded cards; an orange accent for the final "recorded in cFMS" state (but cFMS also uses orange for "on hold" callouts, so make the endpoint distinct another way if needed); numbered circular badges for the sequential steps; clean sans-serif type; simple arrow connectors between steps.

9. Status

Sprints 1 to 3 are built and reviewed. This v3 brief records the Sprint 3 review decisions about the AI flow, which is the scope of Sprint 4. Sprints 4 and 5 are built and awaiting review, and the v4 Hold option is added (recorded in Sprints/05); the decisions made while building them are listed in their sprint files (Sprint 5 resolves the §8 colour note: the recorded end state is navy, not orange). README.md is the handoff: how to run it and the end-to-end demo script. See the Sprints/ folder for the sprint-by-sprint plan.

v5 (destination & export-job grouping, from the user walkthrough) is built as Sprint 6 (Sprints/06-destination-job-grouping.md) and is awaiting review. The decisions made while building it are listed there.

10. Production context — Oracle APEX

The real application's front end is built in Oracle APEX. The prototype's UI patterns, especially the floor-plan map, must be things that can be rebuilt in APEX.

The map should therefore be built as plain SVG shapes positioned from a coordinates table (one row per zone/slot: x, y, width, height, zone, status). Status colours and click behaviour should be simple. Do not use React-only map or diagram libraries.

In APEX this maps to a Dynamic Content region or a Template Component rendering SVG from a SQL query, with clicks opening a modal dialog page via a Dynamic Action. APEX's built-in Map region is for geographic maps and is not the right fit for an indoor floor plan.
