# CFS AI-assisted cargo location planning: clickable prototype

A local-only demo of next-day cargo location planning for a container freight station. Cargo is grouped by **final destination** (from the import booking) and **export job** (once one has been opened in cFMS); the outgoing container number isn't used, because it is only assigned on packing day. It uses dummy data, has no backend, and the AI is simulated: there is no model or API call. It isn't production software. The spec is `cfs-prototype-brief.md`, and the sprint-by-sprint plan and decisions are in `Sprints/`.

## Run it

You need Node.js 20.19 or later (or 22.12+), as Vite requires. It runs fully offline once the dependencies are installed.

```
npm install
npm run dev
```

Open http://localhost:5173. Everything is kept in memory, so refreshing the page resets the demo.

## Demo script (about 10 minutes)

1. **Retrieve data.** Click *Retrieve data*. The summary reads by destination and export job, and flags one booking with no final destination (BKG-24113). *Show booking lines*: Singapore cargo is local cargo, and transshipment cargo without a job shows "Not opened yet" (normal the day before, so not flagged). DEMU1000011 carries cargo for two destinations, so it splits into two cargo lots. Tick the flag, then *Confirm data*.
2. **Verify space.** Click *Verify space*. The coloured band under each area shows the destination whose cargo is already there (CB1 Ho Chi Minh, CB2 and 2TR2 Jakarta, 2TR3 Port Klang). On the map, click **CB1-01** (the system says occupied), choose *Actually free*, reason *Cargo already collected*, then *Apply correction*. This frees the only slot big enough for DEMU1000069 (Port Klang). Then *Confirm space is correct*.
   - To show the no-space case instead, skip the correction. DEMU1000069 then has no slot. Select it on the Plan view, use *Hold: no space* with a reason, and the other lots can be approved and recorded.
3. **Generate.** Click *Generate plan*, then *Open plan*. Each slot shows the lot's export job and destination and the rule that placed it. Point out:
   - EJ-2412-007's two lots, unstuffed from two different containers, sit next to each other in CB2 (Jakarta's area) inside one labelled dashed outline.
   - DEMU1000069 had nowhere to go in a Port Klang or unclaimed area, so CB1 is marked **SHARED** (Ho Chi Minh / Port Klang), and its reason says why.
   - The Ho Chi Minh lot joins the partly filled CB1-04, which already holds Ho Chi Minh cargo; Jakarta cargo is never put there.
   - The lot with no destination (2TR3-03) is placed by cargo type only. The tie-breaker is labelled as a placeholder.
4. **Review.**
   - Select a lot to see *Why here* (four rule steps). The panel shows "Unstuffed from DEMU…" for the unstuffing team. Use *Approve & next* to step through.
   - *Manual reassign*: eligible slots are highlighted and listed in rule-3 order. Picking a slot that splits an export job or lands in another destination's area warns but is allowed; a slot holding another lot warns before displacing it.
   - *Ask AI* (below the map): click the chips, in order:
     - "2TR3-03 is actually occupied" (or the slot the chip names): the card shows what the AI understood, what it checked (including destination & job grouping) and what it suggests, with a dashed arrow on the map. *Accept* moves the lot.
     - "EJ-2412-015 needs to be closer to the dock": the AI resolves the export job to its lot and suggests a nearer slot in an unclaimed area. Try *Show alternatives* and *Refine*.
     - "Forklift is down at 2TR3…": one card per affected lot, each accepted separately. The Port Klang lot is steered to CB1, which already holds Port Klang cargo.
     - "Move all oversized cargo to zone B": politely declined.
   - Approve every lot. Approving the last one records the plan.
5. **Approved output.** The plan shows "Approved · Recorded in cFMS" with the export / import-unstuffing note. Click *Overwrite manually* on a row, pick a free highlighted slot and confirm. The row and slot are marked "Manually overwritten", and the plan stays recorded.
6. **Rules.** Open the list icon in the left rail: the four rules in order, read-only.

## Where things are

| Area | Files |
|---|---|
| Warehouse layout and dummy shipments | `src/data/layout.js`, `src/data/shipments.js` |
| Cargo lots (bookings grouped by destination + export job) | `src/data/derive.js` (`buildLots`) |
| Rules engine (zone → fits slot → destination & job grouping → placeholder tie-breaker) | `src/engine/rules.js` |
| Simulated AI (message parsing, suggestions) | `src/ai/understand.js`, `src/ai/respond.js` |
| App state (one reducer) | `src/state/AppState.jsx` |
| Floor-plan map, plain SVG from a coordinates table (APEX-portable) | `src/components/map/FloorPlanMap.jsx` |
| Screens | `src/components/home/`, `src/components/plan/`, `src/components/RulesView.jsx` |
