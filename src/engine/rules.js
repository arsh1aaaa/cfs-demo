// Allocation rules engine. Pure functions, no React.
//
// The three ordered rules (brief §3, §5):
//   1. Zone eligibility    long-length → LL; over-height / odd-size → ODD; local import → LC;
//                          everything else → CB or 2TR. STAGE, KIOSK, HRS and the office are not
//                          slots at all, so they can never be targets.
//   2. Container fits slot one container per slot; the slot must be free or partly available with
//                          enough CBM left; import and export cargo never share a slot.
//   3. Tie-breaker         PLACEHOLDER ("to be defined with users"): closest fit (least spare CBM),
//                          then lowest slot id.
//
// Every reason string shown in the UI is produced here, from the rule that actually decided.
import { containerTotals } from '../data/derive.js';

const r1 = (n) => Math.round(n * 10) / 10;
const GENERAL_ZONES = ['CB', '2TR'];
const orList = (zones) => zones.join(' or ');
const idCompare = (a, b) => a.localeCompare(b, undefined, { numeric: true });

export const TIEBREAKER_NOTE = 'Placeholder, to be defined with users';

// ---------- Rule 1: zone eligibility ----------

// A container with mixed cargo follows its most restrictive booking:
// long-length > odd-size > local import > general.
export function containerProfile(container) {
  const t = containerTotals(container);
  let kind = 'general';
  let label = 'general';
  let zones = GENERAL_ZONES;
  if (t.isLongLength) { kind = 'long-length'; label = 'long-length'; zones = ['LL']; }
  else if (t.isOddSize) { kind = 'odd-size'; label = 'over-height / odd-size'; zones = ['ODD']; }
  else if (t.isLocalImport) { kind = 'local-import'; label = 'local import'; zones = ['LC']; }
  return {
    id: container.id,
    direction: container.direction,
    isLCL: container.isLCL,
    bookingCount: container.bookings.length,
    cbm: t.cbm,
    hasUnconfirmedMapping: t.hasUnconfirmedMapping,
    kind,
    label,
    zones,
  };
}

// ---------- Rule 2: does the container fit this slot? ----------

// `takenBy` = id of another planned container already holding the slot (or undefined).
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
  if (slot.status === 'partial' && slot.existingDirection && slot.existingDirection !== profile.direction) {
    return {
      ok: false,
      rule: 'mix',
      why: `Holds ${slot.existingDirection} cargo: import and export never share a slot`,
    };
  }
  return { ok: true };
}

// Slots this container could take right now. `taken` maps slotId → containerId.
export function eligibleSlotsFor(profile, slots, taken = {}) {
  return slots.filter((s) => slotEligibility(profile, s, taken[s.id]).ok);
}

// Slots this container could be moved to without displacing anyone. When there are none, the
// reviewer may put it on "Hold: no space".
export function freeSlotsFor(profile, plan) {
  const taken = Object.fromEntries(
    plan.assignments.filter((a) => a.containerId !== profile.id).map((a) => [a.slotId, a.containerId])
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

// ---------- Rule 3 + plan generation ----------

// Restricted cargo is placed first (it has few options), then general cargo largest-first so big
// containers get first pick of the big slots. Deterministic: same input → same plan.
function placementOrder(profiles) {
  return [...profiles].sort(
    (a, b) =>
      (a.kind === 'general') - (b.kind === 'general') || b.cbm - a.cbm || idCompare(a.id, b.id)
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
  const clash = inZone.filter(
    (s) => slotEligibility(profile, s, undefined).rule === 'mix'
  );
  if (clash.length) {
    parts.push(
      `${clash.map((s) => s.id).join(', ')} ${clash.length > 1 ? 'have' : 'has'} room but holds ${clash[0].existingDirection} cargo (import and export never share a slot)`
    );
  }
  return parts.join('. ') + '.';
}

// slots: effective slots (after step-2 corrections). Returns:
//   { assignments: [{ containerId, slotId, zone, cbm, availableCbm, status:'proposed', reason }],
//     unallocated: [{ containerId, reason }] }
// reason = { short, text, trace[3] }
export function generatePlan(containers, slots) {
  const profiles = containers.map(containerProfile);
  const taken = {};
  const assignments = [];
  const unallocated = [];

  for (const p of placementOrder(profiles)) {
    const inZone = slots.filter((s) => p.zones.includes(s.zone));
    const suitable = inZone.filter((s) => slotEligibility(p, s, taken[s.id]).ok);

    if (!suitable.length) {
      unallocated.push({ containerId: p.id, reason: unallocatedReason(p, inZone, taken) });
      continue;
    }

    // Rule 3 (placeholder): closest fit, then lowest id.
    const ranked = [...suitable].sort(
      (a, b) => a.availableCbm - p.cbm - (b.availableCbm - p.cbm) || idCompare(a.id, b.id)
    );
    const slot = ranked[0];
    const spare = r1(slot.availableCbm - p.cbm);
    const m = suitable.length;
    const zonesTxt = orList(p.zones);
    const restricted = p.kind !== 'general';
    const fitTxt = `${p.cbm} of ${slot.availableCbm} CBM available`;

    let short;
    let text;
    if (restricted) {
      short = 'Zone rule';
      text = `Zone eligibility: ${p.label} cargo → ${zonesTxt}. Fits slot: ${fitTxt}${m > 1 ? `; tie-breaker (placeholder): closest fit of ${m}` : ''}`;
    } else if (m === 1) {
      short = 'Fits slot';
      text = `Fits slot: the only suitable ${zonesTxt} slot, ${fitTxt}`;
    } else {
      short = 'Tie-breaker';
      text = `Tie-breaker (placeholder): closest fit of ${m} suitable slots, ${fitTxt}`;
    }

    const trace = [
      `Zone eligibility: ${p.label} cargo → ${zonesTxt} (${inZone.length} slots).`,
      `Container fits slot: ${m} of ${inZone.length} slots have ≥ ${p.cbm} CBM available with no import/export clash.`,
      m > 1
        ? `Tie-breaker (${TIEBREAKER_NOTE}): closest fit → ${slot.id}, ${spare} CBM spare.`
        : `Tie-breaker (${TIEBREAKER_NOTE}): not needed, only one suitable slot.`,
    ];

    taken[slot.id] = p.id;
    assignments.push({
      containerId: p.id,
      slotId: slot.id,
      zone: slot.zone,
      cbm: p.cbm,
      availableCbm: slot.availableCbm,
      status: 'proposed',
      reason: { short, text, trace },
    });
  }

  return { assignments, unallocated };
}

// ---------- Placements chosen by a person (manual reassign now, AI suggestions later) ----------

// Same shape as an engine reason, so the UI shows it the same way. The slot was already checked
// with slotEligibility(); the tie-breaker is skipped because a person made the choice.
// `by`: { short, text, tieText? } describes who chose it, e.g. { short: 'Manual', text: 'Manually reassigned by reviewer' }.
export function chosenSlotReason(profile, slot, by, previousSlotId) {
  const trace = [
    `Zone eligibility: ${profile.label} cargo → ${orList(profile.zones)}; ${slot.zone} is allowed.`,
    `Container fits slot: ${profile.cbm} of ${slot.availableCbm} CBM available, no import/export clash.`,
    by.tieText ?? `Tie-breaker: not applied. The slot was chosen by the reviewer.`,
  ];
  if (previousSlotId) trace.push(`Previously proposed: ${previousSlotId}.`);
  return { short: by.short, text: by.text, trace };
}
