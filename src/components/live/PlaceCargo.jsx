import { useEffect, useMemo, useState } from 'react';
import { useAppState } from '../../state/AppState.jsx';
import { fmtTime } from '../../data/events.js';
import { isLocal, containerTotals } from '../../data/derive.js';
import { liveState, suggestionsFor, offerFor } from '../../engine/live.js';
import { slotContents, findCargo, describeMatch, MIN_QUERY } from '../../engine/find.js';
import FloorPlanMap, { destColor } from '../map/FloorPlanMap.jsx';
import SlotSheet from './SlotSheet.jsx';

// Place cargo (Sprints 7–10). Opened from "Generate location plan" on the cFMS Tally – Cargo
// screen, for all the cargo unstuffed from that container. The right panel only describes the
// cargo; the clerk places a lot by tapping a slot on the map and confirming in the slot sheet
// (Sprint 10: no Placed button). A placed lot can be selected again and moved the same way.
// Sprint 10c: no "Why this slot?" on the card; the slot sheet carries an AI remark instead.
// Sprint 11 (brief v10): jobs show as "Job# …"; the sheet names the lot at the top and its
// button reads Confirm.
// Sprint 12 (brief v11): a search box finds cargo by export booking or job number ("find mode":
// matching slots amber, lot selection cleared). With `browse` (the Location map, opened from the
// cFMS tally screen) there is no container: no lot cards, nothing to place.
// Sprint 14 (brief v13): phone-responsive layout (≤ 768 px) with lot strip, West/East map tabs,
// and bottom-sheet slot sheet.
// Sprint 15 (brief v14): update cargo location. When all lots are already placed on entry, the
// clerk can select a lot and tap "Update Location" to enter free-pick mode (no rules). This
// handles the forklift dropping cargo at a different location than assigned.

function usePhone() {
  const [phone, setPhone] = useState(() => window.matchMedia('(max-width: 768px)').matches);
  useEffect(() => {
    const mql = window.matchMedia('(max-width: 768px)');
    const h = (e) => setPhone(e.matches);
    mql.addEventListener('change', h);
    return () => mql.removeEventListener('change', h);
  }, []);
  return phone;
}

function lotBookings(lot) {
  return lot.bookings.filter(b => b.exportBooking).map(b => b.exportBooking);
}

function lotTitle(lot) {
  if (!lot.destination) return 'POD not set';
  if (isLocal(lot.destination)) return 'Local cargo';
  const bkgs = lotBookings(lot);
  if (!bkgs.length) return 'No booking';
  return bkgs.length > 1 ? `${bkgs[0]} +${bkgs.length - 1}` : bkgs[0];
}

function lotBookingLine(lot) {
  if (!lot.destination) return 'POD not set';
  if (isLocal(lot.destination)) return 'Local cargo';
  const bkgs = lotBookings(lot);
  return bkgs.join(', ') || 'No booking';
}

function kindLabel(t) {
  return t.isLongLength ? 'Long length' : t.isOddSize ? 'Oversized' : null;
}

