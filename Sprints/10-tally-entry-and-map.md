# Sprint 10: Start from the tally screen, simpler map (brief v9)

> **Process rule:** One sprint at a time. When this sprint is done, stop, report what was built and how to see it, and wait for review.

## Status

**Built, awaiting review**, including review change 10b (a closer copy of the Tally – Cargo screen, below). Review change **10c** (black-only map, AI remark in the slot sheet) is also built. The decisions below came from the user's review of Sprint 9, and the follow-up discussion, on 2026-12-21. The choices made while building are listed under Implementation notes.

## Why

User feedback on Sprint 9:

- If the POD's area has space, don't show other available spaces.
- The back end must use the export job number, but booking numbers needn't be shown.
- There must be a way to update a location if the cargo ended up somewhere other than where the tally clerk first put it.
- Correcting a wrongly marked slot is done by the sorting clerk, not the tally clerk. No change is needed in the prototype; this is just for context.
- The map colours need to be clearer. Occupied spaces should be dark, so they're less confusing.
- Keep tapping the map to place cargo, but remove the Placed button. The right-hand panel should just show the cargo, and the clerk taps the recommended or an available space, then confirms.
- The flow starts in cFMS. The tally clerk is in the CFS Import Tally screen for a container. They open a cargo item (Tally – Cargo) and tap a new **Generate location plan** button that we add at the bottom. That leads straight to the map. The plan covers all the cargo unstuffed from that container, and the cargo type (e.g. oversized) comes from the tally.

## Decisions (agreed)

| # | Question | Decision |
|---|---|---|
| 1 | POD vs destination | **POD is the grouping key.** "Destination" is renamed **POD** everywhere, in the screens, the rules wording and the Rules view. FDEST is shown on the tally mock as information only. |
| 2 | Which slots does the map offer? | **The best tier only.** While the lot's POD areas have a slot that fits, only those are offered. When they're full, areas no POD holds are offered, and another POD's area only as a last resort. |
| 3 | Booking numbers | **Never shown.** The "n bookings" count is removed too. The export job still drives the grouping. |
| 4 | Moving a placed lot | **In scope.** The clerk re-enters the container's map, selects the placed lot (its card shows its current slot), taps a new slot and confirms "Move <lot> here". There's no separate move button. |
| 5 | Slot corrections | Kept as they are ("Something wrong with this slot?"). In production this belongs to the sorting clerk. |
| 6 | Map colours | **Black** = no room (occupied, full or blocked, including cargo placed today). **Green** = a slot this lot can go into, with its free CBM. **Blue** = the recommended slot. Other free slots are neutral. The POD bands stay. |
| 7 | Placed button | **Removed.** The card shows the cargo and "Recommended: CB2-02" as plain text. The clerk taps the slot on the map and confirms in the slot sheet. |
| 8 | Where the flow starts | The **Generate location plan** button sits **at the bottom of the per-item Tally – Cargo screen**. It opens the map for **all the cargo in that container**. The lot containing the item the clerk came from is selected first. |
| 9 | What is placed | Lots, as before. Cargo items from the same container with the same POD and export job share one slot, labelled by export job. Items with no job are grouped by POD. |
| 10 | Opening screen | The prototype **opens on a mock of the CFS Import Tally screen**. The live queue screen is hidden (its code is kept). The "Next event" clock is removed from the header. |
| 11 | How much of cFMS to mock | Only what the demo needs. **CFS Import Tally:** a container selector, plus the Tally / Cargo List rows (cargo type, item no., tally status; B/L, POD / Qty, WT / M3, FDEST, CNEE). **Tally – Cargo:** the item header and the Generate location plan button. |

## In scope

### Data (`src/data/shipments.js`)

Each booking (cargo item) gains the fields the tally mocks show:

- B/L number
- POD code
- FDEST
- consignee
- quantity and package type
- weight
- tally status
- cargo type label (GENERAL / OVERSIZED / LONG LENGTH)

**POD codes:**

| Code | Port |
|---|---|
| IDJKT | Jakarta |
| MYPKG | Port Klang |
| VNCLI | Ho Chi Minh, Cat Lai |
| SGSIN | Singapore |

