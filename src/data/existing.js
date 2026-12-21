// Cargo already in the warehouse from earlier days (Sprint 12, brief v11): dummy contents so that
// "find cargo" and the slot contents view work before anything is placed today. Illustrative only.
//
// Each row is one export booking: booking (cFMS format G + SIN + POD code + YYMM + sequence),
// job (export job, ECS format; null = not opened), pod, qty, pkg, cbm.
// The slot's POD must match `existingDestination` in src/data/layout.js.
//
// Includes the cFMS sample job ECS010260800046 (POD Kobe, JPUKB): 5 bookings in 3 slots, one of
// them the sample booking GSINUKB260900552.
// Occupied slots not listed here have no contents record ("Contents not in the prototype data"):
// giving them a POD would change which areas each POD holds, and so today's recommendations.

const row = (booking, job, pod, qty, pkg, cbm) => ({ booking, job, pod, qty, pkg, cbm });

export const EXISTING_CARGO = {
  // Sample job ECS010260800046 (JPUKB), 5 bookings in 3 slots.
  'CB3-01': [
    row('GSINUKB260900548', 'ECS010260800046', 'JPUKB', 36, 'CARTONS', 6.2),
    row('GSINUKB260900552', 'ECS010260800046', 'JPUKB', 18, 'CARTONS', 1.7),
  ],
  '2TR1-02': [
    row('GSINUKB260900557', 'ECS010260800046', 'JPUKB', 12, 'PALLETS', 14.4),
    row('GSINUKB260900561', 'ECS010260800046', 'JPUKB', 40, 'CARTONS', 5.5),
  ],
  'LL-1-01': [row('GSINUKB260900566', 'ECS010260800046', 'JPUKB', 6, 'BUNDLES', 18.0)],

  // Slots that already recorded a POD.
  'CB1-02': [
    row('GSINCLI261100412', 'ECS010261100031', 'VNCLI', 80, 'CARTONS', 12.6),
    row('GSINCLI261100415', 'ECS010261100031', 'VNCLI', 45, 'CARTONS', 9.8),
  ],
  'CB1-04': [row('GSINCLI261100433', null, 'VNCLI', 20, 'CARTONS', 6.0)],
  'CB2-01': [
    row('GSINJKT261100388', 'ECS010261100027', 'IDJKT', 14, 'PALLETS', 16.2),
    row('GSINJKT261100391', 'ECS010261100027', 'IDJKT', 60, 'CARTONS', 8.4),
  ],
  '2TR2-05': [row('GSINJKT261100395', 'ECS010261100027', 'IDJKT', 30, 'CARTONS', 12.0)],
  '2TR3-01': [
    row('GSINPKG261100350', 'ECS010261100019', 'MYPKG', 22, 'CRATES', 15.5),
    row('GSINPKG261100354', 'ECS010261100019', 'MYPKG', 50, 'CARTONS', 7.2),
  ],
};
