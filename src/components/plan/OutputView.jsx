import { useMemo, useState } from 'react';
import { useAppState } from '../../state/AppState.jsx';
import { ZONE_TYPES } from '../../data/layout.js';
import { lotProfile } from '../../engine/rules.js';
import { SectionBar } from '../Shell.jsx';
import { IconCheck, IconDoc } from '../Icons.jsx';
import FloorPlanMap from '../map/FloorPlanMap.jsx';
import { ReassignPicker } from './DetailPanel.jsx';
import { JobCell, DestCell } from './AssignmentTable.jsx';
import usePick from './usePick.js';

// Sprint 5: the plan once every cargo lot has been individually approved, framed as
// "recorded in cFMS" (never "written to the export load plan"). The reviewer can still overwrite
// a location manually, as staff handwrite over a printed plan today; the plan stays recorded.

const fmtDate = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
const fmtTime = (d) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

const SURFACES = {
  export: 'Export load plan',
  import: 'Receiving / unstuffing record',
};

const STEPS = ['Retrieve data', 'Verify space', 'Generate plan', 'Review & approve', 'Recorded in cFMS'];

export default function OutputView() {
  const { state, dispatch } = useAppState();
  const { plan, data } = state;
  const [selId, setSelId] = useState(null);
  const [reassign, setReassign] = useState(null); // overwrite picker: { lotId, pending, msg }

  const lotById = useMemo(() => Object.fromEntries(data.lots.map((c) => [c.id, c])), [data]);
  const profileById = useMemo(() => Object.fromEntries(data.lots.map((c) => [c.id, lotProfile(c)])), [data]);
  const byLot = useMemo(() => Object.fromEntries(plan.assignments.map((a) => [a.lotId, a])), [plan]);
  const { pick, eligible, planBySlot } = usePick(reassign, plan, profileById);

  const recorded = new Date(plan.recordedAt);
  const forDay = new Date(recorded);
  forDay.setDate(forDay.getDate() + 1);
  const overwritten = plan.assignments.filter((a) => a.overwritten);
  const heldById = Object.fromEntries(plan.unallocated.filter((u) => u.held).map((u) => [u.lotId, u]));
  const heldCount = Object.keys(heldById).length;
  const counts = { export: 0, import: 0 };
  data.lots.forEach((c) => { if (byLot[c.id]) counts[c.direction] += 1; });

  const select = (id) => { setReassign(null); setSelId(id); };
  const startOverwrite = (id) => { setSelId(id); setReassign({ lotId: id, pending: null, msg: null }); };
  const handlers = {
    onPickSlot: (slotId) => setReassign((r) => ({ ...r, pending: slotId, msg: null })),
    onCancelReassign: () => setReassign(null),
    onConfirmMove: (lotId, slotId) => {
      dispatch({ type: 'OVERWRITE', lotId, slotId });
      setReassign(null);
    },
  };

  const onSlotClick = (slotId) => {
    if (reassign) {
      const st = pick[slotId];
      if (st.kind === 'ok') handlers.onPickSlot(slotId);
      else if (st.kind === 'cur') setReassign((r) => ({ ...r, pending: null, msg: `${slotId} is where this lot already is.` }));
      else setReassign((r) => ({ ...r, pending: null, msg: `${slotId} can't take ${profileById[r.lotId].name}: ${st.why}.` }));
      return;
    }
    const a = planBySlot[slotId];
    select(a ? a.lotId : null);
  };

  const sel = selId ? lotById[selId] : null;
  const selA = selId ? byLot[selId] : null;
  const selHold = selId ? heldById[selId] : null;

  return (
    <div className="page">
      <SectionBar
        title={`Approved allocation plan · ${fmtDate(forDay)}`}
        tone="green"
        right={
          <button className="btn btn-on-bar" onClick={() => dispatch({ type: 'NAVIGATE', view: 'home' })}>
            ← Back to steps
          </button>
        }
      />
      <div className="panel output-head">
        <ol className="stepper">
          {STEPS.map((s, i) => (
            <li key={s} className={`stepper-item st-done ${i === STEPS.length - 1 ? 'st-recorded' : ''}`}>
              <span className="stepper-dot">✓</span>
              <span className="stepper-label">{s}</span>
              {i < STEPS.length - 1 && <span className="stepper-line" />}
            </li>
          ))}
        </ol>

        <div className="output-status">
          <div className="recorded-stamp" role="status">
            <span className="recorded-icon"><IconCheck size={18} /></span>
            <div>
              <div className="recorded-title">Approved · Recorded in cFMS</div>
              <div className="recorded-sub">
                {heldCount ? `${plan.assignments.length} cargo lots` : `All ${data.lots.length} cargo lots`} approved individually by the reviewer
                {heldCount > 0 && ` · ${heldCount} on hold, not placed`} · recorded {fmtDate(recorded)}, {fmtTime(recorded)}
                {overwritten.length > 0 && ` · ${overwritten.length} manually overwritten since`}
              </div>
            </div>
          </div>
          <div className="output-note">
            <IconDoc size={16} />
            <div>
              <strong>Where this shows up.</strong> For export cargo this surfaces on the export load plan; for
              import/unstuffing cargo it would surface on the corresponding receiving/unstuffing record.
              <div className="dim">This plan: {counts.export} export → export load plan · {counts.import} import → receiving / unstuffing record.{heldCount > 0 && ` ${heldCount} on hold has no recorded location.`}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="plan-body">
        <div className="map-layout">
          <div className="map-card">
            {reassign && (
              <div className="pick-banner">
                Overwriting the location of <strong>{profileById[reassign.lotId].name}</strong>: highlighted slots are eligible, greyed-out slots are not.
              </div>
            )}
            <FloorPlanMap
              building={data.building}
              areas={data.areas}
              slots={plan.slots}
              dock={data.dock}
              selectedId={reassign?.pending ?? selA?.slotId ?? null}
              onSlotClick={onSlotClick}
              planBySlot={planBySlot}
              pick={pick}
              profileById={profileById}
            />
          </div>

          <aside className="side-panel">
            <div className="side-panel-head">
              <span>{sel ? `Recorded location · ${profileById[sel.id].tag}` : 'Recorded location'}</span>
              {sel && <button className="icon-btn" onClick={() => select(null)} aria-label="Close">×</button>}
            </div>
            <div className="side-panel-body">
              {!sel ? (
                <p className="dim">
                  Select a lot on the map or in the table to see its recorded location. Use
                  “Overwrite manually” if the floor needs it to go somewhere else.
                </p>
              ) : selHold ? (
                <>
                  <dl className="kv">
                    <dt>Status</dt><dd><span className="status-pill pending">Not placed · on hold</span></dd>
                    <dt>Export job</dt><dd><JobCell p={profileById[sel.id]} /></dd>
                    <dt>Destination</dt><dd><DestCell p={profileById[sel.id]} /></dd>
                    <dt>Unstuffed from</dt><dd>{sel.containerId}</dd>
                    <dt>Direction</dt><dd><span className={`dir dir-${sel.direction}`}>{sel.direction}</span></dd>
                    <dt>Total</dt><dd>{profileById[sel.id].cbm.toFixed(1)} CBM · {profileById[sel.id].label}</dd>
                    <dt>Held for</dt><dd>{selHold.held.reason}{selHold.held.note ? ` · “${selHold.held.note}”` : ''}</dd>
                  </dl>
                  <p className="muted-note">{selHold.reason}</p>
                </>
              ) : (
                <>
                  <dl className="kv">
                    <dt>Status</dt>
                    <dd>
                      <span className="status-pill done">Approved</span>
                      {selA.overwritten && <span className="flag flag-overwrite">✎ Manually overwritten</span>}
                    </dd>
                    <dt>Export job</dt><dd><JobCell p={profileById[sel.id]} /></dd>
                    <dt>Destination</dt><dd><DestCell p={profileById[sel.id]} /></dd>
                    <dt>Unstuffed from</dt><dd>{sel.containerId}</dd>
                    <dt>Direction</dt><dd><span className={`dir dir-${sel.direction}`}>{sel.direction}</span></dd>
                    <dt>Total</dt><dd>{profileById[sel.id].cbm.toFixed(1)} CBM · {profileById[sel.id].label}</dd>
                    <dt>Slot</dt><dd><strong>{selA.slotId}</strong> · {ZONE_TYPES[selA.zone].label}</dd>
                    {selA.overwritten && <><dt>Was</dt><dd>{selA.overwritten.from} (as approved)</dd></>}
                    <dt>Surfaces on</dt><dd>{SURFACES[sel.direction]}</dd>
                  </dl>
                  <div className="actions">
                    {reassign ? (
                      <ReassignPicker
                        lot={sel}
                        profile={profileById[sel.id]}
                        profileById={profileById}
                        assignment={selA}
                        reassign={reassign}
                        eligible={eligible}
                        handlers={handlers}
                        mode="overwrite"
                      />
                    ) : (
                      <button className="btn btn-block" onClick={() => startOverwrite(sel.id)}>✎ Overwrite manually</button>
                    )}
                  </div>
                  <div className="reason-box">
                    <div className="form-title">Why here</div>
                    <p className="reason-text">{selA.reason.text}.</p>
                    <ol className="trace-list">{selA.reason.trace.map((t, i) => <li key={i}>{t}</li>)}</ol>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>

        <div>
          <SectionBar title={`Recorded locations (${data.lots.length})`} tone="pink" />
          <div className="table-wrap flush">
            <table className="grid-table">
              <thead>
                <tr>
                  <th>Export job</th>
                  <th>Destination</th>
                  <th>Unstuffed from</th>
                  <th>Slot</th>
                  <th>Zone</th>
                  <th>Direction</th>
                  <th>Surfaces on</th>
                  <th className="num">CBM</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.lots.map((c) => {
                  const a = byLot[c.id];
                  if (!a) {
                    const h = heldById[c.id].held;
                    return (
                      <tr key={c.id} className={`row-click row-warn ${selId === c.id ? 'row-selected' : ''}`} onClick={() => select(c.id)}>
                        <td className="nowrap"><JobCell p={profileById[c.id]} /></td>
                        <td className="nowrap"><DestCell p={profileById[c.id]} /></td>
                        <td className="nowrap dim">{c.containerId}</td>
                        <td className="dim">–</td>
                        <td className="dim">–</td>
                        <td><span className={`dir dir-${c.direction}`}>{c.direction}</span></td>
                        <td className="dim">Not recorded</td>
                        <td className="num">{profileById[c.id].cbm.toFixed(1)}</td>
                        <td><span className="status-pill pending">Not placed · on hold</span> <span className="dim">{h.reason}</span></td>
                        <td />
                      </tr>
                    );
                  }
                  return (
                    <tr key={c.id} className={`row-click ${selId === c.id ? 'row-selected' : ''}`} onClick={() => select(c.id)}>
                      <td className="nowrap"><JobCell p={profileById[c.id]} /></td>
                        <td className="nowrap"><DestCell p={profileById[c.id]} /></td>
                        <td className="nowrap dim">{c.containerId}</td>
                      <td className="nowrap"><strong>{a.slotId}</strong></td>
                      <td>{ZONE_TYPES[a.zone].label}</td>
                      <td><span className={`dir dir-${c.direction}`}>{c.direction}</span></td>
                      <td>{SURFACES[c.direction]}</td>
                      <td className="num">{profileById[c.id].cbm.toFixed(1)}</td>
                      <td className="nowrap">
                        <span className="status-pill done">Approved</span>
                        {a.overwritten && (
                          <span className="flag flag-overwrite" title={`Overwritten from ${a.overwritten.from}`}>✎ Manually overwritten</span>
                        )}
                      </td>
                      <td className="nowrap">
                        <button
                          className="btn btn-xs"
                          onClick={(e) => { e.stopPropagation(); startOverwrite(c.id); document.querySelector('.map-layout')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                        >
                          Overwrite manually
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
