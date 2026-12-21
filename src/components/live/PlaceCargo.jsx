import { useMemo, useState } from 'react';
import { useAppState } from '../../state/AppState.jsx';
import { fmtTime } from '../../data/events.js';
import { isLocal, containerTotals } from '../../data/derive.js';
import { lotProfile, slotEligibility } from '../../engine/rules.js';
import { liveState, suggestionsFor, eligibleFor } from '../../engine/live.js';
import FloorPlanMap, { destColor } from '../map/FloorPlanMap.jsx';
import SlotSheet from './SlotSheet.jsx';

// Place cargo (Sprints 7–8): one container at a time. Map on the left, its cargo lots on the right.
// One lot is selected at a time. The map shows its suggested slot and every other slot it is
// allowed into. Placed = the suggested slot, in one tap. Somewhere else = tap the slot on the map,
// which opens the slot sheet (Sprint 8: there is no "Other" mode).

function lotTitle(lot) {
  if (!lot.destination) return 'Destination not set';
  if (isLocal(lot.destination)) return 'Local cargo';
  return lot.exportJob ?? 'Export job not opened';
}

export default function PlaceCargo() {
  const { state, dispatch } = useAppState();
  const [selectedId, setSelectedId] = useState(null);
  const [whyId, setWhyId] = useState(null);
  const [sheetSlotId, setSheetSlotId] = useState(null);

  const container = state.data.containers.find((c) => c.id === state.openContainerId);
  const lots = state.data.lots.filter((l) => l.containerId === state.openContainerId);
  const placementOf = Object.fromEntries(state.placements.map((p) => [p.lotId, p]));
  const unplaced = lots.filter((l) => !placementOf[l.id]);

  const live = useMemo(
    () => liveState(state.data, state.corrections, state.placements),
    [state.data, state.corrections, state.placements]
  );
  const sugg = useMemo(
    () => suggestionsFor(unplaced, live, state.placements),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [live, state.openContainerId]
  );

  if (!container) return null;

  // The first unplaced lot is selected automatically; tapping a card switches to it.
  const selected = unplaced.find((l) => l.id === selectedId) ?? unplaced[0] ?? null;
  const selectedSlotId = selected ? sugg.byLot[selected.id]?.slotId : null;
  const allowed = selected ? eligibleFor(selected, live) : [];

  // Map highlights: the selected lot's suggestion pulses, its other allowed slots get a light
  // outline, and the other lots' suggestions stay dashed.
  const highlight = {};
  for (const s of allowed) highlight[s.id] = 'allowed';
  for (const l of unplaced) {
    const a = sugg.byLot[l.id];
    if (a && l.id !== selected?.id) highlight[a.slotId] = 'suggest';
  }
  if (selectedSlotId) highlight[selectedSlotId] = 'focus';
  const focusSlot = selectedSlotId ? live.slots.find((s) => s.id === selectedSlotId) : null;

  const place = (lotId, slotId) => {
    dispatch({ type: 'PLACE', lotId, slotId, by: sugg.byLot[lotId]?.slotId === slotId ? 'suggested' : 'other' });
    setWhyId(null);
    setSelectedId(null); // the next unplaced lot is selected
    setSheetSlotId(null);
  };

  const sheetSlot = sheetSlotId ? live.slots.find((s) => s.id === sheetSlotId) : null;
  const sheetCheck = sheetSlot && selected ? slotEligibility(lotProfile(selected), sheetSlot, undefined) : null;
  const allPlaced = unplaced.length === 0;

  return (
    <div className="p-screen">
      <div className="p-map">
        <div className="p-map-head">
          <button className="t-btn t-btn-ghost" onClick={() => dispatch({ type: 'BACK_TO_QUEUE' })}>‹ Queue</button>
          <span className="p-map-hint">
            {selected ? <>Tap a slot to put <strong>{lotTitle(selected)}</strong> somewhere else</> : 'Tap a slot if something there is wrong'}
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
          onSlotClick={setSheetSlotId}
        />
      </div>

      <aside className="p-side">
        <div className="p-side-head">
          <div className="p-cont-id">{container.id}</div>
          <div className="p-cont-sub">{lots.length === 1 ? '1 lot' : `${lots.length} lots`} · {containerTotals(container).cbm} CBM</div>
        </div>

        <div className="p-lots">
          {lots.map((l) => {
            const p = placementOf[l.id];
            const a = sugg.byLot[l.id];
            const isSelected = selected?.id === l.id;
            const t = containerTotals(l);
            return (
              <div
                key={l.id}
                className={`lot-card ${p ? 'done' : ''} ${isSelected ? 'focus' : ''}`}
                onClick={() => !p && setSelectedId(l.id)}
              >
                <div className="lot-top">
                  <span className="lot-title">{lotTitle(l)}</span>
                  {l.destination && (
                    <span className="dest-chip" style={{ background: destColor(l.destination) }}>{l.destination}</span>
                  )}
                </div>
                <div className="lot-meta">
                  {t.cbm} CBM · {l.bookings.length === 1 ? '1 booking' : `${l.bookings.length} bookings`}
                  {t.isLongLength && <span className="flag flag-over">Long-length</span>}
                  {t.isOddSize && <span className="flag flag-over">Odd-size</span>}
                  {!l.destination && <span className="flag flag-warn">Destination not set</span>}
                </div>

                {p ? (
                  <div className="lot-placed">
                    ✓ Placed in <strong>{p.slotId}</strong> · {fmtTime(p.at)}
                    {p.by === 'other' && <span className="lot-tap"> · slot chosen by clerk</span>}
                  </div>
                ) : (
                  <>
                    <div className="lot-suggest">
                      <span className="lot-suggest-label">Put in</span>
                      <span className="lot-slot">{a ? a.slotId : '—'}</span>
                    </div>
                    {!a && <div className="lot-none">No slot fits right now. Tap a slot on the map if something there is wrong.</div>}
                    {isSelected && (
                      <button
                        className="t-btn t-btn-primary t-btn-block"
                        disabled={!a}
                        onClick={(e) => { e.stopPropagation(); place(l.id, a.slotId); }}
                      >
                        Placed
                      </button>
                    )}
                    {isSelected && a && (
                      <button className="lot-why-toggle" onClick={(e) => { e.stopPropagation(); setWhyId(whyId === l.id ? null : l.id); }}>
                        {whyId === l.id ? 'Hide why' : 'Why this slot?'}
                      </button>
                    )}
                    {isSelected && a && whyId === l.id && <p className="lot-why">{a.reason.why}</p>}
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
            <button className="t-btn t-btn-primary t-btn-block" onClick={() => dispatch({ type: 'BACK_TO_QUEUE' })}>Back to queue</button>
          </div>
        )}
      </aside>

      {sheetSlot && (
        <SlotSheet
          key={`${sheetSlot.id}-${selected?.id ?? 'none'}`}
          slot={sheetSlot}
          lotName={selected ? lotTitle(selected) : null}
          check={sheetCheck}
          suggested={sheetSlot.id === selectedSlotId}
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
