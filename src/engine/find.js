// Find cargo (Sprint 12, brief v11): what is in each slot, and search by export booking or export
// job number. Contents = cargo already in the warehouse (src/data/existing.js) plus every lot
// placed today (from the live slot state). A job can sit in several slots.
import { EXISTING_CARGO } from '../data/existing.js';

export const MIN_QUERY = 4;

// { slotId: [{ booking, job, pod, qty, pkg, cbm, at? }] }
export function slotContents(liveSlots, lotById) {
  const out = {};
  for (const [slotId, rows] of Object.entries(EXISTING_CARGO)) out[slotId] = rows.map((r) => ({ ...r }));
  for (const s of liveSlots) {
    for (const p of s.placed ?? []) {
      for (const bk of lotById[p.lotId]?.bookings ?? []) {
        (out[s.id] ??= []).push({
          booking: bk.exportBooking,
          job: bk.exportJob,
          pod: bk.destination,
          qty: bk.qty,
          pkg: bk.pkg,
          cbm: bk.cbm,
          at: p.at,
        });
      }
    }
  }
  return out;
}

const norm = (q) => q.toUpperCase().replace(/\s+/g, '');
const bySlotId = (a, b) => a.localeCompare(b);

// Matches for a query (any part of a booking or job number, from MIN_QUERY characters):
//   { kind: 'job' | 'booking', id, job?, slots: [slotId], bookings: [booking] }
// Jobs first, then bookings; at most `limit`.
export function findCargo(query, contents, limit = 8) {
  const q = norm(query ?? '');
  if (q.length < MIN_QUERY) return [];
  const jobs = {};
  const bookings = [];
  for (const slotId of Object.keys(contents).sort(bySlotId)) {
    for (const r of contents[slotId]) {
      if (r.job && r.job.includes(q)) {
        const j = (jobs[r.job] ??= { kind: 'job', id: r.job, slots: [], bookings: [] });
        if (!j.slots.includes(slotId)) j.slots.push(slotId);
        if (r.booking) j.bookings.push(r.booking);
      }
      if (r.booking && r.booking.includes(q)) {
        bookings.push({ kind: 'booking', id: r.booking, job: r.job, slots: [slotId], bookings: [r.booking] });
      }
    }
  }
  return [...Object.values(jobs), ...bookings].slice(0, limit);
}

// "ECS010260800046 · 5 bookings in 3 slots: CB3-01, 2TR1-02, LL-1-01"
export function describeMatch(m) {
  if (m.kind === 'booking') return `${m.id} · in ${m.slots[0]}`;
  const n = m.bookings.length;
  return `${m.id} · ${n} ${n === 1 ? 'booking' : 'bookings'} in ${m.slots.length} ${m.slots.length === 1 ? 'slot' : 'slots'}: ${m.slots.join(', ')}`;
}
