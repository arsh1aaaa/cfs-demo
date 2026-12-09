// Derived views over the raw data. Everything shown on the Home screen is computed here,
// so editing the data files changes what the UI shows.
import { ZONE_TYPES } from './layout.js';

const round1 = (n) => Math.round(n * 10) / 10;
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

// ---------- Shipments ----------

export function containerTotals(container) {
  const cbm = round1(container.bookings.reduce((s, bk) => s + bk.cbm, 0));
  return {
    cbm,
    isLongLength: container.bookings.some((bk) => bk.isLongLength),
    isOddSize: container.bookings.some((bk) => bk.isOddSize),
    isLocalImport: container.bookings.some((bk) => bk.isLocalImport),
    hasUnconfirmedMapping: container.bookings.some((bk) => !bk.mappingConfirmed),
  };
}

export function shipmentSummary(containers) {
  const bookings = containers.flatMap((c) => c.bookings);
  return {
    bookingCount: bookings.length,
    containerCount: containers.length,
    lclCount: containers.filter((c) => c.isLCL).length,
    longLengthCount: bookings.filter((bk) => bk.isLongLength).length,
    oddSizeCount: bookings.filter((bk) => bk.isOddSize).length,
    localImportContainerCount: containers.filter((c) => c.bookings.some((bk) => bk.isLocalImport)).length,
    unconfirmedMappingCount: bookings.filter((bk) => !bk.mappingConfirmed).length,
    totalCbm: round1(bookings.reduce((s, bk) => s + bk.cbm, 0)),
  };
}

export function summarySentence(s) {
  const flags = [];
  if (s.lclCount) flags.push(`${s.lclCount} flagged LCL`);
  if (s.longLengthCount) flags.push(`${s.longLengthCount} long-length`);
  if (s.oddSizeCount) flags.push(`${s.oddSizeCount} odd-size`);
  if (s.unconfirmedMappingCount)
    flags.push(`${s.unconfirmedMappingCount} with an unconfirmed outgoing-container mapping`);
  const head = `${plural(s.bookingCount, 'booking')} across ${plural(s.containerCount, 'container')}`;
  return flags.length ? `${head} — ${flags.join(', ')}.` : `${head}.`;
}

// Data-quality flags the user must acknowledge in step 1.
export function dataFlags(containers) {
  return containers.flatMap((c) =>
    c.bookings
      .filter((bk) => !bk.mappingConfirmed)
      .map((bk) => ({
        id: `mapping-${bk.id}`,
        text: `${bk.id} (in ${c.id}) has no confirmed outgoing-container mapping.`,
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
    return {
      ...s,
      status: c.type,
      availableCbm,
      // The user doesn't tell us what direction the leftover cargo is, so only keep the
      // system's value when it was already partly occupied.
      existingDirection: c.type === 'partial' && s.status === 'partial' ? s.existingDirection : null,
      corrected: true,
      correction: c,
      system: { status: s.status, availableCbm: s.availableCbm },
    };
  });
}

export function statusLabel(slot) {
  switch (slot.status) {
    case 'free':
      return 'Free';
    case 'partial':
      return `Partly available (${slot.availableCbm} CBM free${slot.existingDirection ? `, holds ${slot.existingDirection} cargo` : ''})`;
    case 'occupied':
      return 'Occupied';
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
