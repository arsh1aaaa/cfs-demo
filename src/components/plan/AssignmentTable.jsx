import { lotProfile } from '../../engine/rules.js';
import { isLocal } from '../../data/derive.js';
import { destColor } from '../map/FloorPlanMap.jsx';

// One row per cargo lot: where the engine put it and why. Used on Home (step 3 result) and on
// the Plan view (with row selection). Lots are named by export job and destination; the incoming
// container is a secondary column.
export function JobCell({ p }) {
  if (p.exportJob) return <span className="flag flag-job">{p.exportJob}</span>;
  if (!p.destination) return <span className="dim">–</span>;
  return <span className="dim">{isLocal(p.destination) ? 'Local cargo' : 'Not opened yet'}</span>;
}

export function DestCell({ p }) {
  if (!p.destination) return <span className="flag flag-warn">⚠ Not set</span>;
  return <span className="dest-chip" style={{ background: destColor(p.destination) }}>{p.destination}</span>;
}

export default function AssignmentTable({ lots, plan, selectedId, onSelect }) {
  const byLot = Object.fromEntries(plan.assignments.map((a) => [a.lotId, a]));
  const unalloc = Object.fromEntries(plan.unallocated.map((u) => [u.lotId, u]));

  return (
    <div className="table-wrap">
      <table className="grid-table">
        <thead>
          <tr>
            <th>Export job</th>
            <th>Destination</th>
            <th>Unstuffed from</th>
            <th className="num">CBM</th>
            <th>Status</th>
            <th>Slot</th>
            <th>Area</th>
            <th>Decided by</th>
            <th>Reason (from the rules engine)</th>
          </tr>
        </thead>
        <tbody>
          {lots.map((l) => {
            const p = lotProfile(l);
            const a = byLot[l.id];
            const u = unalloc[l.id];
            return (
              <tr
                key={l.id}
                className={`${onSelect ? 'row-click' : ''} ${selectedId === l.id ? 'row-selected' : ''} ${u ? 'row-warn' : ''}`}
                onClick={onSelect ? () => onSelect(l.id) : undefined}
              >
                <td className="nowrap"><JobCell p={p} /></td>
                <td className="nowrap"><DestCell p={p} /></td>
                <td className="nowrap dim">
                  {l.containerId}
                  {l.isLCL && <span className="flag flag-lcl">LCL</span>}
                  {l.splitFrom > 0 && <span className="flag flag-dest" title={`This container's cargo goes to ${l.splitFrom} destinations or jobs, so it is split into ${l.splitFrom} lots`}>split</span>}
                </td>
                <td className="num">{p.cbm.toFixed(1)}</td>
                <td className="nowrap">
                  {a ? (a.status === 'approved' ? <span className="status-pill done">Approved</span> : <span className="status-pill proposed">Proposed</span>) : <span className="status-pill pending">{u?.held ? 'On hold' : 'Not placed'}</span>}
                  {a?.slotIssue && <span className="flag flag-warn" title={a.slotIssue} style={{ marginLeft: 4 }}>Slot reported unavailable</span>}
                  {a?.shared && <span className="flag flag-shared" style={{ marginLeft: 4 }}>Shared area</span>}
                </td>
                {a ? (
                  <>
                    <td className="nowrap"><strong>{a.slotId}</strong></td>
                    <td className="nowrap">{a.slotId.slice(0, a.slotId.lastIndexOf('-'))} <span className="dim">· {a.zone}</span></td>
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
