# Sprint 6 — Destination & export-job grouping (brief v5)

> **Process rule:** One sprint at a time. When this sprint is done, stop, report what was built and how to see it, and wait for review.

## Status

**Built, awaiting review.** The decisions below came from the user walkthrough feedback and the follow-up discussion (2026-12-21). The demo script is in `README.md`.

> **Superseded in part by Sprint 7 (brief v6).** The grouping rules, lots and data still apply. The batch screens (step 1 flag, plan table, reason trace, reviewer actions, Ask AI) are replaced by the live clerk flow in `07-live-clerk-flow.md`.

### Implementation notes (decisions made while building; flag any you disagree with)
- **Final dummy data:**
  - 7 incoming containers, 20 bookings, 9 cargo lots, 4 destinations (Jakarta, Port Klang, Ho Chi Minh, Singapore) and 3 export jobs (EJ-2412-007, -011, -015).
  - DEMU1000011 and DEMU1000027 each split into 2 lots.
  - BKG-24113 is the booking with no destination.
- **Areas held from yesterday** (`existingDestination` on occupied / partly available slots): CB1 by Ho Chi Minh, CB2 and 2TR2 by Jakarta, 2TR3 by Port Klang. The rest are unclaimed. A slot corrected to "actually free" loses its destination. Cargo the user reports in a slot the system read as free has an unknown destination.
- **Resulting plan:**
  - With the CB1-01 correction:
    - EJ-2412-007 sits in CB2-02 and CB2-03 (adjacent, outlined).
    - The Ho Chi Minh lot joins CB1-04 (same destination as the cargo already there).
    - DEMU1000069 (Port Klang) takes CB1-01, so CB1 is shared, with the reason stated.
    - The lot with no destination goes to 2TR3-03 by cargo type only.
  - Without the correction, DEMU1000069 has no slot and can be put on hold, as before.
- **Same-destination sharing:** a partly filled slot may take more cargo for the *same* destination (CB1-04). Only different destinations are kept apart.
- **"Next to" means same area and sharing an edge**, computed from the slot coordinates. A diagonal neighbour doesn't count.
- **Placement order:** restricted cargo first; then by destination (largest total first); within a destination, export-job lots grouped together, then lots with no job; largest first; lots with no destination last. The first lot of a multi-lot job prefers a slot with free room next to it, so the rest of the job can follow.
- **Reason codes:** Zone rule / Fits slot / Job group / Destination / Shared area / Tie-breaker. "Shared area" always wins the label, so a shared placement is never hidden behind another rule name.
- **Map:**
  - Each area has a band along its bottom edge in its destination's colour. A shared area gets an orange "SHARED" tag and a dashed orange outline.
  - Export jobs with more than one lot get a dashed outline with the job number above it. The outline turns red with "(split)" if the job's lots aren't all adjacent.
  - Destination colours are a lookup table (`DEST_COLORS`), which suits APEX.
