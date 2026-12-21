// Ask AI, part 1: understanding the reviewer's message. Pure function, no React.
//
// SIMULATED. There is no language model here: the message is matched against the slot ids,
// export job numbers, incoming container ids and area names that exist in the data, plus a few
// keyword lists. That is enough
// for the rehearsed demo prompts and for reasonable variations of them. In a real build this
// file is where a model call would turn free text into the same structured result.
//
// Result:
//   { intent, slots: [slotId], areas: [areaId], lotIds: [lotId], named: { job } | { container } | null,
//     excludeZones: [zone], problem: { type: 'occupied' | 'blocked', reason, cause } | null }
// A message names lots by export job ("EJ-2412-015", "job 015") or by the incoming container they
// are unstuffed from ("DEMU1000053", "53"); either can resolve to several lots.
//
// intent: 'slot-unavailable' | 'area-unavailable' | 'closer-to-dock' | 'move-to-slot'
//       | 'move-elsewhere' | 'whole-plan' | 'unknown'

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const UNAVAILABLE =
  /\b(occupied|full|taken|wet|flooded|flood|leak\w*|water|blocked|block|can'?t|cannot|can not|unusable|unavailable|not available|not usable|down|broken|out of (?:service|action|order)|damaged?|closed|no access|reserved|nothing can|not empty|still has)\b/i;
const OCCUPIED = /\b(occupied|full|taken|not empty|still has|still in|cargo in it|someone(?:'s)? cargo)\b/i;
const DOCK = /\bdock\b|\btruck ?bays?\b|\bleveller/i;
const WHOLE = /\b(all|everything|every|whole|entire|replan|re-plan|re-?optimi[sz]e|rearrange)\b/i;
const NEGATED_ZONE =
  /\b(?:not|no|avoid|except|never|outside(?: of)?|can'?t go|cannot go|don'?t (?:use|put it))\s+(?:in\s+|into\s+|to\s+|the\s+|zone\s+|a\s+)*(2TR|CB|LL|LC|ODD)\b/gi;

const CAUSES = [
  { re: /forklift|reach ?truck|equipment|crane|machine|racking|rack (?:is )?down/i, reason: 'Equipment', cause: 'equipment problem' },
  { re: /wet|leak|flood|water|spill|damage/i, reason: 'Damage', cause: 'damage (wet / leak)' },
  { re: /reserved/i, reason: 'Reserved', cause: 'reserved' },
];

function problemFrom(text) {
  if (OCCUPIED.test(text)) return { type: 'occupied', reason: 'Reported during review', cause: 'occupied' };
  for (const c of CAUSES) if (c.re.test(text)) return { type: 'blocked', reason: c.reason, cause: c.cause };
  return { type: 'blocked', reason: 'Reported during review', cause: "can't be used" };
}

// Replace a matched span with spaces so later matchers (areas, container digits) don't re-read it.
function blank(text, index, length) {
  return text.slice(0, index) + ' '.repeat(length) + text.slice(index + length);
}

function findSlots(text, slots) {
  const found = [];
  let rest = text;
  const sorted = [...slots].sort((a, b) => b.id.length - a.id.length);
  for (const s of sorted) {
    const cut = s.id.lastIndexOf('-');
    const areaId = s.id.slice(0, cut);
    const n = String(Number(s.id.slice(cut + 1)));
    // "2TR3-03", "2tr3-3", "2TR3 03"
    const re = new RegExp(`(^|[^A-Z0-9-])(${esc(areaId)}[-\\s]?0?${n})(?![0-9])`, 'i');
    const m = re.exec(rest);
    if (m) {
      found.push(s.id);
      rest = blank(rest, m.index + m[1].length, m[2].length);
    }
  }
  return { found, rest };
}

// Areas by id ("2TR3", "CB2", "LL-1"), then by zone type ("LL" = every LL area).
function findAreas(text, areas) {
  const found = [];
  let rest = text;
  const allocatable = areas.filter((a) => a.cols);
  for (const a of [...allocatable].sort((x, y) => y.id.length - x.id.length)) {
    const re = new RegExp(`(^|[^A-Z0-9-])(${esc(a.id)})(?![A-Z0-9])`, 'i');
    const m = re.exec(rest);
    if (m) {
      found.push(a.id);
      rest = blank(rest, m.index + m[1].length, m[2].length);
    }
  }
  for (const zone of ['2TR', 'ODD', 'CB', 'LL', 'LC']) {
    const re = new RegExp(`(^|[^A-Z0-9-])(${zone})(?![A-Z0-9])`, 'i');
    const m = re.exec(rest);
    if (m) {
      for (const a of allocatable) if (a.type === zone && !found.includes(a.id)) found.push(a.id);
      rest = blank(rest, m.index + m[1].length, m[2].length);
    }
  }
  return { found, rest };
}

// Export job: "EJ-2412-015", "ej 2412-015", or "job 015" if that picks out exactly one job.
function findJob(text, lots) {
  const jobs = [...new Set(lots.map((l) => l.exportJob).filter(Boolean))];
  for (const j of jobs) {
    const [, yymm, n] = j.match(/^EJ-(\d+)-(\d+)$/) ?? [];
    const re = new RegExp(`(^|[^A-Z0-9])((?:EJ[-\\s]?)?${yymm}[-\\s]?${n})(?![0-9])`, 'i');
    const m = re.exec(text);
    if (m) return { job: j, rest: blank(text, m.index + m[1].length, m[2].length) };
  }
  const m = /\bjob\s*#?\s*(\d{2,3})\b/i.exec(text);
  if (m) {
    const hits = jobs.filter((j) => j.endsWith(m[1].padStart(3, '0')));
    if (hits.length === 1) return { job: hits[0], rest: blank(text, m.index, m[0].length) };
  }
  return { job: null, rest: text };
}

// Incoming container id, or its last digits ("53", "1000053"), if that picks out exactly one.
function findContainer(text, lots) {
  const ids = [...new Set(lots.map((l) => l.containerId))];
  const re = /\b(?:DEMU)?(\d{2,7})\b/gi;
  let m;
  while ((m = re.exec(text))) {
    const digits = m[1];
    const hits = ids.filter((id) => id.replace(/\D/g, '').endsWith(digits));
    if (hits.length === 1) return hits[0];
  }
  return null;
}

// ctx: { slots, areas, lots, contextLotId }
export function understand(message, ctx) {
  const text = ` ${message.trim()} `;

  // Negations first ("not in CB"), so "CB" isn't read as a target area.
  const excludeZones = [];
  let rest = text.replace(NEGATED_ZONE, (_, z) => {
    excludeZones.push(z.toUpperCase());
    return ' ';
  });

  // Export job numbers first: their digits must not be read as a container.
  const jb = findJob(rest, ctx.lots);
  rest = jb.rest;
  const s = findSlots(rest, ctx.slots);
  rest = s.rest;
  const a = findAreas(rest, ctx.areas);
  rest = a.rest;
  const container = jb.job ? null : findContainer(rest, ctx.lots);
  const named = jb.job ? { job: jb.job } : container ? { container } : null;
  const lotIds = jb.job
    ? ctx.lots.filter((l) => l.exportJob === jb.job).map((l) => l.id)
    : container
      ? ctx.lots.filter((l) => l.containerId === container).map((l) => l.id)
      : ctx.contextLotId
        ? [ctx.contextLotId]
        : [];
  const has = lotIds.length > 0;

  const unavailable = UNAVAILABLE.test(rest);
  const base = { slots: s.found, areas: a.found, lotIds, named, excludeZones, problem: null };

  if (s.found.length && unavailable) return { ...base, intent: 'slot-unavailable', problem: problemFrom(text) };
  if (a.found.length && unavailable && !named) return { ...base, intent: 'area-unavailable', problem: problemFrom(text) };
  if (WHOLE.test(text) && !s.found.length && !named && !ctx.contextLotId) return { ...base, intent: 'whole-plan' };
  if (has && DOCK.test(text)) return { ...base, intent: 'closer-to-dock' };
  if (has && s.found.length) return { ...base, intent: 'move-to-slot' };
  // "DEMU1000011's slot is wet": the problem is with the slot(s) those lots are in.
  if (has && unavailable && !a.found.length) return { ...base, intent: 'slot-unavailable', problem: problemFrom(text), viaLots: true };
  if (has) return { ...base, intent: 'move-elsewhere' };
  return { ...base, intent: 'unknown' };
}
