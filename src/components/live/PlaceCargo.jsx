import { useMemo, useState } from 'react';
import { useAppState } from '../../state/AppState.jsx';
import { fmtTime } from '../../data/events.js';
import { isLocal, containerTotals } from '../../data/derive.js';
import { liveState, suggestionsFor, offerFor } from '../../engine/live.js';
import FloorPlanMap, { destColor } from '../map/FloorPlanMap.jsx';
import SlotSheet from './SlotSheet.jsx';

// Place cargo (Sprints 7–10). Opened from "Generate location plan" on the cFMS Tally – Cargo
// screen, for all the cargo unstuffed from that container. The right panel only describes the
// cargo; the clerk places a lot by tapping a slot on the map and confirming in the slot sheet
// (Sprint 10: no Placed button). A placed lot can be selected again and moved the same way.
// Sprint 10c: no "Why this slot?" on the card; the slot sheet carries an AI remark instead.
// Sprint 11 (brief v10): jobs show as "Job# ICS…"; the sheet names the lot at the top and its
// button reads Confirm.

// The sheet's top line for the selected lot.
function jobLine(lot) {
  if (!lot.destination) return 'POD not set';
  if (isLocal(lot.destination)) return 'Local cargo';
  return `Job#: ${lot.exportJob ?? 'not opened yet'}`;
}

function lotTitle(lot) {
  if (!lot.destination) return 'POD not set';
  if (isLocal(lot.destination)) return 'Local cargo';
  return lot.exportJob ? `Job# ${lot.exportJob}` : 'Export job not opened';
}

function kindLabel(t) {
  return t.isLongLength ? 'Long length' : t.isOddSize ? 'Oversized' : null;
}

