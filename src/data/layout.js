// Warehouse layout, modelled on "CFS Layout plan (002).docx". Illustrative, not survey-accurate.
//
// All coordinates are in metres. Origin = north-west corner; x runs east, y runs south.
// Building: 8 column bays (14 m + 7 × 12 m = 98 m) × 4 rows (13.6 / 15.4 / 15.4 / 16 m = 60.4 m).
// The north strip (y 0–13.6) is the truck-bay apron; the dock (levellers) is the wall at y = 13.6.
//
// This file is deliberately "table-shaped": AREAS and the generated SLOTS are flat rows of
// x / y / w / h + attributes, so the same data could sit in an Oracle table and be rendered
// as SVG by an APEX region (brief §10).

export const BUILDING = {
  width: 98,
  height: 60.4,
  colGrid: [0, 14, 26, 38, 50, 62, 74, 86, 98],
  rowGrid: [0, 13.6, 29, 44.4, 60.4],
  dockWallY: 13.6,
  centralWallX: 50,
};

// The dock: levellers along the inner wall of the truck-bay apron.
// "Closer to the dock" (Sprint 4) = distance from a slot to this line segment.
export const DOCK = { label: 'Dock (truck bays)', x1: 22, x2: 77, y: 13.6, levellers: 14 };

export const ZONE_TYPES = {
  CB: { label: 'Cargo Bay', allocatable: true },
  '2TR': { label: '2 Tier Rack', allocatable: true },
  ODD: { label: 'Odd Size', allocatable: true },
  LL: { label: 'Long Length Storage', allocatable: true },
  LC: { label: 'Local Cargo', allocatable: true },
  STAGE: { label: 'Staging Area', allocatable: false },
  KIOSK: { label: 'Kiosk', allocatable: false },
  HRS: { label: 'High Risk Storage', allocatable: false },
  OFFICE: { label: 'Office', allocatable: false },
};

// Allocatable areas carry cols × rows (how they split into slots) and a default CBM per slot.
export const AREAS = [
  // North strip
  { id: 'OFFICE', type: 'OFFICE', x: 0, y: 3.4, w: 16, h: 10.2 },
  { id: 'HRS', type: 'HRS', x: 82.7, y: 3.4, w: 15.3, h: 10.2, note: '80 m²' },
  // Open question (brief §4): LL shown in the truck-bay strip, to confirm with users.
  { id: 'LL-N1', type: 'LL', x: 21.6, y: 0.6, w: 3.3, h: 12.4, cols: 1, rows: 1, cbm: 20, openQuestion: true },
  { id: 'LL-N2', type: 'LL', x: 75.5, y: 0.6, w: 3.3, h: 12.4, cols: 1, rows: 1, cbm: 20, openQuestion: true },

  // Row 2: just inside the dock
  { id: 'STAGE-W', type: 'STAGE', x: 5.8, y: 13.6, w: 8.2, h: 15.4 },
  { id: 'ODD-W', type: 'ODD', x: 0, y: 23.6, w: 5.8, h: 5.4, cols: 1, rows: 1, cbm: 18 },
  { id: 'LL-1', type: 'LL', x: 45.4, y: 13.6, w: 4.6, h: 15.4, cols: 1, rows: 1, cbm: 35 },
  { id: 'LL-2', type: 'LL', x: 50, y: 13.6, w: 4.6, h: 15.4, cols: 1, rows: 1, cbm: 35 },
  { id: 'STAGE-E', type: 'STAGE', x: 86, y: 13.6, w: 7.6, h: 15.4 },
  { id: 'ODD-E', type: 'ODD', x: 93.6, y: 24, w: 4.4, h: 5, cols: 1, rows: 1, cbm: 14 },

  // Rows 3–4: storage
  { id: 'CB1', type: 'CB', x: 0, y: 29, w: 14, h: 14.7, cols: 2, rows: 2, cbm: 30 },
  { id: 'CB2', type: 'CB', x: 20.4, y: 29, w: 18.4, h: 14.7, cols: 3, rows: 2, cbm: 26 },
  { id: 'CB3', type: 'CB', x: 43.8, y: 29, w: 6.2, h: 14.7, cols: 1, rows: 2, cbm: 26 },
  { id: '2TR1', type: '2TR', x: 50, y: 29, w: 6.4, h: 14.7, cols: 1, rows: 2, cbm: 28 },
  { id: '2TR2', type: '2TR', x: 62.8, y: 29, w: 17.2, h: 27.8, cols: 2, rows: 4, cbm: 30 },
  { id: '2TR3', type: '2TR', x: 86, y: 29, w: 12, h: 27.8, cols: 2, rows: 4, cbm: 25 },
  { id: 'LC1', type: 'LC', x: 0, y: 43.7, w: 14, h: 12.6, cols: 2, rows: 2, cbm: 16 },
  { id: 'LC2', type: 'LC', x: 20.4, y: 43.7, w: 18.4, h: 13, cols: 3, rows: 2, cbm: 14 },
  { id: 'LC3', type: 'LC', x: 43.8, y: 43.7, w: 6.2, h: 13, cols: 1, rows: 2, cbm: 14 },
  { id: 'LC4', type: 'LC', x: 50, y: 43.7, w: 6.4, h: 13, cols: 1, rows: 2, cbm: 14 },

  // South wall
  { id: 'KIOSK-1', type: 'KIOSK', x: 0, y: 56.8, w: 6.2, h: 3.4 },
  { id: 'KIOSK-2', type: 'KIOSK', x: 32.6, y: 56.8, w: 6, h: 3.4 },
  { id: 'KIOSK-3', type: 'KIOSK', x: 44.2, y: 56.8, w: 5.8, h: 3.4 },
];