At least one item has an FDEST different from its POD, as in the real screen (e.g. POD MYPKG, FDEST Kuala Lumpur). The booking id stays in the data but is never shown.

**Container order** in the selector follows the old event order, so the happy flow still works (DEMU1000011 before DEMU1000027).

### Engine (`src/engine/`)
- The rules key on POD. The field is renamed, or mapped from `destination`; the exact choice will be recorded in the implementation notes. Rule 3 becomes "POD & job grouping", and every reason text says POD.
- A new helper returns the **offered slots** for a lot: the allowed slots in the best grouping tier available (own POD areas → unclaimed → shared). Lots with no POD are offered every allowed slot. This drives the green outlines and the slot sheet's reason ("MYPKG's own area still has room").
- A placed lot can be re-placed. When the engine works out what a moved lot is allowed, its old slot doesn't count against it, and moving it frees its old slot.

### State (`src/state/AppState.jsx`)
- Views: `tally` (start), `item`, `place`, `rules`. The queue view is hidden.
- The event cursor and clock are no longer used.
- `PLACE` accepts an already-placed lot and moves it. The placement keeps a "moved from" note.

### Screens
- **CFS Import Tally mock** (new, `src/components/cfms/`). cFMS styling: navy bar "CFS IMPORT TALLY", the container line, then Tally | Cargo List rows with teal cargo blocks. Tapping a row opens Tally – Cargo.
- **Tally – Cargo mock** (new): the item header fields, the tally status, and the green **Generate location plan** button at the bottom. Back returns to the tally list.
- **Place cargo:**
  - **Removed:** the Placed button and the "n bookings" count.
  - **Cards:** the card shows "Recommended: CB2-02" as plain text; a placed card shows "✓ In CB2-02". Placed cards can be selected, to move them.
  - **Navigation:** Back returns to the tally screen.
- **Slot sheet:** "Put … here" / "Move … here". The not-offered reason adds the tier case. Everything else is as in Sprint 8.
- **Map:**
  - The black / green / blue / neutral colouring.
  - A placed-today slot is black with white text.
  - The legend shows: Recommended, Can go here, No room, plus the POD colours.
  - POD bands and job outlines stay.
- **Header:** the clock and Next event are removed. The Rules link stays.
- **Rules view:** "destination" becomes "POD".
- The type scale and hierarchy rules from Sprint 9 apply to every new screen. The cFMS mocks follow cFMS styling, but still use the six sizes.

### Docs
- **README:** the demo script is rewritten for tally → item → Generate location plan → map, including a move.
- **`docs/process-flow.html`:** the flow starts at the tally screen.

## Deferred / out of scope
- The sorting clerk's flow for correcting slots. The tally clerk's sheet keeps the correction for the demo.
- A full copy of the cFMS tally screens: photos, damage, markings, dimensions and other fields.
- Ask AI, Hold, splitting a lot, and warnings when an export job is linked after placement.

## Implementation notes

Decisions made while building, to flag for review:

1. **The field name stays `destination` in the engine.** It now holds the POD code (IDJKT, MYPKG, VNCLI, SGSIN). Everything the user sees says POD. A new `fdest` field holds the final destination, shown only on the tally mocks. This kept the rules engine diff to wording only.
2. **Offered slots are grouped into three levels**, from the engine's grouping tiers:
   - Level 1: next to the export job, or in the POD's own area.
   - Level 2: an unclaimed area.
   - Level 3: another POD's area (shared).

   The map offers only the best level that has a slot. A lot with no POD skips grouping, so every slot that fits is offered. This is `offerFor` in `src/engine/live.js`.
