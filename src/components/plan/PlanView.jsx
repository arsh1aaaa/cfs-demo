import { useMemo, useRef, useState } from 'react';
import { useAppState } from '../../state/AppState.jsx';
import { lotProfile, freeSlotsFor } from '../../engine/rules.js';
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
// to another eligible slot (with a conflict warning if it would displace another lot).
// The plan allocates cargo lots (brief v5); a lot is named by export job and destination, with the
// incoming container it is unstuffed from as a secondary detail.
export default function PlanView() {
  const { state, dispatch } = useAppState();
  const { plan, data } = state;
  const [sel, setSel] = useState(null); // { kind: 'lot' | 'slot', id }
  // Reassign mode: { lotId, pending: slotId | null, msg: string | null }
  const [reassign, setReassign] = useState(null);
  // Ask AI: optional lot context ({ lotId, refine, exclude }) and the focused card.
  const [aiContext, setAiContext] = useState(null);
  const [aiFocus, setAiFocus] = useState(null);
  const aiInputRef = useRef(null);

  const lotById = useMemo(() => Object.fromEntries(data.lots.map((c) => [c.id, c])), [data]);
  const profileById = useMemo(
    () => Object.fromEntries(data.lots.map((c) => [c.id, lotProfile(c)])),
    [data]
  );
  const planBySlot = useMemo(() => Object.fromEntries(plan.assignments.map((a) => [a.slotId, a])), [plan]);
  const assignmentByLot = useMemo(
    () => Object.fromEntries(plan.assignments.map((a) => [a.lotId, a])),
    [plan]
  );

  const total = data.lots.length;
  const placed = plan.assignments.length;
  const approved = plan.assignments.filter((a) => a.status === 'approved').length;
  const flagged = plan.assignments.filter((a) => a.slotIssue);
  const corrections = plan.slots.filter((s) => s.corrected).length;
  const aiOverlay = reassign ? null : overlayFor(state.ai, aiFocus, plan, data.lots);
  const blockers = planApprovalBlockers(plan, data.lots);
  const heldIds = new Set(blockers.held);
  const open = plan.unallocated.filter((u) => !heldIds.has(u.lotId));
  const needAttention = open.length + flagged.length;
  const noSpace = (id) => freeSlotsFor(profileById[id], plan).length === 0;
  const toPlace = [...blockers.unplaced, ...blockers.slotIssues.filter((id) => !blockers.unplaced.includes(id))]
    .filter((id) => !blockers.holdable.includes(id));
  const nm = (id) => profileById[id].name;
  const listOf = (ids) => ids.map(nm).join('; ');
  const incoming = new Set(data.lots.map((l) => l.containerId)).size;

  // "Approve & next": the next lot after this one (in list order, wrapping) that still
  // needs the reviewer: proposed, in a slot reported unavailable, or not placed.
  const nextToReview = (id) => {
    const ids = data.lots.map((c) => c.id);
    const start = ids.indexOf(id);
    for (let k = 1; k < ids.length; k++) {
      const cid = ids[(start + k) % ids.length];
      const a = assignmentByLot[cid];
      if (heldIds.has(cid)) continue;
      if (!a || a.status === 'proposed') return cid;
    }
    return null;
  };

  // Reassign mode: classify every slot for the lot being moved, using the same engine
  // check that built the plan.
  const { pick, eligible } = usePick(reassign, plan, profileById);

  const selectedSlotId = reassign?.pending
    ? reassign.pending
    : sel?.kind === 'slot'
      ? sel.id
      : sel?.kind === 'lot'
        ? assignmentByLot[sel.id]?.slotId
        : null;

  const selectLot = (id) => {
    setReassign(null);
    setSel({ kind: 'lot', id });
  };

  const handlers = {
    onClose: () => { setReassign(null); setSel(null); },
    onApprove: (id) => dispatch({ type: 'APPROVE', lotId: id }),
    nextToReview,
    onApproveNext: (id) => {
      dispatch({ type: 'APPROVE', lotId: id });
      const next = nextToReview(id);
      if (next) selectLot(next);
    },
    onAskAI: (id) => {
      setAiContext({ lotId: id, refine: false, exclude: [] });
      document.getElementById('ask-ai')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      setTimeout(() => aiInputRef.current?.focus({ preventScroll: true }), 50);
    },
    onHold: (id, reason, note) => dispatch({ type: 'HOLD', lotId: id, reason, note }),
    onUnhold: (id) => dispatch({ type: 'UNHOLD', lotId: id }),
    // Would holding this lot leave nothing else open (and so record the plan)?
    holdRecords: (id) =>
      !blockers.toApprove.length &&
      [...blockers.unplaced, ...blockers.slotIssues].every((x) => x === id) &&
      plan.assignments.some((a) => a.lotId !== id),
    onUnapprove: (id) => dispatch({ type: 'UNAPPROVE', lotId: id }),
    onStartReassign: (id) => setReassign({ lotId: id, pending: null, msg: null }),
    onCancelReassign: () => setReassign(null),
    onPickSlot: (slotId) => setReassign((r) => ({ ...r, pending: slotId, msg: null })),
    onConfirmMove: (lotId, slotId) => {
      dispatch({ type: 'REASSIGN', lotId, slotId, by: MANUAL });
      setReassign(null);
    },
  };

  // Ask AI card actions. Accept goes through the same REASSIGN action as a manual move.
  const aiHandlers = {
    onAccept: (card, opt) => {
      dispatch({
        type: 'REASSIGN',
        lotId: card.lotId,
        slotId: opt.slotId,
        noDisplace: true,
        by: {
          short: 'AI-suggested',
          text: `AI-suggested: ${card.why}`,
          tieText: `Tie-breaker: not applied. Suggested by the AI (${opt.text}) and accepted by the reviewer.`,
        },
      });
      selectLot(card.lotId);
    },
    onManual: (id) => {
      setSel({ kind: 'lot', id });
      setReassign({ lotId: id, pending: null, msg: null });
      document.querySelector('.map-layout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    onOpenLot: (id) => {
      selectLot(id);
      document.querySelector('.map-layout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
  };

  const onSlotClick = (slotId) => {
    if (reassign) {
      const st = pick[slotId];
      if (st.kind === 'ok') handlers.onPickSlot(slotId);
      else if (st.kind === 'cur') setReassign((r) => ({ ...r, pending: null, msg: `${slotId} is where this lot already is.` }));
      else setReassign((r) => ({ ...r, pending: null, msg: `${slotId} can't take ${nm(r.lotId)}: ${st.why}.` }));
      return;
    }
    const a = planBySlot[slotId];
    setSel(a ? { kind: 'lot', id: a.lotId } : { kind: 'slot', id: slotId });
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
            {total} cargo lots from {incoming} incoming containers: {placed} placed{flagged.length > 0 ? ` (${flagged.length} in a slot reported unavailable)` : ''}{heldIds.size > 0 ? `, ${heldIds.size} on hold` : ''}
            {needAttention > 0 ? `, ${needAttention} need${needAttention === 1 ? 's' : ''} attention` : ', none need attention'}.
          </p>
          <div className="progress" title="Lots individually approved by the reviewer">
            <span className="progress-text"><strong>{approved} of {total}</strong> lots approved{heldIds.size > 0 ? ` · ${heldIds.size} on hold` : ''}</span>
            <span className="progress-bar"><span className="progress-fill" style={{ width: `${(approved / total) * 100}%` }} /></span>
          </div>
        </div>
        <p className="hint-line">
          Built by the rules engine from the confirmed data and the corrected space
          {corrections > 0 ? ` (${corrections} user correction${corrections > 1 ? 's' : ''} applied)` : ' (no corrections made)'}.
          Each area is held by one final destination for the day (the coloured band), and an export job's lots sit next to each other (dashed outline). Select a lot to approve it or move it, or tell the AI what's wrong on the floor. The tie-breaker between suitable slots is a placeholder, to be defined with users.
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
            The plan is approved, and recorded in cFMS, once every lot is individually approved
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
                Choosing a new slot for <strong>{nm(reassign.lotId)}</strong>: highlighted slots are eligible, greyed-out slots are not.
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
              profileById={profileById}
              aiOverlay={aiOverlay}
              renderSlotExtra={(s, a) =>
                a && !profileById[a.lotId].destination ? (
                  <text x={s.x + s.w - 0.4} y={s.y + s.h - 0.5} textAnchor="end" fontSize={1.7} className="map-warn">⚠</text>
                ) : null
              }
            />
          </div>
          <DetailPanel
            sel={sel}
            slots={plan.slots}
            lotById={lotById}
            profileById={profileById}
            assignmentByLot={assignmentByLot}
            unallocated={plan.unallocated}
            reassign={reassign}
            pick={pick}
            eligible={eligible}
            handlers={handlers}
            noSpace={sel?.kind === 'lot' ? noSpace(sel.id) : false}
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
                const p = profileById[a.lotId];
                return (
                  <button
                    key={a.lotId}
                    className={`attention-item ${sel?.kind === 'lot' && sel.id === a.lotId ? 'on' : ''}`}
                    onClick={() => selectLot(a.lotId)}
                  >
                    <strong>{p.tag}</strong>
                    <span className="dim"> · from {p.containerId} · {p.cbm.toFixed(1)} CBM · in {a.slotId}</span>
                    <div>
                      Slot reported unavailable: {a.slotIssue}.{' '}
                      {noSpace(a.lotId) ? 'No free slot can take it: put it on hold.' : 'Move it with the AI suggestion or manual reassign.'}
                    </div>
                  </button>
                );
              })}
              {open.map((u) => {
                const p = profileById[u.lotId];
                return (
                  <button
                    key={u.lotId}
                    className={`attention-item ${sel?.kind === 'lot' && sel.id === u.lotId ? 'on' : ''}`}
                    onClick={() => selectLot(u.lotId)}
                  >
                    <strong>{p.tag}</strong>
                    <span className="dim"> · from {p.containerId} · {p.cbm.toFixed(1)} CBM</span>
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
            {plan.unallocated.filter((u) => heldIds.has(u.lotId)).map((u) => (
              <button key={u.lotId} className="hold-item" onClick={() => selectLot(u.lotId)}>
                <strong>{profileById[u.lotId].tag}</strong>
                <span className="dim"> · from {profileById[u.lotId].containerId} · {profileById[u.lotId].cbm.toFixed(1)} CBM · </span>
                {u.held.reason}{u.held.note ? ` · “${u.held.note}”` : ''}
              </button>
            ))}
          </div>
        )}

        <div className="flush-section">
          <SectionBar title={`All cargo lots (${total})`} tone="pink" />
          <AssignmentTable
            lots={data.lots}
            plan={plan}
            selectedId={sel?.kind === 'lot' ? sel.id : null}
            onSelect={selectLot}
          />
        </div>
      </div>
    </div>
  );
}
