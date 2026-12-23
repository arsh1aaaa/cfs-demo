// The day's incoming containers and their cargo items: illustrative dummy data, not real.
//
// Sprint 10 (brief v9): the flow starts from the cFMS tally screens, so each cargo item (one B/L;
// the engine calls it a booking) carries what the CFS Import Tally screen shows:
//   bl          B/L number (shown)
//   destination the POD (port of discharge) as a UN/LOCODE, e.g. 'MYPKG' (null = not set).
//               The field keeps its old name inside the engine; every screen calls it POD.
//               'SGSIN' (Singapore) means local cargo: it goes to Local Cargo (LC) and never has an
//               export job. Any other POD is transshipment cargo.
//   fdest       final destination, shown on the tally mock for information only
//   exportJob   export job number in the cFMS format (Sprint 12, brief v11): ECS010 + YY + MM +
//               5-digit sequence, e.g. ECS010261200007. Known only once an export job has been opened in cFMS and
//               linked to the import booking (null = not opened yet, or local cargo)
//   exportBooking  export booking number (Sprint 12), cFMS format G + SIN + the POD's 3-letter
//               location code + YY + MM + 5-digit sequence, e.g. GSINJKT261200101. None for local
//               (SGSIN) cargo or cargo with no POD. Shown only in search results and slot contents.
//   qty / pkg, wt (kg), cbm (M3), consignee, tally (tally status)
//   isLongLength / isOddSize  the cargo type recorded at tally (LONG LENGTH / OVERSIZED)
// The booking id (BKG-…) stays in the data but is never shown. There is no outgoing container number.
//
// The container order below is the order in the tally screen's container selector. It keeps the
// happy flow demoable end to end: DEMU1000011 (first ECS010261200007 lot) before DEMU1000027 (second).
//
// Rule cases covered:
//   DEMU1000011  LCL, cargo for two PODs, so it splits into 2 lots:
//                IDJKT on ECS010261200007, and VNCLI (export job not opened yet)
//   DEMU1000048  POD SGSIN: local cargo, so it must go to LC, no export job
//   DEMU1000027  LCL: IDJKT on ECS010261200007 (same job from a second container, so the job's lots go
//                in adjacent slots) + one item with NO POD
//   DEMU1000032  long-length, so it must go to LL. MYPKG, ECS010261200011; FDEST Kuala Lumpur (≠ POD)
//   DEMU1000084  oversized, so it must go to ODD. VNCLI, no job yet
//   DEMU1000053  24.6 CBM, barely fits a 25 CBM slot. MYPKG, ECS010261200015
//   DEMU1000069  MYPKG, no job, 23.0 CBM; takes the last free slot in 2TR3

export const POD_NAMES = {
  IDJKT: 'Jakarta',
  MYPKG: 'Port Klang',
  VNCLI: 'Ho Chi Minh (Cat Lai)',
  SGSIN: 'Singapore',
  JPUKB: 'Kobe', // only on cargo already in the warehouse (src/data/existing.js)
};

// Export booking number for one cargo item (cFMS sample: GSINUKB260900552).
const exportBookingNo = (id, pod) =>
  pod && pod !== 'SGSIN' ? `GSIN${pod.slice(2)}2612${id.replace(/\D/g, '').slice(-3).padStart(5, '0')}` : null;

const b = (id, bl, consignee, description, qty, pkg, wt, cbm, extra = {}) => withBooking({
  id,
  bl,
  consignee,
  description,
  qty,
  pkg,
  wt,
  cbm,
  tally: 'OK',
  isLongLength: false,
  isOddSize: false,
  destination: null,
  fdest: null,
  exportJob: null,
  ...extra,
});

function withBooking(bk) {
  return { ...bk, exportBooking: exportBookingNo(bk.id, bk.destination) };
}

const JKT = { destination: 'IDJKT', fdest: 'JAKARTA' };
const HCM = { destination: 'VNCLI', fdest: 'HOCHIMINH CAT LAI, VIETNAM' };
const PKG = { destination: 'MYPKG', fdest: 'PORT KLANG' };
const SIN = { destination: 'SGSIN', fdest: 'SINGAPORE' };

