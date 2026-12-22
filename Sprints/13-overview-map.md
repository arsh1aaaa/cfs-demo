Sprint 13 — Overview-mode map colours

Brief version: v12

What this sprint delivers
------------------------
When no lot is selected — after all lots are placed, or when browsing the map without a container — the map switches from "what's full" to "what's where":

- **White**: the slot has cargo in it (occupied or partly available). Tapping it opens the slot sheet showing the job numbers and booking numbers inside.
- **Green**: the slot is completely empty. Tapping it opens the slot sheet (correction link only, since there's nothing inside).

This replaces the previous no-lot-selected scheme where full slots were black (no text) and slots with room were white.

Partly available slots are white (they have cargo), not green. The free CBM is visible in the slot sheet when tapped.

What doesn't change
-------------------
- **Placing mode** (a lot is selected): green = recommended, white = can go, black = not available. No change.
- **Find mode**: amber = matched slots. The non-matched slots use the overview colours (white = has cargo, green = empty) instead of the old black/white.
- **Slot sheet contents**: already built in Sprint 12 — job numbers and booking numbers are listed when a slot has cargo.

Legend
------
The legend adapts by mode:
- Lot selected: Recommended · Can go here · Not available
- Overview (no lot selected): Has cargo · Empty
- Find mode: Found · Has cargo · Empty

Scope
-----
- Change the no-lot-selected map fill colours in FloorPlanMap.
- Change the find-mode non-matched slot colours to match.
- Update the legend text for overview and find modes.
- Update CSS classes as needed.
- Update existing tests if colour expectations change.

Implementation notes
--------------------
- `FloorPlanMap.jsx`: added `overview` flag (`live && !lotSelected`). When true, `hasCargo` slots get `lv-occupied` (white) and free slots get `lv-empty` (green). When false (lot selected), the existing `lotSelected || full → lv-full` (black) path is unchanged.
- `styles.css`: new classes `lv-occupied` (white fill, light stroke), `lv-empty` (light green fill #bbf7d0, green stroke), and legend swatches `lg-occupied` / `lg-empty`.
- Legend: overview mode shows "Has cargo / Empty"; find mode shows "Found / Has cargo / Empty"; placing mode unchanged ("Recommended / Can go here / Not available").
- Updated the Sprint 10c test suite (`e2e10d-11-12.mjs`): the three checks for black/white in the no-lot-selected state now expect green (lv-empty) and white (lv-occupied) instead of white (lv-open) and black (lv-full/lv-blank).
- All existing suites still pass: 10 (35), 10b (21), 10c (21), 11 (19), 12 (29) — 125 total.

Status: built, awaiting review
