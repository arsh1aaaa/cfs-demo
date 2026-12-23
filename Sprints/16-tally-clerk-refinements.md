# Sprint 16 — Tally clerk view refinements

**Brief version:** v15
**Status:** planned

## Scope

Three new changes to the tally clerk's place-cargo view, plus two already-implemented phone UX tweaks.

### Already built (pre-Sprint 16 tweaks)

1. **Stacked maps on phone** (replaces West/East tabs). The two half-maps scroll vertically instead of switching with tabs — fewer taps for the clerk.
2. **Search hidden from place-cargo view.** The "Find booking or job no." input only appears in browse mode (Location Map). The clerk placing cargo from a specific container does not need it.

### To build

3. **Booking numbers replace export job ID.** Everywhere the tally clerk sees "Job# ECS010261200007", show booking number(s) + destination + CBM instead. The clerk enters through cFMS for a specific booking; the backend knows the export job. What the clerk needs is the booking reference, destination, and size.

   Where it changes:
   - **Lot card:** all booking numbers listed (e.g. GSINJKT261200101, GSINJKT261200102), destination chip, CBM. Local cargo: "Local cargo" + CBM. No POD: "POD not set" + CBM.
   - **Strip bar (phone):** first booking + "+1 more" if more than one, destination chip, arrow to recommended/current slot.
   - **Hint text:** first booking only, for compactness ("Tap a slot to put GSINJKT261200101").
   - **Slot sheet top line:** booking number(s) + destination chip, replacing "Job#: ECS010261200007".
   - **Map slot labels:** when a placed lot's slot shows its label (overview mode), use the first booking number instead of the job number.
   - Browse mode is not affected — slot contents already show booking numbers.

4. **Multi-slot placement.** When a lot's total CBM exceeds the available CBM of any single offered slot, the clerk places it across multiple slots one at a time.

   Flow:
   - The rules engine recommends the best available slot as normal.
   - The clerk taps a slot and confirms. The system records a partial placement for the slot's available CBM (or the lot's remaining CBM, whichever is less).
   - The lot card shows progress: "8 of 20 CBM placed" with a visual indicator, and lists the slots used so far.
   - The rules engine re-runs for the remaining CBM to recommend the next slot.
   - The lot is marked done when total placed CBM equals the lot's total CBM.
   - On the map, slots already holding part of this lot are highlighted (like current-slot style).

   Data model:
   - Each placement entry gains a `cbm` field: how much of the lot's CBM goes in that slot.
   - A lot can have multiple placement entries (one per slot it occupies).
   - The lot's remaining CBM = total CBM − sum of placed CBMs.
   - For backward compatibility with existing single-slot placements: if `cbm` is absent, the lot is fully placed in that one slot.

   Rules engine:
   - `suggestionsFor` and `offerFor` use the lot's remaining CBM (not its total) when the lot is partially placed.
   - Slots already holding part of this lot are offered again if they still have room.

5. **Hide non-cargo areas from tally clerk map.** In place-cargo view (non-browse), the map shows only warehouse cargo areas (CB, 2TR, ODD, LC, LL). Hidden: dock/truck bays and apron, staging areas, office, HRS, kiosk.

   What stays: the building outline, central wall, column grid, and compass — for spatial reference.
   What is hidden: dock apron, truck bay stalls, levellers, dock marker/label, and all areas where `ZONE_TYPES[type].allocatable` is false.
   The viewBox crops tighter: the top edge moves down to just above the first allocatable area (cutting off the dock strip).
   Browse/Location Map mode (office staff) keeps everything visible.
   Applies to both phone and desktop/tablet in place-cargo mode.

## Files to change

- `src/components/live/PlaceCargo.jsx` — booking labels, multi-slot state/progress, pass `tallyView` to FloorPlanMap
- `src/components/live/SlotSheet.jsx` — booking numbers instead of job, partial-placement confirm wording
- `src/components/map/FloorPlanMap.jsx` — `tallyView` prop: hide dock/non-allocatable, tighter viewBox
- `src/state/AppState.jsx` — PLACE action records `cbm`; a lot can have multiple placement entries
- `src/engine/live.js` — `suggestionsFor` / `offerFor` use remaining CBM for partially placed lots
- `src/data/derive.js` — `lotTags` returns booking-based labels instead of job-based for tally view
- `src/styles.css` — progress indicator, partial-placement styling, tighter phone map

## Tests

- Lot card shows booking numbers, not job ID
- Strip bar (phone) shows first booking + "+N"
- Hint text uses first booking number
- Slot sheet shows booking numbers + destination
- Multi-slot: partial placement records CBM per slot
- Multi-slot: progress indicator shows placed/total
- Multi-slot: lot done when sum of placed CBM = total
- Multi-slot: rules re-run with remaining CBM after partial
- Map hides dock/staging/office/HRS/kiosk in place-cargo
- Map shows all areas in browse mode
- Phone stacked maps still work with tighter viewBox
