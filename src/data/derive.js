// Derived views over the raw data. Everything shown on the Home screen is computed here,
// so editing the data files changes what the UI shows.
import { ZONE_TYPES } from './layout.js';

const round1 = (n) => Math.round(n * 10) / 10;
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

// ---------- Shipments ----------

// Final destination 'Singapore' = local cargo (goes to LC, never has an export job). Any other
// destination = transshipment cargo; if it has no export job, the job hasn't been opened yet.
export const LOCAL_DESTINATION = 'SGSIN'; // POD code for Singapore
export const isLocal = (destination) => destination === LOCAL_DESTINATION;

// Booking-level cargo kind, for step 1 and the panels.
export function cargoKind(bk) {
  if (!bk.destination) return 'no-destination';
  if (isLocal(bk.destination)) return 'local';
  return bk.exportJob ? 'transshipment-job' : 'transshipment-no-job';
}

export function containerTotals(container) {
  const cbm = round1(container.bookings.reduce((s, bk) => s + bk.cbm, 0));
  return {
    cbm,
    isLongLength: container.bookings.some((bk) => bk.isLongLength),
    isOddSize: container.bookings.some((bk) => bk.isOddSize),
    isLocal: container.bookings.some((bk) => isLocal(bk.destination)),
    missingDestination: container.bookings.some((bk) => !bk.destination),
  };
}

// ---------- Cargo lots (the unit the plan allocates) ----------
//
// A lot = the bookings of one incoming container that share a final destination and export job.
// Most containers are one lot; a container with cargo for two destinations becomes two lots,
// each with its own slot. Lot ids are stable: the container id, plus -A, -B … when it splits.
export function buildLots(containers) {
  const lots = [];
  for (const c of containers) {
    const groups = [];
    for (const bk of c.bookings) {
      const key = `${bk.destination ?? ''}|${bk.exportJob ?? ''}`;
      let g = groups.find((x) => x.key === key);
      if (!g) groups.push((g = { key, destination: bk.destination, exportJob: bk.exportJob, bookings: [] }));
      g.bookings.push(bk);
    }
    groups.forEach((g, i) => {
      lots.push({
        id: groups.length > 1 ? `${c.id}-${String.fromCharCode(65 + i)}` : c.id,
        containerId: c.id,
        direction: c.direction,
        isLCL: c.isLCL,
        destination: g.destination ?? null,
        exportJob: g.exportJob ?? null,
        splitFrom: groups.length > 1 ? groups.length : 0,
        bookings: g.bookings,
      });
    });
  }
  return lots;
}

// How a lot is named. A location is labelled by export job and destination; the incoming
// container is only ever secondary ("Unstuffed from …").
export function lotLabel(lot) {
  if (!lot.destination) return 'POD not set';
  if (isLocal(lot.destination)) return `${lot.destination} · local cargo`;
  const bkg = lot.bookings?.[0]?.exportBooking;
  return bkg ? `${bkg} · ${lot.destination}` : `${lot.destination} · no booking`;
}

// Two short lines for a map slot. Sprint 16: booking number replaces export job.
export function lotTags(lot) {
  if (!lot.destination) return ['POD', 'not set'];
  if (isLocal(lot.destination)) return [lot.destination, 'Local cargo'];
  const bkg = lot.bookings?.[0]?.exportBooking;
  return bkg ? [bkg, lot.destination] : [lot.destination, 'No booking'];
}

// In sentences: the label, plus the incoming container so two lots with the same label
// (e.g. one export job unstuffed from two containers) can be told apart.
export function lotName(lot) {
  return `${lotLabel(lot)} (from ${lot.containerId})`;
}

export function shipmentSummary(containers) {
  const bookings = containers.flatMap((c) => c.bookings);
  const lots = buildLots(containers);
  const destinations = [...new Set(bookings.map((bk) => bk.destination).filter(Boolean))];
  return {
    bookingCount: bookings.length,
    containerCount: containers.length,
    lotCount: lots.length,
    lclCount: containers.filter((c) => c.isLCL).length,
    destinations,
    exportJobs: [...new Set(bookings.map((bk) => bk.exportJob).filter(Boolean))],
    jobNotOpenedCount: bookings.filter((bk) => cargoKind(bk) === 'transshipment-no-job').length,
    localCount: bookings.filter((bk) => cargoKind(bk) === 'local').length,
    longLengthCount: bookings.filter((bk) => bk.isLongLength).length,
    oddSizeCount: bookings.filter((bk) => bk.isOddSize).length,
    noDestinationCount: bookings.filter((bk) => !bk.destination).length,
    totalCbm: round1(bookings.reduce((s, bk) => s + bk.cbm, 0)),
  };
}

export function summarySentence(s) {
  const flags = [];
  flags.push(`${plural(s.exportJobs.length, 'export job')} opened`);
  if (s.longLengthCount) flags.push(`${s.longLengthCount} long-length`);
  if (s.oddSizeCount) flags.push(`${s.oddSizeCount} odd-size`);
  if (s.noDestinationCount) flags.push(`${plural(s.noDestinationCount, 'booking')} with no final destination`);
  const head = `${plural(s.bookingCount, 'booking')} from ${plural(s.containerCount, 'incoming container')}, for ${plural(s.destinations.length, 'destination')}`;
  return `${head}: ${flags.join(', ')}.`;
}

