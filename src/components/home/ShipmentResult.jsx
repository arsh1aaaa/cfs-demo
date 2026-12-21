import { Fragment, useState } from 'react';
import { shipmentSummary, summarySentence, containerTotals, buildLots, cargoKind } from '../../data/derive.js';
import { destColor } from '../map/FloorPlanMap.jsx';
import { IconWarn } from '../Icons.jsx';

// Step 1 result. The plan groups cargo by final destination (from the import booking) and export
// job (known only once an export job is opened in cFMS and linked to the import booking). There is
// no outgoing container number: it is assigned on the day of packing.
const JOB_TEXT = {
  local: 'Local cargo',
  'transshipment-no-job': 'Not opened yet',
  'no-destination': '–',
};

function Dest({ d }) {
  if (!d) return <span className="flag flag-warn">⚠ Not set</span>;
  return <span className="dest-chip" style={{ background: destColor(d) }}>{d}</span>;
}

export default function ShipmentResult({ containers }) {
  const [expanded, setExpanded] = useState(false);
  const s = shipmentSummary(containers);
  const lots = buildLots(containers);
  const noDest = containers.flatMap((c) =>
    c.bookings.filter((bk) => !bk.destination).map((bk) => ({ ...bk, containerId: c.id }))
  );

  return (
    <div className="result">
      <p className="summary-line">{summarySentence(s)}</p>

      <div className="stat-chips">
        <Stat label="Bookings" value={s.bookingCount} />
        <Stat label="Incoming containers" value={s.containerCount} />
        <Stat label="Total CBM" value={s.totalCbm} />
        <Stat label="Final destinations" value={s.destinations.length} />
        <Stat label="Export jobs opened" value={s.exportJobs.length} />
        <Stat label="Cargo lots to place" value={s.lotCount} />
        <Stat label="Long-length bookings" value={s.longLengthCount} />
        <Stat label="Odd-size bookings" value={s.oddSizeCount} />
      </div>

      <p className="hint-line">
        Cargo is grouped by <strong>final destination</strong> (on the import booking) and, where an export job has
        been opened and linked, by <strong>export job</strong>. Singapore is local cargo, with no export job.
        Transshipment cargo without a job number just hasn't had its export job opened yet: that's normal the day
        before.
      </p>

      {noDest.length > 0 && (
        <div className="callout callout-warn">
          <IconWarn size={16} />
          <div>
            <strong>Data-quality check: no final destination.</strong>{' '}
            {noDest.map((bk) => `${bk.id} (unstuffed from ${bk.containerId})`).join(', ')}{' '}
            {noDest.length === 1 ? 'has' : 'have'} no final destination on the import booking, so the plan can only place{' '}
            {noDest.length === 1 ? 'it' : 'them'} by cargo type, outside any destination's area. Flagged now, before plan
            generation, so it doesn't surprise anyone later.
          </div>
        </div>
      )}

      <div className="table-toolbar">
        <span className="dim">Retrieved incoming containers ({s.containerCount})</span>
        <button className="btn" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Hide booking lines' : `Show ${s.bookingCount} booking lines`}
        </button>
      </div>
      <div className="table-wrap">
        <table className="grid-table">
          <thead>
            <tr>
              <th>Incoming container / Booking</th>
              <th>Shipper</th>
              <th>Description</th>
              <th>Final destination</th>
              <th>Export job</th>
              <th className="num">CBM</th>
              <th>Flags</th>
            </tr>
          </thead>
          <tbody>
            {containers.map((c) => {
              const t = containerTotals(c);
              const cl = lots.filter((l) => l.containerId === c.id);
              const dests = [...new Set(c.bookings.map((bk) => bk.destination).filter(Boolean))];
              const jobs = [...new Set(c.bookings.map((bk) => bk.exportJob).filter(Boolean))];
              return (
                <Fragment key={c.id}>
                  <tr className="group-row">
                    <td><strong>{c.id}</strong> <span className="dim">· {c.bookings.length} bookings</span></td>
                    <td colSpan={2} className="dim">
                      {cl.length > 1 ? `Splits into ${cl.length} cargo lots by destination / job` : '1 cargo lot'}
                    </td>
                    <td className="nowrap">{dests.map((d) => <Dest key={d} d={d} />)}{t.missingDestination && <Dest d={null} />}</td>
                    <td className="nowrap">{jobs.length ? jobs.map((j) => <span key={j} className="flag flag-job">{j}</span>) : <span className="dim">{t.isLocal ? 'Local cargo' : 'Not opened yet'}</span>}</td>
                    <td className="num"><strong>{t.cbm.toFixed(1)}</strong></td>
                    <td>
                      {c.isLCL && <span className="flag flag-lcl">LCL</span>}
                      {t.isLongLength && <span className="flag flag-over">Contains long-length</span>}
                      {t.isOddSize && <span className="flag flag-over">Contains odd-size</span>}
                      {t.isLocal && <span className="flag flag-local">Local cargo</span>}
                    </td>
                  </tr>
                  {expanded && c.bookings.map((bk) => {
                    const k = cargoKind(bk);
                    return (
                      <tr key={bk.id}>
                        <td className="indent">{bk.id}</td>
                        <td>{bk.shipper}</td>
                        <td>{bk.description}</td>
                        <td><Dest d={bk.destination} /></td>
                        <td>{bk.exportJob ? bk.exportJob : <span className="dim">{JOB_TEXT[k]}</span>}</td>
                        <td className="num">{bk.cbm.toFixed(1)}</td>
                        <td>
                          {bk.isLongLength && <span className="flag flag-over">Long-length</span>}
                          {bk.isOddSize && <span className="flag flag-over">Odd-size / over-height</span>}
                          {k === 'local' && <span className="flag flag-local">Local</span>}
                          {k === 'no-destination' && <span className="flag flag-warn">No final destination</span>}
                        </td>
                      </tr>
                    );
                  })}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="stat">
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}
