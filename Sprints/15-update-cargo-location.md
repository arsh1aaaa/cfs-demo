Sprint 15 — Update cargo location

Brief version: v14

What this sprint delivers
------------------------

### Update cargo location (forklift correction)

When the forklift driver drops cargo at a different location than what the tally clerk assigned, the clerk needs to correct the record. The entry point is the same as normal placement: CFS Tally - Import > container > cargo item > Generate location plan.

The difference is that the container's lots are already placed. The view changes:

1. **On entry (all lots already placed):**
   - The map highlights where each lot currently is (its assigned slot).
   - Each lot card shows its current location (e.g. "In CB2-02") and an **Update Location** button/action.
   - No recommendations, no rules colouring.

2. **After tapping Update Location on a lot:**
   - The map enters **free-pick mode**: all slots become tappable, with no green/white/black rules colouring. The lot's current slot stays highlighted so the clerk can see where it was.
   - A hint tells the clerk to tap the slot where the cargo actually is.
   - The clerk taps the correct slot, the slot sheet opens with a **Confirm** button.
   - After confirming, the record is updated and the map reflects the new location.

3. **No rules engine.** The cargo is already physically somewhere — the clerk is correcting the record to match reality, not choosing the best location.

### How this differs from the existing Move flow

The existing Move (from v9) is for when the clerk wants to deliberately relocate a lot during or after placement. It uses the rules engine (green = recommended, white = can go, black = not available) and shows recommendations.

The Update Location flow is for correcting a mismatch between the record and reality. No rules, no recommendations — just "where did the forklift actually put it?"

Scope
-----
- Detect when all lots are already placed on entry to Generate location plan.
- Show current locations highlighted on the map (overview-style, not rules-based).
- Add "Update Location" action to placed lot cards.
- Free-pick mode: all slots tappable, no rules colouring, hint text.
- Slot sheet in free-pick mode: confirm the update.
- Existing Move flow (during placement with unplaced lots) stays unchanged.
- Existing tests must still pass.

Status: built, awaiting review

Test results
------------
- Sprint 15: 21/21 pass
- Sprint 10–14 regressions: 168/168 pass (all green)
- Total: 189/189

Files changed
-------------
- `src/state/AppState.jsx` — NEW `UPDATE_LOCATION` action (moves a lot without rules validation)
- `src/components/live/PlaceCargo.jsx` — `allPlacedOnEntry` detection, `updateMode` state, "Update Location" button on lot cards, free-pick highlight (overview colours, no rules), update-mode hint text
- `src/components/live/SlotSheet.jsx` — `updateMode` prop: "Confirm update" button, "currently recorded here" message for current slot
- `src/styles.css` — `.lot-update-btn` styling