export const CONTAINERS = [
  {
    id: 'DEMU1000011',
    size: '40HC',
    direction: 'export',
    isLCL: true,
    bookings: [
      b('BKG-24101', 'CFSBL2412101', 'HARBOURLINE TRADING PT', 'Packaged electronics', 42, 'CARTONS', 1850.4, 8.2, { ...JKT, exportJob: 'ECS010261200007' }),
      b('BKG-24102', 'CFSBL2412102', 'LUMEN HOME GOODS PT', 'Ceramic tiles, palletised', 8, 'PALLETS', 6120.0, 9.6, { ...JKT, exportJob: 'ECS010261200007' }),
      b('BKG-24103', 'CFSBL2412103', 'NORTHBAY APPAREL CO., LTD', 'Garments in cartons', 60, 'CARTONS', 702.5, 4.6, { ...HCM }),
    ],
  },
  {
    id: 'DEMU1000048',
    size: '20GP',
    direction: 'import',
    isLCL: false,
    bookings: [
      b('BKG-24131', 'CFSBL2412131', 'GREENLEAF RETAIL PTE LTD', 'Household cleaning supplies', 120, 'CARTONS', 1410.0, 5.8, { ...SIN }),
      b('BKG-24132', 'CFSBL2412132', 'GREENLEAF RETAIL PTE LTD', 'Kitchenware', 85, 'CARTONS', 990.3, 4.9, { ...SIN }),
      b('BKG-24133', 'CFSBL2412133', 'GREENLEAF RETAIL PTE LTD', 'Bath textiles', 64, 'CARTONS', 512.8, 3.7, { ...SIN }),
    ],
  },
  {
    id: 'DEMU1000027',
    size: '40HC',
    direction: 'import',
    isLCL: true,
    bookings: [
      b('BKG-24111', 'CFSBL2412111', 'KESTREL FOODS PT', 'Canned goods', 300, 'CARTONS', 4210.0, 6.4, { ...JKT, exportJob: 'ECS010261200007' }),
      b('BKG-24112', 'CFSBL2412112', 'ARDEN STATIONERY PT', 'Paper products', 55, 'CARTONS', 1320.7, 5.1, { ...JKT, exportJob: 'ECS010261200007' }),
      b('BKG-24113', 'CFSBL2412113', 'PINECREST HARDWARE', 'Hand tools', 18, 'CRATES', 2105.0, 7.3), // no POD
    ],
  },
  {
    id: 'DEMU1000032',
    size: '40FR',
    direction: 'export',
    isLCL: false,
    bookings: [
      b('BKG-24121', 'CFSBL2412121', 'MERIDIAN ENGINEERING SDN. BHD.', 'Steel pipe, 11.8 m long-length', 24, 'BUNDLES', 9800.0, 21.5, { ...PKG, fdest: 'KUALA LUMPUR', exportJob: 'ECS010261200011', isLongLength: true }),
      b('BKG-24122', 'CFSBL2412122', 'MERIDIAN ENGINEERING SDN. BHD.', 'Pipe fittings in crates', 12, 'CRATES', 2400.0, 6.0, { ...PKG, fdest: 'KUALA LUMPUR', exportJob: 'ECS010261200011' }),
      b('BKG-24123', 'CFSBL2412123', 'MERIDIAN ENGINEERING SDN. BHD.', 'Flanges and gaskets', 6, 'CRATES', 980.0, 3.2, { ...PKG, fdest: 'KUALA LUMPUR', exportJob: 'ECS010261200011' }),
    ],
  },
  {
    id: 'DEMU1000084',
    size: '40OT',
    direction: 'import',
    isLCL: false,
    bookings: [
      b('BKG-24161', 'CFSBL2412161', 'CASTELLAN POWER JSC', 'Transformer unit, 3.1 m high', 1, 'PACKAGE', 7400.0, 12.0, { ...HCM, isOddSize: true }),
      b('BKG-24162', 'CFSBL2412162', 'CASTELLAN POWER JSC', 'Transformer spares, crated', 4, 'CRATES', 610.0, 2.1, { ...HCM }),
    ],
  },
  {
    id: 'DEMU1000053',
    size: '40HC',
    direction: 'export',
    isLCL: false,
    bookings: [
      b('BKG-24141', 'CFSBL2412141', 'SOLACE FURNITURE SDN. BHD.', 'Flat-pack furniture', 140, 'CARTONS', 3350.0, 11.2, { ...PKG, exportJob: 'ECS010261200015' }),
      b('BKG-24142', 'CFSBL2412142', 'SOLACE FURNITURE SDN. BHD.', 'Upholstered chairs', 48, 'CARTONS', 1180.0, 8.9, { ...PKG, exportJob: 'ECS010261200015' }),
      b('BKG-24143', 'CFSBL2412143', 'SOLACE FURNITURE SDN. BHD.', 'Table tops, crated', 10, 'CRATES', 905.0, 4.5, { ...PKG, exportJob: 'ECS010261200015' }),
    ],
  },
  {
    id: 'DEMU1000069',
    size: '40HC',
    direction: 'import',
    isLCL: false,
    bookings: [
      b('BKG-24151', 'CFSBL2412151', 'VANTAGE AUTO PARTS SDN. BHD.', 'Brake assemblies', 95, 'CARTONS', 3720.0, 12.4, { ...PKG }),
      b('BKG-24152', 'CFSBL2412152', 'VANTAGE AUTO PARTS SDN. BHD.', 'Tyres, stacked', 160, 'PIECES', 2560.0, 8.6, { ...PKG }),
      b('BKG-24153', 'CFSBL2412153', 'VANTAGE AUTO PARTS SDN. BHD.', 'Filters in cartons', 40, 'CARTONS', 310.0, 2.0, { ...PKG }),
    ],
  },
  {
    id: 'DEMU1000091',
    size: '40HC',
    direction: 'export',
    isLCL: false,
    bookings: [
      b('BKG-24171', 'CFSBL2412171', 'SUMMIT BUILDING MATERIALS PT', 'Cement bags, palletised', 16, 'PALLETS', 8400.0, 22.0, { ...JKT, exportJob: 'ECS010261200019' }),
      b('BKG-24172', 'CFSBL2412172', 'SUMMIT BUILDING MATERIALS PT', 'Rebar bundles', 24, 'BUNDLES', 11200.0, 18.5, { ...JKT, exportJob: 'ECS010261200019' }),
    ],
  },
];

