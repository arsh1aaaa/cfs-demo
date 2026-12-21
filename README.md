# CFS AI-assisted cargo location planning: clickable prototype

This is a local-only demo of live cargo location planning for a container freight station, built for a tally/sorting clerk using a landscape tablet on the floor.

There's no next-day list of what will be unstuffed. When a container's unstuffing starts in cFMS, the system suggests a slot for each of its cargo lots. The clerk taps **Placed** to accept the suggestion, or picks another slot. Cargo is grouped by **final destination**, which comes from the import booking, and by **export job** once one has been opened.

The prototype uses dummy data and has no backend. The cFMS event feed is simulated. It isn't production software. The spec is `cfs-prototype-brief.md` (v6), and the sprint-by-sprint plan and decisions are in `Sprints/`.

## Run it

You need Node.js 20.19 or later (or 22.12+), as Vite requires. It runs fully offline once the dependencies are installed.

```
npm install
npm run dev
```

Open http://localhost:5173. The screens are designed for a landscape tablet (about 1180 × 820). Everything is kept in memory, so refreshing the page resets the demo.

## Demo script (about 5 minutes)

1. **The live queue.** The app opens at 08:00.
   - **DEMU1000011** is under *Needs location*, because its unstuffing started at 07:55.
   - DEMU1000048 is under *Arrived – not started*.
   - Nothing has been placed yet. There's no retrieve, confirm or verify step.
2. **Place DEMU1000011.** Tap the card. The map is on the left and the container's two cargo lots are on the right.
   - **EJ-2412-007 · Jakarta** is suggested for **CB2-02**. The slot pulses on the map and its area is outlined. Tap *Why this slot?* to see "CB2 is held by Jakarta".
   - **Ho Chi Minh, export job not opened** is suggested for **CB1-04**. That slot is partly filled with Ho Chi Minh cargo. Different destinations never share a slot.
   - Tap *Placed* on both cards, then *Back to queue*. Both lots now appear under *Placed today*.
3. **Next event.** Tap *Next event* in the header. The clock moves to 08:10 and DEMU1000048 starts unstuffing. Its Singapore cargo is local cargo, so it's suggested for LC. Place it.
4. **The job groups across containers.** Tap *Next event* three times. DEMU1000027 arrives, DEMU1000032 arrives, then DEMU1000027 starts unstuffing. Open DEMU1000027:
   - Its EJ-2412-007 lot is suggested for **CB2-03**, next to the lot placed earlier from DEMU1000011. Place it, and the map draws one labelled outline around the job.
   - The other lot is tagged **Destination not set**. Tap *Other*. Only the slots the rules allow light up. Tap one, and the card shows "slot chosen by clerk".
5. **Correct a slot.** Tap *Next event* (DEMU1000032 starts unstuffing) and open it. The long-length lot is suggested for LL-2-01.
   - Tap **LL-2-01** on the map, choose *Blocked* → *Equipment* → *Save*. No long-length slot is left, and the card says so.
   - Tap LL-2-01 again, then *Undo correction*. The suggestion comes back. Place it.
6. **Play out the day.** Keep tapping *Next event* and placing each container until the button reads *End of scripted day*. That's 9 lots placed in total.
7. **Rules.** Tap *Rules* in the header to see the four rules in order, read-only.

## Where things are

| Area | Files |
|---|---|
| Warehouse layout and dummy shipments | `src/data/layout.js`, `src/data/shipments.js` |
| Scripted cFMS events (arrivals, unstuffing starts) | `src/data/events.js` |
| Cargo lots and the live slot state | `src/data/derive.js` (`buildLots`, `liveSlots`) |
| Rules engine (zone → fits slot → destination & job grouping → placeholder tie-breaker) | `src/engine/rules.js` |
| Live suggestions for one container | `src/engine/live.js` |
| App state (one reducer) and the queue | `src/state/AppState.jsx`, `src/state/selectors.js` |
| Floor-plan map, plain SVG from a coordinates table (APEX-portable) | `src/components/map/FloorPlanMap.jsx` |
| Screens | `src/components/live/` (header, queue, place cargo, slot sheet), `src/components/RulesView.jsx` |
| Parked batch screens and the simulated Ask AI (Sprints 1–6, not wired in) | `src/components/home/`, `src/components/plan/`, `src/ai/` |
