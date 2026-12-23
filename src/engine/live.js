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
export function offerFor(lot, data, corrections, placements, opts = {}) {
  const { remainingCbm } = opts;
  const isPartial = remainingCbm != null;
  const others = isPartial ? placements : placements.filter((p) => p.lotId !== lot.id);
  const live = liveState(data, corrections, others);
  const profile = lotProfile(lot);
  if (isPartial) profile.cbm = remainingCbm;

  let allowed = eligibleSlotsFor(profile, live.slots);
  let multiSlot = false;
  if (!allowed.length && profile.cbm > 0) {
    multiSlot = true;
    allowed = eligibleSlotsFor(profile, live.slots, {}, true);
  }
  if (isPartial) {
    const lotSlots = new Set(placements.filter(p => p.lotId === lot.id).map(p => p.slotId));
    allowed = allowed.filter(s => !lotSlots.has(s.id));
  }

  const holders = areaHolders(live.slots);
  const jobSlots = (priorJobSlots(others, live.lotById, live.slots)[lot.exportJob] ?? []);
  const groupOfSlot = (s) => groupOf(groupingTier(profile, s, holders, jobSlots).tier);
  const best = allowed.length ? Math.min(...allowed.map(groupOfSlot)) : 0;
  const offered = new Set(allowed.filter((s) => groupOfSlot(s) === best).map((s) => s.id));
  const pod = lot.destination;
  const checkOf = (slot) => {
    const s = live.slots.find((x) => x.id === slot.id) ?? slot;
    const r = slotEligibility(profile, s, undefined, multiSlot);
    if (!r.ok) return r;
    if (offered.has(s.id)) return { ok: true, partial: r.partial };
    return {
      ok: false,
      rule: 'tier',
      why: best === 0 ? `${pod}'s own area still has room` : 'An area no POD holds still has room',
    };
  };
  const bkg = lot.bookings?.filter(b => b.exportBooking).map(b => b.exportBooking)[0] ?? lot.exportJob;
  const remarkOf = (slot, recId) => {
    const s = live.slots.find((x) => x.id === slot.id) ?? slot;
    const g = groupingTier(profile, s, holders, jobSlots);
    const restricted = profile.kind !== 'general';
    const zone = restricted ? `${profile.label[0].toUpperCase()}${profile.label.slice(1)} cargo goes to ${profile.zones.join(' / ')}. ` : '';
    const fitCbm = multiSlot ? Math.min(s.availableCbm, profile.cbm) : profile.cbm;
    const where =
      g.tier === null ? 'No POD on this cargo, so any slot that fits will do.'
        : g.tier === 0 ? `Next to the rest of ${bkg} in ${s.area}.`
        : g.tier === 1 ? `${s.area} is ${pod}'s area${bkg && jobSlots.length ? `, but not next to the rest of ${bkg}` : ''}.`
        : g.tier === 2 ? `${s.area} isn't held by any POD yet, so ${pod} would take it.`
        : `${pod} would share ${s.area} with ${g.others.join(' and ')}: no ${pod} or unclaimed area has room.`;
    const fit = multiSlot
      ? `Will fill ${Math.min(s.availableCbm, profile.cbm)} of ${s.availableCbm} CBM (${profile.cbm} CBM remaining).`
      : `Fits ${profile.cbm} of ${s.availableCbm} CBM.`;
    if (!recId) return `${zone}${where} ${fit}`;
    if (recId === s.id) return `Best fit. ${zone}${where} ${fit}`;
    const rec = live.slots.find((x) => x.id === recId);
    const rg = rec ? groupingTier(profile, rec, holders, jobSlots) : null;
    const better = rg && rg.tier === 0 && g.tier !== 0
      ? `${recId} is recommended: it sits next to the rest of ${bkg}.`
      : `${recId} is a closer fit, with less space left over.`;
    return `Can go here. ${where} ${fit} ${better}`;
  };
  return { slots: live.slots, offered, checkOf, remarkOf, multiSlot };
}
