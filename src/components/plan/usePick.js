import { useMemo } from 'react';
import { slotEligibility } from '../../engine/rules.js';

// Slot picking for one container (manual reassign on the Plan view, overwrite on the output
// view). Every slot is classified with the same engine check that built the plan:
//   pick[slotId] = { kind: 'cur' } | { kind: 'no', why } | { kind: 'ok', conflict, conflictStatus, target }
// `eligible` lists the ok slots: free ones first, then closest fit, then id.
// `reassign` = { containerId, pending: slotId | null, msg } or null when not picking.
export default function usePick(reassign, plan, profileById) {
  const planBySlot = useMemo(() => Object.fromEntries(plan.assignments.map((a) => [a.slotId, a])), [plan]);

  const pick = useMemo(() => {
    if (!reassign) return null;
    const profile = profileById[reassign.containerId];
    const current = plan.assignments.find((a) => a.containerId === reassign.containerId)?.slotId;
    const out = {};
    for (const s of plan.slots) {
      if (s.id === current) { out[s.id] = { kind: 'cur' }; continue; }
      const e = slotEligibility(profile, s, undefined);
      if (!e.ok) { out[s.id] = { kind: 'no', why: e.why }; continue; }
      const other = planBySlot[s.id];
      out[s.id] = {
        kind: 'ok',
        conflict: other ? other.containerId : undefined,
        conflictStatus: other?.status,
        target: reassign.pending === s.id,
      };
    }
    return out;
  }, [reassign, plan, profileById, planBySlot]);

  const eligible = useMemo(() => {
    if (!pick) return [];
    const cbm = profileById[reassign.containerId].cbm;
    return plan.slots
      .filter((s) => pick[s.id].kind === 'ok')
      .map((slot) => {
        const other = planBySlot[slot.id];
        return { slot, conflict: other ? { containerId: other.containerId, status: other.status } : null };
      })
      .sort(
        (x, y) =>
          (x.conflict ? 1 : 0) - (y.conflict ? 1 : 0) ||
          x.slot.availableCbm - cbm - (y.slot.availableCbm - cbm) ||
          x.slot.id.localeCompare(y.slot.id, undefined, { numeric: true })
      );
  }, [pick, plan, planBySlot, profileById, reassign]);

  return { pick, eligible, planBySlot };
}
