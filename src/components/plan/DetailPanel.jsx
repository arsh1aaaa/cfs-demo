import { useState } from 'react';
import { ZONE_TYPES } from '../../data/layout.js';
import { statusLabel } from '../../data/derive.js';
import { TIEBREAKER_NOTE, HOLD_REASONS } from '../../engine/rules.js';
import { IconWarn, IconCheck, IconSpark } from '../Icons.jsx';

// Right-hand panel of the Plan view: slot details, or the Reviewer panel for a container
// (details + Approve / Manual reassign).
export default function DetailPanel({
  sel, slots, containerById, profileById, assignmentByContainer, unallocated,
  reassign, pick, eligible, handlers, noSpace,
}) {
  if (!sel) {
    return (
      <aside className="side-panel side-panel-empty">
        <div className="side-panel-head"><span>Reviewer</span></div>
        <div className="side-panel-body">
          <p className="dim">Select a container or a slot on the map to see where it was placed and why, then approve it or move it.</p>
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
          <button className="icon-btn" onClick={handlers.onClose} aria-label="Close">×</button>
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
  const busy = reassign && reassign.containerId === c.id;
  const held = u?.held && noSpace ? u.held : null;
  const canHold = noSpace && !held && (!a || a.slotIssue);

  return (
    <aside className="side-panel">
      <div className="side-panel-head">
        <span>Reviewer · {c.id}</span>
        <button className="icon-btn" onClick={handlers.onClose} aria-label="Close">×</button>
      </div>
      <div className="side-panel-body">
        <dl className="kv">
          <dt>Status</dt>
          <dd>
            {a ? (
              a.status === 'approved'
                ? <span className="status-pill done">Approved</span>
                : <span className="status-pill proposed">Proposed</span>
            ) : <span className="status-pill pending">{held ? 'On hold' : 'Not placed'}</span>}
          </dd>
          <dt>Direction</dt><dd><span className={`dir dir-${c.direction}`}>{c.direction}</span></dd>
          <dt>Type</dt><dd>{c.isLCL ? `LCL, ${c.bookings.length} bookings in one slot` : `Full container, ${c.bookings.length} bookings`}</dd>
          <dt>Cargo</dt><dd>{p.label}</dd>
          <dt>Total</dt><dd>{p.cbm.toFixed(1)} CBM</dd>
          {a && (<><dt>Slot</dt><dd><strong>{a.slotId}</strong> · {ZONE_TYPES[a.zone].label}</dd></>)}
        </dl>

        {/* ---- Reviewer actions ---- */}
        <div className="actions">
          <div className="form-title">Reviewer actions</div>
          {busy ? (
            <ReassignPicker container={c} assignment={a} reassign={reassign} pick={pick} eligible={eligible} handlers={handlers} />
          ) : (
            <>
              {a && a.status === 'proposed' && !a.slotIssue && (
                <div className="approve-row">
                  <button className="btn btn-primary" onClick={() => handlers.onApprove(c.id)}>
                    <IconCheck size={14} /> Approve
                  </button>
                  {handlers.nextToReview(c.id) && (
                    <button className="btn btn-primary" onClick={() => handlers.onApproveNext(c.id)} title="Approve, then open the next container that needs review">
                      Approve &amp; next →
                    </button>
                  )}
                </div>
              )}
              {a?.slotIssue && (
                <div className="callout callout-warn">
                  <IconWarn size={16} />
                  <div>
                    <strong>Slot reported unavailable.</strong> {a.slotIssue}.{' '}
                    {noSpace
                      ? 'No free slot can take it. Put it on hold, or correct the space in step 2 if the reading is wrong.'
                      : 'Move it before approving: accept the AI suggestion or use manual reassign.'}
                  </div>
                </div>
              )}
              {a && a.status === 'approved' && (
                <div className="approved-row">
                  <span className="confirmed-note"><IconCheck size={13} /> Approved</span>
                  <button className="link-btn" onClick={() => handlers.onUnapprove(c.id)}>Unapprove</button>
                </div>
              )}
              <button className="btn btn-block" onClick={() => handlers.onStartReassign(c.id)}>Manual reassign</button>
              <button className="btn btn-block btn-ai" onClick={() => handlers.onAskAI(c.id)}>
                <IconSpark size={13} /> Ask AI about this container
              </button>
              {!a && !noSpace && (
                <p className="muted-note">
                  {u?.held ? 'A slot is now free for it, so the hold no longer applies. ' : 'Not placed. '}
                  Use manual reassign to choose a slot.
                </p>
              )}
              {!a && noSpace && !held && (
                <p className="muted-note">
                  No free slot can take it. Put it on hold, or correct the space in step 2 if the reading is wrong.
                </p>
              )}
              {canHold && <HoldForm key={c.id} containerId={c.id} handlers={handlers} />}
              {held && (
                <div className="hold-box">
                  <div className="form-title">On hold: no space</div>
                  <p>{held.reason}{held.note ? ` · “${held.note}”` : ''}</p>
                  <button className="link-btn" onClick={() => handlers.onUnhold(c.id)}>Release hold</button>
                </div>
              )}
            </>
          )}
        </div>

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
            <div><strong>{u.displaced ? 'Displaced.' : 'No eligible slot.'}</strong> {u.reason}</div>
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
                  <td>{b.id}<div className="dim">{b.shipper}</div></td>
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

function HoldForm({ containerId, handlers }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const noteNeeded = reason === 'Other';
  const ok = reason && (!noteNeeded || note.trim());
  return (
    <div className="hold-box">
      <div className="form-title">Hold: no space</div>
      <label className="field">
        <span>Reason <b className="req">*</b></span>
        <select value={reason} onChange={(e) => setReason(e.target.value)}>
          <option value="">Select a reason…</option>
          {HOLD_REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      <label className="field">
        <span>Note {noteNeeded ? <b className="req">*</b> : <i className="dim">(optional)</i>}</span>
        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {handlers.holdRecords(containerId) && (
        <p className="muted-note">Everything else is approved, so holding this one records the plan.</p>
      )}
      <button className="btn btn-block" disabled={!ok} onClick={() => handlers.onHold(containerId, reason, note.trim())}>
        Put on hold
      </button>
    </div>
  );
}

// mode 'reassign' (Plan view) or 'overwrite' (recorded plan). In overwrite mode a conflicting
// slot is shown but can't be confirmed: a recorded plan never leaves a container without a slot.
export function ReassignPicker({ container, assignment, reassign, eligible, handlers, mode = 'reassign' }) {
  const target = reassign.pending ? eligible.find((e) => e.slot.id === reassign.pending) : null;
  const overwrite = mode === 'overwrite';

  return (
    <div className="picker">
      <p className="picker-help">
        Pick a highlighted slot on the map, or from the list. Greyed-out slots can't hold this
        container: click one to see why. Staging, kiosks, high-risk storage and the office are never
        allocation targets.
      </p>

      {reassign.msg && (
        <div className="callout callout-warn">
          <IconWarn size={16} />
          <div>{reassign.msg}</div>
        </div>
      )}

      {target ? (
        <div className="confirm-box">
          <div className="form-title">{overwrite ? `Overwrite ${container.id}: move to ${target.slot.id}?` : `Move ${container.id} to ${target.slot.id}?`}</div>
          <dl className="kv">
            <dt>Zone</dt><dd>{ZONE_TYPES[target.slot.zone].label}</dd>
            <dt>Space</dt><dd>{container.bookings.reduce((n, b) => n + b.cbm, 0).toFixed(1)} of {target.slot.availableCbm} CBM available</dd>
          </dl>
          {target.conflict && (
            <div className="callout callout-warn">
              <IconWarn size={16} />
              {overwrite ? (
                <div>
                  <strong>Conflict.</strong> {target.slot.id} holds <strong>{target.conflict.containerId}</strong> in the
                  recorded plan. Overwriting here would leave it without a slot, so it isn't allowed. Overwrite{' '}
                  {target.conflict.containerId} to another slot first, or choose a free slot.
                </div>
              ) : (
                <div>
                  <strong>Conflict.</strong> {target.slot.id} currently holds <strong>{target.conflict.containerId}</strong>{' '}
                  ({target.conflict.status}). Moving {container.id} there will displace it to Needs attention
                  {target.conflict.status === 'approved' ? ' and remove its approval' : ''}.
                </div>
              )}
            </div>
          )}
          {overwrite ? (
            <p className="muted-note">It stays approved and the plan stays recorded. The row and slot are marked “Manually overwritten”.</p>
          ) : assignment?.status === 'approved' && (
            <p className="muted-note">Moving resets this container to proposed: the new slot needs approving.</p>
          )}
          <button
            className="btn btn-primary btn-block"
            disabled={overwrite && !!target.conflict}
            onClick={() => handlers.onConfirmMove(container.id, target.slot.id)}
          >
            {overwrite
              ? 'Confirm overwrite'
              : target.conflict ? `Confirm and displace ${target.conflict.containerId}` : 'Confirm move'}
          </button>
          <button className="btn btn-block" onClick={() => handlers.onPickSlot(null)}>Choose another slot</button>
        </div>
      ) : (
        <>
          <div className="form-title">
            {eligible.length === 0 ? 'No eligible slot' : `${eligible.length} eligible slot${eligible.length > 1 ? 's' : ''}`}
          </div>
          {eligible.length === 0 ? (
            <p className="muted-note">
              {overwrite
                ? 'No other slot can hold this container right now.'
                : 'No slot can take this container right now. Cancel and use “Hold: no space”, or correct the space in step 2 (Verify space) if a reading is wrong, which regenerates the plan.'}
            </p>
          ) : (
            <div className="eligible-list">
              {eligible.map(({ slot, conflict }) => (
                <button key={slot.id} className={`eligible-item ${conflict ? 'swap' : ''}`} onClick={() => handlers.onPickSlot(slot.id)}>
                  <strong>{slot.id}</strong>
                  <span className="dim"> · {slot.zone} · {slot.availableCbm} CBM</span>
                  {conflict && <span className="flag flag-warn">{overwrite ? `holds ${conflict.containerId}` : `displaces ${conflict.containerId}`}</span>}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      <button className="btn btn-block" onClick={handlers.onCancelReassign}>Cancel</button>
    </div>
  );
}
