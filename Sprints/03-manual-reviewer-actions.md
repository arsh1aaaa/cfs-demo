# Sprint 3 — Manual reviewer actions: approve and manual reassign

> **Process rule:** One sprint at a time. When this sprint is done, stop and report. Sprint 4 does not start until the user explicitly says to proceed.

## Goal

Turn the read-only plan map into a working review surface. A **Reviewer** (generic label; the demo must not imply which role holds it) can approve each container's proposed slot, or manually move a container to a different eligible slot, with a clear conflict warning when the move would displace another container.

## In scope

### Reviewer action panel (per container, opened by selecting a container on the floor-plan map)
- The header reads "Reviewer". No named role or person.
- **Approve.** Marks that container's assignment `approved`. The slot changes to the approved colour, and approved is added to the legend.
- **Manual reassign:**
  - Highlights the eligible slots for this container directly on the floor-plan map, and lists them in the panel. Eligibility comes from the Sprint 2 engine helpers: zone eligibility (LL / ODD / LC / CB-2TR), available CBM after step-2 corrections, and no import/export mixing.
  - Ineligible slots cannot be chosen and show why: "wrong zone", "too small (x CBM available)", "blocked: <reason>", or "occupied".
  - Non-allocatable areas (STAGE, KIOSK, HRS, office) are never selectable.
  - **Conflict flag:** if the chosen eligible slot already holds another plan container, a warning names the container that would be displaced. The reviewer must confirm.
  - **On confirm:** the moved container takes the slot with status `proposed` and the reason "Manually reassigned by reviewer". The displaced container moves to the Unallocated / needs-attention list with the reason "Displaced by manual reassignment", and can then be reassigned itself.
  - Reassigning an already-approved container resets it to `proposed`.
- Containers in the Unallocated list can also be manually reassigned into any eligible free slot.
- A progress indicator on the plan page shows "X of Y containers approved".

### State
- All changes live in the shared reducer, in memory only. Approve and reassign are reducer actions, so Sprints 4 and 5 reuse them.

## Deferred

| Item | Sprint |
|---|---|
| Plan-level "Ask AI" flow and AI-suggested reallocation (no AI control is shown in the panel until then), plus an "Approve & next" button | 4 |
| Plan-level "approved / recorded in cFMS" transition, output view, post-approval overwrite | 5 |
| Rules view, final styling pass | 5 |

## Review criteria (what you'll check)

1. Selecting a container on the map opens a panel labelled "Reviewer" with Approve and Manual reassign.
2. Approve changes the slot colour and status, and the progress counter goes up.
3. Reassign highlights only eligible slots on the map. Trying to move the long-length container into a CB slot, a large container into a small or partly available slot, or anything into a blocked slot or STAGE, is blocked with a reason.
4. Picking a slot held by another container shows a conflict warning naming it. Confirming moves it to Unallocated with the "displaced" reason.
5. A displaced or unallocated container can be reassigned into a free eligible slot.
6. Reassigning an approved container drops it back to proposed.
7. Approving every container does **not** yet trigger the output state (that is Sprint 5). The counter simply reaches Y of Y.
8. No AI control ("Ask AI") is present yet.
