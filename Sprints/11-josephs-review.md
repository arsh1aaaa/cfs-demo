# Sprint 11: Joseph's review (brief v10)

> **Process rule:** One sprint at a time. When this sprint is done, stop, report what was built and how to see it, and wait for review.

## Status

**Built, awaiting review.** The decisions below come from Joseph's review of Sprint 10 and were agreed on 2026-12-21. The choices made while building are listed under Implementation notes.

## Why

Feedback from Joseph:

- "Do we need to also color green for other options? I thought we can keep it no colour (i.e. white) and only highlight the one recommended as green instead." Green for the other options read like a second recommendation.
- "Rather than 'Put EJ-2412-007 here', can this not be a 'Confirmed', and then we display the job number above somewhere, with Job#: ICS010241200007. For the mock-up, use the cFMS job format to get better association for user review."

## Decisions (agreed)

| # | Question | Decision |
|---|---|---|
| 1 | Map colours | **Recommended = green** (it pulses, and its area has a green dashed outline). **Other slots the lot can go into = white**, with dark text. **Everything else = black**, with no text, as in 10c. The legend reads: Recommended (green), Can go here (white), Not available (black). The selected card's "Recommended: CB2-02" is shown in green. Other blue elements stay blue: buttons, the selected card's border, and the moving lot's current-slot outline. |
| 2 | The button | **Confirm**, or **Confirm move** for a placed lot. A button already reading "Confirmed" would look done before it's tapped. After the tap the sheet closes and the card shows "✓ In CB2-02", as now. |
| 3 | The job number format | Use the cFMS format: **ICS010 + YY + MM + a 5-digit sequence**. Joseph's example, ICS010241200007, matches our EJ-2412-007, and the format agrees with the job in the cFMS screenshot URL (ICS010261200291). The dummy jobs become: EJ-2412-007 → **ICS010241200007**, EJ-2412-011 → **ICS010241200011**, EJ-2412-015 → **ICS010241200015**. |
| 4 | Where "Job#" shows | **Slot sheet:** under the slot id, above the note and the button, as "Job#: ICS010241200007" with the POD chip. **Lot card title:** "Job# ICS010241200007". **Map:** the export-job outline label. **Map hint:** "Tap a slot to put Job# …". |
| 5 | Lots with no job number | **Slot sheet:** "Job#: not opened yet", plus the POD chip. Local cargo shows "Local cargo"; a lot with no POD shows "POD not set". **Card titles:** keep their current wording ("Export job not opened", "Local cargo", "POD not set"). |
| 6 | Where this is recorded | A new sprint (Sprint 10 is committed). Brief v10. |

## In scope

- **Data (`src/data/shipments.js`):** the export job numbers change to the cFMS format. The engine and grouping are unchanged, since only the strings change.
- **Map (`src/components/map/FloorPlanMap.jsx`, `src/styles.css`):** the green/white colours and legend, which are already in place as the trial. The job outline label shows "Job# …".
- **Lot card and hint (`src/components/live/PlaceCargo.jsx`):** the "Job# …" title, and the green recommended slot id.
- **Slot sheet (`src/components/live/SlotSheet.jsx`):**
  - a "Job#" line with the POD chip at the top;
  - the button reads Confirm or Confirm move;
  - the not-allowed message keeps its "<lot> can't go here" form, using the same lot name as the card.
- **Note wording (`src/engine/live.js`):** jobs are named "Job# …" in the note text.
- **Tally mock (`src/components/cfms/TallyCargo.jsx`):** the EXPORT JOB value shows the new format wherever it appears.
- **Docs:** the README demo script (colours, Confirm, job numbers), `docs/process-flow.html` (colours, Confirm), and these implementation notes.

## Out of scope

- Any change to the rules, to the offer tiers or to the tally mocks' layout.

## Implementation notes

1. **Only the job strings changed.** The dummy job numbers in `src/data/shipments.js` (and a comment in `events.js`) now use the cFMS format. Grouping and sort order are unchanged, because ICS…007 < …011 < …015 sorts the same way as before.
2. **"Job# " is added when the job is displayed:**
   - the card title and the hint ("Job# ICS010241200007");
   - the map's job outline label;
   - the note text ("Next to the rest of Job# ICS010241200007 in CB2").
3. **Small slot labels on the map show the bare number.** Slots holding placed cargo show "ICS010241200007" without "Job#", because space is tight.
4. **The slot sheet's top line** comes from `jobLine(lot)` in `PlaceCargo.jsx`:
   - "Job#: …" or "Job#: not opened yet", with the POD chip;
   - "Local cargo", with the SGSIN chip;
   - "POD not set".

   It is hidden while the sheet shows the correction view.
5. **The "can't go here" message** names the lot the way its card does (e.g. "Job# ICS010241200007 can't go here").
6. **The job outline follows the 10c rule.** It is only drawn for the selected lot's job, or for every job when no lot is selected. So right after the second ICS010241200007 lot is confirmed and the next lot is auto-selected, the outline isn't visible until that lot is placed or deselected.
7. **Old docs keep the old wording.** The Sprint 1–10 files and the parked Ask AI code still say EJ-2412-…; they're historical and not wired in.

## Review criteria (what you'll check)

1. With a lot selected, the recommended slot is green. The other slots it can go into are white, and everything else is black. The legend matches.
2. Tapping a slot shows "Job#: ICS010241200007" (or the no-job wording) at the top of the sheet, then the note, then a **Confirm** button. For a placed lot the button is **Confirm move**.
3. The lot cards, the map's job outline and the hint use "Job# ICS0102412000NN". No "EJ-" numbers remain anywhere.
4. Placing, moving, corrections and job grouping work as before. The second ICS010241200007 lot is still recommended next to the first.
5. `npm run build` passes, and the README demo script runs cleanly.