3. **Tapping a slot that fits but isn't offered** gives a clear reason in the sheet. For example: "VNCLI's own area still has room", or "An area no POD holds still has room".
4. **The reducer re-checks with the same offer check.** A placement or move can only go to a slot the map would offer, so the map and the state can't disagree.
5. **Placed slots with room left are not black.** Black means no room. A slot that still has space after a placement stays neutral, or green if this lot is offered there. Its label shows the lot in it. A slot that becomes full turns black.
6. **Re-entering a container whose lots are all placed selects nothing.** The clerk taps the card of the lot to move. The selected placed lot's current slot gets a blue outline. If the clerk comes from an unplaced item, that item's lot is selected first, as decided.
7. **A move keeps a note.** The card shows "✓ In CB1-03 · time · moved from CB1-04", and the old slot's space is given back straight away.
8. **The tally mock shows "LOCATION: <slot>"** in the item's teal block once its lot is placed. This is so the round trip is visible in the demo. Whether the real cFMS shows it is open.
9. **The cFMS mocks** live in `src/components/cfms/`, and the map screens keep their header. The "Prototype · mock of cFMS" tag makes clear which screens are mocks. The left rail icons are decorative.
10. **A lot with no export job** is labelled "Export job not opened" on its card, as before. Its POD chip says which cargo it is.
11. **Kept but not wired in:** the live queue (`QueueScreen.jsx`), the queue selectors and the scripted events. `fmtTime` is still used from `events.js`.
12. **One bug was found and fixed during the browser test.** The current-slot outline was only drawn on full slots. The old pale-green "free" fill was also overriding the neutral colour.

## Review change 10b: a closer copy of the Tally – Cargo screen (built)

After the Sprint 10 walkthrough, the user shared a screenshot of the real cFMS Tally – Cargo screen and asked for a more realistic mock. The user agreed the defaults below on 2026-12-21. This change is part of Sprint 10, not a new sprint, so the sprint is reviewed and committed as one piece.

| # | Question | Decision |
|---|---|---|
| 1 | Where Generate location plan sits | In the bottom button row, **next to Save**, filling the empty right half at the same height. It's in **cFMS blue**, not green, so it isn't read as a second Save. A small note says it opens the plan for all cargo in the container. |
| 2 | How much responds | Only these: **Back** and **×** return to the tally list, **‹‹ Prev / Next ››** step through the container's items, **Save** shows "Saved (mock)", and **Generate location plan** opens the map. The photo buttons, text boxes, checkboxes, IPPC and the package breakdown look real but don't respond. |
| 3 | Booking number | The **BKG** line is shown on this mock, because it copies a cFMS screen. Booking numbers still never appear on the map, cards or slot sheets. |
| 4 | Tablet layout (1180 × 820) | A **pop-up over the dimmed tally list**, with a light-blue "TALLY – CARGO" bar and a close ×. The header table, INSTR TO CLERK, the status and the photo buttons are fixed at the top. The item fields and the T1–T21 breakdown **scroll inside the pop-up**. Both button rows are fixed at the bottom, so Generate is always visible. There's no page scroll. |
| 5 | Data | Each item gets believable dummy values: **BKG**, MN / ACT columns for cargo type, QTY and PKG TYPE, a description, marking, port mark, and a package breakdown (e.g. T1 = 18, total = QTY). Remarks and instructions are blank, as in the screenshot. |

### Screen layout (from the screenshot)

**Fixed at the top:**

- **Header table.**
  - Left: a light-teal "ITEM n" cell.
  - Right: BKG / B/L / CNEE, then a yellow "REMARKS:" line.
  - Below: three columns of rows.

    | Left | Middle | Right |
    |---|---|---|
    | POD | M3 | WT |
    | cargo type | MN | ACT |
    | QTY | manifest value | actual value |
    | PKG TYPE | manifest value | actual value |

- **INSTR TO CLERK**, with an empty yellow field.
- **The tally status** in bold (OK).
- **"Take or Upload Photo" bar** (blue) with seven lavender buttons, each with a camera icon:
  - Row 1: Complete Cargo, DG/BATTERY, Damage Cargo, Port Mark.
  - Row 2: Additional Marking, After Reworks/ Special Instruction, Fumigation Cargo.

**Scrolls inside the pop-up**, in two areas side by side.

- Left half:
  - Actual Item No.
  - Actual Package Type.
  - Description (textarea).
  - Marking (textarea).
  - Class / Before / Battery checkboxes.
  - Additional Marking.
  - Cargo Remarks.
  - PORT MARK.
  - IPPC Stamp (NULL / Yes / No).
