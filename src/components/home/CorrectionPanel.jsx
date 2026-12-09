import { useEffect, useState } from 'react';
import { ZONE_TYPES } from '../../data/layout.js';
import { CORRECTION_TYPES, correctionOptionsFor, statusLabel } from '../../data/derive.js';

// Side panel for one slot: details, plus the step-2 correction form.
// `slot` is the effective slot (system reading + any correction).
export default function CorrectionPanel({ slot, readOnly, onApply, onUndo, onClose }) {
  const systemSlot = slot.corrected ? { ...slot, ...slot.system } : slot;
  const options = correctionOptionsFor(systemSlot);

  const [type, setType] = useState('');
  const [freeCbm, setFreeCbm] = useState('');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');

  // Reset the form whenever a different slot is opened.
  useEffect(() => {
    setType('');
    setFreeCbm('');
    setReason('');
    setNote('');
  }, [slot.id]);

  const cbmNum = Number(freeCbm);
  const cbmValid = type !== 'partial' || (freeCbm !== '' && cbmNum > 0 && cbmNum < slot.maxCbm);
  const noteNeeded = reason === 'Other';
  const canApply = type && reason && cbmValid && (!noteNeeded || note.trim());

  const apply = () => {
    onApply({
      type,
      availableCbm: type === 'partial' ? Math.round(cbmNum * 10) / 10 : undefined,
      reason,
      note: note.trim(),
      at: new Date().toISOString(),
    });
    setType('');
    setFreeCbm('');
    setReason('');
    setNote('');
  };

  return (
    <aside className="side-panel">
      <div className="side-panel-head">
        <span>Slot {slot.id}</span>
        <button className="icon-btn" onClick={onClose} aria-label="Close">×</button>
      </div>
      <div className="side-panel-body">
        <dl className="kv">
          <dt>Zone</dt><dd>{ZONE_TYPES[slot.zone].label} ({slot.zone})</dd>
          <dt>Capacity</dt><dd>{slot.maxCbm} CBM · ≈ {slot.approxM2} m²</dd>
          <dt>System reading</dt><dd>{statusLabel(systemSlot)}</dd>
          {slot.corrected && (
            <>
              <dt>Corrected to</dt>
              <dd className="corrected-text">{statusLabel(slot)}</dd>
              <dt>Reason</dt>
              <dd>{slot.correction.reason}{slot.correction.note ? ` · “${slot.correction.note}”` : ''}</dd>
            </>
          )}
        </dl>

        {slot.corrected && !readOnly && (
          <button className="btn btn-block" onClick={onUndo}>Undo correction</button>
        )}

        {readOnly ? (
          <p className="muted-note">Space is confirmed. Use “Edit space checks” to change it.</p>
        ) : (
          <div className="correction-form">
            <div className="form-title">{slot.corrected ? 'Change correction' : 'Is this reading wrong?'}</div>
            <div className="radio-list">
              {options.map((t) => (
                <label key={t} className={`radio ${type === t ? 'on' : ''}`}>
                  <input
                    type="radio"
                    name="ctype"
                    checked={type === t}
                    onChange={() => { setType(t); setReason(''); }}
                  />
                  {CORRECTION_TYPES[t].label}
                </label>
              ))}
            </div>

            {type === 'partial' && (
              <label className="field">
                <span>Free CBM (0–{slot.maxCbm})</span>
                <input
                  type="number"
                  min="0"
                  max={slot.maxCbm}
                  step="0.5"
                  value={freeCbm}
                  onChange={(e) => setFreeCbm(e.target.value)}
                />
                {freeCbm !== '' && !cbmValid && (
                  <em className="field-err">Enter a value above 0 and below {slot.maxCbm}.</em>
                )}
              </label>
            )}

            {type && (
              <>
                <label className="field">
                  <span>Reason <b className="req">*</b></span>
                  <select value={reason} onChange={(e) => setReason(e.target.value)}>
                    <option value="">Select a reason…</option>
                    {CORRECTION_TYPES[type].reasons.map((r) => <option key={r}>{r}</option>)}
                  </select>
                </label>
                <label className="field">
                  <span>Note {noteNeeded ? <b className="req">*</b> : <i className="dim">(optional)</i>}</span>
                  <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. pallets from yesterday's unstuffing" />
                </label>
                <button className="btn btn-primary btn-block" disabled={!canApply} onClick={apply}>
                  Apply correction
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
