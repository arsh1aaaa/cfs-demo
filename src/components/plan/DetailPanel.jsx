import { useState } from 'react';
import { ZONE_TYPES } from '../../data/layout.js';
import { statusLabel, isLocal } from '../../data/derive.js';
import { TIEBREAKER_NOTE, HOLD_REASONS } from '../../engine/rules.js';
import { IconWarn, IconCheck, IconSpark } from '../Icons.jsx';
import { JobCell, DestCell } from './AssignmentTable.jsx';

// Right-hand panel of the Plan view: slot details, or the Reviewer panel for a cargo lot
// (details + Approve / Manual reassign / Hold / Ask AI). A lot is named by export job and
// destination; the incoming container is shown as "Unstuffed from".
export default function DetailPanel({
  sel, slots, lotById, profileById, assignmentByLot, unallocated,
  reassign, pick, eligible, handlers, noSpace,
}) {
  if (!sel) {
    return (
      <aside className="side-panel side-panel-empty">
        <div className="side-panel-head"><span>Reviewer</span></div>
        <div className="side-panel-body">
          <p className="dim">Select a lot or a slot on the map to see where it was placed and why, then approve it or move it.</p>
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
          <p className="muted-note">No lot proposed for this slot.</p>
        </div>
      </aside>
    );
  }

  const c = lotById[sel.id];
  const p = profileById[sel.id];
  const a = assignmentByLot[sel.id];
  const u = unallocated.find((x) => x.lotId === sel.id);
  const busy = reassign && reassign.lotId === c.id;
  const held = u?.held && noSpace ? u.held : null;
  const canHold = noSpace && !held && (!a || a.slotIssue);

  return (
    <aside className="side-panel">
      <div className="side-panel-head">
        <span>Reviewer · {p.tag}</span>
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
          <dt>Export job</dt><dd><JobCell p={p} /></dd>
          <dt>Destination</dt><dd><DestCell p={p} /></dd>
          <dt>Unstuffed from</dt>
          <dd>
            {c.containerId}{c.isLCL ? ' (LCL)' : ''}
            {c.splitFrom > 0 && <span className="sub-dim">Its cargo splits into {c.splitFrom} lots by destination / job; this is one of them.</span>}
          </dd>
          <dt>Bookings</dt><dd>{c.bookings.length} in one slot</dd>
          <dt>Cargo</dt><dd>{p.label}</dd>
          <dt>Total</dt><dd>{p.cbm.toFixed(1)} CBM</dd>
          {a && (<><dt>Slot</dt><dd><strong>{a.slotId}</strong> · {ZONE_TYPES[a.zone].label}{a.shared && <span className="flag flag-shared">Shared area</span>}</dd></>)}
        </dl>

        {/* ---- Reviewer actions ---- */}
        <div className="actions">
          <div className="form-title">Reviewer actions</div>
          {busy ? (
            <ReassignPicker lot={c} profile={p} profileById={profileById} assignment={a} reassign={reassign} pick={pick} eligible={eligible} handlers={handlers} />
          ) : (
            <>
              {a && a.status === 'proposed' && !a.slotIssue && (
                <div className="approve-row">
                  <button className="btn btn-primary" onClick={() => handlers.onApprove(c.id)}>
                    <IconCheck size={14} /> Approve
                  </button>
                  {handlers.nextToReview(c.id) && (
                    <button className="btn btn-primary" onClick={() => handlers.onApproveNext(c.id)} title="Approve, then open the next lot that needs review">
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
                <IconSpark size={13} /> Ask AI about this lot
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
              {canHold && <HoldForm key={c.id} lotId={c.id} handlers={handlers} />}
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
        {!p.destination && (
          <div className="callout callout-warn">
            <IconWarn size={16} />
            <div>No final destination on the import booking (flagged in step 1). Placed by cargo type only; it doesn't hold an area.</div>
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
                    {isLocal(b.destination) && <span className="flag flag-local">Local</span>}
                    {!b.destination && <span className="flag flag-warn">⚠ No dest.</span>}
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

function HoldForm({ lotId, handlers }) {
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
      {handlers.holdRecords(lotId) && (
        <p className="muted-note">Everything else is approved, so holding this one records the plan.</p>
      )}
      <button className="btn btn-block" disabled={!ok} onClick={() => handlers.onHold(lotId, reason, note.trim())}>
        Put on hold
      </button>
    </div>
  );
}

// mode 'reassign' (Plan view) or 'overwrite' (recorded plan). In overwrite mode a conflicting
// slot is shown but can't be confirmed: a recorded plan never leaves a lot without a slot.
// Rule 3 (destination & job grouping) is shown as advice: moving into another destination's area
// or away from the rest of the export job is allowed, with a warning.
const TIER_NOTE = { 0: 'next to its job', 1: 'destination area', 2: 'unclaimed area', 3: 'shared area' };

export function ReassignPicker({ lot, profile, profileById, assignment, reassign, eligible, handlers, mode = 'reassign' }) {
  const nm = (id) => profileById[id]?.name ?? id;
  const target = reassign.pending ? eligible.find((e) => e.slot.id === reassign.pending) : null;
  const overwrite = mode === 'overwrite';

  return (
    <div className="picker">
      <p className="picker-help">
        Pick a highlighted slot on the map, or from the list. Greyed-out slots can't hold this
        lot: click one to see why. Slots in its destination's area, and next to the rest of its export
        job, are listed first. Staging, kiosks, high-risk storage and the office are never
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
          <div className="form-title">{overwrite ? `Overwrite: move ${profile.tag} to ${target.slot.id}?` : `Move ${profile.tag} to ${target.slot.id}?`}</div>
          <dl className="kv">
            <dt>Zone</dt><dd>{ZONE_TYPES[target.slot.zone].label}</dd>
            <dt>Space</dt><dd>{profile.cbm.toFixed(1)} of {target.slot.availableCbm} CBM available</dd>
          </dl>
          {target.warnings?.length > 0 && (
            <div className="callout callout-warn">
              <IconWarn size={16} />
              <div>
                <strong>Allowed, but against the grouping rule.</strong> {target.warnings.join(' ')}
              </div>
            </div>
          )}
          {target.conflict && (
            <div className="callout callout-warn">
              <IconWarn size={16} />
              {overwrite ? (
                <div>
                  <strong>Conflict.</strong> {target.slot.id} holds <strong>{nm(target.conflict.lotId)}</strong> in the
                  recorded plan. Overwriting here would leave it without a slot, so it isn't allowed. Overwrite{' '}
                  that lot to another slot first, or choose a free slot.
                </div>
              ) : (
                <div>
                  <strong>Conflict.</strong> {target.slot.id} currently holds <strong>{nm(target.conflict.lotId)}</strong>{' '}
                  ({target.conflict.status}). Moving {profile.tag} there will displace it to Needs attention
                  {target.conflict.status === 'approved' ? ' and remove its approval' : ''}.
                </div>
              )}
            </div>
          )}
          {overwrite ? (
            <p className="muted-note">It stays approved and the plan stays recorded. The row and slot are marked “Manually overwritten”.</p>
          ) : assignment?.status === 'approved' && (
            <p className="muted-note">Moving resets this lot to proposed: the new slot needs approving.</p>
          )}
          <button
            className="btn btn-primary btn-block"
            disabled={overwrite && !!target.conflict}
            onClick={() => handlers.onConfirmMove(lot.id, target.slot.id)}
          >
            {overwrite
              ? 'Confirm overwrite'
              : target.conflict ? `Confirm and displace ${profileById[target.conflict.lotId]?.tag ?? 'it'}` : 'Confirm move'}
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
                ? 'No other slot can hold this lot right now.'
                : 'No slot can take this lot right now. Cancel and use “Hold: no space”, or correct the space in step 2 (Verify space) if a reading is wrong, which regenerates the plan.'}
            </p>
          ) : (
            <div className="eligible-list">
              {eligible.map(({ slot, conflict, tier }) => (
                <button key={slot.id} className={`eligible-item ${conflict ? 'swap' : ''}`} onClick={() => handlers.onPickSlot(slot.id)}>
                  <strong>{slot.id}</strong>
                  <span className="dim"> · {slot.zone} · {slot.availableCbm} CBM{tier != null ? ` · ${TIER_NOTE[tier]}` : ''}</span>
                  {conflict && <span className="flag flag-warn">{overwrite ? `holds ${profileById[conflict.lotId]?.tag}` : `displaces ${profileById[conflict.lotId]?.tag}`}</span>}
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
