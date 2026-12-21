import { useState } from 'react';
import { ZONE_TYPES } from '../../data/layout.js';
import { CORRECTION_TYPES, correctionOptionsFor, statusLabel, lotLabel } from '../../data/derive.js';
import { fmtTime } from '../../data/events.js';

// Slot sheet (Sprint 7): opened by tapping a slot. The clerk can correct what the system shows,
// at any time. Big buttons instead of form fields; the reason is one tap.
// `slot` is the live slot.
export default function CorrectionSheet({ slot, lotById, onApply, onUndo, onClose }) {
  const [type, setType] = useState('');
  const [reason, setReason] = useState('');
  const [freeCbm, setFreeCbm] = useState('');

  const systemSlot = slot.corrected ? { ...slot, ...slot.system } : slot;
  const options = correctionOptionsFor(systemSlot);
  const cbmNum = Number(freeCbm);
  const cbmValid = type !== 'partial' || (freeCbm !== '' && cbmNum > 0 && cbmNum < slot.maxCbm);
  const canApply = type && reason && cbmValid;
  const placed = slot.placed ?? [];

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
            <strong>{placed.length ? 'Cargo placed today' : statusLabel(slot)}</strong>
            {slot.corrected && <span className="flag flag-corr">Corrected: {slot.correction.reason}</span>}
          </p>

          {placed.length > 0 ? (
            <ul className="sheet-placed">
              {placed.map((p) => (
                <li key={p.lotId}>
                  {lotLabel(lotById[p.lotId])} <span className="dim">· placed {fmtTime(p.at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <>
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
