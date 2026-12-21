# Sprint 8: One tap flow on the map (brief v7)

> **Process rule:** One sprint at a time. When this sprint is done, stop, report what was built and how to see it, and wait for review.

## Status

**Built and reviewed.** (The review led to Sprint 9: removing "Placed today" from the queue.) The decisions below came from the Sprint 7 walkthrough discussion on 2026-12-21. The demo script is in `README.md`.

## Why

Sprint 7 gave the map two tap behaviours, depending on a mode:

- **Normally,** tapping a slot opened the "what's actually there?" correction sheet.
- **Only after tapping "Other" on a lot card** did tapping a slot mean "put the cargo here".

Feedback from the walkthrough: tapping the map ends up asking the clerk to check whether the space is right, and the clerk has to find and tap "Other" before they can put cargo somewhere else. That's backwards. On the floor, the natural move is to tap the spot where the cargo actually went. Correcting a slot should be possible, but it's the exception, not what a tap does.

## Decisions (agreed)

| # | Question | Decision |
|---|---|---|
| 1 | How many tap behaviours does the map have? | **One.** Tapping any slot opens the slot sheet. There is no "Other" mode or button. |
| 2 | How does the clerk see where else the lot may go? | The map always shows them for the selected lot: the suggested slot is emphasised (as now) and **every other allowed slot gets a light outline**. Slots the lot isn't allowed into are left as they are, not dimmed. |
| 3 | Happy path | Unchanged. **Placed** on the lot card puts the lot in the suggested slot, in one tap. |
| 4 | Sheet for an allowed slot | A big **"Put <lot> here"** button. Below it, a small **"Something wrong with this slot?"** link. |
| 5 | Sheet for a slot that isn't allowed | A **one-line reason** from the rules (for example "Holds Port Klang cargo" or "Too small: 8 of 11.5 CBM") and the same small link. |
| 6 | Sheet for a slot holding cargo placed today | What's in it, as in Sprint 7. No actions. |
| 7 | Correction | Behind "Something wrong with this slot?", inside the same sheet: what's actually there, then a one-tap reason, then Save. Undo stays for a corrected slot. |
| 8 | Confirmation | **The sheet is the confirmation.** Nothing is placed until "Put … here" is tapped, so a mis-tap on the map is harmless. |
| 9 | Which lot is selected? | The **first unplaced lot is selected automatically.** Tapping another lot card switches to it, and after a placement the next unplaced lot is selected. |
| 10 | Tapping a slot once every lot is placed | The sheet goes **straight to the correction** ("What's actually there?"). |

## In scope

### Place cargo (`src/components/live/PlaceCargo.jsx`)
- Remove the Other button, the pick mode and its Cancel. The lot card keeps Placed and "Why this slot?".
- The selected lot card is highlighted, as the focused card is today. Tapping a card selects it.
- Map highlights for the selected lot:
  - the suggested slot pulses and its area is outlined (as now);
  - every other allowed slot gets a light green outline.
- Other lots' suggestions keep their dashed outline, so the clerk can still see where they'd go.
- The map hint line reads, for example, "Tap a slot to put EJ-2412-007 somewhere else".

### Slot sheet (`src/components/live/CorrectionSheet.jsx`, may be renamed `SlotSheet.jsx`)
- New first view, chosen by the slot and the selected lot:
  - allowed: "Put <lot> here" (primary, full width), plus the small correction link;
  - not allowed: the reason from `slotEligibility` (the same check the reducer uses), plus the small correction link;
  - placed today: what's there, no actions;
  - all lots placed: open directly on the correction.
- "Put … here" dispatches `PLACE` with `by: 'other'` (or `'suggested'` if it is the suggested slot), closes the sheet and selects the next lot.
- The correction view is the Sprint 7 one, moved behind the link, with a back control to the first view.