// Data-quality flags the user must acknowledge in step 1. Only a missing final destination is
// flagged: it is what the plan groups by. A missing export job is normal the day before.
export function dataFlags(containers) {
  return containers.flatMap((c) =>
    c.bookings
      .filter((bk) => !bk.destination)
      .map((bk) => ({
        id: `nodest-${bk.id}`,
        text: `${bk.id} (unstuffed from ${c.id}) has no final destination. It will be placed by cargo type only, outside any destination's area grouping.`,
      }))
  );
}

// ---------- Space ----------

// Correction types a user can apply in step 2.
export const CORRECTION_TYPES = {
  occupied: {
    label: 'Actually occupied',
    reasons: ['Uncleared cargo from previous day', 'Overflow from adjacent slot', 'Other'],
  },
  partial: {
    label: 'Partly available',
    reasons: ['Partly occupied by uncleared cargo', 'Pallets awaiting pickup', 'Other'],
  },
  blocked: {
    label: 'Blocked',
    reasons: ['Uncleared cargo', 'Equipment', 'Damage', 'Reserved'],
  },
  free: {
    label: 'Actually free',
    reasons: ['Cargo already collected', 'Cargo moved elsewhere', 'System record outdated', 'Other'],
  },
};

// Which corrections make sense for a slot, given what the system currently reads.
export function correctionOptionsFor(slot) {
  switch (slot.status) {
    case 'free':
      return ['occupied', 'partial', 'blocked'];
    case 'partial':
      return ['occupied', 'partial', 'blocked', 'free'];
    case 'occupied':
      return ['free', 'partial', 'blocked'];
    default:
      return [];
  }
}

// Apply the user's corrections (keyed by slot id) on top of the system reading.
// Each effective slot keeps `system` (what was read) so the UI can show "from → to".
export function effectiveSlots(slots, corrections) {
  return slots.map((s) => {
    const c = corrections[s.id];
    if (!c) return { ...s, corrected: false };
    const availableCbm =
      c.type === 'free' ? s.maxCbm : c.type === 'partial' ? c.availableCbm : 0;
    // Cargo the system already knew about stays (and keeps its destination) unless the user says
    // the slot is actually free. Cargo the user reports in a slot the system read as free is of
    // unknown destination.
    const hadCargo = s.status === 'occupied' || s.status === 'partial';
    return {
      ...s,
      status: c.type,
      availableCbm,
      existingDestination: c.type !== 'free' && hadCargo ? s.existingDestination : null,
      corrected: true,
      correction: c,
      system: { status: s.status, availableCbm: s.availableCbm },
    };
  });
}

// The live slot state (Sprint 7): the system reading, plus the clerk's corrections, plus every
// lot placed today. A placed lot uses up its CBM and holds the slot for its destination, so the
// next suggestions take it into account. A slot with less than 1 CBM left counts as occupied.
// Cargo with no final destination never shares a slot, so its slot is closed to further cargo.
//   placements: [{ lotId, slotId, at }]
// Each live slot carries `placed`: the placements in it, oldest first.
export function liveSlots(slots, corrections, placements, lotById) {
  const base = effectiveSlots(slots, corrections);
  const bySlot = {};
  for (const p of placements) (bySlot[p.slotId] ??= []).push(p);
  return base.map((s) => {
    const here = bySlot[s.id];
    if (!here) return { ...s, placed: [] };
    let available = s.availableCbm;
    let dest = s.existingDestination;
    let closed = false;
    for (const p of here) {
      const lot = lotById[p.lotId];
      available = round1(available - (p.cbm ?? containerTotals(lot).cbm));
      if (lot.destination) dest = lot.destination;
      else closed = true;
    }
    const full = closed || available < 1;
    return {
      ...s,
      status: full ? 'occupied' : 'partial',
      availableCbm: full ? 0 : available,
      existingDestination: dest,
      placed: here,
    };
  });
}

export function statusLabel(slot) {
  switch (slot.status) {
    case 'free':
      return 'Free';
    case 'partial':
      return `Partly available (${slot.availableCbm} CBM free${slot.existingDestination ? `, holds ${slot.existingDestination} cargo` : ''})`;
    case 'occupied':
      return slot.existingDestination ? `Occupied (${slot.existingDestination} cargo)` : 'Occupied';
    case 'blocked':
      return 'Blocked';
    default:
      return slot.status;
  }
}

// Occupied vs. available CBM per zone type (CB, 2TR, ODD, LL, LC).
export function occupancyByZoneType(slots) {
  const types = Object.keys(ZONE_TYPES).filter((t) => ZONE_TYPES[t].allocatable);
  return types.map((t) => {
    const zs = slots.filter((s) => s.zone === t);
    const capacity = zs.reduce((n, s) => n + s.maxCbm, 0);
    const available = round1(zs.reduce((n, s) => n + s.availableCbm, 0));
    const count = (st) => zs.filter((s) => s.status === st).length;
    return {
      type: t,
      label: ZONE_TYPES[t].label,
      slotCount: zs.length,
      free: count('free'),
      partial: count('partial'),
      occupied: count('occupied'),
      blocked: count('blocked'),
      corrected: zs.filter((s) => s.corrected).length,
      capacity,
      available,
      occupiedCbm: round1(capacity - available),
    };
  });
}
