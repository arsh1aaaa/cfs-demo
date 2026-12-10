# CFS AI-assisted cargo location planning: clickable prototype

A local-only demo of next-day cargo location planning for a container freight station. It uses dummy data, has no backend, and the AI is simulated: there is no model or API call. It isn't production software. The spec is `cfs-prototype-brief.md`, and the sprint-by-sprint plan and decisions are in `Sprints/`.

## Run it

You need Node.js 20.19 or later (or 22.12+), as Vite requires. It runs fully offline once the dependencies are installed.

```
npm install
npm run dev
```

Open http://localhost:5173. Everything is kept in memory, so refreshing the page resets the demo.

## Demo script (about 10 minutes)

1. **Retrieve data.** Click *Retrieve data*. The summary flags one booking with an unconfirmed outgoing-container mapping. Tick it, then *Confirm data*.
2. **Verify space.** Click *Verify space*. On the map, click **CB1-01** (the system says occupied), choose *Actually free*, reason *Cargo already collected*, then *Apply correction*. This frees the only slot big enough for DEMU1000069. Then *Confirm space is correct*.
   - To show the no-space case instead, skip the correction. DEMU1000069 then has no slot. Select it on the Plan view, use *Hold: no space* with a reason, and the other six can be approved and recorded.
3. **Generate.** Click *Generate plan*, then *Open plan*. Each slot shows its container and the rule that placed it. The tie-breaker is labelled as a placeholder.
4. **Review.**
   - Select a container to see *Why here*. Use *Approve & next* to step through.
   - *Manual reassign*: eligible slots are highlighted, and picking a slot that holds another container warns before displacing it.
   - *Ask AI* (below the map): click the chips, in order:
     - "2TR3-03 is actually occupied" (or the slot the chip names): the card shows what the AI understood, what it checked and what it suggests, with a dashed arrow on the map. *Accept* moves the container.
     - "DEMU1000053 needs to be closer to the dock": try *Show alternatives* and *Refine*.
     - "Forklift is down at 2TR3…": one card per affected container, each accepted separately.
     - "Move all oversized cargo to zone B": politely declined.
   - Approve every container. Approving the last one records the plan.
5. **Approved output.** The plan shows "Approved · Recorded in cFMS" with the export / import-unstuffing note. Click *Overwrite manually* on a row, pick a free highlighted slot and confirm. The row and slot are marked "Manually overwritten", and the plan stays recorded.
6. **Rules.** Open the list icon in the left rail: the three rules in order, read-only.

## Where things are

| Area | Files |
|---|---|
| Warehouse layout and dummy shipments | `src/data/layout.js`, `src/data/shipments.js` |
| Rules engine (zone → fits slot → placeholder tie-breaker) | `src/engine/rules.js` |
| Simulated AI (message parsing, suggestions) | `src/ai/understand.js`, `src/ai/respond.js` |
| App state (one reducer) | `src/state/AppState.jsx` |
| Floor-plan map, plain SVG from a coordinates table (APEX-portable) | `src/components/map/FloorPlanMap.jsx` |
| Screens | `src/components/home/`, `src/components/plan/`, `src/components/RulesView.jsx` |
