import { ZONE_TYPES } from '../../data/layout.js';
import { containerProfile } from '../../engine/rules.js';

// One row per container: where the engine put it and why. Used on Home (step 3 result)
// and on the Plan view (with row selection).
export default function AssignmentTable({ containers, plan, selectedId, onSelect }) {
  const byContainer = Object.fromEntries(plan.assignments.map((a) => [a.containerId, a]));
  const unalloc = Object.fromEntries(plan.unallocated.map((u) => [u.containerId, u]));

  return (
    <div className="table-wrap">
      <table className="grid-table">
        <thead>
          <tr>
            <th>Container</th>
            <th>Direction</th>
            <th className="num">CBM</th>
            <th>Status</th>
            <th>Slot</th>
            <th>Zone</th>
            <th>Decided by</th>
            <th>Reason (from the rules engine)</th>
          </tr>
        </thead>
        <tbody>
          {containers.map((c) => {
            const p = containerProfile(c);
            const a = byContainer[c.id];
            const u = unalloc[c.id];
            return (
              <tr
                key={c.id}
                className={`${onSelect ? 'row-click' : ''} ${selectedId === c.id ? 'row-selected' : ''} ${u ? 'row-warn' : ''}`}
                onClick={onSelect ? () => onSelect(c.id) : undefined}
              >
                <td className="nowrap">
                  <strong>{c.id}</strong>
                  {c.isLCL && <span className="flag flag-lcl">LCL</span>}
                  {p.hasUnconfirmedMapping && <span className="flag flag-warn" title="Outgoing-container mapping unconfirmed">⚠ Mapping</span>}
                </td>
                <td><span className={`dir dir-${c.direction}`}>{c.direction}</span></td>
                <td className="num">{p.cbm.toFixed(1)}</td>
                <td className="nowrap">
                  {a ? (a.status === 'approved' ? <span className="status-pill done">Approved</span> : <span className="status-pill proposed">Proposed</span>) : <span className="status-pill pending">{u?.held ? 'On hold' : 'Not placed'}</span>}
                  {a?.slotIssue && <span className="flag flag-warn" title={a.slotIssue} style={{ marginLeft: 4 }}>Slot reported unavailable</span>}
                </td>
                {a ? (
                  <>
                    <td className="nowrap"><strong>{a.slotId}</strong></td>
                    <td>{ZONE_TYPES[a.zone].label}</td>
                    <td className="nowrap"><span className="rule-chip">{a.reason.short}</span></td>
                    <td>{a.reason.text}</td>
                  </>
                ) : (
                  <>
                    <td className="dim">–</td>
                    <td className="dim">–</td>
                    <td className="dim">–</td>
                    <td>{u.held ? `On hold: ${u.held.reason}. ` : ''}{u.reason}</td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
