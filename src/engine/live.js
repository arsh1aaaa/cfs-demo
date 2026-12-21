// Live allocation (Sprints 7–10): recommendations for one container at a time, against the
// latest slot state (system reading + clerk corrections + everything placed so far).
import { liveSlots } from '../data/derive.js';
import { generatePlan, lotProfile, eligibleSlotsFor, slotEligibility, areaHolders, groupingTier } from './rules.js';

export function liveState(data, corrections, placements) {
  const lotById = Object.fromEntries(data.lots.map((l) => [l.id, l]));
  const slots = liveSlots(data.slots, corrections, placements, lotById);
  const profileById = Object.fromEntries(data.lots.map((l) => [l.id, lotProfile(l)]));
  return { slots, lotById, profileById };
}

// Slots holding export-job lots placed so far: { exportJob: [slot] }.
function priorJobSlots(placements, lotById, slots) {
  const slotById = Object.fromEntries(slots.map((s) => [s.id, s]));
  const m = {};
  for (const p of placements) {
    const job = lotById[p.lotId]?.exportJob;
    if (job && slotById[p.slotId]) (m[job] ??= []).push(slotById[p.slotId]);
  }
  return m;
}

// One recommended slot per lot still to place, worked out together so two lots of the container
// never get the same slot. Returns { byLot: {lotId → assignment}, unallocated: {lotId → entry} }.
export function suggestionsFor(lots, live, placements) {
  const plan = generatePlan(lots, live.slots, { priorJobSlots: priorJobSlots(placements, live.lotById, live.slots) });
  return {
    byLot: Object.fromEntries(plan.assignments.map((a) => [a.lotId, a])),
    unallocated: Object.fromEntries(plan.unallocated.map((u) => [u.lotId, u])),
  };
}

// Rule-3 groups, in the order the map offers them (Sprint 10, brief v9): the POD's own areas
// (tiers 0 and 1), then areas no POD holds (2), then another POD's area (3, shared).
const groupOf = (tier) => (tier == null ? 0 : tier <= 1 ? 0 : tier === 2 ? 1 : 2);

// What the map offers one lot: the slots the rules allow, narrowed to the best group that has
// one. A placed lot is treated as if it were lifted out of its slot (so it can be moved).
//   returns { slots (live, without this lot), offered: Set(slotId), checkOf(slot) → { ok, why } }
export function offerFor(lot, data, corrections, placements) {
  const others = placements.filter((p) => p.lotId !== lot.id);
  const live = liveState(data, corrections, others);
  const profile = lotProfile(lot);
  const allowed = eligibleSlotsFor(profile, live.slots);
  const holders = areaHolders(live.slots);
  const jobSlots = (priorJobSlots(others, live.lotById, live.slots)[lot.exportJob] ?? []);
  const groupOfSlot = (s) => groupOf(groupingTier(profile, s, holders, jobSlots).tier);
  const best = allowed.length ? Math.min(...allowed.map(groupOfSlot)) : 0;
  const offered = new Set(allowed.filter((s) => groupOfSlot(s) === best).map((s) => s.id));
  const pod = lot.destination;
  const checkOf = (slot) => {
    const s = live.slots.find((x) => x.id === slot.id) ?? slot;
    const r = slotEligibility(profile, s, undefined);
    if (!r.ok) return r;
    if (offered.has(s.id)) return { ok: true };
    return {
      ok: false,
      rule: 'tier',
      why: best === 0 ? `${pod}'s own area still has room` : 'An area no POD holds still has room',
    };
  };
  // Sprint 10c: the "AI remark" in the slot sheet. In the prototype it is templated from the same
  // rule results that decide the offer (grouping tier, zone, fit), so it never disagrees with the
  // map. In production a model would phrase it from these same facts. Offered slots only.
  //   recId = the lot's recommended slot (null when moving a placed lot)
  const remarkOf = (slot, recId) => {
    const s = live.slots.find((x) => x.id === slot.id) ?? slot;
    const g = groupingTier(profile, s, holders, jobSlots);
    const restricted = profile.kind !== 'general';
    const zone = restricted ? `${profile.label[0].toUpperCase()}${profile.label.slice(1)} cargo goes to ${profile.zones.join(' / ')}. ` : '';
    const where =
      g.tier === null ? 'No POD on this cargo, so any slot that fits will do.'
        : g.tier === 0 ? `Next to the rest of Job# ${lot.exportJob} in ${s.area}.`
        : g.tier === 1 ? `${s.area} is ${pod}'s area${lot.exportJob && jobSlots.length ? `, but not next to the rest of Job# ${lot.exportJob}` : ''}.`
        : g.tier === 2 ? `${s.area} isn't held by any POD yet, so ${pod} would take it.`
        : `${pod} would share ${s.area} with ${g.others.join(' and ')}: no ${pod} or unclaimed area has room.`;
    const fit = `Fits ${profile.cbm} of ${s.availableCbm} CBM.`;
    if (!recId) return `${zone}${where} ${fit}`;
    if (recId === s.id) return `Best fit. ${zone}${where} ${fit}`;
    const rec = live.slots.find((x) => x.id === recId);
    const rg = rec ? groupingTier(profile, rec, holders, jobSlots) : null;
    const better = rg && rg.tier === 0 && g.tier !== 0
      ? `${recId} is recommended: it sits next to the rest of Job# ${lot.exportJob}.`
      : `${recId} is a closer fit, with less space left over.`;
    return `Can go here. ${where} ${fit} ${better}`;
  };
  return { slots: live.slots, offered, checkOf, remarkOf };
}
