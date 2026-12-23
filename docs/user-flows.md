# User flows

Simple step-by-step flows for each user in the prototype. Format: screen/action > next screen/action > ... > outcome.

Two users in the prototype (brief §2): the **tally clerk** (floor, phone/tablet) and **office staff** (desk, browsing). Two production-only roles are referenced but have no screens of their own: the **forklift driver** and the **sorting clerk** — see §3.

## 1. Tally clerk

Entry: CFS Operations menu > **CFS Tally – Import**

### 1.1 Placing cargo (normal path)
CFS Tally – Import (pick a container) > Tally – Cargo (open one cargo item) > tap **Generate location plan** > Location plan map opens, first lot auto-selected > tap the recommended (green) or any allowed (white) slot > slot sheet shows booking number(s) + destination + a Note > tap **Confirm** > next unplaced lot auto-selects > repeat > all lots placed > back to Tally – Cargo

### 1.2 Placing cargo that needs multiple slots
Same entry as 1.1 > lot card says "Needs multiple slots" > tap the recommended slot > slot sheet shows "Place X CBM here · Y CBM to go" > tap **Confirm** > lot card shows a progress bar and the CBM placed so far > rules engine recommends the next slot for the remaining CBM > tap it > slot sheet > **Confirm** > repeat until the lot's full CBM is placed

### 1.3 Moving a placed lot
CFS Tally – Import > Tally – Cargo > **Generate location plan** again (container has placed lots) > select a placed lot > map shows its current slot outlined, with rules colouring (green/white/black) > tap a new slot > slot sheet > tap **Confirm move** > card updates to the new slot

### 1.4 Correcting a location (forklift put it somewhere else)
CFS Tally – Import > Tally – Cargo > **Generate location plan** (container is fully placed) > map shows every lot's current slot, no recommendations > select a lot > tap **Update Location** > map enters free-pick mode: every slot tappable, no rules colouring, current slot stays highlighted > tap the slot where the cargo actually is > slot sheet > **Confirm** > record updated

### 1.5 Flagging a wrong slot state
Tap any slot (while placing or browsing) > slot sheet > **Something wrong with this slot?** > choose Actually occupied / Partly available (+ free CBM) / Blocked (+ reason) / Actually free > confirm > slot state updates immediately and feeds later recommendations

## 2. Office staff

Entry: CFS Operations menu > **CFS – Cargo Tracking**

### 2.1 Finding cargo
CFS – Cargo Tracking > Location Map (browse mode, full map, every area visible) > type a booking or job number (4+ characters) > pick a match from the list > matching slot(s) highlight amber > tap a slot > slot sheet lists the bookings inside it (booking no., job no., POD, quantity/package type, M3)

### 2.2 Browsing without searching
CFS – Cargo Tracking > Location Map > tap any slot (overview colours: white = has cargo, green = empty) > slot sheet shows its contents, or "empty" with a correction link

## 3. Roles with no screens in the prototype

- **Forklift driver** — physically places cargo; a mismatch between where they put it and what was assigned is what triggers flow 1.4. Not simulated.
- **Sorting clerk** — in production, makes the slot-state corrections in flow 1.5. The prototype lets the tally clerk do this instead, for the demo.
