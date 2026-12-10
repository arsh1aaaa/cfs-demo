import { useMemo, useRef, useState } from 'react';
import { useAppState } from '../../state/AppState.jsx';
import { containerProfile, freeSlotsFor } from '../../engine/rules.js';
import { planApprovalBlockers } from '../../state/AppState.jsx';
import usePick from './usePick.js';
import { SectionBar } from '../Shell.jsx';
import { IconWarn, IconSpark } from '../Icons.jsx';
import FloorPlanMap from '../map/FloorPlanMap.jsx';
import AssignmentTable from './AssignmentTable.jsx';
import DetailPanel from './DetailPanel.jsx';
import AskAIPanel, { overlayFor } from './AskAIPanel.jsx';

const MANUAL = { short: 'Manual', text: 'Manually reassigned by reviewer' };

// The plan, drawn on the floor-plan map, with the Reviewer actions: approve, or manually reassign
// to another eligible slot (with a conflict warning if it would displace a container).
export default function PlanView() {
  const { state, dispatch } = useAppState();
  const { plan, data } = state;
  const [sel, setSel] = useState(null); // { kind: 'container' | 'slot', id }
  // Reassign mode: { containerId, pending: slotId | null, msg: string | null }
  const [reassign, setReassign] = useState(null);
  // Ask AI: optional container context ({ containerId, refine, exclude }) and the focused card.
  const [aiContext, setAiContext] = useState(null);
  const [aiFocus, setAiFocus] = useState(null);
  const aiInputRef = useRef(null);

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

  const total = data.containers.length;
  const placed = plan.assignments.length;
  const approved = plan.assignments.filter((a) => a.status === 'approved').length;
  const flagged = plan.assignments.filter((a) => a.slotIssue);
  const corrections = plan.slots.filter((s) => s.corrected).length;
  const aiOverlay = reassign ? null : overlayFor(state.ai, aiFocus, plan, data.containers);
  const blockers = planApprovalBlockers(plan, data.containers);
  const heldIds = new Set(blockers.held);
  const open = plan.unallocated.filter((u) => !heldIds.has(u.containerId));
  const needAttention = open.length + flagged.length;
  const noSpace = (id) => freeSlotsFor(profileById[id], plan).length === 0;
  const toPlace = [...blockers.unplaced, ...blockers.slotIssues.filter((id) => !blockers.unplaced.includes(id))]
    .filter((id) => !blockers.holdable.includes(id));
  const listOf = (ids) => ids.join(', ');

  // "Approve & next": the next container after this one (in list order, wrapping) that still
  // needs the reviewer: proposed, in a slot reported unavailable, or not placed.
  const nextToReview = (id) => {
    const ids = data.containers.map((c) => c.id);
    const start = ids.indexOf(id);
    for (let k = 1; k < ids.length; k++) {
      const cid = ids[(start + k) % ids.length];
      const a = assignmentByContainer[cid];
      if (heldIds.has(cid)) continue;
      if (!a || a.status === 'proposed') return cid;
    }
    return null;
  };

  // Reassign mode: classify every slot for the container being moved, using the same engine
  // check that built the plan.
  const { pick, eligible } = usePick(reassign, plan, profileById);

  const selectedSlotId = reassign?.pending
    ? reassign.pending
    : sel?.kind === 'slot'
      ? sel.id
      : sel?.kind === 'container'
        ? assignmentByContainer[sel.id]?.slotId
        : null;

  const selectContainer = (id) => {
    setReassign(null);
    setSel({ kind: 'container', id });
  };

  const handlers = {
    onClose: () => { setReassign(null); setSel(null); },
    onApprove: (id) => dispatch({ type: 'APPROVE', containerId: id }),
    nextToReview,
    onApproveNext: (id) => {
      dispatch({ type: 'APPROVE', containerId: id });
      const next = nextToReview(id);
      if (next) selectContainer(next);
    },
    onAskAI: (id) => {
      setAiContext({ containerId: id, refine: false, exclude: [] });
      document.getElementById('ask-ai')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      setTimeout(() => aiInputRef.current?.focus({ preventScroll: true }), 50);
    },
    onHold: (id, reason, note) => dispatch({ type: 'HOLD', containerId: id, reason, note }),
    onUnhold: (id) => dispatch({ type: 'UNHOLD', containerId: id }),
    // Would holding this container leave nothing else open (and so record the plan)?
    holdRecords: (id) =>
      !blockers.toApprove.length &&
      [...blockers.unplaced, ...blockers.slotIssues].every((x) => x === id) &&
      plan.assignments.some((a) => a.containerId !== id),
    onUnapprove: (id) => dispatch({ type: 'UNAPPROVE', containerId: id }),
    onStartReassign: (id) => setReassign({ containerId: id, pending: null, msg: null }),
    onCancelReassign: () => setReassign(null),
    onPickSlot: (slotId) => setReassign((r) => ({ ...r, pending: slotId, msg: null })),
    onConfirmMove: (containerId, slotId) => {
      dispatch({ type: 'REASSIGN', containerId, slotId, by: MANUAL });
      setReassign(null);
    },
  };

  // Ask AI card actions. Accept goes through the same REASSIGN action as a manual move.
  const aiHandlers = {
    onAccept: (card, opt) => {
      dispatch({
        type: 'REASSIGN',
        containerId: card.containerId,
        slotId: opt.slotId,
        noDisplace: true,
        by: {
          short: 'AI-suggested',
          text: `AI-suggested: ${card.why}`,
          tieText: `Tie-breaker: not applied. Suggested by the AI (${opt.text}) and accepted by the reviewer.`,
        },
      });
      selectContainer(card.containerId);
    },
    onManual: (id) => {
      setSel({ kind: 'container', id });
      setReassign({ containerId: id, pending: null, msg: null });
      document.querySelector('.map-layout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    onOpenContainer: (id) => {
      selectContainer(id);
      document.querySelector('.map-layout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
  };

  const onSlotClick = (slotId) => {
    if (reassign) {
      const st = pick[slotId];
      if (st.kind === 'ok') handlers.onPickSlot(slotId);
      else if (st.kind === 'cur') setReassign((r) => ({ ...r, pending: null, msg: `${slotId} is where this container already is.` }));
      else setReassign((r) => ({ ...r, pending: null, msg: `${slotId} can't take ${r.containerId}: ${st.why}.` }));
      return;
    }
    const a = planBySlot[slotId];
    setSel(a ? { kind: 'container', id: a.containerId } : { kind: 'slot', id: slotId });
  };

  return (
    <div className="page">
      <SectionBar
        title="Proposed allocation plan"
        tone="green"
        right={
          <span className="bar-actions">
            <button
              className="btn btn-on-bar"
              onClick={() => {
                document.getElementById('ask-ai')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                setTimeout(() => aiInputRef.current?.focus({ preventScroll: true }), 50);
              }}
            >
              <IconSpark size={13} /> Ask AI
            </button>
            <button className="btn btn-on-bar" onClick={() => dispatch({ type: 'NAVIGATE', view: 'home' })}>
              ← Back to steps
            </button>
          </span>
        }
      />
      <div className="panel plan-head">
        <div className="plan-head-row">
          <p className="summary-line">
            {total} containers: {placed} placed{flagged.length > 0 ? ` (${flagged.length} in a slot reported unavailable)` : ''}{heldIds.size > 0 ? `, ${heldIds.size} on hold` : ''}
            {needAttention > 0 ? `, ${needAttention} need${needAttention === 1 ? 's' : ''} attention` : ', none need attention'}.
          </p>
          <div className="progress" title="Containers individually approved by the reviewer">
            <span className="progress-text"><strong>{approved} of {total}</strong> containers approved{heldIds.size > 0 ? ` · ${heldIds.size} on hold` : ''}</span>
            <span className="progress-bar"><span className="progress-fill" style={{ width: `${(approved / total) * 100}%` }} /></span>
          </div>
        </div>
        <p className="hint-line">
          Built by the rules engine from the confirmed data and the corrected space
          {corrections > 0 ? ` (${corrections} user correction${corrections > 1 ? 's' : ''} applied)` : ' (no corrections made)'}.
          Select a container to approve it or move it to another eligible slot, or tell the AI what's wrong on the floor. The tie-breaker between suitable slots is a placeholder, to be defined with users.
        </p>
        {blockers.unplaced.length + blockers.slotIssues.length > 0 ? (
          <div className="callout callout-warn approval-gate">
            <IconWarn size={16} />
            <div>
              <strong>The plan can't reach Approved yet.</strong>{' '}
              {blockers.holdable.length > 0 && (
                <>
                  No free slot can take {listOf(blockers.holdable)}. Select {blockers.holdable.length === 1 ? 'it' : 'each one'} and
                  use “Hold: no space”, or correct the space in step 2 if a reading is wrong.{' '}
                </>
              )}
              {toPlace.length > 0 && (
                <>
                  {listOf(toPlace)} {toPlace.length === 1 ? 'needs' : 'need'} a slot: use manual reassign or Ask AI.
                </>
              )}
            </div>
          </div>
        ) : (
          <p className="gate-note">
            The plan is approved, and recorded in cFMS, once every container is individually approved
            {heldIds.size ? ' or on hold' : ''}
            {blockers.toApprove.length ? ` (${blockers.toApprove.length} to go)` : ''}.
          </p>
        )}
      </div>

      <div className="plan-body">
        <div className="map-layout">
          <div className="map-card">
            {reassign && (
              <div className="pick-banner">
                Choosing a new slot for <strong>{reassign.containerId}</strong>: highlighted slots are eligible, greyed-out slots are not.
              </div>
            )}
            <FloorPlanMap
              building={data.building}
              areas={data.areas}
              slots={plan.slots}
              dock={data.dock}
              selectedId={selectedSlotId}
              onSlotClick={onSlotClick}
              planBySlot={planBySlot}
              pick={pick}
              aiOverlay={aiOverlay}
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
            reassign={reassign}
            pick={pick}
            eligible={eligible}
            handlers={handlers}
            noSpace={sel?.kind === 'container' ? noSpace(sel.id) : false}
          />
        </div>

        <AskAIPanel
          context={aiContext}
          setContext={setAiContext}
          focusedId={aiFocus}
          setFocusedId={setAiFocus}
          inputRef={aiInputRef}
          {...aiHandlers}
        />

        {needAttention > 0 && (
          <div className="attention">
            <div className="mini-head attention-head"><IconWarn size={14} /> Needs attention ({needAttention})</div>
            <div className="attention-list">
              {flagged.map((a) => {
                const p = profileById[a.containerId];
                return (
                  <button
                    key={a.containerId}
                    className={`attention-item ${sel?.kind === 'container' && sel.id === a.containerId ? 'on' : ''}`}
                    onClick={() => selectContainer(a.containerId)}
                  >
                    <strong>{a.containerId}</strong>
                    <span className="dim"> · {p.direction} · {p.cbm.toFixed(1)} CBM · in {a.slotId}</span>
                    <div>
                      Slot reported unavailable: {a.slotIssue}.{' '}
                      {noSpace(a.containerId) ? 'No free slot can take it: put it on hold.' : 'Move it with the AI suggestion or manual reassign.'}
                    </div>
                  </button>
                );
              })}
              {open.map((u) => {
                const p = profileById[u.containerId];
                return (
                  <button
                    key={u.containerId}
                    className={`attention-item ${sel?.kind === 'container' && sel.id === u.containerId ? 'on' : ''}`}
                    onClick={() => selectContainer(u.containerId)}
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

        {heldIds.size > 0 && (
          <div className="hold-list">
            <div className="mini-head">On hold: no space ({heldIds.size})</div>
            {plan.unallocated.filter((u) => heldIds.has(u.containerId)).map((u) => (
              <button key={u.containerId} className="hold-item" onClick={() => selectContainer(u.containerId)}>
                <strong>{u.containerId}</strong>
                <span className="dim"> · {profileById[u.containerId].cbm.toFixed(1)} CBM · </span>
                {u.held.reason}{u.held.note ? ` · “${u.held.note}”` : ''}
              </button>
            ))}
          </div>
        )}

        <div className="flush-section">
          <SectionBar title={`All containers (${total})`} tone="pink" />
          <AssignmentTable
            containers={data.containers}
            plan={plan}
            selectedId={sel?.kind === 'container' ? sel.id : null}
            onSelect={selectContainer}
          />
        </div>
      </div>
    </div>
  );
}
