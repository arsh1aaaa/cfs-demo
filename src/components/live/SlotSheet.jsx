import { useState } from 'react';
import { ZONE_TYPES } from '../../data/layout.js';
import { CORRECTION_TYPES, correctionOptionsFor, statusLabel } from '../../data/derive.js';
import { fmtTime } from '../../data/events.js';
import { destColor } from '../map/FloorPlanMap.jsx';

// Slot sheet (Sprint 8, brief v7): opened by tapping any slot on the place-cargo map. One tap
// behaviour for the whole map. The sheet is the confirmation: nothing is placed until
// "Put … here" is tapped.
//
//   slot        the live slot
//   lotName     the selected lot's label, or null when none is selected
//   check       offerFor().checkOf(slot) for the selected lot ({ ok, why }), or null. Not ok
//               also covers "offered elsewhere first" (Sprint 10: the POD's own area has room).
//   recommended true when this is the selected lot's recommended slot
//   moving      the selected lot is already placed (button reads "Move … here")
//   isCurrent   this is the slot the selected (placed) lot is in
//   jobLine     Sprint 11: "Job#: ICS…" (or "Job#: not opened yet" / "Local cargo" / "POD not set")
//   pod         the selected lot's POD, for the chip next to jobLine
//   contents    Sprint 12: the bookings in this slot (find.js slotContents), [] if none
//   matchBookings  Sprint 12: bookings of the current search match, highlighted in the list
//   hadCargo    the system reading had cargo here (occupied / partly available), so an empty
//               contents list means "not in the prototype data"
//   remark      Sprint 10c: the "AI remark" for an offered slot (offerFor().remarkOf), or null.
//               Templated from the rule results in the prototype; no model call.
//
// First view:
//   allowed      → "Put <lot> here" + "Something wrong with this slot?"
//   not allowed  → the rule's reason + the same link
//   placed today → what's there (correcting placed cargo is parked)
//   no lot left  → straight to the correction
export default function SlotSheet({ slot, lotName, jobLine, pod, check, remark, recommended, moving, isCurrent, updateMode = false, multiSlotInfo = null, contents = [], matchBookings = null, hadCargo = false, onPlace, onApply, onUndo, onClose }) {
  const placed = slot.placed ?? [];
  // With no lot selected, an empty slot opens straight on the correction; a slot holding cargo
  // first shows what's in it (Sprint 12).
  const [view, setView] = useState(!lotName && !placed.length && !contents.length && !hadCargo ? 'fix' : 'main');
  const [type, setType] = useState('');
  const [reason, setReason] = useState('');
  const [freeCbm, setFreeCbm] = useState('');

  const systemSlot = slot.corrected ? { ...slot, ...slot.system } : slot;
  const options = correctionOptionsFor(systemSlot);
  const cbmNum = Number(freeCbm);
  const cbmValid = type !== 'partial' || (freeCbm !== '' && cbmNum > 0 && cbmNum < slot.maxCbm);
  const canApply = type && reason && cbmValid;
  const canFix = !placed.length;

  const apply = () =>
    onApply({
      type,
      availableCbm: type === 'partial' ? Math.round(cbmNum * 10) / 10 : undefined,
      reason,
      note: '',
      at: new Date().toISOString(),
    });

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={`Slot ${slot.id}`} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <span>Slot {slot.id}</span>
          <button className="sheet-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="sheet-body">
          {jobLine && view === 'main' && (
            <div className="sheet-job">
              <span>{jobLine}</span>
              {pod && <span className="dest-chip" style={{ background: destColor(pod) }}>{pod}</span>}
            </div>
          )}
          <p className="sheet-status">
            {ZONE_TYPES[slot.zone].label} · {slot.maxCbm} CBM
            <br />
            <strong>{placed.length ? (slot.status === 'partial' ? `${slot.availableCbm} CBM still free` : 'Full') : statusLabel(slot)}</strong>
            {slot.corrected && <span className="flag flag-corr">Corrected: {slot.correction.reason}</span>}
          </p>

          {view === 'main' && contents.length > 0 && (
            <div className="sheet-contents">
              <div className="sheet-contents-head">In this slot · {contents.length} {contents.length === 1 ? 'booking' : 'bookings'}</div>
              <ul>
                {contents.map((r, i) => (
                  <li key={`${r.booking ?? 'x'}${i}`} className={matchBookings?.includes(r.booking) ? 'hit' : ''}>
                    <div className="sc-top">
                      <strong>{r.booking ?? (r.pod ? 'Local cargo' : 'POD not set')}</strong>
                      {r.pod && <span className="dest-chip" style={{ background: destColor(r.pod) }}>{r.pod}</span>}
                    </div>
                    <div className="sc-sub">
                      {r.job ? `Job# ${r.job}` : 'Job not opened'} · {r.qty} {r.pkg} · {r.cbm} M3
                      {r.at != null && <> · placed {fmtTime(r.at)}</>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {view === 'main' && !contents.length && hadCargo && (
            <p className="sheet-nodata">Contents not in the prototype data.</p>
          )}

          {view === 'main' && (
            <>
              {lotName && isCurrent && updateMode && (
                <div className="sheet-here"><strong>{lotName}</strong> is currently recorded here. Tap the slot where the cargo actually is.</div>
              )}
              {lotName && isCurrent && !updateMode && (
                <div className="sheet-here"><strong>{lotName}</strong> is in this slot. Tap a white slot on the map to move it.</div>
              )}
              {lotName && !isCurrent && updateMode && check?.ok && (
                <button className="t-btn t-btn-primary t-btn-block t-btn-big" onClick={onPlace}>
                  Confirm update
                </button>
              )}
              {lotName && !isCurrent && !updateMode && check?.ok && (
                <>
                  {remark && (
                    <div className={`sheet-ai ${recommended ? 'rec' : ''}`}>
                      <span className="sheet-ai-tag">Note</span>
                      <p>{remark}</p>
                    </div>
                  )}
                  {multiSlotInfo && (
                    <div className="sheet-multi">
                      Place <strong>{multiSlotInfo.cbmHere} CBM</strong> here
                      {multiSlotInfo.afterRem > 0.05 && <> · {multiSlotInfo.afterRem} CBM to go</>}
                    </div>
                  )}
                  <button className="t-btn t-btn-primary t-btn-block t-btn-big" onClick={onPlace}>
                    {moving ? 'Confirm move' : multiSlotInfo ? `Place ${multiSlotInfo.cbmHere} CBM here` : 'Confirm'}
                  </button>
                </>
              )}
              {lotName && !isCurrent && check && !check.ok && (
                <div className="sheet-no">
                  <span className="sheet-no-mark">✕</span>
                  <span>
                    <strong>{lotName}</strong> can{'’'}t go here.
                    <br />
                    {check.why}.
                  </span>
                </div>
              )}
              {canFix && (
                <button className="sheet-link" onClick={() => setView('fix')}>Something wrong with this slot?</button>
              )}
            </>
          )}

          {view === 'fix' && (
            <>
              {lotName && (
                <button className="sheet-back" onClick={() => setView('main')}>‹ Back</button>
              )}
              {slot.corrected && (
                <button className="t-btn t-btn-ghost t-btn-block" onClick={onUndo}>Undo correction</button>
              )}
              <div className="sheet-q">What's actually there?</div>
              <div className="sheet-options">
                {options.map((t) => (
                  <button key={t} className={`sheet-opt ${type === t ? 'on' : ''}`} onClick={() => { setType(t); setReason(''); }}>
                    {CORRECTION_TYPES[t].label}
                  </button>
                ))}
              </div>

              {type === 'partial' && (
                <label className="sheet-cbm">
                  Free CBM
                  <input type="number" inputMode="decimal" min="0" max={slot.maxCbm} step="0.5" value={freeCbm} onChange={(e) => setFreeCbm(e.target.value)} />
                  {freeCbm !== '' && !cbmValid && <em className="field-err">Above 0 and below {slot.maxCbm}.</em>}
                </label>
              )}

              {type && (
                <>
                  <div className="sheet-q">Reason</div>
                  <div className="sheet-chips">
                    {CORRECTION_TYPES[type].reasons.map((r) => (
                      <button key={r} className={`sheet-chip ${reason === r ? 'on' : ''}`} onClick={() => setReason(r)}>{r}</button>
                    ))}
                  </div>
                  <button className="t-btn t-btn-primary t-btn-block" disabled={!canApply} onClick={apply}>Save</button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
