import { Fragment, useState } from 'react';
import { shipmentSummary, summarySentence, containerTotals } from '../../data/derive.js';
import { IconWarn } from '../Icons.jsx';

export default function ShipmentResult({ containers }) {
  const [expanded, setExpanded] = useState(false);
  const s = shipmentSummary(containers);
  const unconfirmed = containers.flatMap((c) =>
    c.bookings.filter((bk) => !bk.mappingConfirmed).map((bk) => ({ ...bk, containerId: c.id }))
  );

  return (
    <div className="result">
      <p className="summary-line">{summarySentence(s)}</p>

      <div className="stat-chips">
        <Stat label="Bookings" value={s.bookingCount} />
        <Stat label="Containers" value={s.containerCount} />
        <Stat label="Total CBM" value={s.totalCbm} />
        <Stat label="LCL containers" value={s.lclCount} />
        <Stat label="Long-length bookings" value={s.longLengthCount} />
        <Stat label="Odd-size bookings" value={s.oddSizeCount} />
        <Stat label="Local-import containers" value={s.localImportContainerCount} />
      </div>

      {unconfirmed.length > 0 && (
        <div className="callout callout-warn">
          <IconWarn size={16} />
          <div>
            <strong>Data-quality check: outgoing-container mapping not confirmed.</strong>{' '}
            {unconfirmed.map((bk) => `${bk.id} (in ${bk.containerId})`).join(', ')}{' '}
            {unconfirmed.length === 1 ? 'has' : 'have'} no confirmed outgoing container. Flagged now, before
            plan generation, so it doesn't surprise anyone later.
          </div>
        </div>
      )}

      <div className="table-toolbar">
        <span className="dim">Retrieved containers ({s.containerCount})</span>
        <button className="btn" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Hide booking lines' : `Show ${s.bookingCount} booking lines`}
        </button>
      </div>
      <div className="table-wrap">
        <table className="grid-table">
          <thead>
            <tr>
              <th>Container / Booking</th>
              <th>Direction</th>
              <th>Shipper</th>
              <th>Description</th>
              <th>Outgoing container</th>
              <th className="num">CBM</th>
              <th>Flags</th>
            </tr>
          </thead>
          <tbody>
            {containers.map((c) => {
              const t = containerTotals(c);
              return (
                <Fragment key={c.id}>
                  <tr className="group-row">
                    <td><strong>{c.id}</strong> <span className="dim">· {c.bookings.length} bookings</span></td>
                    <td><span className={`dir dir-${c.direction}`}>{c.direction}</span></td>
                    <td colSpan={3} />
                    <td className="num"><strong>{t.cbm.toFixed(1)}</strong></td>
                    <td>
                      {c.isLCL && <span className="flag flag-lcl">LCL</span>}
                      {t.isLongLength && <span className="flag flag-over">Contains long-length</span>}
                      {t.isOddSize && <span className="flag flag-over">Contains odd-size</span>}
                      {t.isLocalImport && <span className="flag flag-local">Local import</span>}
                      {t.hasUnconfirmedMapping && <span className="flag flag-warn">Mapping unconfirmed</span>}
                    </td>
                  </tr>
                  {expanded && c.bookings.map((bk) => (
                    <tr key={bk.id}>
                      <td className="indent">{bk.id}</td>
                      <td />
                      <td>{bk.shipper}</td>
                      <td>{bk.description}</td>
                      <td>
                        {c.direction === 'export'
                          ? bk.mappingConfirmed
                            ? bk.outgoingContainer
                            : <span className="dim">Unconfirmed</span>
                          : <span className="dim">n/a (import)</span>}
                      </td>
                      <td className="num">{bk.cbm.toFixed(1)}</td>
                      <td>
                        {bk.isLongLength && <span className="flag flag-over">Long-length</span>}
                        {bk.isOddSize && <span className="flag flag-over">Odd-size / over-height</span>}
                        {bk.isLocalImport && <span className="flag flag-local">Local import</span>}
                        {!bk.mappingConfirmed && <span className="flag flag-warn">Mapping unconfirmed</span>}
                      </td>
                    </tr>
                  ))}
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
