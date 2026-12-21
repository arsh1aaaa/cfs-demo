import { containerTimes } from '../data/events.js';
import { containerTotals } from '../data/derive.js';

// The live queue (Sprint 7): which containers need a location, which have arrived and wait,
// and what has been placed today.
export function queue(state) {
  const times = containerTimes(state.cursor);
  const placedLots = new Set(state.placements.map((p) => p.lotId));
  const needs = [];
  const arrived = [];
  const done = [];
  for (const c of state.data.containers) {
    const t = times[c.id];
    if (!t) continue;
    const lots = state.data.lots.filter((l) => l.containerId === c.id);
    const entry = {
      container: c,
      lots,
      arrivedAt: t.arrived,
      unstuffingAt: t.unstuffing,
      placed: lots.filter((l) => placedLots.has(l.id)).length,
      cbm: containerTotals(c).cbm,
    };
    if (t.unstuffing == null) arrived.push(entry);
    else if (entry.placed < lots.length) needs.push(entry);
    else done.push(entry);
  }
  needs.sort((a, b) => a.unstuffingAt - b.unstuffingAt);
  arrived.sort((a, b) => a.arrivedAt - b.arrivedAt);
  return { needs, arrived, done };
}