- Right half: a yellow-green "Package Breakdown" panel with T1–T21 inputs and a TOTAL.

**Fixed at the bottom:**

- Row 1: green **Save**, then **Generate location plan** (blue).
- Row 2: ‹‹ Prev (disabled on the first item) | Next ›› (lavender) | **Back →** (green).

### Files

- **`src/components/cfms/TallyCargo.jsx`:** rewritten. The tally list is rendered behind it, dimmed.
- **`src/data/shipments.js`:** adds the dummy fields (marking, port mark, actual values, breakdown).
- **`src/state/AppState.jsx`:** Prev / Next change `itemId` within the container.
- **`src/styles.css`:** the `cf-*` mock styles.
- **README:** the demo script's step 2 wording.

### Implementation notes for 10b

1. **The dummy fields are derived per item** by `tallyDetail(bk)` in `src/data/shipments.js`, so they always match the item's quantity, package type and weight:
   - BKG number: in the cFMS style, e.g. IBK010260024101.
   - Description: "42 CTNS = …", plus PO and net weight lines.
   - Marking: shipper, FDEST, carton numbers.
   - Package breakdown: stacks of 40, so 300 cartons → T1–T7 = 40, T8 = 20, total 300.

   Remarks, instructions, additional marking, cargo remarks and port mark are left blank, as in the screenshot.
2. **The pop-up sits over the dimmed tally list.** It covers the cFMS bar, like the real pop-up, and the left rail stays visible.
3. **The fields are read-only, not disabled**, so the text stays dark and readable. The checkboxes are disabled. The photo buttons and the IPPC buttons are plain shapes.
4. **The note "For all cargo unstuffed from <container>"** sits under the Generate button.
5. **Prev / Next reuse `OPEN_ITEM`**, so no reducer change was needed.
6. **The title bar reads "TALLY - CARGO"** with a hyphen, as in the real screen.

### Review criteria for 10b

1. Opening an item shows a pop-up that looks like the real Tally – Cargo screen. The layout and sections match the screenshot.
2. Generate location plan sits next to Save, in blue, and is always visible without scrolling the page.
3. Prev / Next step through the items, and Back / × return to the tally list. Save shows "Saved (mock)".
4. The BKG line shows on this mock only. The map screens still show no booking numbers.
5. Nothing on the page scrolls except the pop-up body.

## Review change 10c: only what matters on the map, and the "why" moves to the slot sheet (built)

The feedback, after the 10b walkthrough on 2026-12-21:

- Grey and black slots side by side are confusing. The tally clerk doesn't need to see the areas that are irrelevant to the cargo. Leave those slots black, with no slot or area text on them.
- The user suggested removing "Why this slot?" from the right-hand panel. Instead, the explanation should be an AI-generated remark in the pop-up that opens when the clerk taps a slot to allocate.

The user agreed the defaults below, and this change is folded into Sprint 10.

