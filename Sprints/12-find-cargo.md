# Sprint 12: Find cargo and slot contents (brief v11)

> **Process rule:** One sprint at a time. When this sprint is done, stop, report what was built and how to see it, and wait for review.

## Status

**Built, awaiting review.** The decisions below come from new user requirements after Sprint 11 and were agreed on 2026-12-21. Sprint 11 was committed first (f274743). The choices made while building are listed under Implementation notes.

## Why

New requirements from the user:

1. On the location map, the user searches for a **booking no.**, and the slot holding that booking's cargo is highlighted.
2. Or the user searches for a **job no.** A job can have several bookings. If a job has 5 bookings, every slot holding any of those 5 bookings' cargo is highlighted, which could be anywhere from 1 to 5 or 6 slots.
3. The user taps a slot and sees the bookings inside it.

Sample numbers from cFMS:

- export job id **ECS010260800046**
- booking no. **GSINUKB260900552**

## Decisions (agreed)

| # | Question | Decision |
|---|---|---|
| 1 | Job number prefix | Export jobs are **ECS** (ECS010 + YY + MM + 5-digit sequence). The ICS prefix in Joseph's example belongs to the import side; it also appears in the URL of the cFMS tally screen. The dummy jobs become **ECS010261200007**, **ECS010261200011** and **ECS010261200015** (dated this month). |
| 2 | Which booking number | The **export booking**, in the cFMS sample format: **G + SIN + the POD's 3-letter location code + YY + MM + 5-digit sequence**. For example, the sample GSINUKB260900552 is Kobe (JPUKB), and ours look like GSINJKT261200101. Each cargo item with a POD (other than local SGSIN cargo) gets one. A job holds several bookings. The import booking on the tally mock (IBK…) is unchanged and isn't searched. |
| 3 | Booking numbers on screen | Shown **in search results and the slot contents list only**. They stay off the lot cards and map labels. This replaces v9's "never shown". |
| 4 | Cargo already in the warehouse | **Seed dummy contents** for existing cargo, so search works from the start (see "Seeded data" below). This includes the sample job **ECS010260800046**: 5 bookings in 3 slots, POD **Kobe (JPUKB)**, one of them **GSINUKB260900552**. |
| 5 | How search works | A **search box in the map header**, next to ‹ Tally, with the placeholder "Find booking or job no.". It matches **any part** of a booking or job number, from **4 characters**, and lists the matches to tap: booking → its slot; job → "n bookings in m slots". Choosing one enters **find mode**, described in the next row. |
| 6 | Find mode | <ul><li>The lot selection is cleared.</li><li>The matching slots are **amber**, with their id.</li><li>Every other slot is shown as in the no-lot-selected view: white with its id if it has room, black and blank if full.</li><li>A results line reads, e.g., "ECS010260800046 · 5 bookings in 3 slots: CB3-01, 2TR1-02, …".</li><li>The legend shows Found / Has room / Full.</li><li>An **×** clears the search and goes back to placing. Tapping a lot card also leaves find mode.</li></ul> |
| 7 | Map without a container | A **Location map** button in the cFMS tally mock's header bar opens the same map screen with **no container**. The right panel shows "Find cargo" (the search results) instead of lot cards; there's nothing to place. The search also works inside the place-cargo map. |
| 8 | Slot contents view | Tapping any slot that holds cargo lists its bookings in the slot sheet. Each row shows: booking no., job no. (or "Job not opened"), POD, quantity and package type, and M3. In find mode, the searched bookings are highlighted. When a lot is selected for placing, the list sits under the slot status, above the Note and the Confirm button. |
| 9 | Data changes | Only the formats and the seeded existing cargo. ECS010261200007 keeps its 4 bookings in 2 slots once placed, and the seeded ECS010260800046 covers the "5 bookings, several slots" case. |

## Seeded data (existing cargo, from earlier days)

- **The sample job ECS010260800046.** POD **JPUKB** (Kobe), 5 bookings including **GSINUKB260900552**, spread over **3 occupied slots**.
  - The slots are chosen while building, so that **today's recommendations don't change**: the Sprint 10/11 browser tests must still pass unchanged.
  - JPUKB is added to the POD names and colours.
- **Slots that already record a POD** (CB1-02 and CB1-04 VNCLI, CB2-01 and 2TR2-05 IDJKT, 2TR3-01 MYPKG) get 1–2 dummy bookings each, with a job or "Job not opened".
- **Other occupied slots** keep no contents record. Their sheet says "Contents not in the prototype data". Giving them a POD would change which areas each POD holds, and so the recommendations.

