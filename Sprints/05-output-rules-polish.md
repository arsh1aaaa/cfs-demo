# Sprint 5 — Approved/output state, Rules view, final styling pass

> **Process rule:** This is the final sprint. When it is done, stop and report, including how to run the full demo end to end.

## Status

**Built, awaiting review.** Handoff (how to run, demo script): `README.md`.

### Implementation notes (decisions made while building; flag any you disagree with)
- **End-state colour (resolves the §8 colour note):** the recorded state uses the cFMS navy from the icon rail (#2d2f83). It shows a round check stamp, "Approved · Recorded in cFMS", a navy last step "Recorded in cFMS" in the stepper, and navy "Manually overwritten" markers. Orange and cream stay reserved for cFMS-style warnings ("On hold" style callouts), so the two never read alike.
- **Transition:** approving the last container records the plan automatically and the Plan view becomes the recorded plan (top bar "Recorded Plan"). A recorded plan can't be unapproved, reassigned or changed by Ask AI; it changes only by overwrite. Home step 3 shows "Approved · Recorded in cFMS" with "Open recorded plan".
- **The approval gate** counts a container in a slot reported unavailable (Sprint 4) as a blocker, alongside unallocated containers. The Plan view says which containers block it and how to fix that.
- **Overwrite conflicts:** overwrite reuses the manual reassign picker with the same eligibility checks. A slot holding another container is shown as a conflict, but the overwrite can't be confirmed there, because a recorded plan never leaves a container without a slot. Move that container first.
- **"Surfaces on" column:** the output table maps each row to its record (export → export load plan, import → receiving / unstuffing record), so the note visibly applies to the rows.
- **Rules view** adds a read-only reference table of the zones on the floor plan (computed from the layout data), under the three rules.
- **Styling pass:** pages run full width as cFMS pages do. Secondary tables sit under pink section bars (Plan view "All containers", output "Recorded locations", Rules "Zones"), matching the green-then-pink pattern in image (1). The rest of the shell already followed the screenshots.

## Post-review change: Hold: no space (brief v4, 2026-12-10)

**Problem:** a container that no slot can take (for example DEMU1000069 without the CB1-01 correction) blocked the whole plan from ever reaching Approved, and the on-screen advice pointed to actions that couldn't work.

**Decision:**
- "Hold: no space" in the Reviewer panel, with a required reason (a note is required for "Other").
- Offered only when the container has no **free** eligible slot: it is unplaced, or in a slot reported unavailable. Slots held by other planned containers don't count, so a hold is still possible when the only alternative would be displacing someone.
- The plan reaches Approved when every container is approved or validly held, with at least one approved. Holding the last open container records the plan, and the form says so first.
- A hold stops counting if a free eligible slot appears. "Release hold" removes it before recording.
- The recorded plan lists held containers as "Not placed" with the reason: no slot, no "surfaces on" record, no overwrite.
- Advice text (approval gate, Reviewer panel, Needs attention, Ask AI) says to hold, or correct step 2 if the space reading is wrong, when nothing is free.

This replaces "the plan cannot reach Approved while anything is unallocated" below: it now applies only to unallocated containers that are not on hold.

## Goal

Complete the demo narrative:
- Once every container is individually approved, the plan moves to an "approved — recorded in cFMS" output state with the export / import explanatory note.
- The reviewer can still overwrite a location manually after approval.
- A read-only Rules view is added.
- A final pass makes the whole app match the real cFMS screenshots as closely as is reasonable.

## In scope

### Approved / output view
- When all containers are approved and none are unallocated, the plan transitions to **Approved** and an output view is shown, framed as **"Recorded in cFMS"**. It must not say "written to the export load plan".
- An explanatory note sits alongside it: *"For export cargo this surfaces on the export load plan; for import/unstuffing cargo it would surface on the corresponding receiving/unstuffing record."*
- The output shows the final floor-plan map, read-only with approved slots, plus a dense table of container → slot → zone → direction (import/export), so the note maps visibly onto the rows.
- **Overwrite manually** is available per container. It reuses the manual reassign picker (eligibility and conflict checks included), mirroring how staff handwrite over a printed plan today. After an overwrite, the row and slot show a "Manually overwritten" marker. The plan stays recorded.
- If any container is still unallocated, the plan cannot reach Approved, and the page says why.

### Rules view (read-only)
- A new nav entry, "Rules", showing a static, ordered, plain-language list:
  1. **Zone eligibility:** long-length cargo → Long Length Storage (LL); over-height / odd-size cargo → Odd Size (ODD); local import cargo → Local Cargo (LC); all other cargo → Cargo Bay (CB) or 2 Tier Rack (2TR). Staging, kiosks, high-risk storage and the office are not allocation targets.
  2. **Container fits slot:** each container takes one slot that can hold its cargo, using available space after the user's space checks. Import and export cargo never share a slot.
  3. **Tie-breaker between suitable slots:** placeholder, "to be defined with users".
- No editing controls. Self-service rule configuration is out of scope (brief §6).

### Final styling pass against `image (1).png` / `image (2).png`
- Match the screenshots' palette and structure:
  - a navy/indigo icon rail
  - a white top bar with a centred title
  - green and pink/red full-width section bars
  - lavender panel/modal headers
  - the numbered horizontal stepper
  - a filled blue pill primary button, with small bordered secondary buttons
  - dense grey-header tables
  - cream/orange callouts
- Floor-plan map polish: status colours consistent with the cFMS palette, legible slot labels at demo screen sizes, and the map staying plain SVG (APEX-portable, brief §10).
- **Colour note to resolve:** brief §8 originally reserved orange for the final state, but cFMS also uses orange/cream for "On hold" callouts. The screenshots win. The output state will be made distinct another way, and the handoff will state the exact choice.
- Consistent spacing, typography and status colours across Home, the map, the correction panel, the Reviewer panel, Output and Rules.
- An end-to-end demo run, to check nothing reads as generic or placeholder apart from the deliberately labelled tie-breaker.

## Deferred

Nothing. This closes the prototype. Everything else is out of scope per brief §6.

## Review criteria (what you'll check)

1. Approving the last container moves the plan to an "Approved — Recorded in cFMS" output view, with the map and table. The wording never says "written to the export load plan".
2. The export / import-unstuffing note is visible next to the output.
3. Overwrite manually works per container after approval, respects eligibility and conflicts, and marks the row and slot.
4. The plan cannot reach Approved while anything is unallocated, and the reason is shown.
5. The Rules view lists the 3 rules in order, in plain language and read-only, with the real zone names and the tie-breaker marked as a placeholder.
6. Side by side with the two screenshots, the app reads as part of the same product family.
7. The full demo runs cleanly, in this order:
   1. Retrieve → Confirm data
   2. Verify space → correct a slot → Confirm space
   3. Generate
   4. Review (approve / reassign / ask AI)
   5. Approved output → overwrite
   6. Rules
8. `npm run dev` instructions are in the handoff, and the app runs locally with no network dependency.
