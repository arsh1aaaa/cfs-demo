import { useMemo } from 'react';
import { slotEligibility, planGrouping, groupingWarnings } from '../../engine/rules.js';

// Slot picking for one lot (manual reassign on the Plan view, overwrite on the output view).
// Every slot is classified with the same engine check that built the plan:
//   pick[slotId] = { kind: 'cur' } | { kind: 'no', why }
//                | { kind: 'ok', conflict, conflictStatus, target, tier, warnings }
// tier = rule-3 preference (0 next to the export job, 1 destination's area, 2 unclaimed,
// 3 another destination's area, null no destination). warnings explain a split job or a shared
// area: they warn, they don't block.
// `eligible` lists the ok slots: free ones first, then rule-3 preference, then closest fit, then id.
// `reassign` = { lotId, pending: slotId | null, msg } or null when not picking.
export default function usePick(reassign, plan, profileById) {
  const planBySlot = useMemo(() => Object.fromEntries(plan.assignments.map((a) => [a.slotId, a])), [plan]);

  const pick = useMemo(() => {
    if (!reassign) return null;
    const profile = profileById[reassign.lotId];
    const current = plan.assignments.find((a) => a.lotId === reassign.lotId)?.slotId;
    const grouping = planGrouping(plan, profileById);
    const out = {};
    for (const s of plan.slots) {
      if (s.id === current) { out[s.id] = { kind: 'cur' }; continue; }
      const e = slotEligibility(profile, s, undefined);
      if (!e.ok) { out[s.id] = { kind: 'no', why: e.why }; continue; }
      const other = planBySlot[s.id];
      const g = grouping(profile, s);
      out[s.id] = {
        kind: 'ok',
        conflict: other ? other.lotId : undefined,
        conflictStatus: other?.status,
        target: reassign.pending === s.id,
        tier: g.tier,
        warnings: groupingWarnings(profile, s, g),
      };
    }
    return out;
  }, [reassign, plan, profileById, planBySlot]);

  const eligible = useMemo(() => {
    if (!pick) return [];
    const cbm = profileById[reassign.lotId].cbm;
    return plan.slots
      .filter((s) => pick[s.id].kind === 'ok')
      .map((slot) => {
        const other = planBySlot[slot.id];
        return {
          slot,
          tier: pick[slot.id].tier,
          warnings: pick[slot.id].warnings,
          conflict: other ? { lotId: other.lotId, status: other.status } : null,
        };
      })
      .sort(
        (x, y) =>
          (x.conflict ? 1 : 0) - (y.conflict ? 1 : 0) ||
          (x.tier ?? 0) - (y.tier ?? 0) ||
          x.slot.availableCbm - cbm - (y.slot.availableCbm - cbm) ||
          x.slot.id.localeCompare(y.slot.id, undefined, { numeric: true })
      );
  }, [pick, plan, planBySlot, profileById, reassign]);

  return { pick, eligible, planBySlot };
}
