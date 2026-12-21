// Allocation rules engine. Pure functions, no React.
//
// The plan allocates cargo LOTS (the bookings of one incoming container that share a final
// destination and export job; see buildLots in src/data/derive.js). The four ordered rules
// (brief §3, §5, v5):
//   1. Zone eligibility     long-length → LL; over-height / odd-size → ODD; local cargo (final
//                           destination Singapore) → LC; everything else → CB or 2TR. STAGE, KIOSK,
//                           HRS and the office are not slots at all, so they can never be targets.
//   2. Lot fits slot        one lot per slot; the slot must be free or partly available with enough
//                           CBM left; cargo for different destinations never shares a slot.
//   3. Destination & job    each physical area (CB1, 2TR2 …) is held by one final destination for
//      grouping             the day. Preference: next to the same export job → an area already held
//                           by the lot's destination → an unclaimed area → (last resort) another
//                           destination's area, marked shared. Lots with no destination skip it.
//   4. Tie-breaker          PLACEHOLDER ("to be defined with users"): closest fit (least spare CBM),
//                           then lowest slot id.
//
// Every reason string shown in the UI is produced here, from the rule that actually decided.
import { containerTotals, isLocal, lotLabel, lotName } from '../data/derive.js';

const r1 = (n) => Math.round(n * 10) / 10;
const GENERAL_ZONES = ['CB', '2TR'];
const orList = (zones) => zones.join(' or ');
const idCompare = (a, b) => a.localeCompare(b, undefined, { numeric: true });
const andList = (xs) => (xs.length <= 2 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export const TIEBREAKER_NOTE = 'Placeholder, to be defined with users';

// ---------- Rule 1: zone eligibility ----------

// A lot with mixed cargo follows its most restrictive booking:
// long-length > odd-size > local cargo > general.
export function lotProfile(lot) {
  const t = containerTotals(lot);
  let kind = 'general';
  let label = 'general';
  let zones = GENERAL_ZONES;
  if (t.isLongLength) { kind = 'long-length'; label = 'long-length'; zones = ['LL']; }
  else if (t.isOddSize) { kind = 'odd-size'; label = 'over-height / odd-size'; zones = ['ODD']; }
  else if (isLocal(lot.destination)) { kind = 'local'; label = 'local (Singapore)'; zones = ['LC']; }
  return {
    id: lot.id,
    containerId: lot.containerId,
    destination: lot.destination,
    exportJob: lot.exportJob,
    direction: lot.direction,
    isLCL: lot.isLCL,
    bookingCount: lot.bookings.length,
    cbm: t.cbm,
    tag: lotLabel(lot),
    name: lotName(lot),
    kind,
    label,
    zones,
  };
}

// ---------- Rule 2: does the lot fit this slot? ----------

// `takenBy` = name of another planned lot already holding the slot (or undefined).
// Checks run in rule order, so the first failure is the reported reason.
export function slotEligibility(profile, slot, takenBy) {
  if (!profile.zones.includes(slot.zone)) {
    return { ok: false, rule: 'zone', why: `Wrong zone: ${slot.zone} slot, this cargo goes to ${orList(profile.zones)}` };
  }
  if (takenBy) return { ok: false, rule: 'taken', why: `Already taken by ${takenBy}` };
  if (slot.status === 'blocked') {
    return { ok: false, rule: 'fit', why: `Blocked${slot.correction ? ` (${slot.correction.reason})` : ''}` };
  }
  if (slot.status === 'occupied') return { ok: false, rule: 'fit', why: 'Occupied' };
  if (slot.availableCbm < profile.cbm) {
    return { ok: false, rule: 'fit', why: `Too small: ${slot.availableCbm} of ${profile.cbm} CBM available` };
  }
  if (slot.status === 'partial') {
    if (!profile.destination) {
      return { ok: false, rule: 'mix', why: 'Partly filled: cargo with no final destination never shares a slot' };
    }
    if (slot.existingDestination && slot.existingDestination !== profile.destination) {
      return {
        ok: false,
        rule: 'mix',
        why: `Holds ${slot.existingDestination} cargo: different destinations never share a slot`,
      };
    }
  }
  return { ok: true };
}

// Slots this lot could take right now. `taken` maps slotId → lot id.
export function eligibleSlotsFor(profile, slots, taken = {}) {
  return slots.filter((s) => slotEligibility(profile, s, taken[s.id]).ok);
}

// Slots this lot could be moved to without displacing anyone. When there are none, the
// reviewer may put it on "Hold: no space".
export function freeSlotsFor(profile, plan) {
  const taken = Object.fromEntries(
    plan.assignments.filter((a) => a.lotId !== profile.id).map((a) => [a.slotId, a.lotId])
  );
  return eligibleSlotsFor(profile, plan.slots, taken);
}

export const HOLD_REASONS = ['No slot large enough', 'Zone full', 'Space unusable (damage / equipment)', 'Other'];

// Distance (metres) from a slot's centre to the dock line on the north wall.
// Used for "closer to the dock" suggestions by the Ask AI flow (src/ai/respond.js).
export function distanceToDock(slot, dock) {
  const cx = slot.x + slot.w / 2;
  const cy = slot.y + slot.h / 2;
  const px = Math.min(Math.max(cx, dock.x1), dock.x2);
  return r1(Math.hypot(cx - px, cy - dock.y));
}

// ---------- Rule 3: destination & job grouping ----------

// Two slots are next to each other when they are in the same area and share an edge.
export function adjacent(a, b) {
  if (a.area !== b.area || a.id === b.id) return false;
  const e = 0.25;
  const xTouch = Math.abs(a.x + a.w - b.x) < e || Math.abs(b.x + b.w - a.x) < e;
  const yTouch = Math.abs(a.y + a.h - b.y) < e || Math.abs(b.y + b.h - a.y) < e;
  const xOverlap = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > e;
  const yOverlap = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > e;
  return (xTouch && yOverlap) || (yTouch && xOverlap);
}

// Which final destinations hold each area: from cargo already in its slots (yesterday's) and
// from lots planned there. Lots with no destination never claim an area.
//   returns { [areaId]: Set(destination) }
export function areaHolders(slots, assignments = [], profileById = {}, exceptLotId = null) {
  const h = {};
  const add = (area, d) => {
    if (!d) return;
    (h[area] ??= new Set()).add(d);
  };
  const slotById = Object.fromEntries(slots.map((s) => [s.id, s]));
  for (const s of slots) if (s.existingDestination && s.status !== 'free') add(s.area, s.existingDestination);
  for (const a of assignments) {
    if (a.lotId === exceptLotId) continue;
    const s = slotById[a.slotId];
    if (s) add(s.area, profileById[a.lotId]?.destination);
  }
  return h;
}

// Where a slot sits in the rule-3 preference for this lot:
//   tier 0  next to the rest of the lot's export job (in an area its destination holds)
//   tier 1  in an area already held by the lot's destination
//   tier 2  in an area no destination holds (the lot's destination will then hold it)
//   tier 3  in another destination's area: shared, last resort
//   null    the lot has no destination, so rule 3 doesn't apply
// jobSlots = slots holding the lot's export-job mates.
export function groupingTier(profile, slot, holders, jobSlots = []) {
  if (!profile.destination) return { tier: null, others: [] };
  const held = holders[slot.area] ? [...holders[slot.area]] : [];
  const others = held.filter((d) => d !== profile.destination);
  const own = held.includes(profile.destination);
  const nextToJob = !!profile.exportJob && jobSlots.some((js) => js.id === slot.id || adjacent(js, slot));
  const tier = nextToJob ? 0 : own ? 1 : others.length ? 3 : 2;
  return { tier, others, own, nextToJob };
}

// Rule 3 against an existing plan (manual reassign, AI suggestions, overwrite): the lot's own
// current placement is ignored, its job-mates' placements count.
export function planGrouping(plan, profileById) {
  return (profile, slot) => {
    const holders = areaHolders(plan.slots, plan.assignments, profileById, profile.id);
    const jobSlots = jobMateSlots(profile, plan, profileById);
    return { ...groupingTier(profile, slot, holders, jobSlots), holders, jobSlots };
  };
}

export function jobMateSlots(profile, plan, profileById) {
  if (!profile.exportJob) return [];
  const slotById = Object.fromEntries(plan.slots.map((s) => [s.id, s]));
  return plan.assignments
    .filter((a) => a.lotId !== profile.id && profileById[a.lotId]?.exportJob === profile.exportJob)
    .map((a) => slotById[a.slotId])
    .filter(Boolean);
}

// One sentence describing the rule-3 outcome of putting `profile` in `slot`.
export function groupingText(profile, slot, g, { poolSize = null, firstOwn = false } = {}) {
  if (g.tier === null) {
    return 'Destination & job grouping: not applied. No final destination, so placed by cargo type only; it does not claim an area.';
  }
  const d = profile.destination;
  const n = poolSize != null && poolSize > 1 ? ` (${poolSize} such slots)` : '';
  const job = profile.exportJob;
  const jobPlaced = g.jobSlots?.length > 0;
  switch (g.tier) {
    case 0:
      return `Destination & job grouping: next to the rest of ${job} in ${slot.area}, held by ${d}${n}.`;
    case 1:
      return `Destination & job grouping: ${slot.area} is already held by ${d}${job && jobPlaced ? `; no free slot next to the rest of ${job}` : ''}${n}.`;
    case 2:
      return `Destination & job grouping: ${firstOwn ? `no area held by ${d} had a slot that fits` : `no area held by ${d} yet`}, so it takes ${slot.area}, which no destination held. ${slot.area} is now held by ${d}${n}.`;
    default:
      return `Destination & job grouping: shared area. No ${d} or unclaimed area had a slot that fits, so it shares ${slot.area} with ${andList(g.others)}${n}.`;
  }
}

// ---------- Plan generation ----------

// Restricted cargo first (few options), then lots grouped by destination (biggest destination
// first) and, within a destination, by export job so a job's lots are placed one after another
// and can sit together; lots with no export job after the jobs; lots with no destination last.
// Largest first within a group. Deterministic: same input → same plan.
function placementOrder(profiles) {
  const total = (key) => {
    const m = {};
    for (const p of profiles) if (p[key]) m[p[key]] = (m[p[key]] ?? 0) + p.cbm;
    return m;
  };
  const destTotal = total('destination');
  const jobTotal = total('exportJob');
  return [...profiles].sort(
    (a, b) =>
      (a.kind === 'general') - (b.kind === 'general') ||
      !a.destination - !b.destination ||
      (destTotal[b.destination] ?? 0) - (destTotal[a.destination] ?? 0) ||
      String(a.destination).localeCompare(String(b.destination)) ||
      !a.exportJob - !b.exportJob ||
      (jobTotal[b.exportJob] ?? 0) - (jobTotal[a.exportJob] ?? 0) ||
      String(a.exportJob).localeCompare(String(b.exportJob)) ||
      b.cbm - a.cbm ||
      idCompare(a.id, b.id)
  );
}

function unallocatedReason(profile, inZone, taken) {
  const zonesTxt = orList(profile.zones);
  const open = inZone.filter((s) => !taken[s.id] && (s.status === 'free' || s.status === 'partial'));
  const largest = open.reduce((m, s) => Math.max(m, s.availableCbm), 0);
  const parts = [`No ${zonesTxt} slot with ≥ ${profile.cbm} CBM available`];
  if (open.length) parts[0] += ` (largest available: ${largest} CBM)`;
  else parts[0] += ' (none free)';

  // Did a step-2 correction cost us a slot that the system reading would have allowed?
  const lost = inZone.filter(
    (s) =>
      s.corrected &&
      s.system.availableCbm >= profile.cbm &&
      s.system.status !== 'occupied' &&
      !slotEligibility(profile, s, undefined).ok
  );
  if (lost.length) {
    parts.push(
      `${lost.map((s) => s.id).join(', ')} would have fit per the system reading but ${lost.length > 1 ? 'were' : 'was'} corrected to ${lost[0].status} in the space check`
    );
  }
  const clash = inZone.filter((s) => !taken[s.id] && slotEligibility(profile, s, undefined).rule === 'mix');
  if (clash.length) {
    parts.push(
      profile.destination
        ? `${clash.map((s) => s.id).join(', ')} ${clash.length > 1 ? 'have' : 'has'} room but ${clash.length > 1 ? 'hold' : 'holds'} another destination's cargo (different destinations never share a slot)`
        : `${clash.map((s) => s.id).join(', ')} ${clash.length > 1 ? 'are' : 'is'} partly filled, and cargo with no final destination never shares a slot`
    );
  }
  return parts.join('. ') + '.';
}

// lots: from buildLots(); slots: effective slots (after step-2 corrections). Returns:
//   { assignments: [{ lotId, slotId, zone, cbm, availableCbm, status:'proposed', shared, reason }],
//     unallocated: [{ lotId, reason }] }
// reason = { short, text, trace[4] }
//
// Live use (Sprint 7): called for one container's lots against the live slots, where cargo placed
// earlier today already holds its area. `priorJobSlots` ({ exportJob: [slot] }) gives the slots
// of export-job lots placed earlier, so a job's lots group across containers that unstuff at
// different times.
export function generatePlan(lots, slots, { priorJobSlots = {} } = {}) {
  const profiles = lots.map(lotProfile);
  const profileById = Object.fromEntries(profiles.map((p) => [p.id, p]));
  const holders = areaHolders(slots);
  const taken = {};
  const slotOfLot = {};
  const assignments = [];
  const unallocated = [];
  const slotById = Object.fromEntries(slots.map((s) => [s.id, s]));

  for (const p of placementOrder(profiles)) {
    const inZone = slots.filter((s) => p.zones.includes(s.zone));
    const suitable = inZone.filter((s) => slotEligibility(p, s, taken[s.id]).ok);

    if (!suitable.length) {
      unallocated.push({ lotId: p.id, reason: unallocatedReason(p, inZone, taken) });
      continue;
    }

    // Rule 3: keep only the best-ranked slots for destination & job grouping.
    const jobSlots = p.exportJob
      ? (priorJobSlots[p.exportJob] ?? []).concat(
          Object.entries(slotOfLot).filter(([lid]) => profileById[lid].exportJob === p.exportJob).map(([, sid]) => slotById[sid])
        )
      : [];
    const tierOf = (s) => groupingTier(p, s, holders, jobSlots).tier;
    let pool = suitable;
    let bestTier = null;
    if (p.destination) {
      bestTier = Math.min(...suitable.map(tierOf));
      pool = suitable.filter((s) => tierOf(s) === bestTier);
      // First lot of an export job with more lots to come: prefer a slot with room next to it.
      const matesToCome = profiles.some((q) => q.id !== p.id && q.exportJob && q.exportJob === p.exportJob && !slotOfLot[q.id]);
      if (matesToCome && !jobSlots.length) {
        const withRoom = pool.filter((s) => suitable.some((n) => adjacent(n, s)));
        if (withRoom.length) pool = withRoom;
      }
    }

    // Rule 4 (placeholder): closest fit, then lowest id.
    const ranked = [...pool].sort(
      (a, b) => a.availableCbm - p.cbm - (b.availableCbm - p.cbm) || idCompare(a.id, b.id)
    );
    const slot = ranked[0];
    const g = { ...groupingTier(p, slot, holders, jobSlots), jobSlots };
    const spare = r1(slot.availableCbm - p.cbm);
    const m = suitable.length;
    const zonesTxt = orList(p.zones);
    const restricted = p.kind !== 'general';
    const fitTxt = `${p.cbm} of ${slot.availableCbm} CBM available`;
    const anyOwnArea = Object.values(holders).some((set) => set.has(p.destination));
    const groupTxt = groupingText(p, slot, g, { poolSize: pool.length, firstOwn: anyOwnArea });
    const narrowed = pool.length < m;

    let short;
    let text;
    if (g.tier === 3) {
      short = 'Shared area';
      text = `Shared area: no ${p.destination} or unclaimed area had a slot that fits, so it shares ${slot.area} with ${andList(g.others)}. Fits slot: ${fitTxt}`;
    } else if (restricted) {
      short = 'Zone rule';
      text = `Zone eligibility: ${p.label} cargo → ${zonesTxt}. Fits slot: ${fitTxt}${g.tier != null ? `. ${slot.area} ${g.tier === 2 ? 'now' : 'already'} held by ${p.destination}` : ''}`;
    } else if (m === 1) {
      short = 'Fits slot';
      text = `Fits slot: the only suitable ${zonesTxt} slot, ${fitTxt}`;
    } else if (g.tier === null) {
      short = 'Tie-breaker';
      text = `No final destination, so placed by cargo type only. Tie-breaker (placeholder): closest fit of ${m} suitable slots, ${fitTxt}`;
    } else if (narrowed) {
      short = g.tier === 0 ? 'Job group' : 'Destination';
      text =
        g.tier === 0
          ? `Destination & job grouping: next to the rest of ${p.exportJob} in ${slot.area}, held by ${p.destination}. Fits slot: ${fitTxt}`
          : g.tier === 1
            ? `Destination & job grouping: ${slot.area} is held by ${p.destination}. Fits slot: ${fitTxt}`
            : `Destination & job grouping: ${slot.area} was unclaimed and is now held by ${p.destination}. Fits slot: ${fitTxt}`;
    } else {
      short = 'Tie-breaker';
      text = `Tie-breaker (placeholder): closest fit of ${m} suitable slots, ${fitTxt}`;
    }

    // One plain line for the clerk's "Why this slot" (Sprint 7).
    const fitsTxt = `Fits: ${p.cbm} of ${slot.availableCbm} CBM.`;
    const why =
      g.tier === 3
        ? `Shared area: no ${p.destination} or unclaimed area had room, so it shares ${slot.area} with ${andList(g.others)}. ${fitsTxt}`
        : g.tier === 0
          ? `Next to the rest of ${p.exportJob} in ${slot.area}. ${fitsTxt}`
          : restricted
            ? `${p.label[0].toUpperCase()}${p.label.slice(1)} cargo goes to ${zonesTxt}${g.tier != null ? `; ${slot.area} is ${g.tier === 2 ? 'now ' : ''}held by ${p.destination}` : ''}. ${fitsTxt}`
            : g.tier === 1
              ? `${slot.area} is held by ${p.destination}. ${fitsTxt}`
              : g.tier === 2
                ? `${anyOwnArea ? `No area held by ${p.destination} had room` : `No area is held by ${p.destination} yet`}, so it takes ${slot.area}, which no destination held. ${fitsTxt}`
                : `No final destination, so placed by cargo type only (closest fit). ${fitsTxt}`;

    const trace = [
      `Zone eligibility: ${p.label} cargo → ${zonesTxt} (${inZone.length} slots).`,
      `Lot fits slot: ${m} of ${inZone.length} slots have ≥ ${p.cbm} CBM available and no other destination's cargo.`,
      groupTxt,
      pool.length > 1
        ? `Tie-breaker (${TIEBREAKER_NOTE}): closest fit of ${pool.length} → ${slot.id}, ${spare} CBM spare.`
        : `Tie-breaker (${TIEBREAKER_NOTE}): not needed, only one slot left.`,
    ];

    taken[slot.id] = p.id;
    slotOfLot[p.id] = slot.id;
    if (p.destination) (holders[slot.area] ??= new Set()).add(p.destination);
    assignments.push({
      lotId: p.id,
      slotId: slot.id,
      zone: slot.zone,
      cbm: p.cbm,
      availableCbm: slot.availableCbm,
      status: 'proposed',
      shared: g.tier === 3,
      reason: { short, text, trace, why },
    });
  }

  return { assignments, unallocated };
}

// ---------- Placements chosen by a person (manual reassign, AI suggestions, overwrite) ----------

// Same shape as an engine reason, so the UI shows it the same way. The slot was already checked
// with slotEligibility(); rule 3 is reported (not enforced) and the tie-breaker is skipped because
// a person made the choice.
// `by`: { short, text, tieText? } describes who chose it, e.g. { short: 'Manual', text: 'Manually reassigned by reviewer' }.
// `g`: planGrouping(plan, profileById)(profile, slot) for the chosen slot.
export function chosenSlotReason(profile, slot, by, previousSlotId, g) {
  const trace = [
    `Zone eligibility: ${profile.label} cargo → ${orList(profile.zones)}; ${slot.zone} is allowed.`,
    `Lot fits slot: ${profile.cbm} of ${slot.availableCbm} CBM available, no other destination's cargo.`,
    g ? groupingText(profile, slot, g) : 'Destination & job grouping: not checked.',
    by.tieText ?? `Tie-breaker: not applied. The slot was chosen by the reviewer.`,
  ];
  if (previousSlotId) trace.push(`Previously proposed: ${previousSlotId}.`);
  return { short: by.short, text: by.text, trace };
}

// Warnings (not blocks) for a person's choice of slot under rule 3.
export function groupingWarnings(profile, slot, g) {
  const w = [];
  if (g.tier === 3) w.push(`${slot.area} is held by ${andList(g.others)}: ${profile.destination} cargo would share the area.`);
  if (profile.exportJob && g.jobSlots?.length && !g.nextToJob) {
    w.push(`Not next to the rest of ${profile.exportJob} (${g.jobSlots.map((s) => s.id).join(', ')}): the job would be split.`);
  }
  return w;
}
