# Sprint 7 — Live clerk flow and simplified screens (brief v6)

> **Process rule:** One sprint at a time. When this sprint is done, stop, report what was built and how to see it, and wait for review.

## Status

**Built and reviewed.** The decisions below came from the UI review discussion on 2026-12-21. The demo script is in `README.md`, and the decisions made while building are under *Implementation notes*.

> **Superseded in part by Sprint 8 (brief v7).** The "Other" mode, and a map tap opening the correction sheet, are replaced by a single tap flow: tapping any slot opens a slot sheet with "Put … here" or a reason, and the correction sits behind "Something wrong with this slot?". See `08-map-tap-flow.md`.

## Why

The user feedback had three parts:

- **The screens are extremely busy.**
- **There's no next-day list.** No one knows the day before which containers will be unstuffed. A container arrives, waits, and its cargo needs a location only once unstuffing starts and the start time is recorded in cFMS.
- **Planning has to be live.** A "review & confirm data" step doesn't fit live planning.

The overall idea still holds: data and space are right before a location is suggested. But that is now ensured differently:

- The map always shows the latest slot state.
- The clerk can correct a slot at any time.
- Data issues show on the lot itself.

## Decisions (agreed)

| # | Question | Decision |
|---|---|---|
| 1 | What triggers allocation? | **Unstuffing start recorded in cFMS.** Arrived containers are visible but can't be allocated yet. |
| 2 | Is there a confirm step? | **One tap per lot: Placed.** It means "I've put it in this slot" and records it straight away. There is no separate approve or record step. |
| 3 | Who uses it? | The **tally/sorting clerk**, live on the floor, not a planner at a desk. |
| 4 | Export job linked after a lot is placed | **Not handled for now.** Happy flow first, clean screens. |
| 5 | Space confirmation | **No longer a step.** The map loads the latest slot state from cFMS (simulated), and the clerk can correct any slot on the map at any time. |
| 6 | How is the cFMS feed simulated? | A **clock plus a "Next event" button** steps through a scripted day: containers arrive, then unstuffing starts. |
| 7 | Device | **Landscape tablet.** |
| 8 | Roles | **Clerk-only.** Rules stays as a reference page. Ask AI is hidden. |
| 9 | Place-cargo layout | **Map on the left, the container's lots on the right.** |
| 10 | Map scope | **The whole floor**, with the suggested slot's area highlighted. No zoom for now. |
| 11 | Splitting one lot across two slots | **No** (happy flow). |

## In scope

### Data (`src/data/`)

Add a scripted event timeline for one day, played through by "Next event":

- Each container gets an arrival event and an unstuffing-start event, with times.
- A few containers have already arrived when the demo opens. One has already started unstuffing, so there is something to act on straight away.
- **The order makes the happy flow work end to end.** The first EJ-2412-007 container is unstuffed before the second, so the second is suggested next to it. No container should run out of space. In particular, DEMU1000069's no-space case must not occur on the happy path: either the order or the data changes. The exact choice gets recorded below while building.

Bookings, lots, layout and `existingDestination` carry over from Sprint 6.

### State (`src/state/AppState.jsx`)

The state moves from a batch plan to live state:

- `clock`
- `events` (with a cursor)
- `containers` by status: arrived / unstuffing / done
- `placements`: lot, slot and time
- the slot corrections

The live slot state is the base layout, plus corrections, plus placements. A placed lot makes its slot occupied, or partly available, for its destination. From then on it holds its area.

### Rules engine (`src/engine/rules.js`)

The engine suggests slots for **one container's lots** against the live slot state, instead of a whole-day plan.

- Earlier placements count as area holders and job-mates, so rule 3 groups across containers that unstuff at different times.
- The four rules and their order are unchanged.
- "Why this slot" reuses the reason's short text.
- When the clerk taps Other, the eligible slots for that lot come from the same rule check.

### Screens

**Header:**
- app name
- simulated clock
- Next event
- Rules link

**Live queue** (new). It replaces the Home, Step 1 and Output screens:
- **Needs location:** large cards (container, unstuffing start time, number of lots).
- **Arrived – not started:** rows with the arrival time.
- **Placed today:** lot label, slot and time.

**Place cargo** (new). It replaces Verify space, the Plan view and the Reviewer panel:
- **Map** on the left. The suggested slot is emphasised and its area highlighted.
- **Lot cards** on the right. Each card has:
  - export job, or "Export job not opened" / "Local cargo"
  - destination
  - CBM
  - the suggested slot
  - **Placed** and **Other** buttons
  - a "Why this slot" line behind a tap
  - a "Destination not set" tag where it applies
- **Other:** the eligible slots are highlighted and the clerk taps one. Tapping outside the map cancels.
- **Tapping any other slot** opens a small correction sheet: Occupied, Partly available, Blocked or Free, with a reason. The suggestions recompute straight away.
- **Once every lot is placed:** "All cargo placed" and Back to queue.

**Map simplification:**
- The legend shows destination colours only.
- Job outlines and SHARED marking stay.
- Slot labels stay short.

**Tablet styling:**
- a landscape layout at about 1180×820
- touch targets of at least 44 px
- a larger base font
- no dense tables

**Rules view:** kept, opened from the header.

### Removed from view (code may stay, unused)

