import { useMemo, useState } from 'react';
import { useAppState } from '../../state/AppState.jsx';
import { fmtTime } from '../../data/events.js';
import { isLocal, containerTotals } from '../../data/derive.js';
import { liveState, suggestionsFor, eligibleFor } from '../../engine/live.js';
import FloorPlanMap, { destColor } from '../map/FloorPlanMap.jsx';
import CorrectionSheet from './CorrectionSheet.jsx';

// Place cargo (Sprint 7): one container at a time. Map on the left, its cargo lots on the right.
// Replaces Verify space, the Plan view and the Reviewer panel.

function lotTitle(lot) {
  if (!lot.destination) return 'Destination not set';
  if (isLocal(lot.destination)) return 'Local cargo';
  return lot.exportJob ?? 'Export job not opened';
}

export default function PlaceCargo() {
  const { state, dispatch } = useAppState();
  const [focusId, setFocusId] = useState(null);
  const [pickId, setPickId] = useState(null);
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

  const focus = unplaced.find((l) => l.id === focusId) ?? unplaced[0] ?? null;
  const picking = pickId ? lots.find((l) => l.id === pickId) : null;
  const eligible = picking ? eligibleFor(picking, live) : [];

  const highlight = {};
  if (picking) {
    for (const s of eligible) highlight[s.id] = 'eligible';
  } else {
    for (const l of unplaced) {
      const a = sugg.byLot[l.id];
      if (a) highlight[a.slotId] = l.id === focus?.id ? 'focus' : highlight[a.slotId] ?? 'suggest';
    }
  }
  const focusSlot = !picking && focus && sugg.byLot[focus.id] ? live.slots.find((s) => s.id === sugg.byLot[focus.id].slotId) : null;

  const place = (lotId, slotId, by) => {
    dispatch({ type: 'PLACE', lotId, slotId, by });
    setPickId(null);
    setWhyId(null);
    setFocusId(null);
  };

  const onSlotClick = (slotId) => {
    if (picking) {
      if (eligible.some((s) => s.id === slotId)) place(picking.id, slotId, 'other');
      return;
    }
    setSheetSlotId(slotId);
  };

  const sheetSlot = sheetSlotId ? live.slots.find((s) => s.id === sheetSlotId) : null;
  const allPlaced = unplaced.length === 0;

  return (
    <div className="p-screen">
      <div className="p-map">
        <div className="p-map-head">
          <button className="t-btn t-btn-ghost" onClick={() => dispatch({ type: 'BACK_TO_QUEUE' })}>‹ Queue</button>
          <span className="p-map-hint">
            {picking ? `Tap a highlighted slot for ${lotTitle(picking)}` : 'Tap a slot to correct what’s there'}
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
          picking={!!picking}
          onSlotClick={onSlotClick}
        />
      </div>

      <aside className="p-side">
        <div className="p-side-head">
          <div className="p-cont-id">{container.id}</div>
          <div className="dim">{lots.length === 1 ? '1 lot' : `${lots.length} lots`} · {containerTotals(container).cbm} CBM</div>
        </div>

        <div className="p-lots">
          {lots.map((l) => {
            const p = placementOf[l.id];
            const a = sugg.byLot[l.id];
            const isFocus = focus?.id === l.id && !p;
            const isPicking = picking?.id === l.id;
            const t = containerTotals(l);
            return (
              <div
                key={l.id}
                className={`lot-card ${p ? 'done' : ''} ${isFocus ? 'focus' : ''} ${isPicking ? 'picking' : ''}`}
                onClick={() => !p && !picking && setFocusId(l.id)}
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
                    {p.by === 'other' && <span className="dim"> · slot chosen by clerk</span>}
                  </div>
                ) : isPicking ? (
                  <div className="lot-pick">
                    <span>Choose a slot on the map ({eligible.length} allowed)</span>
                    <button className="t-btn t-btn-ghost" onClick={(e) => { e.stopPropagation(); setPickId(null); }}>Cancel</button>
                  </div>
                ) : (
                  <>
                    <div className="lot-suggest">
                      <span className="lot-suggest-label">Put in</span>
                      <span className="lot-slot">{a ? a.slotId : '—'}</span>
                    </div>
                    {!a && <div className="lot-none">No slot fits right now. Choose another or correct a slot on the map.</div>}
                    <div className="lot-actions">
                      <button
                        className="t-btn t-btn-primary"
                        disabled={!a || !!picking}
                        onClick={(e) => { e.stopPropagation(); place(l.id, a.slotId, 'suggested'); }}
                      >
                        Placed
                      </button>
                      <button
                        className="t-btn t-btn-ghost"
                        disabled={!!picking}
                        onClick={(e) => { e.stopPropagation(); setPickId(l.id); setWhyId(null); }}
                      >
                        Other
                      </button>
                    </div>
                    {a && (
                      <button className="lot-why-toggle" onClick={(e) => { e.stopPropagation(); setWhyId(whyId === l.id ? null : l.id); }}>
                        {whyId === l.id ? 'Hide why' : 'Why this slot?'}
                      </button>
                    )}
                    {a && whyId === l.id && <p className="lot-why">{a.reason.why}</p>}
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
        <CorrectionSheet
          key={sheetSlot.id}
          slot={sheetSlot}
          lotById={live.lotById}
          onApply={(correction) => { dispatch({ type: 'APPLY_CORRECTION', slotId: sheetSlot.id, correction }); setSheetSlotId(null); }}
          onUndo={() => { dispatch({ type: 'UNDO_CORRECTION', slotId: sheetSlot.id }); setSheetSlotId(null); }}
          onClose={() => setSheetSlotId(null)}
        />
      )}
    </div>
  );
}
