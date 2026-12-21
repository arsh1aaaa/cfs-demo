# Sprint 9: Queue clean-up and type hierarchy (brief v8)

> **Process rule:** One sprint at a time. When this sprint is done, stop, report what was built and how to see it, and wait for review.

## Status

**Built and reviewed.** (Superseded in part by Sprint 10: the queue is hidden and the flow starts from the cFMS tally screen. The type scale stays.) The decisions below came from the Sprint 8 review on 2026-12-21. The demo script is in `README.md`.

## Why

The feedback had three parts:

- **"Placed today" isn't needed on the home screen.** The clerk doesn't need to know what's been placed:
  - placed cargo is already visible on the map, labelled by export job and destination;
  - the record of what went where lives in cFMS, not on the tablet;
  - moving placed cargo is parked, so the clerk can't act on the list anyway.

  The placement is still confirmed straight away on the lot card ("✓ Placed in CB2-02").
- **Remove the accent on the Needs location cards.** The thick blue left bar and the blue border add noise.
- **Follow font hierarchy principles.** There are roughly ten ad-hoc sizes and weights across the screens, and some labels are louder than the content they label. For example, the uppercase section headings are nearly as big as the container ids under them.

## Decisions (agreed)

| # | Question | Decision |
|---|---|---|
| 1 | Keep "Placed today"? | **Remove it completely.** No count replaces it. |
| 2 | Keep "Arrived – not started"? | **Keep it**, as a quiet secondary list under Needs location. It shows what's coming. |
| 3 | Queue layout | **One column.** Needs location on top, then Arrived – not started. |
| 4 | Needs location card accent | **Removed.** The card is plain white with a thin grey border, like the other panels. The **Place ›** button is the only blue on the card. The "Needs location" heading and its count badge lose their blue too. |
| 5 | Type scale | A fixed scale, used on every screen (brief §8). See the table below. |
| 6 | Hierarchy rules | One dominant element per region. Contrast comes from weight and colour before size. Labels are never louder than the content they label. Blue is only for actions and the suggested slot. |

### Type scale (tablet, px)

| Level | Size / weight | Used for |
|---|---|---|
| Display | 28 / bold | The one thing to act on: the suggested slot ("CB2-02"); the clock |
| Title | 20 / bold | What the screen or card is about: container id, sheet title |
| Heading | 16 / semibold | Lot name (EJ-2412-007), button labels |
| Body | 15 / regular | Details: CBM, bookings, reasons, sheet text |
| Caption | 13 / regular, grey | Hints, legend, timestamps, "Tap to select" |
| Label | 12 / semibold, uppercase, grey | Section labels (NEEDS LOCATION, ARRIVED) |

Visible changes this causes:

- section labels get smaller and quieter;
- the container id on the queue cards goes from 21 to 20;
- the suggested slot goes from 30 to 28;
- the hint and legend text settle at caption size.

## In scope

- `src/components/live/QueueScreen.jsx`:
  - remove the Placed today column and its footnote;
  - lay out a single column;
  - make the Needs location cards neutral, keeping the Place button blue.
- `src/state/selectors.js`: the `done` group is no longer shown. It can stay in the selector, unused.
- `src/styles.css`:
  - define the six levels once, as CSS variables or utility classes;
  - apply them to the header, queue, place-cargo screen, lot cards, slot sheet, map hint and legend;
  - remove the ad-hoc sizes.

  The Rules page keeps its existing look; it's reference material.
- Docs:
  - **README demo script:** drop the references to *Placed today*. The end-of-day check becomes "Needs location and Arrived both empty".
  - **`docs/process-flow.html`:** the "Recorded in cFMS" box no longer says "Listed under Placed today".

## Deferred / out of scope

- How bookings and export-job groups are demarcated on the map. Still parked, as in Sprint 8.
- Text inside the SVG map (slot labels, area bands). It's sized in map metres, not on the type scale.

## Implementation notes

Decisions made while building. Flag any you disagree with.

- **Queue width:** the single column is centred and capped at 760 px, so the cards don't stretch across the whole tablet.
- **Section labels and counts:**
  - "NEEDS LOCATION" and "ARRIVED – NOT STARTED" are Label level (12, semibold, uppercase, grey).
  - Their count badges are grey too, so neither heading is blue any more.
- **Needs location cards:** thin grey border, with no left bar. The Place button is the only blue on the card. The container id is Title (20), the "Unstuffing since…" line is Body in grey, and the destination chips are Label size.
- **Arrived rows:** the container id is Body, and the arrival time is Caption.
- **Lot cards:**
  - **Text levels:** the lot name is Heading (16, it was 18), the details are Body, "Put in" is Caption, and the suggested slot is Display (28).
  - **Selected card:** only its suggested slot is blue. The other cards show their slot at Display size but in dark ink, so there's one blue focal point on the screen.
  - **Borders:** the selected card's border is 2 px blue, with no extra glow ring. Other cards have a 1 px grey border.
- **Header:**
  - The clock is Display (28, it was 24). "Cargo Location" is Heading (16).
  - The last-event text and the prototype tag drop to Caption and Label.
- **Slot sheet:**
  - The title is Title (20). The questions ("What's actually there?") are Heading. The text is Body.
  - "Suggested slot" is a blue Label. The "Something wrong with this slot?" link is Caption.
  - Option and reason buttons use Heading for their labels.
- **Not changed:** the Rules page, the SVG map text, and the close (×) glyph, as planned.
- **CSS:** the six levels are defined once as CSS variables (`--fs-display` … `--fs-label`). The tablet section of `styles.css` was rewritten to use only those. The old Placed today and Other-mode styles are gone.
- **Verification:**
  - A headless Chrome run at 1180×820 passed all 33 checks. It covered:
    - every Sprint 8 flow check;
    - no Placed today section;
    - the Needs location card has a 1 px grey border and no blue accent;
    - the whole day ends with an empty queue;
    - a type audit on the queue, the place-cargo screen and the slot sheet found every visible text element at one of the six sizes (28, 20, 16, 15, 13 or 12 px).
  - `npx vite build` passes.

## Review criteria (what you'll check)

1. The home screen has no Placed today section and no count of placed lots.
2. Needs location and Arrived – not started sit in one column, with Needs location first and more prominent.
3. The Needs location cards have no blue bar or blue border. The Place button is the only blue on them.
4. Every text element on the queue, place-cargo screen and slot sheet uses one of the six levels. On each lot card, the suggested slot is clearly the most prominent thing, and section labels are quieter than the content under them.
5. A container drops off the queue once all its cargo is placed, and its placements still show on the map.
6. `npm run build` passes, and the README demo script runs cleanly.
