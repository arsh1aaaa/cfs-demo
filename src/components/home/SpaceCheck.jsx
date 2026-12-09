import { useState } from 'react';
import { useAppState } from '../../state/AppState.jsx';
import { effectiveSlots, occupancyByZoneType, statusLabel } from '../../data/derive.js';
import FloorPlanMap from '../map/FloorPlanMap.jsx';
import CorrectionPanel from './CorrectionPanel.jsx';

// Step 2 body: floor-plan map + slot correction feedback loop + occupancy summary.
export default function SpaceCheck({ readOnly }) {
  const { state, dispatch } = useAppState();
  const { building, areas, dock } = state.data;
  const [selectedId, setSelectedId] = useState(null);

  const slots = effectiveSlots(state.data.slots, state.corrections);
  const occ = occupancyByZoneType(slots);
  const total = occ.reduce(
    (t, z) => ({ capacity: t.capacity + z.capacity, available: t.available + z.available }),
    { capacity: 0, available: 0 }
  );
  const selected = slots.find((s) => s.id === selectedId);
  const log = state.correctionOrder.map((id) => slots.find((s) => s.id === id));

  return (
    <div className="result">
      <p className="summary-line">
        {Math.round(total.available * 10) / 10} CBM available of {total.capacity} CBM across{' '}
        {slots.length} storage slots{log.length ? `, including ${log.length} user correction${log.length > 1 ? 's' : ''}` : ''}.
      </p>
      {!readOnly && (
        <p className="hint-line">
          Walk the floor against this map. Click any slot the system has wrong to correct it. Plan
          generation will use the corrected space.
        </p>
      )}

      <div className="map-layout">
        <div className="map-card">
          <FloorPlanMap
            building={building}
            areas={areas}
            slots={slots}
            dock={dock}
            selectedId={selectedId}
            onSlotClick={setSelectedId}
          />
        </div>
        {selected ? (
          <CorrectionPanel
            slot={selected}
            readOnly={readOnly}
            onApply={(correction) => dispatch({ type: 'APPLY_CORRECTION', slotId: selected.id, correction })}
            onUndo={() => dispatch({ type: 'UNDO_CORRECTION', slotId: selected.id })}
            onClose={() => setSelectedId(null)}
          />
        ) : (
          <aside className="side-panel side-panel-empty">
            <div className="side-panel-head"><span>Slot details</span></div>
            <div className="side-panel-body">
              <p className="dim">Select a slot on the map to see its details{readOnly ? '' : ' or correct it'}.</p>
            </div>
          </aside>
        )}
      </div>

      <div className="two-col">
        <div>
          <div className="mini-head">Occupancy by zone type (CBM)</div>
          <div className="table-wrap">
            <table className="grid-table">
              <thead>
                <tr>
                  <th>Zone type</th>
                  <th className="num" title="User-corrected slots">Corr.</th>
                  <th className="num">Slots</th>
                  <th className="num">Free</th>
                  <th className="num">Partly</th>
                  <th className="num">Occupied</th>
                  <th className="num">Blocked</th>
                  <th className="num">Capacity</th>
                  <th className="num" title="Occupied + blocked + used part of partly available">Unavail.</th>
                  <th className="num">Available</th>
                  <th style={{ width: 70 }}>Used</th>
                </tr>
              </thead>
              <tbody>
                {occ.map((z) => {
                  const pct = Math.round((z.occupiedCbm / z.capacity) * 100);
                  return (
                    <tr key={z.type}>
                      <td className="nowrap"><strong>{z.type}</strong> <span className="dim">{z.label}</span></td>
                      <td className="num">{z.corrected > 0 ? <span className="flag flag-corr">{z.corrected}</span> : '–'}</td>
                      <td className="num">{z.slotCount}</td>
                      <td className="num">{z.free}</td>
                      <td className="num">{z.partial}</td>
                      <td className="num">{z.occupied}</td>
                      <td className="num">{z.blocked}</td>
                      <td className="num">{z.capacity}</td>
                      <td className="num">{z.occupiedCbm}</td>
                      <td className="num"><strong>{z.available}</strong></td>
                      <td>
                        <div className="occ-bar small" title={`${pct}% unavailable`}>
                          <div className="occ-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div className="mini-head">Corrections log ({log.length})</div>
          {log.length === 0 ? (
            <div className="empty-box">No corrections yet. The system reading is unchanged.</div>
          ) : (
            <div className="table-wrap">
              <table className="grid-table">
                <thead>
                  <tr>
                    <th>Slot</th>
                    <th>System reading → corrected</th>
                    <th>Reason</th>
                    {!readOnly && <th />}
                  </tr>
                </thead>
                <tbody>
                  {log.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <button className="link-btn" onClick={() => setSelectedId(s.id)}>{s.id}</button>
                      </td>
                      <td>
                        {statusLabel({ ...s, ...s.system })} → <strong>{statusLabel(s)}</strong>
                      </td>
                      <td>
                        {s.correction.reason}
                        {s.correction.note && <div className="dim">“{s.correction.note}”</div>}
                      </td>
                      {!readOnly && (
                        <td>
                          <button className="btn btn-xs" onClick={() => dispatch({ type: 'UNDO_CORRECTION', slotId: s.id })}>
                            Undo
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