## In scope

- **Data:**
  - `src/data/shipments.js`: the ECS jobs, export booking numbers, and JPUKB.
  - New `src/data/existing.js`: the seeded contents of existing cargo.
  - `src/data/layout.js`: occupancy and PODs for the sample job's slots, if needed.
- **Search** (a new `src/engine/find.js`, or inside `live.js`): builds an index of booking → slot and job → slots from the live slot state, covering seeded contents plus today's placements. It returns matches for a query.
- **State:** a `map` view with no container (from Location map). The Location map button sits in the cFMS shell bar.
- **Screens:**
  - **PlaceCargo:**
    - search box and results line;
    - find mode;
    - no lot cards when there's no container;
    - the right panel becomes "Find cargo".
  - **FloorPlanMap:** the `lv-found` amber class, and the find-mode legend.
  - **SlotSheet:** the contents list, with matches highlighted.
  - **`CfmsShell`:** the Location map button.
- **Docs:** the README demo script (a "Find cargo" step), `docs/process-flow.html`, and the implementation notes.

## Out of scope

- Searching by container, B/L or import booking. That could come later.
- Editing or moving existing (seeded) cargo, or any change to the rules.

## Implementation notes

1. **The sample job's 3 slots are CB3-01 (2 bookings), 2TR1-02 (2 bookings) and LL-1-01 (1 long-length booking).**
   - All three were already occupied, with no POD recorded.
   - Their areas (CB3, 2TR1, LL-1) are now held by JPUKB.
   - None of those areas offers a slot to today's lots, so the recommendations are unchanged. The Sprint 10, 10b, 10c and 11 browser suites pass unchanged (35, 21, 21, 19 checks).
   - One visible difference: CB3-02 and 2TR1-01 are now in JPUKB's area rather than unclaimed.
2. **Other seeded contents.** The five slots that already recorded a POD (CB1-02, CB1-04, CB2-01, 2TR2-05, 2TR3-01) have 1–2 bookings each. Job ECS010261100027 spans CB2-01 and 2TR2-05, so a seeded job also covers 2 slots in different areas.
3. **Export booking numbers are generated per item** (`exportBookingNo` in `shipments.js`): GSIN + the POD's last 3 letters + 2612 + the item number, e.g. GSINJKT261200101. Local (SGSIN) cargo and the item with no POD have none. In slot contents those rows show "Local cargo" or "POD not set" instead.
4. **The search is in `src/engine/find.js`.**
   - `slotContents` merges the seeded cargo with today's placements, including moves.
   - `findCargo` matches any part of a booking or job number from 4 characters, case and spaces ignored. It returns jobs first, then bookings, at most 8.
   - Slots are listed in id order, so "2TR1-02" comes before "CB3-01".
5. **Find mode on the place-cargo map** clears the lot selection. Tapping a lot card, or ×, leaves it. × restores the same recommendation as before.
6. **In the Location map, the right panel lists the found slots** with the matching booking numbers. Tapping one opens that slot's sheet.
7. **What a slot tap opens first** depends on the slot (with no lot selected):
   - A slot holding cargo, or one occupied in the system reading, shows its contents first. If there's no contents record, it says "Contents not in the prototype data".
   - An empty, free slot still opens straight on the correction.
8. **The header says "Location map"** on the container-free map, and "Location plan" when placing.
9. **One leftover was fixed.** The placed card's hint and the sheet still said "Tap a green slot … to move it". Since Sprint 11 the offered slots are white, so they now say "white".

## Review criteria (what you'll check)

1. The cFMS tally screen has a **Location map** button. It opens the map with no container, a search box, and nothing to place.
2. Typing "0046" (or "ECS010260800046") lists the job. Choosing it highlights its 3 slots in amber, and the results line reads "5 bookings in 3 slots".
3. Typing "0552" lists booking GSINUKB260900552. Choosing it highlights the one slot holding it.
4. Tapping a highlighted slot lists its bookings (booking no., job no., POD, qty, M3), with the searched ones highlighted.
5. Cargo placed in this session can be found by its booking or job number. For example, after both ECS010261200007 lots are placed, the job search highlights both slots.
6. In the place-cargo map, search works the same way. × returns to placing, with the same recommendations as before.
7. Booking numbers appear only in search results and slot contents, not on the lot cards or map labels.
8. `npm run build` passes, the Sprint 10/11 tests still pass with their recommendations unchanged, and the README demo script runs cleanly.
