# Sprint 1 — Foundation, real-layout data, home screen (steps 1–2 with floor-plan map)

> **Process rule:** One sprint at a time. When this sprint is done, stop and report. Sprint 2 does not start until the user explicitly says to proceed.

## Status

- **v1 (built, reviewed 2026-12-09):** app shell, dummy data on generic zones A/B/OVERSIZE/LOCAL-IMPORT, steps 1–2 with zone occupancy cards.
- **v2 (this revision):** reworked per the review feedback and brief v2:
  - The steps are explicit daily checkpoints, each with a confirm action.
  - The warehouse is rebuilt from "CFS Layout plan (002).docx".
  - Space is shown on a floor-plan map.
  - Verify Space gets a slot-correction feedback loop.

## Goal

A running React + Vite app with the cFMS-style shell, a dummy dataset modelled on the users' real layout plan, and the first two home-screen steps working as explicit checkpoints:

- **Step 1:** retrieve, then confirm the data.
- **Step 2:** verify space on a floor-plan map, correct any slot the system has wrong, then confirm.

Step 3 (Generate allocation plan) unlocks after step 2 is confirmed but has no behaviour yet.

## In scope

### Kept from v1
- React + Vite setup: plain JS, no router, `useReducer` plus context, in memory only (reload resets).
- The app shell styled from the cFMS screenshots: navy icon rail, white top bar, green section bar, stepper, dense tables, pill buttons, "Prototype · dummy data" tag.
- Step 1's computed summary, stat tiles, data-quality callout, and a collapsible container/booking table.

### Changed: explicit daily steps
- Remove the caption "In production these run automatically… shown as separate steps for clarity."
- Replace it with data-quality framing, for example: "Check the data and the space before generating — the plan is only as good as its inputs." Cost and tokens are not mentioned on screen.
- **Step 1:** after Retrieve, a **"Confirm data"** action lists any flags (the unconfirmed outgoing-container mapping; superseded in Sprint 6 by "no final destination", because outgoing container numbers are only assigned on packing day) for acknowledgement. Confirming marks step 1 complete and unlocks step 2. No booking data is edited.
- **Step 2:** after Verify, the map and the corrections are shown. A **"Confirm space is correct"** action completes step 2 and unlocks step 3.
- The stepper reflects the "run" and "confirmed" states.

### Changed: dummy data from the real layout (`src/data/`)
- **Building:** 8 column bays (14 m + 7 × 12 m) by 4 rows (13.6 / 15.4 / 15.4 / 16 m). The dock (truck bays) runs along the north wall. Office top-left, plus the central dividing wall.
- **Zones, at their real plan positions** (coordinates in metres):
  - CB × 3 and 2TR × 3 (general storage)
  - ODD × 2
  - LL: two strips inside the dock, plus two in the truck-bay strip, marked as an open question
  - LC × 4
  - Non-allocatable areas, drawn for orientation: STAGE × 2, KIOSK × 3, HRS (80 m²), and the office
- **Slots:** each allocatable zone is split along the column grid into slots named by zone (e.g. `CB2-03`). Each slot has `id`, `zone`, `x/y/w/h`, `maxCbm`, `approxM2`, `status` (`free` / `occupied` / `partial`), and `availableCbm`.
- **Dock reference:** a point or line on the north wall.
- **Containers / bookings (about 18 bookings across about 6 containers),** covering:
  - LCL consolidation
  - a long-length booking that must go to LL
  - an over-height / odd-size booking that must go to ODD
  - a local import booking that must go to LC
  - an import/export pair
  - a "barely fits" container and a "fits no free slot" container
  - the unconfirmed outgoing-container mapping
- A few slots that the system shows as free but that are natural to correct in the demo. For example, "free" in the data, with a demo note that it actually holds uncleared cargo.

### New: floor-plan map component (shared with Sprint 2)
- Plain **SVG** rendered from the coordinates table, with no map or diagram libraries, so it ports to Oracle APEX (brief §10).
- Draws the building outline, the column grid, the dock marker on the north wall, the zones with labels, and the slots.
- Slot fill colour by status: free / partly available / occupied / blocked. A user-corrected marker appears on corrected slots.
- Non-allocatable areas are drawn in a neutral hatched or grey style.
- A legend. Hovering a slot shows its id, zone, max CBM, available CBM and approximate m².
- Built as a reusable component (`FloorPlanMap`) taking slots plus an overlay, so Sprint 2 can add the container and reason-code layer.

### New: step 2 slot-correction feedback loop
- Clicking an allocatable slot opens a correction panel with four options:
  - **Actually occupied**
  - **Partly available:** enter the free CBM, which must be between 0 and max
  - **Blocked:** a required reason from uncleared cargo / equipment / damage / reserved
  - **Actually free:** only offered when the system shows the slot as occupied
- A reason is required for every correction. A note is optional.
- Applying a correction updates the slot in state immediately. The map colours, the per-zone-type occupancy summary, and the totals all recompute.
- A corrections log lists each change (slot, from → to, reason, note) with an **Undo** per entry.
- The occupancy summary (occupied vs. available CBM per zone type: CB, 2TR, ODD, LL, LC) sits beside or below the map. It replaces the v1 zone cards.
- Corrected space is what Sprint 2's engine will consume.

## Deferred

| Item | Sprint |
|---|---|
| Rules engine, step 3 working, plan overlay on the map, reason codes | 2 |
| Approve / manual reassign / conflict detection | 3 |
| Plan-level "Ask AI" reallocation, including "this slot is actually occupied" after generation | 4 |
| Approved/output view, Rules view, post-approval overwrite, final styling pass | 5 |

## Review criteria (what you'll check)

1. `npm run dev` starts the app with no console errors.
2. The old "runs automatically / shown for clarity" caption is gone. The new framing is about data quality, with no mention of cost.
3. Step 2 stays locked until step 1 is **confirmed**, not just run. Step 3 stays locked until step 2 is **confirmed**.
4. Step 1 still shows the computed summary, and Confirm lists the unconfirmed-mapping flag for acknowledgement.
5. The map is recognisably the users' layout plan:
   - the dock on the north wall
   - STAGE either side behind the dock and the LL strips in the middle
   - CB / 2TR in the middle band
   - LC in the bottom band
   - KIOSKs on the south wall
   - HRS top-right
6. STAGE, KIOSK, HRS and the office are drawn but are visibly not allocatable slots.
7. Clicking a slot and applying each correction type updates its colour, marker and totals straight away. A reason is required, and Undo restores the slot.
8. The occupancy totals match the slot data, both before and after corrections.
9. The map is plain SVG from a data table, with no map library. The handoff explains how it maps to APEX.
10. Nothing from Sprint 2 onwards has been built.
