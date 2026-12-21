// Live allocation (Sprint 7, brief v6): suggestions for one container at a time, against the
// latest slot state (system reading + clerk corrections + everything placed today).
import { liveSlots } from '../data/derive.js';
import { generatePlan, lotProfile, eligibleSlotsFor } from './rules.js';

export function liveState(data, corrections, placements) {
  const lotById = Object.fromEntries(data.lots.map((l) => [l.id, l]));
  const slots = liveSlots(data.slots, corrections, placements, lotById);
  const profileById = Object.fromEntries(data.lots.map((l) => [l.id, lotProfile(l)]));
  return { slots, lotById, profileById };
}

// Slots holding export-job lots placed earlier today: { exportJob: [slot] }.
function priorJobSlots(placements, lotById, slots) {
  const slotById = Object.fromEntries(slots.map((s) => [s.id, s]));
  const m = {};
  for (const p of placements) {
    const job = lotById[p.lotId]?.exportJob;
    if (job && slotById[p.slotId]) (m[job] ??= []).push(slotById[p.slotId]);
  }
  return m;
}

// One suggested slot per lot still to place, worked out together so two lots of the container
// never get the same slot. Returns { byLot: {lotId → assignment}, unallocated: {lotId → entry} }.
export function suggestionsFor(lots, live, placements) {
  const plan = generatePlan(lots, live.slots, { priorJobSlots: priorJobSlots(placements, live.lotById, live.slots) });
  return {
    byLot: Object.fromEntries(plan.assignments.map((a) => [a.lotId, a])),
    unallocated: Object.fromEntries(plan.unallocated.map((u) => [u.lotId, u])),
  };
}

// Slots the rules allow for this lot right now ("Other").
export function eligibleFor(lot, live) {
  return eligibleSlotsFor(lotProfile(lot), live.slots);
}