export default function PlaceCargo({ browse = false }) {
  const { state, dispatch } = useAppState();
  const lots = browse ? [] : state.data.lots.filter((l) => l.containerId === state.containerId);
  const placementsOf = useMemo(() => {
    const m = {};
    for (const p of state.placements) (m[p.lotId] ??= []).push(p);
    return m;
  }, [state.placements]);
  const isFullyPlaced = (l) => {
    const ps = placementsOf[l.id];
    if (!ps?.length) return false;
    if (ps[0].cbm == null) return true;
    return ps.reduce((s, p) => s + p.cbm, 0) >= containerTotals(l).cbm - 0.05;
  };
  const getRemainingCbm = (l) => {
    const ps = placementsOf[l.id];
    if (!ps?.length) return containerTotals(l).cbm;
    if (ps[0].cbm == null) return 0;
    return Math.round((containerTotals(l).cbm - ps.reduce((s, p) => s + p.cbm, 0)) * 10) / 10;
  };
  const placementOf = Object.fromEntries(state.placements.map((p) => [p.lotId, p]));
  const unplaced = lots.filter((l) => !isFullyPlaced(l));
  const firstLot = lots.find((l) => l.bookings.some((b) => b.id === state.itemId));
  const [selectedId, setSelectedId] = useState(firstLot && !isFullyPlaced(firstLot) ? firstLot.id : null);
  const [sheetSlotId, setSheetSlotId] = useState(null);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState(null); // the chosen search match: find mode

  const allPlacedOnEntry = !browse && lots.length > 0 && lots.every((l) => isFullyPlaced(l));
  const [updateMode, setUpdateMode] = useState(false);

  const phone = usePhone();
  const [stripOpen, setStripOpen] = useState(false);

  const live = useMemo(
    () => liveState(state.data, state.corrections, state.placements),
    [state.data, state.corrections, state.placements]
  );
  const sugg = useMemo(
    () => suggestionsFor(unplaced, live, state.placements),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [live, state.containerId]
  );
  const contents = useMemo(() => slotContents(live.slots, live.lotById), [live]);
  const matches = useMemo(() => (found ? [] : findCargo(query, contents)), [query, contents, found]);

  // Selection: the chosen lot (placed or not), else the first unplaced lot, else none.
  // In find mode no lot is selected.
  const selected = found ? null : lots.find((l) => l.id === selectedId) ?? unplaced[0] ?? null;
  const selFullyPlaced = selected && isFullyPlaced(selected);
  const selPlacement = selFullyPlaced && placementsOf[selected.id]?.length === 1 ? placementsOf[selected.id][0] : null;
  const selPartialPlacements = selected && !selFullyPlaced ? (placementsOf[selected.id] ?? []) : [];
  const recommendedId = selected && !selFullyPlaced ? sugg.byLot[selected.id]?.slotId ?? null : null;
  const offer = useMemo(
    () => {
      if (!selected) return null;
      const ps = placementsOf[selected.id];
      if (ps?.length && ps[0].cbm != null && !isFullyPlaced(selected)) {
        return offerFor(selected, state.data, state.corrections, state.placements, { remainingCbm: getRemainingCbm(selected) });
      }
      return offerFor(selected, state.data, state.corrections, state.placements);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selected, state.data, state.corrections, state.placements]
  );

  // Map colours (Sprint 11): green = recommended, white = offered, everything else black.
  // Find mode (Sprint 12): the matching slots are amber.
  // Update mode (Sprint 15): current slot highlighted, everything else tappable (overview colours).
  const highlight = {};
  if (updateMode && selPlacement) {
    highlight[selPlacement.slotId] = 'current';
  } else {
    if (offer) for (const id of offer.offered) highlight[id] = 'allowed';
    if (selPlacement) highlight[selPlacement.slotId] = 'current';
    for (const p of selPartialPlacements) highlight[p.slotId] = 'current';
    if (recommendedId) highlight[recommendedId] = 'focus';
  }
  if (found) for (const id of found.slots) highlight[id] = 'found';
  const focusSlot = recommendedId ? live.slots.find((s) => s.id === recommendedId) : null;

  const place = (lotId, slotId) => {
    if (updateMode) {
      dispatch({ type: 'UPDATE_LOCATION', lotId, slotId });
      setUpdateMode(false);
      setSelectedId(null);
      setSheetSlotId(null);
      return;
    }
    const lot = lots.find(l => l.id === lotId);
    const needsMulti = offer?.multiSlot || (selPartialPlacements.length > 0);
    if (needsMulti && lot) {
      const slot = offer.slots.find(s => s.id === slotId);
      const rem = getRemainingCbm(lot);
      const cbmHere = Math.round(Math.min(slot.availableCbm, rem) * 10) / 10;
      dispatch({ type: 'PLACE', lotId, slotId, by: 'other', cbm: cbmHere });
      if (Math.round((rem - cbmHere) * 10) / 10 > 0.05) {
        setSheetSlotId(null);
      } else {
        setSelectedId(null);
        setSheetSlotId(null);
      }
    } else {
      dispatch({ type: 'PLACE', lotId, slotId, by: sugg.byLot[lotId]?.slotId === slotId ? 'recommended' : 'other' });
      setSelectedId(null);
      setSheetSlotId(null);
    }
  };
  const choose = (m) => { setFound(m); setQuery(m.id); setSheetSlotId(null); };
  const clearFind = () => { setFound(null); setQuery(''); };
  const selectLot = (id) => { clearFind(); setSelectedId(id); setUpdateMode(false); if (phone) setStripOpen(false); };
  const enterUpdate = (id) => { clearFind(); setSelectedId(id); setUpdateMode(true); setSheetSlotId(null); if (phone) setStripOpen(false); };

  const sheetSlot = sheetSlotId ? live.slots.find((s) => s.id === sheetSlotId) : null;
  const allPlaced = !browse && unplaced.length === 0;
  const baseSlot = (id) => state.data.slots.find((s) => s.id === id);
  const q = query.trim();

  // Sprint 14: back button — browse returns to where it came from (mapFrom survives the Rules roundtrip).
  const browseBack = state.mapFrom || 'menu';
  const backLabel = browse ? (browseBack === 'tally' ? 'Tally' : 'Menu') : 'Tally';
  const handleBack = () => dispatch(
    browse && browseBack !== 'tally' ? { type: 'NAVIGATE', view: 'menu' } : { type: 'BACK_TO_TALLY' }
  );

  // ---- Shared render helpers ----

  const mapProps = {
    building: state.data.building,
    areas: state.data.areas,
    slots: live.slots,
    dock: state.data.dock,
    profileById: live.profileById,
    live: true,
    fmt: fmtTime,
    highlight,
    focusArea: focusSlot?.area ?? null,
    lotSelected: !!selected && !updateMode,
    findMode: !!found,
    ownLotIds: new Set(lots.map((l) => l.id)),
    focusJob: selected?.exportJob ?? null,
    onSlotClick: setSheetSlotId,
    tallyView: !browse,
  };

  const searchBox = browse ? (
    <div className="find">
      <input
        className="find-input"
        type="search"
        placeholder="Find booking or job no."
        value={query}
        onChange={(e) => { setFound(null); setQuery(e.target.value); }}
        aria-label="Find booking or job number"
      />
      {(query || found) && (
        <button className="find-clear" onClick={clearFind} aria-label="Clear search">×</button>
      )}
      {!found && q.length >= MIN_QUERY && (
        <div className="find-list" role="listbox">
          {matches.length === 0 && <div className="find-none">No booking or job matches &ldquo;{q}&rdquo;</div>}
          {matches.map((m) => (
            <button key={`${m.kind}${m.id}`} className="find-opt" onClick={() => choose(m)}>
              <span className="find-kind">{m.kind === 'job' ? 'Job' : 'Booking'}</span>
              <span className="find-id">{m.id}</span>
              <span className="find-sub">
                {m.kind === 'job'
                  ? `${m.bookings.length} ${m.bookings.length === 1 ? 'booking' : 'bookings'} · ${m.slots.length} ${m.slots.length === 1 ? 'slot' : 'slots'}`
                  : m.slots[0]}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  ) : null;

  const hintText = (
    <span className="p-map-hint">
      {found
        ? <span className="find-result">{describeMatch(found)}</span>
        : updateMode && selected
          ? <>Tap the slot where <strong>{lotTitle(selected)}</strong> actually is</>
          : selected
            ? <>Tap a slot to {selPlacement ? 'move' : 'put'} <strong>{lotTitle(selected)}</strong></>
            : browse
              ? <>Search, or tap a slot to see what{'’'}s in it</>
              : allPlacedOnEntry
                ? 'Tap a lot, then Update Location to correct where it is'
                : 'Tap a lot on the right to move it, or a slot if something there is wrong'}
    </span>
  );

  const renderLotCard = (l) => {
    const ps = placementsOf[l.id] ?? [];
    const fullyPlaced = isFullyPlaced(l);
    const a = sugg.byLot[l.id];
    const isSelected = selected?.id === l.id;
    const t = containerTotals(l);
    const kind = kindLabel(t);
    const rem = getRemainingCbm(l);
    const isPartial = ps.length > 0 && !fullyPlaced;
    return (
      <div
        key={l.id}
        className={`lot-card ${fullyPlaced ? 'done' : ''} ${isSelected ? 'focus' : ''}`}
        onClick={() => selectLot(l.id)}
      >
        <div className="lot-top">
          <span className="lot-title">{lotBookingLine(l)}</span>
          {l.destination && (
            <span className="dest-chip" style={{ background: destColor(l.destination) }}>{l.destination}</span>
          )}
        </div>
        <div className="lot-meta">
          {t.cbm} CBM
          {kind && <span className="flag flag-over">{kind}</span>}
          {!l.destination && <span className="flag flag-warn">POD not set</span>}
        </div>
        {isPartial && (
          <>
            <div className="lot-progress">
              <div className="lot-progress-fill" style={{ width: `${Math.round(((t.cbm - rem) / t.cbm) * 100)}%` }} />
            </div>
            <div className="lot-placed">
              {ps.map(p => <div key={p.slotId}>{'✓'} {p.cbm} CBM in <strong>{p.slotId}</strong></div>)}
              <div className="lot-remaining">{rem} CBM remaining</div>
            </div>
          </>
        )}
        {fullyPlaced ? (
          <div className="lot-placed">
            {ps.length > 1
              ? ps.map(p => <div key={p.slotId}>{'✓'} {p.cbm} CBM in <strong>{p.slotId}</strong> · {fmtTime(p.at)}</div>)
              : <>{'✓'} In <strong>{ps[0].slotId}</strong> · {fmtTime(ps[0].at)}
                {ps[0].movedFrom && <span className="lot-tap"> · moved from {ps[0].movedFrom}</span>}</>
            }
            {allPlacedOnEntry && isSelected && updateMode && <div className="lot-tap">Tap the slot where this cargo actually is</div>}
            {allPlacedOnEntry && isSelected && !updateMode && ps.length === 1 && (
              <button className="t-btn t-btn-ghost t-btn-sm lot-update-btn" onClick={(e) => { e.stopPropagation(); enterUpdate(l.id); }}>Update Location</button>
            )}
            {!allPlacedOnEntry && isSelected && ps.length === 1 && <div className="lot-tap">Tap a white slot to move it</div>}
          </div>
        ) : !isPartial && (
          <>
            <div className="lot-rec">
              {a ? <>Recommended: <strong>{a.slotId}</strong></> : <strong>Needs multiple slots</strong>}
            </div>
            {!isSelected && <div className="lot-tap">Tap to select</div>}
          </>
        )}
      </div>
    );
  };

  const findSlots = browse && found && (
    <div className="find-slots">
      {found.slots.map((id) => (
        <button key={id} className="find-slot" onClick={() => setSheetSlotId(id)}>
          <span className="find-slot-id">{id}</span>
          <span className="find-slot-sub">
            {contents[id].filter((r) => found.bookings.includes(r.booking)).map((r) => r.booking).join(', ')}
          </span>
        </button>
      ))}
    </div>
  );

  const multiSlotInfo = (() => {
    if (!selected || !sheetSlot) return null;
    const needsMulti = offer?.multiSlot || selPartialPlacements.length > 0;
    if (!needsMulti) return null;
    const rem = getRemainingCbm(selected);
    const cbmHere = Math.round(Math.min(sheetSlot.availableCbm, rem) * 10) / 10;
    const afterRem = Math.round((rem - cbmHere) * 10) / 10;
    return { cbmHere, remaining: rem, afterRem, total: containerTotals(selected).cbm };
  })();

  const slotSheet = sheetSlot && (
    <SlotSheet
      key={`${sheetSlot.id}-${selected?.id ?? 'none'}-${updateMode ? 'upd' : ''}`}
      slot={sheetSlot}
      lotName={selected ? lotTitle(selected) : null}
      jobLine={selected ? lotBookingLine(selected) : null}
      pod={selected?.destination ?? null}
      moving={!!selPlacement && !updateMode}
      isCurrent={selPlacement?.slotId === sheetSlot.id || selPartialPlacements.some(p => p.slotId === sheetSlot.id)}
      check={updateMode ? (selPlacement?.slotId === sheetSlot.id ? null : { ok: true }) : offer ? offer.checkOf(sheetSlot) : null}
      remark={updateMode ? null : offer && offer.offered.has(sheetSlot.id) ? offer.remarkOf(sheetSlot, recommendedId) : null}
      recommended={sheetSlot.id === recommendedId}
      updateMode={updateMode}
      multiSlotInfo={multiSlotInfo}
      contents={contents[sheetSlot.id] ?? []}
      matchBookings={found ? found.bookings : null}
      hadCargo={['occupied', 'partial'].includes(baseSlot(sheetSlot.id)?.status)}
      onPlace={() => place(selected.id, sheetSlot.id)}
      onApply={(correction) => { dispatch({ type: 'APPLY_CORRECTION', slotId: sheetSlot.id, correction }); setSheetSlotId(null); }}
      onUndo={() => { dispatch({ type: 'UNDO_CORRECTION', slotId: sheetSlot.id }); setSheetSlotId(null); }}
      onClose={() => setSheetSlotId(null)}
    />
  );

  // ---- Phone layout (Sprint 14) ----

  if (phone) {
    return (
      <div className="p-screen p-phone">
        {!browse && (
          <div className={`p-strip ${stripOpen ? 'p-strip-open' : ''}`}>
            <button className="p-strip-bar" onClick={() => setStripOpen(!stripOpen)}>
              {updateMode && selected ? (
                <>
                  <span className="p-strip-title">{lotTitle(selected)}</span>
                  {selected.destination && <span className="dest-chip" style={{ background: destColor(selected.destination) }}>{selected.destination}</span>}
                  <span className="p-strip-rec">Updating</span>
                </>
              ) : selected ? (
                <>
                  <span className="p-strip-title">{lotTitle(selected)}</span>
                  {selected.destination && <span className="dest-chip" style={{ background: destColor(selected.destination) }}>{selected.destination}</span>}
                  <span className="p-strip-rec">{'→'} {selPlacement ? selPlacement.slotId : sugg.byLot[selected.id]?.slotId ?? '—'}</span>
                </>
              ) : allPlaced ? (
                <span className="p-strip-title">{'✓'} All placed</span>
              ) : (
                <span className="p-strip-title">Select a lot</span>
              )}
              <span className="p-strip-arrow">{stripOpen ? '▲' : '▼'}</span>
            </button>
            {stripOpen && (
              <div className="p-strip-lots">
                {lots.map(renderLotCard)}
                {allPlaced && (
                  <button className="t-btn t-btn-primary t-btn-block" onClick={() => dispatch({ type: 'BACK_TO_TALLY' })}>Back to tally</button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="p-map-head">
          <button className="t-btn t-btn-ghost p-back-btn" onClick={handleBack}>{'‹'} {backLabel}</button>
          {searchBox}
          {hintText}
        </div>

        {findSlots}

        <div className="p-map p-map-scroll">
          <FloorPlanMap {...mapProps} crop="west" />
          <FloorPlanMap {...mapProps} crop="east" />
        </div>

        {slotSheet}
      </div>
    );
  }

  // ---- Desktop / tablet layout ----

  return (
    <div className="p-screen">
      <div className="p-map">
        <div className="p-map-head">
          <button className="t-btn t-btn-ghost" onClick={handleBack}>{'‹'} {backLabel}</button>
          {searchBox}
          {hintText}
        </div>
        <FloorPlanMap {...mapProps} />
      </div>

      <aside className="p-side">
        {browse ? (
          <div className="p-side-head">
            <div className="p-cont-id">Find cargo</div>
            <div className="p-cont-sub">Search a booking or job no., or tap a slot to see what{'’'}s in it.</div>
          </div>
        ) : (
          <div className="p-side-head">
            <div className="p-cont-id">{state.containerId}</div>
            <div className="p-cont-sub">{lots.length === 1 ? '1 lot' : `${lots.length} lots`} · {containerTotals({ bookings: lots.flatMap((l) => l.bookings) }).cbm} CBM</div>
          </div>
        )}

        {findSlots}

        <div className="p-lots">
          {lots.map(renderLotCard)}
        </div>

        {allPlaced && (
          <div className="p-done">
            <div className="p-done-title">{'✓'} All cargo placed</div>
            <button className="t-btn t-btn-primary t-btn-block" onClick={() => dispatch({ type: 'BACK_TO_TALLY' })}>Back to tally</button>
          </div>
        )}
      </aside>

      {slotSheet}
    </div>
  );
}