export default function PlaceCargo() {
  const { state, dispatch } = useAppState();
  const lots = state.data.lots.filter((l) => l.containerId === state.containerId);
  const placementOf = Object.fromEntries(state.placements.map((p) => [p.lotId, p]));
  const unplaced = lots.filter((l) => !placementOf[l.id]);
  const firstLot = lots.find((l) => l.bookings.some((b) => b.id === state.itemId)); // the item the clerk came from
  const [selectedId, setSelectedId] = useState(firstLot && !placementOf[firstLot.id] ? firstLot.id : null);
  const [sheetSlotId, setSheetSlotId] = useState(null);

  const live = useMemo(
    () => liveState(state.data, state.corrections, state.placements),
    [state.data, state.corrections, state.placements]
  );
  const sugg = useMemo(
    () => suggestionsFor(unplaced, live, state.placements),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [live, state.containerId]
  );

  // Selection: the chosen lot (placed or not), else the first unplaced lot, else none.
  const selected = lots.find((l) => l.id === selectedId) ?? unplaced[0] ?? null;
  const selPlacement = selected ? placementOf[selected.id] : null;
  const recommendedId = selected && !selPlacement ? sugg.byLot[selected.id]?.slotId ?? null : null;
  const offer = useMemo(
    () => (selected ? offerFor(selected, state.data, state.corrections, state.placements) : null),
    [selected, state.data, state.corrections, state.placements]
  );

  // Map colours (Sprint 11): green = recommended, white = offered, everything else black.
  const highlight = {};
  if (offer) for (const id of offer.offered) highlight[id] = 'allowed';
  if (selPlacement) highlight[selPlacement.slotId] = 'current';
  if (recommendedId) highlight[recommendedId] = 'focus';
  const focusSlot = recommendedId ? live.slots.find((s) => s.id === recommendedId) : null;

  const place = (lotId, slotId) => {
    dispatch({ type: 'PLACE', lotId, slotId, by: sugg.byLot[lotId]?.slotId === slotId ? 'recommended' : 'other' });
    setSelectedId(null); // the next unplaced lot is selected
    setSheetSlotId(null);
  };

  const sheetSlot = sheetSlotId ? live.slots.find((s) => s.id === sheetSlotId) : null;
  const allPlaced = unplaced.length === 0;

  return (
    <div className="p-screen">
      <div className="p-map">
        <div className="p-map-head">
          <button className="t-btn t-btn-ghost" onClick={() => dispatch({ type: 'BACK_TO_TALLY' })}>‹ Tally</button>
          <span className="p-map-hint">
            {selected
              ? <>Tap a slot to {selPlacement ? 'move' : 'put'} <strong>{lotTitle(selected)}</strong></>
              : 'Tap a lot on the right to move it, or a slot if something there is wrong'}
          </span>
        </div>
        <FloorPlanMap
          building={state.data.building}
          areas={state.data.areas}
          slots={live.slots}
          dock={state.data.dock}
          profileById={live.profileById}
          live
          fmt={fmtTime}
          highlight={highlight}
          focusArea={focusSlot?.area ?? null}
          lotSelected={!!selected}
          ownLotIds={new Set(lots.map((l) => l.id))}
          focusJob={selected?.exportJob ?? null}
          onSlotClick={setSheetSlotId}
        />
      </div>

      <aside className="p-side">
        <div className="p-side-head">
          <div className="p-cont-id">{state.containerId}</div>
          <div className="p-cont-sub">{lots.length === 1 ? '1 lot' : `${lots.length} lots`} · {containerTotals({ bookings: lots.flatMap((l) => l.bookings) }).cbm} CBM</div>
        </div>

        <div className="p-lots">
          {lots.map((l) => {
            const p = placementOf[l.id];
            const a = sugg.byLot[l.id];
            const isSelected = selected?.id === l.id;
            const t = containerTotals(l);
            const kind = kindLabel(t);
            return (
              <div
                key={l.id}
                className={`lot-card ${p ? 'done' : ''} ${isSelected ? 'focus' : ''}`}
                onClick={() => setSelectedId(l.id)}
              >
                <div className="lot-top">
                  <span className="lot-title">{lotTitle(l)}</span>
                  {l.destination && (
                    <span className="dest-chip" style={{ background: destColor(l.destination) }}>{l.destination}</span>
                  )}
                </div>
                <div className="lot-meta">
                  {t.cbm} CBM
                  {kind && <span className="flag flag-over">{kind}</span>}
                  {!l.destination && <span className="flag flag-warn">POD not set</span>}
                </div>

                {p ? (
                  <div className="lot-placed">
                    ✓ In <strong>{p.slotId}</strong> · {fmtTime(p.at)}
                    {p.movedFrom && <span className="lot-tap"> · moved from {p.movedFrom}</span>}
                    {isSelected && <div className="lot-tap">Tap a green slot to move it</div>}
                  </div>
                ) : (
                  <>
                    <div className="lot-rec">
                      Recommended: <strong>{a ? a.slotId : 'no slot fits'}</strong>
                    </div>
                    {!isSelected && <div className="lot-tap">Tap to select</div>}
                  </>
                )}
              </div>
            );
          })}
        </div>

        {allPlaced && (
          <div className="p-done">
            <div className="p-done-title">✓ All cargo placed</div>
            <button className="t-btn t-btn-primary t-btn-block" onClick={() => dispatch({ type: 'BACK_TO_TALLY' })}>Back to tally</button>
          </div>
        )}
      </aside>

      {sheetSlot && (
        <SlotSheet
          key={`${sheetSlot.id}-${selected?.id ?? 'none'}`}
          slot={sheetSlot}
          lotName={selected ? lotTitle(selected) : null}
          jobLine={selected ? jobLine(selected) : null}
          pod={selected?.destination ?? null}
          moving={!!selPlacement}
          isCurrent={selPlacement?.slotId === sheetSlot.id}
          check={offer ? offer.checkOf(sheetSlot) : null}
          remark={offer && offer.offered.has(sheetSlot.id) ? offer.remarkOf(sheetSlot, recommendedId) : null}
          recommended={sheetSlot.id === recommendedId}
          lotById={live.lotById}
          onPlace={() => place(selected.id, sheetSlot.id)}
          onApply={(correction) => { dispatch({ type: 'APPLY_CORRECTION', slotId: sheetSlot.id, correction }); setSheetSlotId(null); }}
          onUndo={() => { dispatch({ type: 'UNDO_CORRECTION', slotId: sheetSlot.id }); setSheetSlotId(null); }}
          onClose={() => setSheetSlotId(null)}
        />
      )}
    </div>
  );
}
