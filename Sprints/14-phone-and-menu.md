Sprint 14 — Phone layout and CFS menu

Brief version: v13

What this sprint delivers
------------------------

### 1. Phone-responsive layout (≤ 768 px)

The tally clerk uses a phone, not a tablet. Below the breakpoint the place-cargo and location-map screens switch from side-by-side (map + lot cards) to a stacked layout:

- **Lot strip (top).** A compact bar showing the selected lot's card (Job#, POD chip, recommended slot). Tapping it expands a scrollable list of all lot cards. Collapses back when a lot is selected.
- **Map (below).** Split into two tabs: **West** and **East**, along the central dividing wall. The site is two separate buildings, so the split is natural.
  - West: OFFICE, STAGE (west), ODD-W, CB1, LC1, LC2, KIOSK (west).
  - East: HRS, STAGE (east), CB2, CB3, 2TR1–3, LC3, LC4, ODD-E, LL areas, KIOSK (east/centre).
  - Each half is full-width and pinch-to-zoom.
- **Slot sheet.** Slides up as a bottom sheet (half-screen panel) over the map, instead of a centred pop-up.
- **Search box.** Stays in the header, full-width on phone.

The tablet layout (≥ 769 px) stays exactly as it is: side-by-side, single full map, centred slot sheet.

### 2. CFS Operations menu (new landing page)

A mock of the cFMS Operations menu, matching the real cFMS styling: a 4-column grid of tiles, each with a coloured gear icon and a label. Tiles to show (matching the screenshot):

| Tile | Icon colour | Responds? |
|---|---|---|
| CFS - Import Documents | Blue | No |
| CFS - Export Documents | Green | No |
| CFS - Receipt | Teal | No |
| CFS Planning | Purple | No |
| CFS Planning - Import | Yellow-green | No |
| CFS Planning - Export | Grey | No |
| CFS Tally - Import | Grey | **Yes → CFS Import Tally mock** |
| CFS Tally - Export | Orange | No |
| CFS Receiving | Red | No |
| CFS Container Status | Pink | No |
| CFS - Photos | Grey | No |
| CFS - Dashboard | Gold | No |
| **CFS - Cargo Tracking** | (new, pick a colour) | **Yes → Location Map (browse mode)** |

The tally clerk enters via CFS Tally - Import → opens an item → Generate location plan.
Office staff enter via CFS - Cargo Tracking → Location Map (browse), mainly to search export bookings.

### Confirmed decisions (from the meeting)

- The Generate location plan button stays on CFS Tally – Import → Tally – Cargo (the import side), because the tally clerk deals with imported containers.
- Office staff enter through CFS - Cargo Tracking and mainly search export bookings. This doesn't change existing functionality: the find-cargo search and browse mode already handle it.

Scope
-----
- New component: CfsMenu (the operations menu grid). Wire it as the new landing view.
- Update AppState to add a 'menu' view before 'tally'.
- CSS: responsive breakpoint at 768 px for the place-cargo and location-map screens.
- Split FloorPlanMap into two viewBox crops (West / East) on phone, with tab switching.
- Lot strip component for phone (compact selected-lot bar, expandable).
- Bottom-sheet variant of SlotSheet for phone.
- Existing tablet tests should still pass unchanged.

Status: built, awaiting review

Test results
------------
- Sprint 14: 33/33 pass
- Sprint 10–13 regressions: 135/135 pass (all green)

Files changed
-------------
- `src/components/cfms/CfsMenu.jsx` — NEW: CFS Operations menu (13 tiles, 2 active)
- `src/components/cfms/CfmsShell.jsx` — `showBack` / `actions` props for menu page
- `src/components/live/PlaceCargo.jsx` — phone layout (lot strip, map tabs, bottom sheet); `mapFrom` for correct back-navigation
- `src/components/map/FloorPlanMap.jsx` — `crop` prop (west/east viewBox split)
- `src/state/AppState.jsx` — `menu` view + `mapFrom` field in OPEN_MAP
- `src/App.jsx` — menu route
- `src/styles.css` — CFS menu grid, phone layout, bottom sheet, responsive breakpoint