### Map (`src/components/map/FloorPlanMap.jsx`)
- New highlight kind for "allowed" that sits alongside the suggestions: a light outline, with no dimming of the other slots.
- The legend shows "Suggested" and "Allowed" while a lot is selected.

### Docs
- README demo script: step 4 uses a tap on the map instead of Other; step 5 reaches the correction through "Something wrong with this slot?".
- `docs/process-flow.html`: the "Other" box becomes "Tap a slot on the map", and slot correction hangs off the slot sheet.

## Deferred / out of scope
- **How bookings and groups are demarcated on the map** (the other point from the walkthrough). It's parked until this sprint is reviewed. The options discussed were: number badges linking cards to slots, listing bookings in a slot, and outlining every export job and destination area.
- Moving a lot after it's placed, splitting a lot across slots, and everything else parked in Sprint 7.

## Implementation notes

Decisions made while building. Flag any you disagree with.

- **Placed only on the selected card.** The other lot cards show their suggested slot and "Tap to select", so the button, the map highlights and the hint line always refer to the same lot. In Sprint 7 every card had its own Placed button.
- **The map hint follows the selection**, for example "Tap a slot to put EJ-2412-007 somewhere else". Once every lot is placed it reads "Tap a slot if something there is wrong".
- **Sheet wording:**
  - The button reads "Put EJ-2412-007 here", using the same label as the lot card ("Destination not set", "Local cargo" or "Export job not opened" where there is no job).
  - On the suggested slot, the sheet also says "Suggested slot".
  - A slot the lot isn't allowed into shows "<lot> can't go here." with the rule's own reason, for example "Holds Ho Chi Minh cargo: different destinations never share a slot", "Too small: 8 of 11.5 CBM available" or "Blocked (Equipment)".
- **A slot holding cargo placed today:** the sheet lists what's in it. If it still has room and the selected lot is allowed there (same destination), "Put … here" is offered as well. The correction link is hidden for these slots, because correcting or moving placed cargo is parked.
- **Correction view:** it has a "‹ Back" to the first view. The rest is the Sprint 7 flow: options, a one-tap reason, then Save, with Undo on a corrected slot.
- **Placement source:** a lot put in its suggested slot through the sheet counts as "suggested". Any other slot counts as "slot chosen by clerk".
- **Highlights:** the selected lot's other allowed slots get a green outline, with no dimming. The other lots' suggestions keep their dashed blue outline. The legend reads "Suggested" and "Also allowed".
- **Code:** `CorrectionSheet.jsx` is replaced by `SlotSheet.jsx`. The Sprint 7 pick mode (Other, Cancel, dimming) is removed from the place-cargo screen. The map's unused `picking` option stays for now.
- **Verification:**
  - A headless Chrome run at 1180×820 passed all 27 checks. It covered:
    - no Other button anywhere;
    - the highlights moving when the selection changes;
    - a disallowed slot showing its reason and placing nothing;
    - placing through the sheet, then auto-selecting the next lot;
    - placing in a non-suggested allowed slot;
    - the correction through the link, then Undo;
    - after every lot is placed, a tap going straight to the correction;
    - a slot holding placed cargo showing its contents;
    - the whole scripted day, with no page scroll and no console errors.
  - `npx vite build` passes.

## Review criteria (what you'll check)

1. There is no "Other" button anywhere. Placed still puts the lot in the suggested slot in one tap.
2. With a lot selected, the map shows its suggested slot and a light outline on every other allowed slot, without any extra tap.
3. Tapping an allowed slot opens a sheet with "Put <lot> here". Tapping it records the lot there, and the next lot is selected.
4. Tapping a slot that isn't allowed shows a one-line reason, and nothing is placed.
5. The correction is reached only through "Something wrong with this slot?". It still works, including Undo, and the suggestions update straight away.
6. Tapping a slot with cargo placed today shows what's there. Once every lot is placed, tapping a slot opens the correction directly.
7. Tapping a different lot card moves the highlights to that lot.
8. `npm run build` passes, and the README demo script runs cleanly.
