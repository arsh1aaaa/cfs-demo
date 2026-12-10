# Sprint 4 — AI-assisted reallocation: simulated "Ask AI" flow

> **Process rule:** One sprint at a time. When this sprint is done, stop and report. Sprint 5 does not start until the user explicitly says to proceed.

## Status

**Built, awaiting review.** Revised after the Sprint 3 review (brief v3). The original plan was "select a container, then describe an issue", answered by keyword matching. That was too many clicks, started from containers when people notice slots on the floor, and didn't look like AI. This version replaces it with a plan-level flow that visibly shows the AI doing something.

### Implementation notes (decisions made while building; flag any you disagree with)
- **Where it lives:** parsing is in `src/ai/understand.js` and responses in `src/ai/respond.js` (both pure, no React). The panel is `src/components/plan/AskAIPanel.jsx`, full width under the map. The map draws the overlay (`aiOverlay` prop on `FloorPlanMap`).
- **Reported slots during review** (new `REPORT_SLOTS` action) are written to the step 2 corrections log with the reviewer's message as the note, but don't discard the plan. A container planned in a reported slot is flagged "Slot reported unavailable", loses any approval, can't be approved until moved, and is listed under Needs attention.
- **Area reports** block only the area's open (free or partly available) slots. Slots already occupied stay occupied.
- **Slot chip:** it reads "2TR3-03 is actually occupied" when the plan has a container there. If not (for example after the step 2 demo correction makes 2TR3-03 partly available), the chip names another 2TR3 slot that holds a container, so the rehearsed prompt always has something to move.
- **Other phrasing understood:** "move 11 to CB2" (preferred area), "put DEMU1000011 in 2TR2-01" (named slot, explained if not allowed), "53 not in CB" (ruled-out zone), and "DEMU1000027's slot is wet" (the slot that container is in).
- **Dismiss** leaves a recorded correction in place: it's a fact the reviewer reported. Undo it in step 2.
- **Conversation** is kept when leaving and returning to the Plan view, and cleared when a plan is regenerated or space is edited.
- **Stale cards:** if the plan changes after a suggestion (the container moved, or the slot was taken or blocked), Accept is disabled with the reason.

## Goal

Show what AI-assisted reallocation would look like, without a live model. The reviewer types a problem in the words they'd use on the floor, from one box on the Plan view with nothing pre-selected. The AI shows **what it understood**, **what it checked** and **what it suggests**, drawn on the map. The reviewer accepts, refines or goes manual.

The message the demo must land: the AI interprets the human context, the rules engine decides what's legal, the human decides. Responses are scripted underneath, so they're reliable and need no API key.

## In scope

### Ask AI panel (Plan view)
- One plan-level box with a text input and **clickable prompt chips** (the rehearsed phrases). Responses appear as cards in a conversation list.
- A shortcut in the Reviewer panel, "Ask AI about this container", pre-fills the container.
- Each response carries a small, quiet "Simulated AI response" note.
- A short staged "thinking" sequence (understood → checking → suggestion) of about 1.5 s, so it reads as a process rather than an instant canned answer.

### Understanding the message (`src/ai/`, a pure function, no React)
- Extracts the **slot ids**, **container ids** (full id, or the last digits) and **area names** (such as 2TR3, CB2, LL) in the message, plus keyword intent:
  - slot unavailable ("occupied", "full", "wet", "can't use", "blocked")
  - area unavailable ("forklift is down at 2TR3")
  - closer to the dock ("closer to the dock", "near the dock", "by the dock")
  - whole-plan request ("move all …", "everything")
  - unknown
- Returns a structured result: intent, resolved slots / container / area, affected containers.

### The three-part response card
1. **What I understood:** the slot, container or area resolved, the constraint extracted, and which container(s) are affected.
2. **What I checked:** the number of candidate slots considered, how many passed the zone, fit and import/export rules, and the ranking basis.
3. **My suggestion:** the recommended slot with its reason (spare CBM, same zone, distance to the dock), up to **two alternatives**, and a statement that it passed the rules check.
   - Actions: **Accept**, **Show alternatives**, **Refine**, **Do it manually**, **Dismiss**.

### Rehearsed prompts and behaviour
- **"2TR3-03 is actually occupied"** (slot): records the slot as occupied using the **step 2 correction mechanism and log** (reason "Reported during review"), finds the container in it, and suggests the next best eligible slot, preferring the same zone. The affected container shows "Slot reported unavailable" until it's moved.
- **"DEMU1000053 needs to be closer to the dock"** (container): suggests the nearest free eligible slot to the north-wall dock, using `distanceToDock`.
- **"Forklift is down at 2TR3, nothing can be racked there"** (area, several containers): marks that area's slots blocked (reason "Equipment") and gives **one card per affected container**. Suggestions are worked out in sequence, so two containers never get the same slot. Each card is accepted separately. Only containers in the named area move.
- **"Move all oversized cargo to zone B"** (whole plan): politely declined as outside this flow.
- **Anything else:** "I couldn't tell which slot or container you mean. Did you mean one of these?", with the prompt chips. It never dead-ends.

### Rules the AI must obey
- Suggestions come from the engine's `slotEligibility`, so they can never be the wrong zone, overfill a slot, use a blocked or occupied slot, mix import with export, or use STAGE, KIOSK, HRS or the office.
- The AI **never displaces** another container: it only suggests free eligible slots. If none exist, it says so and offers manual reassign.

### Map overlay
- The suggested move is drawn as a **dashed arrow** from the container's current slot to the suggested slot. The suggested slot is highlighted, and the reported problem slot(s) are marked.

### Accept / Refine / Manual
- **Accept** applies the move through the existing `REASSIGN` action: status goes back to **proposed**, reason "AI-suggested: <short reason>". The reviewer still has to approve it.
- **Refine:** the reviewer types another message, and slots already suggested are excluded from the next suggestion.
- **Do it manually:** opens the Sprint 3 manual picker for that container.

### Review-flow follow-up: Approve & next
- A new **Approve & next** button in the Reviewer panel approves the container and selects the next one that needs review, so there's no re-selecting. Plain **Approve** stays. Approval remains individual (no "approve all").

## Deferred

| Item | Sprint |
|---|---|
| Plan-level approved state, "recorded in cFMS" output view with the export / import note, post-approval overwrite | 5 |
| Rules view | 5 |
| Final styling pass against the cFMS screenshots | 5 |

Permanently out of scope (brief §6): whole-plan natural-language replanning, any live LLM/API call, and a bulk "approve all".

## Review criteria (what you'll check)

1. There's one "Ask AI" box on the Plan view that needs no container selected. Prompt chips are visible, and typing also works.
2. "2TR3-03 is actually occupied" produces a card with all three parts, an arrow on the map, and a recorded correction (marker plus log entry). Accepting moves the container and shows "AI-suggested" as the reason.
3. "DEMU1000053 needs to be closer to the dock" suggests the nearest eligible free slot to the north-wall dock, with the distance in the reason.
4. "Forklift is down at 2TR3…" produces **two** cards, with different suggested slots, each accepted separately. No other container moves.
5. A whole-plan request is politely declined, and a random message gets the "did you mean" fallback with chips.
6. Suggestions never break the rules (zone, fit, blocked, mixing, non-storage areas), and the AI never displaces another container.
7. Refine gives a different suggestion, "Do it manually" opens the manual picker, and nothing is applied until Accept.
8. Each card carries the "Simulated AI response" note. It works with no network connection or API key.
9. "Approve & next" approves and moves to the next container needing review. Approval is still individual.
