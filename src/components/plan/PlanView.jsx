import { useMemo, useState } from 'react';
import { useAppState } from '../../state/AppState.jsx';
import { ZONE_TYPES } from '../../data/layout.js';
import { statusLabel } from '../../data/derive.js';
import { containerProfile, TIEBREAKER_NOTE } from '../../engine/rules.js';
import { SectionBar } from '../Shell.jsx';
import { IconWarn } from '../Icons.jsx';
import FloorPlanMap from '../map/FloorPlanMap.jsx';
import AssignmentTable from './AssignmentTable.jsx';

// Read-only plan: the proposed allocation drawn on the same floor-plan map used in step 2.
export default function PlanView() {
  const { state, dispatch } = useAppState();
  const { plan, data } = state;
  const [sel, setSel] = useState(null); // { kind: 'container' | 'slot', id }

  const containerById = useMemo(() => Object.fromEntries(data.containers.map((c) => [c.id, c])), [data]);
  const profileById = useMemo(
    () => Object.fromEntries(data.containers.map((c) => [c.id, containerProfile(c)])),
    [data]
  );
  const planBySlot = useMemo(() => Object.fromEntries(plan.assignments.map((a) => [a.slotId, a])), [plan]);
  const assignmentByContainer = useMemo(
    () => Object.fromEntries(plan.assignments.map((a) => [a.containerId, a])),
    [plan]
  );

  const placed = plan.assignments.length;
  const needAttention = plan.unallocated.length;
  const corrections = plan.slots.filter((s) => s.corrected).length;

  const selectedSlotId =
    sel?.kind === 'slot' ? sel.id : sel?.kind === 'container' ? assignmentByContainer[sel.id]?.slotId : null;

  const onSlotClick = (slotId) => {
    const a = planBySlot[slotId];
    setSel(a ? { kind: 'container', id: a.containerId } : { kind: 'slot', id: slotId });
  };

  return (
    <div className="page">
      <SectionBar
        title="Proposed allocation plan"
        tone="green"
        right={
          <button className="btn btn-on-bar" onClick={() => dispatch({ type: 'NAVIGATE', view: 'home' })}>
            ← Back to steps
          </button>
        }
      />
      <div className="panel plan-head">
        <p className="summary-line">
          {data.containers.length} containers: {placed} placed
          {needAttention > 0 ? `, ${needAttention} need${needAttention === 1 ? 's' : ''} attention` : ', none need attention'}.
        </p>
        <p className="hint-line">
          Built by the rules engine from the confirmed data and the corrected space
          {corrections > 0 ? ` (${corrections} user correction${corrections > 1 ? 's' : ''} applied)` : ' (no corrections made)'}.
          Click a slot, a row, or a container to see why it was placed there. The tie-breaker between suitable slots is a placeholder, to be defined with users.
        </p>
      </div>

      <div className="plan-body">
        <div className="map-layout">
          <div className="map-card">
            <FloorPlanMap
              building={data.building}
              areas={data.areas}
              slots={plan.slots}
              dock={data.dock}
              selectedId={selectedSlotId}
              onSlotClick={onSlotClick}
              planBySlot={planBySlot}
              renderSlotExtra={(s, a) =>
                a && profileById[a.containerId].hasUnconfirmedMapping ? (
                  <text x={s.x + s.w - 0.4} y={s.y + s.h - 0.5} textAnchor="end" fontSize={1.7} className="map-warn">⚠</text>
                ) : null
              }
            />
          </div>
          <DetailPanel
            sel={sel}
            slots={plan.slots}
            containerById={containerById}
            profileById={profileById}
            assignmentByContainer={assignmentByContainer}
            unallocated={plan.unallocated}
            onClose={() => setSel(null)}
          />
        </div>

        {needAttention > 0 && (
          <div className="attention">
            <div className="mini-head attention-head"><IconWarn size={14} /> Needs attention ({needAttention})</div>
            <div className="attention-list">
              {plan.unallocated.map((u) => {
                const p = profileById[u.containerId];
                return (
                  <button
                    key={u.containerId}
                    className={`attention-item ${sel?.kind === 'container' && sel.id === u.containerId ? 'on' : ''}`}
                    onClick={() => setSel({ kind: 'container', id: u.containerId })}
                  >
                    <strong>{u.containerId}</strong>
                    <span className="dim"> · {p.direction} · {p.cbm.toFixed(1)} CBM</span>
                    <div>{u.reason}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mini-head">All containers</div>
        <AssignmentTable
          containers={data.containers}
          plan={plan}
          selectedId={sel?.kind === 'container' ? sel.id : null}
          onSelect={(id) => setSel({ kind: 'container', id })}
        />
      </div>
    </div>
  );
}

function DetailPanel({ sel, slots, containerById, profileById, assignmentByContainer, unallocated, onClose }) {
  if (!sel) {
    return (
      <aside className="side-panel side-panel-empty">
        <div className="side-panel-head"><span>Details</span></div>
        <div className="side-panel-body">
          <p className="dim">Select a container or a slot on the map to see where it was placed and why.</p>
        </div>
      </aside>
    );
  }

  if (sel.kind === 'slot') {
    const s = slots.find((x) => x.id === sel.id);
    return (
      <aside className="side-panel">
        <div className="side-panel-head">
          <span>Slot {s.id}</span>
          <button className="icon-btn" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="side-panel-body">
          <dl className="kv">
            <dt>Zone</dt><dd>{ZONE_TYPES[s.zone].label} ({s.zone})</dd>
            <dt>Capacity</dt><dd>{s.maxCbm} CBM · ≈ {s.approxM2} m²</dd>
            <dt>Status</dt><dd>{statusLabel(s)}</dd>
            {s.corrected && (<><dt>Corrected</dt><dd className="corrected-text">{s.correction.reason}</dd></>)}
          </dl>
          <p className="muted-note">No container proposed for this slot.</p>
        </div>
      </aside>
    );
  }

  const c = containerById[sel.id];
  const p = profileById[sel.id];
  const a = assignmentByContainer[sel.id];
  const u = unallocated.find((x) => x.containerId === sel.id);

  return (
    <aside className="side-panel">
      <div className="side-panel-head">
        <span>Container {c.id}</span>
        <button className="icon-btn" onClick={onClose} aria-label="Close">×</button>
      </div>
      <div className="side-panel-body">
        <dl className="kv">
          <dt>Status</dt>
          <dd>{a ? <span className="status-pill proposed">Proposed</span> : <span className="status-pill pending">Not placed</span>}</dd>
          <dt>Direction</dt><dd><span className={`dir dir-${c.direction}`}>{c.direction}</span></dd>
          <dt>Type</dt><dd>{c.isLCL ? `LCL, ${c.bookings.length} bookings in one slot` : `Full container, ${c.bookings.length} bookings`}</dd>
          <dt>Cargo</dt><dd>{p.label}</dd>
          <dt>Total</dt><dd>{p.cbm.toFixed(1)} CBM</dd>
          {a && (<><dt>Slot</dt><dd><strong>{a.slotId}</strong> · {ZONE_TYPES[a.zone].label}</dd></>)}
        </dl>

        {a && (
          <div className="reason-box">
            <div className="form-title">Why here</div>
            <p className="reason-text">{a.reason.text}.</p>
            <ol className="trace-list">
              {a.reason.trace.map((t, i) => <li key={i}>{t}</li>)}
            </ol>
          </div>
        )}
        {u && (
          <div className="callout callout-warn">
            <IconWarn size={16} />
            <div><strong>No eligible slot.</strong> {u.reason}</div>
          </div>
        )}
        {p.hasUnconfirmedMapping && (
          <div className="callout callout-warn">
            <IconWarn size={16} />
            <div>Contains a booking with an unconfirmed outgoing-container mapping.</div>
          </div>
        )}

        <div>
          <div className="form-title">Bookings</div>
          <table className="grid-table mini">
            <tbody>
              {c.bookings.map((b) => (
                <tr key={b.id}>
                  <td>
                    {b.id}
                    <div className="dim">{b.shipper}</div>
                  </td>
                  <td className="num">{b.cbm.toFixed(1)}</td>
                  <td>
                    {b.isLongLength && <span className="flag flag-over">Long-length</span>}
                    {b.isOddSize && <span className="flag flag-over">Odd-size</span>}
                    {b.isLocalImport && <span className="flag flag-local">Local import</span>}
                    {!b.mappingConfirmed && <span className="flag flag-warn">⚠</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted-note">Tie-breaker: {TIEBREAKER_NOTE.toLowerCase()}.</p>
      </div>
    </aside>
  );
}