| # | Question | Decision |
|---|---|---|
| 1 | Colours | With a lot selected, every slot it can't go into is **black**, whether it's full, blocked, or free but not offered. No grey. Three colours: **blue** (recommended), **green** (can go here) and **black**. The legend's "No room" becomes **"Not available"**. |
| 2 | Text on black slots | **None**: no slot id, no "Occupied", no lot label. Blue and green slots keep their id and free CBM. The one exception: when moving a placed lot, its current slot keeps its id and blue outline. |
| 3 | Area labels and POD bands | The POD band and the area outline appear **only under areas that contain a blue or green slot**. The export-job outline shows for the selected lot's job. The landmarks stay hatched and labelled, for orientation: DOCK, STAGE, OFFICE, KIOSK, HRS. The POD chips leave the legend. |
| 4 | Tapping a black slot | It still opens the slot sheet, showing the reason (e.g. "VNCLI's own area still has room") and the "Something wrong with this slot?" link. |
| 5 | No lot selected (all placed) | Full slots are black with no text. Slots with room are white, with their id and free CBM. The slots holding this container's lots show the lot label. Tapping a slot goes to the correction, as now. |
| 6 | "Why this slot?" | **Removed from the lot card.** The card keeps the lot, POD chip, CBM, cargo-type flag and "Recommended: CB2-02". |
| 7 | AI remark in the slot sheet | When the clerk taps a blue or green slot, the sheet shows a short remark labelled **"Note"** above "Put / Move … here". (First built as "✦ AI remark"; the user then asked for plain "Note", with no icon: the clerk doesn't care that it is AI-generated.) It's one or two lines on why this slot suits the lot. On a green slot that isn't the recommendation, it also says why the recommended slot is a better fit, e.g. "Fine for IDJKT cargo, in IDJKT's own area. CB2-02 is a closer fit." A black slot shows the plain reason, as in item 4. |
| 8 | Where the remark comes from | **In the prototype, from the rules engine. There's no model call.** The remark is templated from the same reasons that picked the slot: the grouping tier, being next to the job, POD area, fit and the tie-breaker. So it is always consistent with the rules. The README tells the presenter to say this. In production, a model would phrase the remark from the same rule results. |

### Files

- `src/components/map/FloorPlanMap.jsx`:
  - The black rule.
  - No text on black slots.
  - Bands and outlines only for relevant areas.
  - The legend.
- `src/components/live/PlaceCargo.jsx`: removes "Why this slot?". Passes the remark inputs to the sheet.
- `src/components/live/SlotSheet.jsx`: the AI remark block.
- `src/engine/live.js`: a `remarkFor(lot, slot, …)` helper that builds the remark from the rule reasons.
- `src/styles.css`.
- README: the demo script mentions the remark, not "Why this slot?".
- `docs/process-flow.html`: the map colours.

### Implementation notes for 10c

1. **The AI remark is built by `offerFor(...).remarkOf(slot, recommendedId)`** in `src/engine/live.js`. It uses the same grouping tier, zone and fit that decide the offer. It has three forms:
   - **Recommended slot:** "Best fit. CB1 is VNCLI's area. Fits 4.6 of 24 CBM."
   - **Another green slot:** "Can go here. … CB1-04 is a closer fit, with less space left over." If the recommended slot is next to the export job and this one isn't, it says that instead.
   - **Moving a placed lot:** the same facts, without "Best fit". There is no recommendation when moving.
2. **The remark appears only on offered slots.** A black slot shows the plain rule reason, as before.
3. **"Recommended slot" in the sheet** is replaced by the remark's "Best fit".
4. **Black slots render no label at all.** The id is still in the tooltip, for accessibility and for tests. The corrected-slot corner mark still shows.
5. **With a lot selected:**
   - Area outlines, POD bands and export-job outlines show only for areas with a blue or green slot.
   - The job outline shows only for the selected lot's job.
   - With no lot selected, all of them show.
6. **Legend:**
   - With a lot selected: Recommended / Can go here / Not available.
   - With none: Has room / Full.

### Review criteria for 10c

1. With a lot selected, the map shows only blue, green and black slots, plus the landmarks. There are no grey slots.
2. Black slots carry no text. POD bands and area outlines show only under areas with a blue or green slot.
3. The lot card has no "Why this slot?".
4. Tapping the blue slot shows a "Note" explaining why it's recommended. Tapping a green slot shows a remark that also names the better-fit slot.
5. Tapping a black slot shows the reason and the correction link.
6. With every lot placed, full slots are black, slots with room are white with their id, and this container's lots are labelled.

## Review criteria (what you'll check)

1. The prototype opens on a mock CFS Import Tally screen. There's no live queue and no Next event clock.
2. Opening a cargo item shows Tally – Cargo, with the green **Generate location plan** button at the bottom.
3. Generate location plan opens the map for all the cargo in that container, with the item's lot selected first.
4. "POD" replaces "destination" everywhere. No booking numbers or booking counts appear.
5. While the lot's POD area has room, only slots in that area are green. Other free slots aren't offered.
6. Occupied, full and blocked slots are black. Offered slots are green. The recommended slot is blue.
7. There's no Placed button. Tapping a slot and confirming "Put … here" places the lot.
8. Opening the same container again, selecting a placed lot, tapping another offered slot and confirming "Move … here" moves it. The old slot frees up.
9. `npm run build` passes, and the README demo script runs cleanly.
