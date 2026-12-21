import { useState } from 'react';
import { ZONE_TYPES } from '../../data/layout.js';
import { CORRECTION_TYPES, correctionOptionsFor, statusLabel, lotLabel } from '../../data/derive.js';
import { fmtTime } from '../../data/events.js';

// Slot sheet (Sprint 8, brief v7): opened by tapping any slot on the place-cargo map. One tap
// behaviour for the whole map. The sheet is the confirmation: nothing is placed until
// "Put … here" is tapped.
//
//   slot      the live slot
//   lotName   the selected lot's label, or null when every lot is placed
//   check     slotEligibility() for the selected lot ({ ok, why }), or null
//   suggested true when this is the selected lot's suggested slot
//
// First view:
//   allowed      → "Put <lot> here" + "Something wrong with this slot?"
//   not allowed  → the rule's reason + the same link
//   placed today → what's there (correcting placed cargo is parked)
//   no lot left  → straight to the correction
export default function SlotSheet({ slot, lotName, check, suggested, lotById, onPlace, onApply, onUndo, onClose }) {
  const placed = slot.placed ?? [];
  const [view, setView] = useState(!lotName && !placed.length ? 'fix' : 'main');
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
          <p className="sheet-status">
            {ZONE_TYPES[slot.zone].label} · {slot.maxCbm} CBM
            <br />
            <strong>{placed.length ? (slot.status === 'partial' ? `${slot.availableCbm} CBM still free` : 'Full') : statusLabel(slot)}</strong>
            {slot.corrected && <span className="flag flag-corr">Corrected: {slot.correction.reason}</span>}
          </p>

          {placed.length > 0 && (
            <ul className="sheet-placed">
              {placed.map((p) => (
                <li key={p.lotId}>
                  {lotLabel(lotById[p.lotId])} <span className="dim">· placed {fmtTime(p.at)}</span>
                </li>
              ))}
            </ul>
          )}

          {view === 'main' && (
            <>
              {lotName && check?.ok && (
                <>
                  {suggested && <div className="sheet-note">Suggested slot</div>}
                  <button className="t-btn t-btn-primary t-btn-block t-btn-big" onClick={onPlace}>
                    Put {lotName} here
                  </button>
                </>
              )}
              {lotName && check && !check.ok && (
                <div className="sheet-no">
                  <span className="sheet-no-mark">✕</span>
                  <span>
                    <strong>{lotName}</strong> can’t go here.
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