- the Home stepper
- the step 1 summary and data flags
- the Verify space step and its confirm
- the plan table
- the reason column and 4-step trace
- Approve / Approve & next
- the reassign picker
- Hold
- Overwrite
- the Ask AI panel
- the corrections log
- the Output / recorded view

### Docs

- The README demo script is rewritten for the live flow.
- `docs/process-flow.html` is updated to the live flow.

## Deferred / out of scope

- Ask AI, Hold: no space, moving a lot after it's placed, splitting a lot across two slots.
- Warnings when an export job is linked to a lot that's already placed.
- Planner, reviewer or office roles.
- Map zoom.
- A real cFMS event feed.

## Implementation notes

Decisions made while building. Flag any you disagree with.

- **No-space case on the happy path: fixed by changing the data.** DEMU1000069 is now 23.0 CBM (it was 31.2). The tyres are 8.6 and the filters 2.0. It takes the last free slot in 2TR3, which Port Klang holds. No container needs a correction to find a slot.
- **The scripted day** (`src/data/events.js`) has 14 events from 07:20 to 10:30.
  - The demo opens at 08:00. DEMU1000011 is already unstuffing (since 07:55) and DEMU1000048 has arrived.
  - Next event shows the time of the coming event on the button. The header shows the last event ("DEMU1000048 unstuffing started").
  - The clock moves only with events. A placement is stamped with the current clock time.
- **Resulting day, when every suggestion is accepted:**

  | Lot | Slot | Note |
  |---|---|---|
  | EJ-2412-007 · Jakarta (from 011) | CB2-02 | |
  | Ho Chi Minh (from 011) | CB1-04 | Joins the partly filled Ho Chi Minh slot |
  | Singapore · local cargo | LC1-02 | |
  | EJ-2412-007 (from 027) | CB2-03 | Next to the first lot: one job outline |
  | Destination not set | 2TR3-02 | |
  | EJ-2412-011 · long-length | LL-2-01 | |
  | Ho Chi Minh · odd-size | ODD-W-01 | |
  | EJ-2412-015 | 2TR3-03 | |
  | Port Klang (from 069) | 2TR3-06 | |

  No area ends up shared on the happy path.
- **How a placed lot changes the live slot state:**
  - It uses up its CBM and holds the slot, and so the area, for its destination.
  - A slot with less than 1 CBM left counts as occupied.
  - A slot holding cargo with no final destination is closed to further cargo, because such cargo never shares a slot.
  - A slot that still has room can take another lot for the same destination, as yesterday's partly filled slots can.
- **Rule 3 across containers:** export-job lots placed earlier count as job-mates, so a later lot of the job is suggested next to them, or in the same slot if it still has room. The rule order and wording are unchanged.
- **Suggestions are recomputed after every placement and every correction**, for the lots still to place. Two lots of the same container never get the same slot.
- **"Why this slot?"** is a new one-line reason from the engine, for example "Next to the rest of EJ-2412-007 in CB2. Fits: 11.5 of 26 CBM." The old reason codes and the 4-step trace are still computed but not shown.
- **Other:**
  - The allowed slots turn green and every other slot is dimmed. Tapping a dimmed slot does nothing.
  - The card has a Cancel button, rather than "tap outside the map", because a tablet has little room outside the map.
  - The lot card notes "slot chosen by clerk".
- **Slot sheet:**
  - The four corrections are offered as big buttons, then the reason as one-tap chips, then Save. The optional note field was dropped.
  - A corrected slot offers Undo.
  - A slot holding cargo placed today shows what's there, with no corrections. Moving placed cargo is parked.
- **Map:**
  - The suggested slot for the lot in hand pulses, and its area is outlined. The other lot's suggestion is dashed.
  - Placed slots are navy-tinted and labelled with export job · destination and "✓ Placed hh:mm".
  - The legend shows destination colours, plus "Suggested" or "Allowed" when they're on screen. Slots spell out their own status ("Occupied", "26 CBM").
- **Shell:** the cFMS icon rail is dropped on the tablet to give the map room. Navigation is the header (Rules) and the back button (‹ Queue).
- **Parked code:**
  - `src/components/home/`, `src/components/plan/` and `src/ai/` stay in the repo but are not imported. They target the old batch state and would need rework.
  - The old reducer actions (approve, hold, reassign, overwrite, Ask AI) were removed from `AppState.jsx`. They're in git history, at commit d054cb9.
- **Verification:**
  - A headless Chrome run at 1180×820 passed all 34 checks. It played the whole scripted day, including Other, a correction plus its undo, the job outline, no page scroll on either screen, and no console errors.
  - `npx vite build` passes.

## Review criteria (what you'll check)

1. No step called retrieve, confirm data, verify space or generate plan appears anywhere. The app opens on the live queue.
2. Next event advances the clock, and containers move from Arrived to Needs location as their unstuffing starts.
3. Opening a container shows the map and one card per lot, each with a suggested slot highlighted on the map.
4. Placed records the lot. The slot shows it on the map, the lot appears in Placed today, and later suggestions take it into account. The second EJ-2412-007 lot is suggested next to the first, inside one job outline.
5. Other highlights only the slots the rules allow, and tapping one places the lot there.
6. Tapping a slot lets the clerk correct its state, and the suggestions update straight away.
7. Every screen fits a landscape tablet without scrolling the page, uses big touch targets, and shows no dense tables or rule traces.
8. The whole scripted day can be played through on the happy flow without any container running out of space.
9. `npm run build` passes, and the README demo script runs cleanly.