// Cargo type as recorded at tally (cFMS labels).
export const cargoTypeLabel = (bk) => (bk.isLongLength ? 'LONG LENGTH' : bk.isOddSize ? 'OVERSIZED' : 'GENERAL');

// Sprint 10b: the extra fields the Tally – Cargo mock shows, derived so they stay consistent with
// the item. Illustrative only. The BKG number appears on this cFMS mock only; never on our screens.
const PKG_SHORT = { CARTONS: 'CTNS', PALLETS: 'PLTS', CRATES: 'CRTS', BUNDLES: 'BDLS', PIECES: 'PCS', PACKAGE: 'PKG' };
export function tallyDetail(bk) {
  const n = bk.id.replace(/\D/g, '');
  // Package breakdown as counted at tally: stacks of up to 40, filling T1, T2, …
  const breakdown = [];
  for (let left = bk.qty; left > 0 && breakdown.length < 21; left -= 40) breakdown.push(Math.min(40, left));
  const shipper = bk.consignee.split(/\s+/).slice(0, 2).join(' ');
  return {
    bkg: `IBK01026${n.padStart(7, '0')}`,
    pkgUnit: bk.pkg.replace(/S$/, '') + '(S)', // MN column, e.g. CARTON(S)
    description: `${bk.qty} ${PKG_SHORT[bk.pkg] ?? bk.pkg} = ${bk.description.toUpperCase()}\nAS PER PO# 08${n}-71\nNET WEIGHT: ${bk.wt} KGS`,
    marking: `${shipper}\n${bk.fdest ?? 'N/M'}\nC/NO. 1-${bk.qty}`,
    breakdown,
  };
}
