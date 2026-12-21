import { useAppState } from '../../state/AppState.jsx';
import { cargoTypeLabel } from '../../data/shipments.js';
import CfmsShell from './CfmsShell.jsx';

// Mock of the cFMS "CFS IMPORT TALLY" screen (Sprint 10). Only what the demo needs: the container
// line, and one row per cargo item unstuffed from it (Tally | Cargo List). Tapping an item opens
// Tally – Cargo, where "Generate location plan" lives.
export default function ImportTally() {
  const { state, dispatch } = useAppState();
  const container = state.data.containers.find((c) => c.id === state.containerId);
  const lotOfBooking = {};
  for (const l of state.data.lots) for (const bk of l.bookings) lotOfBooking[bk.id] = l.id;
  const slotOfLot = Object.fromEntries(state.placements.map((p) => [p.lotId, p.slotId]));

  return (
    <CfmsShell title="CFS IMPORT TALLY">
      <div className="cf-page">
        <label className="cf-container">
          <span className="cf-container-label">Container</span>
          <select
            value={state.containerId}
            onChange={(e) => dispatch({ type: 'SELECT_CONTAINER', containerId: e.target.value })}
          >
            {state.data.containers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} | {c.size} | {c.isLCL ? 'LCL' : 'FCL'} | {c.bookings.length} {c.bookings.length === 1 ? 'item' : 'items'}
              </option>
            ))}
          </select>
        </label>

        <div className="cf-tally">
          <div className="cf-tally-head">
            <span>Tally</span>
            <span>Cargo List</span>
          </div>
          {container.bookings.map((bk, i) => {
            const slot = slotOfLot[lotOfBooking[bk.id]];
            return (
              <button key={bk.id} className="cf-row" onClick={() => dispatch({ type: 'OPEN_ITEM', itemId: bk.id })}>
                <div className="cf-row-tally">
                  <span className="cf-type">{cargoTypeLabel(bk)}</span>
                  <span className="cf-item">ITEM {i + 1}</span>
                  <span className="cf-status">{bk.tally}</span>
                </div>
                <div className="cf-row-cargo">
                  <div>B/L: {bk.bl}</div>
                  <div>POD: {bk.destination ?? '—'} / Qty: {bk.qty} {bk.pkg}</div>
                  <div>WT: {bk.wt} / M3: {bk.cbm}</div>
                  <div>FDEST: {bk.fdest ?? '—'}</div>
                  <div>CNEE: {bk.consignee}</div>
                  {slot && <div className="cf-loc">LOCATION: {slot}</div>}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </CfmsShell>
  );
}
