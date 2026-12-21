import { useEffect, useState } from 'react';
import { useAppState } from '../../state/AppState.jsx';
import { cargoTypeLabel, tallyDetail } from '../../data/shipments.js';

// Mock of the cFMS per-item "TALLY – CARGO" pop-up (Sprint 10b), laid out like the real screen:
// header table, photo buttons, item fields and package breakdown. It looks real but only Back / ×,
// Prev / Next, Save ("Saved (mock)") and the new "Generate location plan" respond. Rendered over
// the dimmed CFS Import Tally list (see App.jsx).
const Camera = () => (
  <svg className="cf-cam" viewBox="0 0 16 16" aria-hidden="true">
    <rect x="1.5" y="4" width="13" height="9.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
    <path d="M5.5 4l1-1.8h3L10.5 4" fill="none" stroke="currentColor" strokeWidth="1.3" />
    <circle cx="8" cy="8.7" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

const PHOTOS = [
  ['Complete Cargo', 'DG/BATTERY', 'Damage Cargo', 'Port Mark'],
  ['Additional Marking', 'After Reworks/ Special Instruction', 'Fumigation Cargo'],
];

export default function TallyCargo() {
  const { state, dispatch } = useAppState();
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved) return undefined;
    const t = setTimeout(() => setSaved(false), 1800);
    return () => clearTimeout(t);
  }, [saved]);

  const container = state.data.containers.find((c) => c.id === state.containerId);
  const idx = container.bookings.findIndex((b) => b.id === state.itemId);
  const bk = container.bookings[idx];
  if (!bk) return null;
  const d = tallyDetail(bk);
  const prev = container.bookings[idx - 1];
  const next = container.bookings[idx + 1];
  const back = () => dispatch({ type: 'BACK_TO_TALLY' });
  const open = (b) => { setSaved(false); dispatch({ type: 'OPEN_ITEM', itemId: b.id }); };
  const field = (label, value, cls = '') => (
    <label className={`cf-f ${cls}`}>
      <span className="cf-f-label">{label}</span>
      {cls.includes('area')
        ? <textarea className="cf-input" readOnly value={value} rows={value ? value.split('\n').length + 1 : 2} />
        : <input className="cf-input" readOnly value={value} />}
    </label>
  );

  return (
    <div className="cf-overlay" role="dialog" aria-label={`Tally – Cargo, item ${idx + 1}`}>
      <div className="cf-pop">
        <div className="cf-pop-bar">
          <span>TALLY - CARGO</span>
          <button className="cf-pop-x" onClick={back} aria-label="Close">×</button>
        </div>

        <div className="cf-pop-top">
          <table className="cf-ht">
            <tbody>
              <tr>
                <td className="cf-ht-item">ITEM {idx + 1}</td>
                <td colSpan={2} className="cf-ht-ids">
                  <div>BKG: {d.bkg}</div>
                  <div>B/L: {bk.bl}</div>
                  <div>CNEE: {bk.consignee}</div>
                  <div className="cf-ht-remarks">REMARKS:</div>
                </td>
              </tr>
              <tr><td>POD: {bk.destination ?? ''}</td><td>M3: {bk.cbm}</td><td>WT: {bk.wt}</td></tr>
              <tr><td>{cargoTypeLabel(bk)}</td><td>MN</td><td>ACT</td></tr>
              <tr><td>QTY</td><td>{bk.qty}</td><td>{bk.qty}</td></tr>
              <tr><td>PKG TYPE</td><td>{d.pkgUnit}</td><td>{bk.pkg}</td></tr>
            </tbody>
          </table>

          <div className="cf-instr">
            <span className="cf-f-label">INSTR TO CLERK</span>
            <span className="cf-instr-box" />
          </div>
          <div className="cf-pop-status">{bk.tally}</div>

          <div className="cf-photo">
            <div className="cf-photo-bar">Take or Upload Photo</div>
            {PHOTOS.map((row, i) => (
              <div key={i} className="cf-photo-row" style={{ gridTemplateColumns: `repeat(${row.length}, 1fr)` }}>
                {row.map((p) => <span key={p} className="cf-photo-btn">{p}<Camera /></span>)}
              </div>
            ))}
          </div>
        </div>

        <div className="cf-pop-body">
          <div className="cf-form">
            {field('Actual Item No', `ITEM ${idx + 1}`)}
            {field('Actual Package Type', bk.pkg, 'wide')}
            {field('Description', d.description, 'area')}
            {field('Marking', d.marking, 'area')}
            <div className="cf-checks">
              {['Class', 'Before', 'Battery'].map((c) => (
                <label key={c}><input type="checkbox" disabled /> {c}</label>
              ))}
            </div>
            {field('Additional Marking', '', 'area')}
            {field('Cargo Remarks', '', 'area')}
            {field('PORT MARK', '', 'area')}
            <div className="cf-f">
              <span className="cf-f-label">IPPC Stamp</span>
              <div className="cf-ippc"><span className="on">NULL</span><span>Yes</span><span>No</span></div>
            </div>
          </div>

          <div className="cf-breakdown">
            <div className="cf-bd-bar">Package Breakdown</div>
            <div className="cf-bd-grid">
              {Array.from({ length: 21 }, (_, i) => (
                <label key={i} className="cf-f">
                  <span className="cf-f-label">T{i + 1}</span>
                  <input className="cf-input" readOnly value={d.breakdown[i] ?? ''} />
                </label>
              ))}
              <label className="cf-f cf-bd-total">
                <span className="cf-f-label">TOTAL</span>
                <input className="cf-input" readOnly value={d.breakdown.reduce((a, x) => a + x, 0)} />
              </label>
            </div>
          </div>
        </div>

        <div className="cf-pop-foot">
          <div className="cf-foot-row1">
            <button className="cf-save" onClick={() => setSaved(true)}>{saved ? 'Saved (mock) ✓' : 'Save'}</button>
            <div className="cf-gen-wrap">
              <button className="cf-generate" onClick={() => dispatch({ type: 'GENERATE_PLAN' })}>
                Generate location plan
              </button>
              <span className="cf-foot-note">For all cargo unstuffed from {container.id}</span>
            </div>
          </div>
          <div className="cf-foot-row2">
            <button className="cf-nav" disabled={!prev} onClick={() => prev && open(prev)}>‹‹ Prev</button>
            <button className="cf-nav" disabled={!next} onClick={() => next && open(next)}>Next ››</button>
            <button className="cf-nav cf-nav-back" onClick={back}>Back →</button>
          </div>
        </div>
      </div>
    </div>
  );
}
