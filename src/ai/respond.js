// Ask AI, part 2: turning what was understood into a response. Pure function, no React.
//
// SIMULATED: the wording is templated, not generated. The suggestions themselves are real: every
// candidate is checked with the rules engine's slotEligibility(), the same check that built the
// plan, so a suggestion can never be the wrong zone, overfill a slot, use a blocked or occupied
// slot, put two destinations' cargo in one slot, or use STAGE / KIOSK / HRS / the office (those
// aren't slots). Rule 3 (destination & job grouping) ranks the candidates: next to the rest of the
// export job, then the destination's own area, then an unclaimed area, and another destination's
// area only as a last resort. The AI only suggests FREE eligible slots: it never displaces a lot.
//
// respond() returns a response object; the UI dispatches its `reports` (step-2-style corrections)
// and shows its cards. Nothing moves until the reviewer accepts a card.
import { ZONE_TYPES } from '../data/layout.js';
import { effectiveSlots } from '../data/derive.js';
import { lotProfile, slotEligibility, distanceToDock, areaHolders, groupingTier } from '../engine/rules.js';
import { understand } from './understand.js';

const r1 = (n) => Math.round(n * 10) / 10;
const idCompare = (a, b) => a.localeCompare(b, undefined, { numeric: true });
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const list = (xs) => (xs.length <= 2 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const zoneLabel = (z) => ZONE_TYPES[z].label;

export const FIXED_PROMPTS = {
  dock: 'EJ-2412-015 needs to be closer to the dock',
  area: 'Forklift is down at 2TR3, nothing can be racked there',
  whole: 'Move all oversized cargo to zone B',
};

// The rehearsed slot prompt names 2TR3-03. If the plan has nothing there (e.g. it was corrected
// in step 2), the chip names another slot holding a planned lot so the demo prompt still has
// something to move: 2TR3 first, then any general-cargo slot.
export function promptChips(plan) {
  const held = new Set(plan.assignments.map((a) => a.slotId));
  let slot = '2TR3-03';
  if (!held.has(slot)) {
    const general = plan.assignments.filter((a) => a.zone === 'CB' || a.zone === '2TR').map((a) => a.slotId).sort(idCompare);
    slot = general.find((id) => id.startsWith('2TR3')) ?? general[0] ?? slot;
  }
  return [`${slot} is actually occupied`, FIXED_PROMPTS.dock, FIXED_PROMPTS.area, FIXED_PROMPTS.whole];
}

// How a candidate slot sits under rule 3, in words.
function groupingPhrase(profile, slot, g) {
  if (g.tier === null) return null;
  const d = profile.destination;
  switch (g.tier) {
    case 0: return `next to the rest of ${profile.exportJob} in ${slot.area}`;
    case 1: return `in ${slot.area}, which already holds ${d} cargo`;
    case 2: return `in ${slot.area}, unclaimed (${d} would hold it)`;
    default: return `shares ${slot.area} with ${list(g.others)}: no ${d} or unclaimed area has a free slot that fits`;
  }
}

// ---------- Suggesting slots for one lot ----------

function suggestFor({ profile, fromSlot, slots, holder, holders, jobSlots, mode, exclude, reserved, excludeZones, preferAreas, dock, requested }) {
  const considered = slots.length;
  const inZone = slots.filter((s) => profile.zones.includes(s.zone));
  const passed = inZone.filter((s) => s.id !== fromSlot?.id && slotEligibility(profile, s, undefined).ok);
  const free = passed.filter((s) => !holder[s.id] || holder[s.id] === profile.id);
  const afterReserve = free.filter((s) => !reserved.has(s.id));
  let pool = afterReserve.filter((s) => !exclude.has(s.id) && !excludeZones.includes(s.zone));
  const excludedCount = afterReserve.length - pool.length;

  const fromDist = fromSlot ? distanceToDock(fromSlot, dock) : null;
  const closerCount = (() => {
    if (mode !== 'dock' || !fromSlot) return null;
    pool = pool.filter((s) => distanceToDock(s, dock) < fromDist);
    return pool.length;
  })();

  const tierOf = {};
  for (const s of pool) tierOf[s.id] = groupingTier(profile, s, holders, jobSlots);
  const tier = (s) => tierOf[s.id].tier ?? 0;
  const spare = (s) => s.availableCbm - profile.cbm;
  const sameZone = (s) => (fromSlot && s.zone === fromSlot.zone ? 0 : 1);
  const preferred = (s) => (preferAreas.length && preferAreas.includes(s.area) ? 0 : 1);
  const asked = (s) => (requested && s.id === requested ? 0 : 1);
  const ranked = [...pool].sort((a, b) =>
    mode === 'dock'
      ? (tier(a) === 3) - (tier(b) === 3) || distanceToDock(a, dock) - distanceToDock(b, dock) || tier(a) - tier(b) || spare(a) - spare(b) || idCompare(a.id, b.id)
      : asked(a) - asked(b) || preferred(a) - preferred(b) || tier(a) - tier(b) || sameZone(a) - sameZone(b) || spare(a) - spare(b) || idCompare(a.id, b.id)
  );

  const options = ranked.slice(0, 3).map((s) => {
    const d = distanceToDock(s, dock);
    const fit = `${r1(spare(s))} CBM spare (${profile.cbm} of ${s.availableCbm} CBM)`;
    const grp = groupingPhrase(profile, s, tierOf[s.id]);
    const parts =
      mode === 'dock'
        ? [`${d} m from the dock${fromDist != null ? ` (now ${fromDist} m)` : ''}`, grp, fit]
        : [requested === s.id ? 'The slot you asked for' : null, grp ?? zoneLabel(s.zone), fit, `${d} m from the dock`];
    const text = parts.filter(Boolean).join(', ');
    const cap = text.charAt(0).toUpperCase() + text.slice(1);
    return { slotId: s.id, text: cap, dist: d, tier: tierOf[s.id].tier };
  });

  const checked = [
    `Considered ${considered} storage slots. Staging, kiosks, high-risk storage and the office are never targets.`,
    `${inZone.length} are in zones ${profile.label} cargo may use (${profile.zones.join(' or ')}).`,
    `${passed.length} pass the fit rule${fromSlot ? `, other than ${fromSlot.id}` : ''}: not blocked or occupied, enough CBM, no other destination's cargo in the slot.`,
    `${free.length} of those aren't holding another planned lot. I never displace one.`,
  ];
  if (free.length > afterReserve.length) {
    const n = free.length - afterReserve.length;
    checked.push(`${plural(n, 'slot')} held back for the card${n > 1 ? 's' : ''} above, so two suggestions never collide.`);
  }
  if (excludedCount) {
    const why = [exclude.size ? 'already suggested' : null, excludeZones.length ? `in ${excludeZones.join(' or ')}, which you ruled out` : null].filter(Boolean);
    checked.push(`Left out ${plural(excludedCount, 'slot')} ${why.join(' or ')}.`);
  }
  if (closerCount != null) checked.push(`${closerCount} of the rest are closer to the dock than ${fromSlot.id} (${fromDist} m).`);
  if (profile.destination && pool.length) {
    const count = (t) => pool.filter((s) => tierOf[s.id].tier === t).length;
    const bits = [
      count(0) ? `${count(0)} next to the rest of ${profile.exportJob}` : null,
      count(1) ? `${count(1)} in areas already holding ${profile.destination} cargo` : null,
      count(2) ? `${count(2)} in unclaimed areas` : null,
      count(3) ? `${count(3)} in another destination's area (last resort)` : null,
    ].filter(Boolean);
    checked.push(`Destination & job grouping for ${profile.destination}: ${list(bits)}.`);
  } else if (!profile.destination) {
    checked.push("No final destination on this lot, so destination & job grouping doesn't apply.");
  }
  checked.push(
    mode === 'dock'
      ? 'Ranked by distance to the dock (shared areas last), then destination & job grouping, then closest fit.'
      : `Ranked by ${requested ? 'the slot you asked for, then ' : ''}${preferAreas.length ? 'your preferred area, then ' : ''}destination & job grouping, then same zone, then closest fit (least spare CBM), then slot id.`
  );

  let none = null;
  if (!options.length) {
    none =
      mode === 'dock' && fromSlot && afterReserve.length
        ? `Nothing free and eligible is closer to the dock than ${fromSlot.id} (${fromDist} m). It's already as close as the rules allow.`
        : excludedCount
          ? `Nothing is left for ${profile.tag} after the slots left out above. Refine again with fewer limits, or use manual reassign.`
          : `No free eligible slot is left for ${profile.tag}, and I won't displace another lot. Put it on hold (“Hold: no space”) in the Reviewer panel, or correct the space in step 2 if a reading is wrong.`;
  }
  const noSpace = !options.length && !free.length;
  return { options, checked, none, noSpace };
}

// ---------- The response ----------

// ctx: { data: { slots, areas, lots, dock }, plan, corrections, context: { lotId, refine, exclude: [] } | null, id }
export function respond(message, ctx) {
  const { data, plan, corrections, context } = ctx;
  const u = understand(message, {
    slots: plan.slots,
    areas: data.areas,
    lots: data.lots,
    contextLotId: context?.lotId ?? null,
  });
  const id = ctx.id;
  const base = { id, intent: u.intent, reports: [], problemSlots: [], understood: [], cards: [] };

  const slotById = Object.fromEntries(plan.slots.map((s) => [s.id, s]));
  const assignmentBySlot = Object.fromEntries(plan.assignments.map((a) => [a.slotId, a]));
  const assignmentByLot = Object.fromEntries(plan.assignments.map((a) => [a.lotId, a]));
  const profileById = Object.fromEntries(data.lots.map((l) => [l.id, lotProfile(l)]));
  const nm = (lotId) => profileById[lotId].name;
  const note = `Reported during review: “${message.trim()}”`;

  // ---- Not something this flow does ----
  if (u.intent === 'whole-plan') {
    return {
      ...base,
      kind: 'declined',
      text:
        "That would mean re-planning many lots at once, which is outside what I can do here. I suggest moves for a slot, an area, an export job or a container you name, and you accept each move separately. Try naming one, for example:",
      chips: true,
    };
  }
  if (u.intent === 'unknown') {
    let text = "I couldn't tell which slot, export job or container you mean. Did you mean one of these?";
    if (u.slots.length) text = `I found ${list(u.slots)}, but not what's wrong with it. Try “${u.slots[0]} is occupied” or “${u.slots[0]} is wet”, or one of these:`;
    else if (u.areas.length) text = `I found ${list(u.areas)}, but not what's wrong there. Try “forklift is down at ${u.areas[0]}”, or one of these:`;
    else if (/\bdock\b/i.test(message)) text = 'Which cargo should be closer to the dock? Name the export job (e.g. EJ-2412-015) or the incoming container, or try one of these:';
    return { ...base, kind: 'fallback', text, chips: true };
  }

  // ---- Work out reports (corrections) and the affected lots ----
  let reports = [];
  let affected = []; // [{ lotId, fromSlotId }]
  const understood = [];
  let mode = 'same-zone';
  let why = '';
  let requested = null;
  let preferAreas = [];

  const namedTxt = u.named?.job
    ? `Export job ${u.named.job}`
    : u.named?.container
      ? `Incoming container ${u.named.container}`
      : null;
  if (namedTxt && u.intent !== 'slot-unavailable' && u.intent !== 'area-unavailable') {
    understood.push(`${namedTxt}: ${plural(u.lotIds.length, 'cargo lot')} in the plan (${list(u.lotIds.map(nm))}).`);
  }

  if (u.intent === 'slot-unavailable') {
    let slotIds = u.slots;
    if (u.viaLots || !slotIds.length) {
      const placed = u.lotIds.map((l) => assignmentByLot[l]).filter(Boolean);
      if (!placed.length) {
        return {
          ...base,
          kind: 'info',
          understood: [`${list(u.lotIds.map(nm))} ${u.lotIds.length > 1 ? "aren't" : "isn't"} placed in a slot yet, so there's no slot to report.`],
          text: 'Ask me to find a slot instead, for example “find a slot for it”, or use manual reassign.',
        };
      }
      slotIds = placed.map((a) => a.slotId);
    }
    for (const sid of slotIds) {
      const s = slotById[sid];
      const holderA = assignmentBySlot[sid];
      understood.push(`${sid} (${zoneLabel(s.zone)}) can't be used: reported ${u.problem.cause}.`);
      if (!holderA && (s.status === 'occupied' || s.status === 'blocked')) {
        understood.push(`${sid} is already recorded as ${s.status}, so there's nothing new to record.`);
        continue;
      }
      reports.push({ slotId: sid, correction: { type: u.problem.type, reason: u.problem.reason, note, source: 'review' } });
      understood.push(`Recorded in the space corrections log as ${u.problem.type} (reason “${u.problem.reason}”), the same log as step 2.`);
      if (holderA) {
        affected.push({ lotId: holderA.lotId, fromSlotId: sid });
        understood.push(`Affects ${nm(holderA.lotId)}, planned in ${sid} (${holderA.status}).`);
      } else {
        understood.push(`No lot is planned in ${sid}, so nothing needs to move.`);
      }
    }
    why = `${list(slotIds)} reported ${u.problem.cause}`;
  } else if (u.intent === 'area-unavailable') {
    const inArea = plan.slots.filter((s) => u.areas.includes(s.area));
    const zoneTypes = [...new Set(inArea.map((s) => s.zone))];
    const areaTxt = u.areas.length === 1 ? `Area ${u.areas[0]} (${zoneLabel(zoneTypes[0])})` : `Areas ${list(u.areas)}`;
    understood.push(`${areaTxt} can't take cargo: ${u.problem.cause}.`);
    const toBlock = inArea.filter((s) => s.status === 'free' || s.status === 'partial' || assignmentBySlot[s.id]);
    reports = toBlock.map((s) => ({ slotId: s.id, correction: { type: u.problem.type, reason: u.problem.reason, note, source: 'review' } }));
    if (reports.length) {
      understood.push(
        `Marked ${plural(reports.length, 'open slot')} ${u.problem.type} (reason “${u.problem.reason}”): ${list(reports.map((r) => r.slotId))}. Recorded in the space corrections log. Slots already occupied stay as they are.`
      );
    } else {
      understood.push(`Every slot there is already occupied or blocked, so there's nothing new to record.`);
    }
    affected = inArea.filter((s) => assignmentBySlot[s.id]).map((s) => ({ lotId: assignmentBySlot[s.id].lotId, fromSlotId: s.id }));
    understood.push(
      affected.length
        ? `${plural(affected.length, 'lot')} planned there: ${list(affected.map((a) => nm(a.lotId)))}. One card each; only ${affected.length > 1 ? 'these move' : 'this one moves'}, nothing else in the plan changes.`
        : 'No lot is planned there, so nothing needs to move.'
    );
    why = `${list(u.areas)}: ${u.problem.cause}`;
  } else {
    // Lot-led intents (an export job, a container, or the lot in context): closer to the dock,
    // move elsewhere, move to a named slot.
    affected = u.lotIds.map((l) => ({ lotId: l, fromSlotId: assignmentByLot[l]?.slotId ?? null }));
    const one = u.lotIds.length === 1 ? nm(u.lotIds[0]) : namedTxt ?? list(u.lotIds.map(nm));
    if (context?.refine && u.lotIds.includes(context.lotId)) understood.push(`Refining my earlier suggestion for ${nm(context.lotId)}.`);
    if (u.intent === 'closer-to-dock') {
      mode = 'dock';
      understood.push(`${one} should be closer to the dock (the levellers on the north wall).`);
      for (const af of affected) {
        understood.push(
          af.fromSlotId
            ? `${nm(af.lotId)} is planned in ${af.fromSlotId}, ${distanceToDock(slotById[af.fromSlotId], data.dock)} m from the dock.`
            : `${nm(af.lotId)} isn't placed in a slot yet.`
        );
      }
      if (u.named?.job && affected.length > 1) understood.push(`They're one export job, so I'll keep them next to each other where I can.`);
      why = 'closer to the dock';
    } else if (u.intent === 'move-to-slot') {
      requested = u.slots[0];
      understood.push(`${one} should go to ${requested}.`);
      for (const af of affected) {
        if (af.fromSlotId === requested) { understood.push(`${nm(af.lotId)} is already planned in ${requested}.`); continue; }
        const s = slotById[requested];
        const e = slotEligibility(profileById[af.lotId], s, undefined);
        const holderA = assignmentBySlot[requested];
        if (!e.ok) understood.push(`${requested} can't take ${nm(af.lotId)}: ${e.why.charAt(0).toLowerCase()}${e.why.slice(1)}. I'll suggest the best slot that can.`);
        else if (holderA) understood.push(`${requested} already holds ${nm(holderA.lotId)}, and I don't displace lots. I'll suggest the best free slot instead.`);
      }
      why = `requested ${requested}`;
    } else {
      preferAreas = u.areas;
      understood.push(`${one} should ${affected.some((a) => a.fromSlotId) ? 'move' : 'get a slot'}${preferAreas.length ? `, preferably in ${list(preferAreas)}` : ''}.`);
      why = preferAreas.length ? `moved to ${list(preferAreas)} on request` : 'moved on request';
    }
    if (u.excludeZones.length) understood.push(`Not in ${list(u.excludeZones)}.`);
  }

  // ---- Suggestions, against the space after the reports above ----
  const slotsAfter = reports.length
    ? effectiveSlots(data.slots, { ...corrections, ...Object.fromEntries(reports.map((r) => [r.slotId, r.correction])) })
    : plan.slots;
  const afterById = Object.fromEntries(slotsAfter.map((s) => [s.id, s]));
  const holder = Object.fromEntries(plan.assignments.map((a) => [a.slotId, a.lotId]));
  const reserved = new Set();
  const suggested = {}; // lotId → slotId, for lots handled earlier in this reply
  const exclude = new Set(context?.refine ? context.exclude ?? [] : []);
  const moving = new Set(affected.map((a) => a.lotId));

  const cards = affected.map((af, i) => {
    const profile = profileById[af.lotId];
    const fromSlot = af.fromSlotId ? afterById[af.fromSlotId] : null;
    // Rule 3 context: who holds each area once the moving lots leave, plus earlier suggestions
    // in this reply (so a job's lots are suggested next to each other).
    const virtual = plan.assignments
      .filter((a) => !moving.has(a.lotId))
      .concat(Object.entries(suggested).map(([lotId, slotId]) => ({ lotId, slotId })));
    const holders = areaHolders(slotsAfter, virtual, profileById, profile.id);
    const jobSlots = profile.exportJob
      ? virtual
          .filter((a) => a.lotId !== profile.id && profileById[a.lotId]?.exportJob === profile.exportJob)
          .map((a) => afterById[a.slotId])
          .filter(Boolean)
      : [];
    const s = suggestFor({
      profile,
      fromSlot,
      slots: slotsAfter,
      holder,
      holders,
      jobSlots,
      mode,
      exclude,
      reserved,
      excludeZones: u.excludeZones,
      preferAreas,
      dock: data.dock,
      requested: requested && afterById[requested] && !holder[requested] && slotEligibility(profile, afterById[requested], undefined).ok ? requested : null,
    });
    if (s.options[0]) {
      reserved.add(s.options[0].slotId);
      suggested[profile.id] = s.options[0].slotId;
    }
    if (profile.exportJob && jobSlots.length && s.options[0] && s.options[0].tier !== 0) {
      s.checked.push(`Couldn't keep it next to the rest of ${profile.exportJob} (${jobSlots.map((x) => x.id).join(', ')}): no free slot there fits.`);
    }
    return {
      id: `${id}-${i}`,
      lotId: af.lotId,
      tag: profile.tag,
      name: profile.name,
      containerId: profile.containerId,
      fromSlotId: af.fromSlotId,
      position: affected.length > 1 ? `${i + 1} of ${affected.length}` : null,
      checked: s.checked,
      options: s.options,
      none: s.none,
      noSpace: s.noSpace,
      why,
    };
  });

  return {
    ...base,
    kind: cards.length ? 'cards' : 'info',
    understood,
    reports,
    problemSlots: [...new Set([...reports.map((r) => r.slotId), ...(u.intent === 'slot-unavailable' ? u.slots : [])])],
    cards,
    text: cards.length
      ? null
      : reports.length
        ? 'Nothing to move. The correction is recorded and the plan is otherwise unchanged.'
        : 'Nothing to move, and nothing new to record.',
  };
}
