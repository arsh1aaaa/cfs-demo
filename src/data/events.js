// Scripted cFMS events for one day (Sprint 7, brief v6). Illustrative, not real.
//
// There is no next-day list of containers to unstuff. A container arrives and waits; when its
// unstuffing starts, the start time is recorded in cFMS, and from then on its cargo needs a
// location. The prototype plays these events one at a time with "Next event".
//
//   time   minutes after midnight
//   type   'arrived' | 'unstuffing'
//
// The first START_CURSOR events have already happened when the demo opens, so there is one
// container to act on straight away.
//
// The order makes the happy flow work end to end:
//   - ECS010261200007 is unstuffed from DEMU1000011 first and DEMU1000027 later, so the second lot is
//     suggested next to the first and the map draws them as one job group.
//   - Every container finds a slot without any correction.

export const EVENTS = [
  { time: 7 * 60 + 20, type: 'arrived', containerId: 'DEMU1000011' },
  { time: 7 * 60 + 40, type: 'arrived', containerId: 'DEMU1000048' },
  { time: 7 * 60 + 55, type: 'unstuffing', containerId: 'DEMU1000011' },
  // ---- the demo opens here ----
  { time: 8 * 60 + 10, type: 'unstuffing', containerId: 'DEMU1000048' },
  { time: 8 * 60 + 25, type: 'arrived', containerId: 'DEMU1000027' },
  { time: 8 * 60 + 40, type: 'arrived', containerId: 'DEMU1000032' },
  { time: 8 * 60 + 55, type: 'unstuffing', containerId: 'DEMU1000027' },
  { time: 9 * 60 + 15, type: 'unstuffing', containerId: 'DEMU1000032' },
  { time: 9 * 60 + 20, type: 'arrived', containerId: 'DEMU1000084' },
  { time: 9 * 60 + 35, type: 'arrived', containerId: 'DEMU1000053' },
  { time: 9 * 60 + 50, type: 'unstuffing', containerId: 'DEMU1000084' },
  { time: 10 * 60 + 5, type: 'unstuffing', containerId: 'DEMU1000053' },
  { time: 10 * 60 + 10, type: 'arrived', containerId: 'DEMU1000069' },
  { time: 10 * 60 + 30, type: 'unstuffing', containerId: 'DEMU1000069' },
];

export const START_CURSOR = 3;
export const START_CLOCK = 8 * 60;

export const fmtTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export const eventText = (e) => `${e.containerId} ${e.type === 'arrived' ? 'arrived' : 'unstuffing started'}`;

// Arrival and unstuffing-start time of each container, from the events played so far.
export function containerTimes(cursor) {
  const t = {};
  for (const e of EVENTS.slice(0, cursor)) {
    t[e.containerId] ??= {};
    t[e.containerId][e.type] = e.time;
  }
  return t;
}
