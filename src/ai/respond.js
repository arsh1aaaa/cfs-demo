// Ask AI, part 2: turning what was understood into a response. Pure function, no React.
//
// SIMULATED: the wording is templated, not generated. The suggestions themselves are real: every
// candidate is checked with the rules engine's slotEligibility(), the same check that built the
// plan, so a suggestion can never be the wrong zone, overfill a slot, use a blocked or occupied
// slot, mix import with export, or use STAGE / KIOSK / HRS / the office (those aren't slots).
// The AI only suggests FREE eligible slots: it never displaces another planned container.
//
// respond() returns a response object; the UI dispatches its `reports` (step-2-style corrections)
// and shows its cards. Nothing moves until the reviewer accepts a card.
import { ZONE_TYPES } from '../data/layout.js';
import { effectiveSlots } from '../data/derive.js';
import { containerProfile, slotEligibility, distanceToDock } from '../engine/rules.js';
import { understand } from './understand.js';

const r1 = (n) => Math.round(n * 10) / 10;
const idCompare = (a, b) => a.localeCompare(b, undefined, { numeric: true });
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const list = (xs) => (xs.length <= 2 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const zoneLabel = (z) => ZONE_TYPES[z].label;

export const FIXED_PROMPTS = {
  dock: 'DEMU1000053 needs to be closer to the dock',
  area: 'Forklift is down at 2TR3, nothing can be racked there',
  whole: 'Move all oversized cargo to zone B',
};

// The rehearsed slot prompt names 2TR3-03. If the plan has nothing there (e.g. it was corrected
// in step 2), the chip names another occupied-by-plan slot so the demo prompt still has a
// container to move: 2TR3 first, then any general-cargo slot.
export function promptChips(plan) {
  const held = new Set(plan.assignments.map((a) => a.slotId));
  let slot = '2TR3-03';
  if (!held.has(slot)) {
    const general = plan.assignments.filter((a) => a.zone === 'CB' || a.zone === '2TR').map((a) => a.slotId).sort(idCompare);
    slot = general.find((id) => id.startsWith('2TR3')) ?? general[0] ?? slot;
  }
  return [`${slot} is actually occupied`, FIXED_PROMPTS.dock, FIXED_PROMPTS.area, FIXED_PROMPTS.whole];
}

// ---------- Suggesting slots for one container ----------

function suggestFor({ profile, fromSlot, slots, holder, mode, exclude, reserved, excludeZones, preferAreas, dock, requested }) {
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

  const spare = (s) => s.availableCbm - profile.cbm;
  const sameZone = (s) => (fromSlot && s.zone === fromSlot.zone ? 0 : 1);
  const preferred = (s) => (preferAreas.length && preferAreas.includes(s.area) ? 0 : 1);
  const asked = (s) => (requested && s.id === requested ? 0 : 1);
  const ranked = [...pool].sort((a, b) =>
    mode === 'dock'
      ? distanceToDock(a, dock) - distanceToDock(b, dock) || spare(a) - spare(b) || idCompare(a.id, b.id)
      : asked(a) - asked(b) || preferred(a) - preferred(b) || sameZone(a) - sameZone(b) || spare(a) - spare(b) || idCompare(a.id, b.id)
  );
  const anySameZone = fromSlot && ranked.some((s) => s.zone === fromSlot.zone);

  const options = ranked.slice(0, 3).map((s) => {
    const d = distanceToDock(s, dock);
    const fit = `${r1(spare(s))} CBM spare (${profile.cbm} of ${s.availableCbm} CBM)`;
    let text;
    if (mode === 'dock') {
      text = `${d} m from the dock${fromDist != null ? ` (now ${fromDist} m)` : ''}, ${fit}, ${zoneLabel(s.zone)}`;
    } else {
      const zoneTxt =
        fromSlot && s.zone === fromSlot.zone
          ? `Same zone (${zoneLabel(s.zone)})`
          : fromSlot && !anySameZone
            ? `${zoneLabel(s.zone)} (no free ${zoneLabel(fromSlot.zone)} slot fits)`
            : zoneLabel(s.zone);
      text = `${requested === s.id ? 'The slot you asked for. ' : ''}${zoneTxt}, ${fit}, ${d} m from the dock`;
    }
    return { slotId: s.id, text, dist: d };
  });

  const checked = [
    `Considered ${considered} storage slots. Staging, kiosks, high-risk storage and the office are never targets.`,
    `${inZone.length} are in zones ${profile.label} cargo may use (${profile.zones.join(' or ')}).`,
    `${passed.length} pass the fit and import/export rules${fromSlot ? `, other than ${fromSlot.id}` : ''}: not blocked or occupied, enough CBM, no mixing.`,
    `${free.length} of those aren't holding another planned container. I never displace one.`,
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
  checked.push(
    mode === 'dock'
      ? 'Ranked by distance to the dock, then closest fit (least spare CBM).'
      : `Ranked by ${requested ? 'the slot you asked for, then ' : ''}${preferAreas.length ? 'your preferred area, then ' : ''}same zone first, then closest fit (least spare CBM), then slot id.`
  );

  let none = null;
  if (!options.length) {
    none =
      mode === 'dock' && fromSlot && afterReserve.length
        ? `Nothing free and eligible is closer to the dock than ${fromSlot.id} (${fromDist} m). It's already as close as the rules allow.`
        : excludedCount
          ? `Nothing is left for ${profile.id} after the slots left out above. Refine again with fewer limits, or use manual reassign.`
          : `No free eligible slot is left for ${profile.id}, and I won't displace another container. Put it on hold (“Hold: no space”) in the Reviewer panel, or correct the space in step 2 if a reading is wrong.`;
  }
  const noSpace = !options.length && !free.length;
  return { options, checked, none, noSpace };
}

// ---------- The response ----------

// ctx: { data: { slots, areas, containers, dock }, plan, corrections, context: { containerId, refine, exclude: [] } | null, id }
export function respond(message, ctx) {
  const { data, plan, corrections, context } = ctx;
  const u = understand(message, {
    slots: plan.slots,
    areas: data.areas,
    containers: data.containers,
    contextContainerId: context?.containerId ?? null,
  });
  const id = ctx.id;
  const base = { id, intent: u.intent, reports: [], problemSlots: [], understood: [], cards: [] };

  const slotById = Object.fromEntries(plan.slots.map((s) => [s.id, s]));
  const assignmentBySlot = Object.fromEntries(plan.assignments.map((a) => [a.slotId, a]));
  const assignmentByContainer = Object.fromEntries(plan.assignments.map((a) => [a.containerId, a]));
  const containerById = Object.fromEntries(data.containers.map((c) => [c.id, c]));
  const note = `Reported during review: “${message.trim()}”`;

  // ---- Not something this flow does ----
  if (u.intent === 'whole-plan') {
    return {
      ...base,
      kind: 'declined',
      text:
        "That would mean re-planning many containers at once, which is outside what I can do here. I suggest moves for a slot, an area or a container you name, and you accept each move separately. Try naming one, for example:",
      chips: true,
    };
  }
  if (u.intent === 'unknown') {
    let text = "I couldn't tell which slot or container you mean. Did you mean one of these?";
    if (u.slots.length) text = `I found ${list(u.slots)}, but not what's wrong with it. Try “${u.slots[0]} is occupied” or “${u.slots[0]} is wet”, or one of these:`;
    else if (u.areas.length) text = `I found ${list(u.areas)}, but not what's wrong there. Try “forklift is down at ${u.areas[0]}”, or one of these:`;
    else if (/\bdock\b/i.test(message)) text = 'Which container should be closer to the dock? Name it (the last digits are enough), or try one of these:';
    return { ...base, kind: 'fallback', text, chips: true };
  }

  // ---- Work out reports (corrections) and the affected containers ----
  let reports = [];
  let affected = []; // [{ containerId, fromSlotId }]
  const understood = [];
  let mode = 'same-zone';
  let why = '';
  let requested = null;
  let preferAreas = [];

  if (u.intent === 'slot-unavailable') {
    let slotIds = u.slots;
    if (u.viaContainer || !slotIds.length) {
      const a = assignmentByContainer[u.containerId];
      if (!a) {
        return {
          ...base,
          kind: 'info',
          understood: [`${u.containerId} isn't placed in a slot yet, so there's no slot to report.`],
          text: 'Ask me to find it a slot instead, for example “find a slot for it”, or use manual reassign.',
        };
      }
      slotIds = [a.slotId];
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
        affected.push({ containerId: holderA.containerId, fromSlotId: sid });
        understood.push(`Affects ${holderA.containerId}, planned in ${sid} (${holderA.status}).`);
      } else {
        understood.push(`No container is planned in ${sid}, so nothing needs to move.`);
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
    affected = inArea.filter((s) => assignmentBySlot[s.id]).map((s) => ({ containerId: assignmentBySlot[s.id].containerId, fromSlotId: s.id }));
    understood.push(
      affected.length
        ? `${plural(affected.length, 'container')} planned there: ${list(affected.map((a) => a.containerId))}. One card each; only ${affected.length > 1 ? 'these move' : 'this one moves'}, nothing else in the plan changes.`
        : 'No container is planned there, so nothing needs to move.'
    );
    why = `${list(u.areas)}: ${u.problem.cause}`;
  } else {
    // Container-led intents: closer to the dock, move elsewhere, move to a named slot.
    const cid = u.containerId;
    const a = assignmentByContainer[cid];
    affected = [{ containerId: cid, fromSlotId: a?.slotId ?? null }];
    if (context?.refine && context.containerId === cid) understood.push(`Refining my earlier suggestion for ${cid}.`);
    if (u.intent === 'closer-to-dock') {
      mode = 'dock';
      understood.push(`${cid} should be closer to the dock (the levellers on the north wall).`);
      understood.push(a ? `It's planned in ${a.slotId}, ${distanceToDock(slotById[a.slotId], data.dock)} m from the dock.` : "It isn't placed in a slot yet.");
      why = 'closer to the dock';
    } else if (u.intent === 'move-to-slot') {
      requested = u.slots[0];
      understood.push(`${cid} should go to ${requested}.`);
      if (a?.slotId === requested) understood.push(`${cid} is already planned in ${requested}.`);
      else {
        const s = slotById[requested];
        const e = slotEligibility(containerProfile(containerById[cid]), s, undefined);
        const holderA = assignmentBySlot[requested];
        if (!e.ok) understood.push(`${requested} can't take it: ${e.why.charAt(0).toLowerCase()}${e.why.slice(1)}. I'll suggest the best slot that can.`);
        else if (holderA) understood.push(`${requested} already holds ${holderA.containerId}, and I don't displace containers. I'll suggest the best free slot instead.`);
      }
      why = `requested ${requested}`;
    } else {
      preferAreas = u.areas;
      understood.push(
        `${cid} should ${a ? `move out of ${a.slotId}` : 'get a slot'}${preferAreas.length ? `, preferably in ${list(preferAreas)}` : ''}.`
      );
      why = preferAreas.length ? `moved to ${list(preferAreas)} on request` : 'moved on request';
    }
    if (u.excludeZones.length) understood.push(`Not in ${list(u.excludeZones)}.`);
  }

  // ---- Suggestions, against the space after the reports above ----
  const slotsAfter = reports.length
    ? effectiveSlots(data.slots, { ...corrections, ...Object.fromEntries(reports.map((r) => [r.slotId, r.correction])) })
    : plan.slots;
  const afterById = Object.fromEntries(slotsAfter.map((s) => [s.id, s]));
  const holder = Object.fromEntries(plan.assignments.map((a) => [a.slotId, a.containerId]));
  const reserved = new Set();
  const exclude = new Set(context?.refine ? context.exclude ?? [] : []);

  const cards = affected.map((af, i) => {
    const profile = containerProfile(containerById[af.containerId]);
    const fromSlot = af.fromSlotId ? afterById[af.fromSlotId] : null;
    const s = suggestFor({
      profile,
      fromSlot,
      slots: slotsAfter,
      holder,
      mode,
      exclude,
      reserved,
      excludeZones: u.excludeZones,
      preferAreas,
      dock: data.dock,
      requested: requested && afterById[requested] && !holder[requested] && slotEligibility(profile, afterById[requested], undefined).ok ? requested : null,
    });
    if (s.options[0]) reserved.add(s.options[0].slotId);
    return {
      id: `${id}-${i}`,
      containerId: af.containerId,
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
