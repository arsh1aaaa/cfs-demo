# CFS AI-assisted cargo location planning: clickable prototype

This is a local-only demo of live cargo location planning for a container freight station, built for a tally/sorting clerk using a landscape tablet on the floor.

The flow starts in cFMS. The tally clerk opens a container in the CFS Import Tally screen, opens a cargo item, and taps a new **Generate location plan** button at the bottom of the Tally – Cargo screen. That opens a floor-plan map for all the cargo unstuffed from the container, with a recommended slot for each lot. The clerk taps a slot and confirms. Cargo is grouped by **POD** (port of discharge), and by **export job** once one has been opened. Booking numbers are never shown.

The prototype uses dummy data and has no backend. The two cFMS screens are mocks that show only what the demo needs. It isn't production software. The spec is `cfs-prototype-brief.md` (v12), and the sprint-by-sprint plan and decisions are in `Sprints/`.

## Run it

You need Node.js 20.19 or later (or 22.12+), as Vite requires. It runs fully offline once the dependencies are installed.

```
npm install
npm run dev
```

Open http://localhost:5173. The screens are designed for a landscape tablet (about 1180 × 820). Everything is kept in memory, so refreshing the page resets the demo.

## Demo script (about 5 minutes)

Map colours, with a lot selected: **green** = the recommended slot, **white** = other slots this lot can go into, **black** = not available (full, blocked, or not offered to this lot), with no text. Only the areas with an offered slot keep their outline and their POD band. With no lot selected (overview mode): **white** = slot has cargo, **green** = slot is completely empty. Tapping a white slot shows the job numbers and bookings inside.

Tapping a green or white slot opens the slot sheet: the lot's **Job#** (cFMS format, e.g. ECS010261200007) and POD at the top, a short **Note** explaining the choice. The clerk just sees "Note"; in production the note would be AI-generated. In the prototype this remark is written from the rules engine's result, with no model call: say so when presenting. In production a model would phrase it from the same rule results. The button reads **Confirm** (**Confirm move** for a placed lot).

1. **The tally screen.** The app opens on a mock of the cFMS **CFS Import Tally** screen for **DEMU1000011**. It shows three cargo items, each with its cargo type, tally status, B/L, POD, quantity, weight, M3, FDEST and consignee. There's no queue and no booking numbers.
2. **Generate the plan.** Tap **ITEM 1**. The Tally – Cargo pop-up opens over the list, laid out like the real cFMS screen: the header table, photo buttons, item fields and package breakdown. *Prev / Next* step through the items. Tap the blue **Generate location plan** button next to *Save*. The map opens for all the cargo in the container, with item 1's lot (**Job# ECS010261200007 · IDJKT**) selected.
   - **CB2-02** is green (recommended). The other IDJKT slots that fit are white. Everything else is black: while the IDJKT area has room, nothing else is offered.
   - Tap **CB2-03** (white). The note says it can go here, but CB2-02 is a closer fit. Close it.
   - Tap **CB1-04**. The sheet says the job can't go there, because it holds VNCLI cargo and different PODs never share a slot. Close it.
   - Tap **CB2-02**. The note says why it's the best fit. The sheet shows "Job#: ECS010261200007". Tap *Confirm*. The card shows "✓ In CB2-02". The second lot (VNCLI) is selected automatically: **CB1-04** is green and only **CB1-03** is white. Its sheet shows "Job#: not opened yet". Tap CB1-04 and *Confirm*.
   - Tap *Back to tally*. Each item now shows its **LOCATION**.
3. **Move a lot.** The VNCLI cargo actually went into the next bay. Open **ITEM 3** → *Generate location plan*. Tap the VNCLI card, tap **CB1-03**, then *Confirm move*. The card shows "moved from CB1-04", and CB1-04 frees up. Go back to the tally.
4. **Local cargo.** Pick **DEMU1000048** in the container selector, open its item and generate the plan. Its SGSIN cargo is local cargo, so it's recommended for LC. Place it.
5. **The job groups across containers.** Pick **DEMU1000027**, open item 1 and generate the plan.
   - Its Job# ECS010261200007 lot is recommended for **CB2-03**, next to the lot from DEMU1000011. Place it, and the map draws one labelled outline around the job.
   - The other lot, **POD not set**, is selected next. It has no POD, so every slot that fits is white. Put it in a white slot other than the recommendation, e.g. **CB3-02**.
6. **Correct a slot.** Pick **DEMU1000032** and generate the plan. Its long-length lot is recommended for **LL-2-01**. Its FDEST (Kuala Lumpur) differs from its POD (MYPKG): FDEST is information only.
   - Tap **LL-2-01** → *Something wrong with this slot?* → *Blocked* → *Equipment* → *Save*. No long-length slot is left, and the card says so.
   - Tap LL-2-01 again: the sheet says the lot can't go there because the slot is blocked. Tap *Something wrong with this slot?* → *Undo correction*. The recommendation comes back. Place it.
7. **Play out the day.** Do the same for DEMU1000084 (oversized, so it goes to ODD), DEMU1000053 and DEMU1000069.
8. **Find cargo.** Tap *‹ Tally*, then **Location map** in the cFMS bar. The map opens with no container, just a search box.
   - Type **0046**. The list shows job **ECS010260800046** (5 bookings · 3 slots), a cFMS sample job already in the warehouse. Tap it. Its 3 slots turn amber (CB3-01, 2TR1-02, LL-1-01), and the line above the map says "5 bookings in 3 slots".
   - Tap **CB3-01**. The sheet lists the 2 bookings inside it (booking no., job no., POD, qty, M3), highlighted.
   - Type **0552** and tap booking **GSINUKB260900552**. Only CB3-01 is amber.
   - Type **200007** and tap job **ECS010261200007**: the two slots placed today (CB2-02, CB2-03) with its 4 bookings. Tap × to clear.
   - The same search box is on the place-cargo map. Searching there clears the lot selection; × goes back to placing.
9. **Rules.** Tap *Rules* in the header to see the four rules in order, read-only.

## Where things are

| Area | Files |
|---|---|
| Warehouse layout and dummy shipments | `src/data/layout.js`, `src/data/shipments.js` |
| Cargo lots and the live slot state | `src/data/derive.js` (`buildLots`, `liveSlots`) |
| Rules engine (zone → fits slot → POD & job grouping → placeholder tie-breaker) | `src/engine/rules.js` |
| Live recommendations and offered slots for one container | `src/engine/live.js` (`suggestionsFor`, `offerFor`) |
| App state (one reducer) | `src/state/AppState.jsx` |
| cFMS mocks (CFS Import Tally, Tally – Cargo) | `src/components/cfms/` |
| Find cargo (slot contents, search by booking or job no.) and cargo already in the warehouse | `src/engine/find.js`, `src/data/existing.js` |
| Floor-plan map, plain SVG from a coordinates table (APEX-portable) | `src/components/map/FloorPlanMap.jsx` |
| Map screens | `src/components/live/` (header, place cargo, slot sheet), `src/components/RulesView.jsx` |
| Hidden live queue and scripted events (Sprints 7–9, not wired in) | `src/components/live/QueueScreen.jsx`, `src/state/selectors.js`, `src/data/events.js` |
| Parked batch screens and the simulated Ask AI (Sprints 1–6, not wired in) | `src/components/home/`, `src/components/plan/`, `src/ai/` |