// Current warehouse state as the system reads it (before any user correction).
// Anything not listed is 'free'. 'partial' carries the CBM the system believes is still free.
// maxCbm overrides a slot's default capacity.
//
// Demo script: slots worth correcting in step 2:
//   CB1-01  system: occupied → actually free (stock collected yesterday). This frees the only slot
//           big enough for DEMU1000069, which otherwise fits nowhere.
//   CB2-02  system: free → actually blocked (uncleared cargo from 08 Dec)
//   2TR3-03 system: free → actually partly available (~10 CBM; pallets awaiting pickup)
//
// existingDestination = final destination of the cargo already in the slot (from yesterday).
// That cargo holds its area for that destination (rule 3), and a partly available slot never
// takes another destination's cargo (rule 2). Day-one holders:
//   CB1 → VNCLI, CB2 and 2TR2 → IDJKT, 2TR3 → MYPKG (POD codes).
//   Sprint 12: CB3, 2TR1 and LL-1 → JPUKB (Kobe), the cFMS sample job ECS010260800046 from earlier
//   days (contents in src/data/existing.js). None of those areas offers a slot to today's lots, so
//   today's recommendations are unchanged. Other areas are unclaimed.
const CURRENT_STATE = {
  'CB1-01': { status: 'occupied', maxCbm: 34 },
  'CB1-02': { status: 'occupied', existingDestination: 'VNCLI' },
  // Partly occupied by Ho Chi Minh cargo: 24 CBM free. Jakarta cargo that would fit by size is
  // refused here (different destinations never share a slot); Ho Chi Minh cargo may join it.
  'CB1-04': { status: 'partial', availableCbm: 24, existingDestination: 'VNCLI' },
  'CB2-01': { status: 'occupied', existingDestination: 'IDJKT' },
  'CB2-04': { status: 'occupied' },
  'CB2-06': { status: 'occupied' },
  'CB3-01': { status: 'occupied', existingDestination: 'JPUKB' },
  '2TR1-02': { status: 'occupied', existingDestination: 'JPUKB' },
  '2TR2-01': { status: 'occupied' },
  '2TR2-02': { status: 'occupied' },
  '2TR2-04': { status: 'occupied' },
  '2TR2-05': { status: 'partial', availableCbm: 14, existingDestination: 'IDJKT' },
  '2TR2-06': { status: 'occupied' },
  '2TR2-08': { status: 'occupied' },
  '2TR3-01': { status: 'occupied', existingDestination: 'MYPKG' },
  '2TR3-04': { status: 'occupied' },
  '2TR3-05': { status: 'occupied' },
  '2TR3-07': { status: 'occupied' },
  '2TR3-08': { status: 'occupied' },
  'ODD-E-01': { status: 'occupied' },
  'LL-1-01': { status: 'occupied', existingDestination: 'JPUKB' },
  'LL-N2-01': { status: 'occupied' },
  'LC1-01': { status: 'occupied' },
  'LC1-03': { status: 'occupied' },
  'LC2-01': { status: 'occupied' },
  'LC2-02': { status: 'occupied' },
  'LC2-04': { status: 'occupied' },
  'LC2-06': { status: 'occupied' },
  'LC3-01': { status: 'occupied' },
  'LC4-02': { status: 'occupied' },
};

const r1 = (n) => Math.round(n * 10) / 10;

// Split each allocatable area into slots, row-major, numbered 01, 02, …
function buildSlots() {
  const slots = [];
  for (const a of AREAS) {
    if (!a.cols) continue;
    const sw = a.w / a.cols;
    const sh = a.h / a.rows;
    let n = 1;
    for (let r = 0; r < a.rows; r++) {
      for (let c = 0; c < a.cols; c++) {
        const id = `${a.id}-${String(n++).padStart(2, '0')}`;
        const st = CURRENT_STATE[id] || { status: 'free' };
        const maxCbm = st.maxCbm ?? a.cbm;
        const availableCbm =
          st.status === 'free' ? maxCbm : st.status === 'occupied' ? 0 : st.availableCbm;
        slots.push({
          id,
          area: a.id,
          zone: a.type,
          x: r1(a.x + c * sw),
          y: r1(a.y + r * sh),
          w: r1(sw),
          h: r1(sh),
          approxM2: Math.round(sw * sh),
          maxCbm,
          status: st.status,
          availableCbm,
          // Final destination of cargo already in the slot (null = none / unknown).
          existingDestination: st.existingDestination ?? null,
        });
      }
    }
  }
  return slots;
}

export const SLOTS = buildSlots();