- **Manual moves under rule 3:** the picker lists slots in rule-3 order (next to the job, the destination's area, unclaimed, shared) and labels each one. Splitting a job or entering another destination's area shows a warning but is allowed.
- **Ask AI:**
  - Ranking (other than "closer to the dock"): the slot you asked for, then the area you asked for, then rule 3, then same zone, then closest fit.
  - "Closer to the dock": distance first, but shared areas last.
  - A job's lots in one reply are suggested next to each other where possible; the card says when that isn't possible.
  - "Job 015" or "EJ-2412-015" resolves to the job. A container id or its last digits resolves to all that container's lots.
- **Direction** is kept only in the recorded plan's "surfaces on" column and note, as agreed.
- **Developer handover doc** (`docs/process-flow.html`) updated to the 4 rules and cargo lots.

## Why

Feedback from the walkthrough: *"Cannot use outgoing container no. as the logic since the container no. is not assigned till the day of packing itself."*

In cFMS the sequence is:

1. An export job is opened and linked to the import booking.
2. Only after that linking is it known which cargo leaves together.
3. The outgoing container number is assigned on packing day, which can be last minute.

The day before, the planner may not have a job number, and will not have an outgoing container number. The prototype's step 1 flag ("unconfirmed outgoing-container mapping") was therefore a false alarm. The plan needs keys that exist the day before.

## Decisions (agreed)

| # | Question | Decision |
|---|---|---|
| 1 | What is a "zone" for destination grouping? | A **physical area** (CB1, 2TR2, LC3 …). The cargo-type rules still decide which areas are eligible. |
| 2 | Can two destinations share an area? | Ideally no. Sharing happens only when no unclaimed area has room, which will happen as the warehouse fills. The plan marks a shared area and says why. |
| 3 | How is an export job grouped? | Its lots go in **adjacent slots** within the area. The map draws them as a **labelled group** (outline + job number). |
| 4 | Rule order | 1 zone eligibility → 2 lot fits slot → **3 destination & job grouping** → 4 tie-breaker (still a placeholder). |
| 5 | Import/export slot rule | Replaced by **"different destinations never share a slot"**. |
| 6 | Missing data | A missing destination is flagged in step 1. That lot is placed by cargo type only, never claims an area, never goes into a partly filled slot, and is listed as "Destination not set". A missing export job is not flagged (see #10). |
| 7 | Where does destination come from? | The **import booking**. |
| 8 | Unit of allocation | The **cargo lot**: the bookings from one incoming container that share a destination and export job. A container with cargo for two destinations becomes two lots in two slots. |
| 9 | What labels a location? | **Export job · destination** (e.g. `EJ-2412-007 · Jakarta`, `Jakarta · export job not opened`, `Singapore · local cargo`). The incoming container appears only as "Unstuffed from DEMU…" in the detail panel and table, for the unstuffing team. Outgoing container numbers appear nowhere. |
| 10 | Local vs transshipment cargo | Decided by **final destination**, a separate field on the import booking. **Singapore** means local cargo: it goes to LC and never has an export job. **Any other** destination means transshipment cargo: if it has no export job number, the export job hasn't been opened yet. Neither case is flagged. The old `isLocalImport` booking flag is replaced by this check. |
| 11 | Direction (import/export) | Removed from the rules. It is kept only for the output "surfaces on" note. |
| 12 | Brief §6 | Narrowed to "no multi-day or vessel-level transshipment planning". Destination grouping for next-day cargo is in scope. |

## In scope

### Data (`src/data/shipments.js`, `src/data/layout.js`)
- Remove `outgoingContainer` and `mappingConfirmed`. Add `destination` (may be null) and `exportJob` (may be null) to each booking.
- Lots are derived from bookings: group each container's bookings by (destination, export job). Lot ids are stable, e.g. `DEMU1000011-A`.
- Proposed dummy cases (the exact values are finalised while building and listed in the implementation notes):
  - **DEMU1000011** (LCL): two bookings for Jakarta on **EJ-2412-007**, and one for Ho Chi Minh whose export job is not opened yet. It splits into 2 lots.
  - **DEMU1000027** (LCL): Jakarta on **EJ-2412-007**, the same job from a different container, so the job group spans two lots. One booking has **no destination**, which drives the step 1 flag.
  - **DEMU1000032** (long-length): Port Klang, **EJ-2412-011**, placed in LL.
  - **DEMU1000084** (odd-size): Ho Chi Minh, export job not opened yet, placed in ODD.
  - **DEMU1000048** (local): final destination Singapore, so local cargo, placed in LC with no export job.
  - **DEMU1000053**: Port Klang, **EJ-2412-015**. This is the barely-fits sizing case and the "closer to the dock" Ask AI prompt.
  - **DEMU1000069**: Port Klang, no job. This is the no-space case; the CB1-01 correction still frees a slot.
- Occupied and partly available slots can carry `existingDestination` (replacing `existingDirection`). Yesterday's cargo there holds its area for that destination. At least one partly filled slot holds a different destination's cargo, so a lot that would fit by size is refused, and one area ends up shared so the "shared area" marking is visible.

### Step 1
- The summary reads by destination and job, e.g. "20 bookings from 7 incoming containers, for 4 destinations. 2 export jobs opened, 1 booking with no final destination…".
- The data flag "no final destination" replaces the outgoing-container flag. The acknowledge-then-confirm flow is unchanged.
- The bookings table drops the outgoing container column and shows Final destination and Export job ("Not opened yet" for transshipment cargo, "Local cargo" for Singapore).

### Rules engine (`src/engine/rules.js`)
- Plans lots, not containers. Placement order: restricted cargo first; then by destination, keeping each export job's lots together; then largest first.
- Rule 2: fits, and never shares a slot with a different destination's cargo.
- Rule 3, destination & job grouping, ranks eligible slots:
  1. In an area already held by the lot's destination, next to the same export job.
  2. In an area already held by the lot's destination.
  3. In an unclaimed area (the lot's destination then claims it).
  4. In another destination's area, marked **shared**.
  Lots with no destination skip rule 3 and never claim an area.
- Rule 4, the tie-breaker, is unchanged and still labelled as a placeholder.
- The reason text and the 3-step trace become 4 steps and name the destination and job outcome (e.g. "Next to EJ-2412-007 in CB2, held by Jakarta", or "Shared area: no unclaimed area had room").

### Map and Plan view
- Slot labels: export job · destination, "destination · export job not opened", "Singapore · local cargo", or "Destination not set".
- Area labels show the destination holding the area, or "Shared: Jakarta / Ho Chi Minh".
- Export-job groups: one outline around the job's adjacent slots, labelled with the job number. It stays plain SVG (APEX-portable).
- Detail panel and table:
  - Columns: Export job | Destination | CBM | Status | Slot | Area | Decided by | Reason.
  - "Unstuffed from DEMU…" is a secondary field.
  - The Direction column is removed from the plan table and kept only in the output table's "surfaces on" mapping.

### Reviewer actions, Hold, Ask AI, output (carry-over)
- Approve, Approve & next, Manual reassign, Hold: no space and Overwrite act on lots. The eligibility check uses the new destination rule. The reassign picker highlights the lot's destination area and the slots next to its job.
- A manual move that breaks a job apart or lands in another destination's area is allowed, with a warning. It is not blocked.
- Ask AI:
  - The chip "DEMU1000053 needs to be closer to the dock" becomes "EJ-2412-015 needs to be closer to the dock", giving one card per lot of the job.
  - Messages can name an export job, an incoming container, a slot or an area.
  - "What I checked" reports the destination rule.
  - Suggestions prefer the destination area and adjacency to the job, and say so when the job can't be kept together.
  - The slot- and area-problem prompts keep working.
- Rules view: 4 rules, with the new wording from brief §3.

### Docs
- README demo script updated: the new step 1 flag, the job group on the map, and the updated chip.
- Sprints 1 and 2 already point to this file where they mention the outgoing-container flag.

## Deferred / out of scope
- No outgoing container numbers anywhere, not even as an optional field on packing day.
- No re-planning when an export job is opened later in the day (multi-day or vessel-level transshipment planning stays out, brief §6).
- No user-configurable destination-to-area preferences (self-service rule configuration stays out).
- The open question about the two LL areas in the truck-bay strip is unchanged.

## Review criteria (what you'll check)

1. "Outgoing container" appears nowhere in the app.
2. Step 1 flags the booking with no final destination. Transshipment cargo without an export job shows "Not opened yet", Singapore cargo shows "Local cargo", and neither is flagged.
3. DEMU1000011 appears as two lots in two slots (Jakarta on EJ-2412-007, and Ho Chi Minh with its export job not opened). Singapore cargo goes to LC. No slot ever holds two destinations' cargo.
4. Each area on the map shows its destination. EJ-2412-007's lots, from two different incoming containers, sit in adjacent slots inside one labelled outline.
5. At least one area is marked shared, and its reason says why.
6. Map slots read as export job · destination. The incoming container shows only as "Unstuffed from …" in the panel and table.
7. Rules view lists 4 rules in order, with the tie-breaker still marked as a placeholder. Each reason code names the rule that decided it.
8. Approve, reassign (with the job-split / other-destination warning), Hold, the three Ask AI prompts and Overwrite all still work end to end on lots.
9. `npm run build` passes and the README demo script runs cleanly.
