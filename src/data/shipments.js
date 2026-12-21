// The day's incoming containers: illustrative dummy bookings, not real. When each container
// arrives and starts unstuffing is scripted in src/data/events.js (Sprint 7).
//
// Each incoming container carries a direction ('import' = unstuffing, 'export' = stuffing; used
// only for the output "surfaces on" note) and an isLCL flag. Each booking carries:
//   destination  final transshipment destination, from the import booking (null = not set).
//                'Singapore' means local cargo: it goes to Local Cargo (LC) and never has an
//                export job. Anything else is transshipment cargo.
//   exportJob    export job number, known only once an export job has been opened in cFMS and
//                linked to the import booking (null = not opened yet, or local cargo).
// There is deliberately NO outgoing container number: it is assigned on the day of packing.
//
// The plan allocates cargo LOTS: the bookings of one incoming container that share a destination
// and export job (see buildLots in src/data/derive.js).
//
// Rule cases covered (brief §4, v5):
//   DEMU1000011  LCL, cargo for two destinations, so it splits into 2 lots:
//                Jakarta on EJ-2412-007, and Ho Chi Minh (export job not opened yet)
//   DEMU1000027  LCL: Jakarta on EJ-2412-007 (the same job from a second container, so the job's
//                lots go in adjacent slots) + one booking with NO final destination (step 1 flag)
//   DEMU1000032  long-length booking, so it must go to LL. Port Klang, EJ-2412-011
//   DEMU1000084  over-height / odd-size booking, so it must go to ODD. Ho Chi Minh, no job yet
//   DEMU1000048  final destination Singapore: local cargo, so it must go to LC, no export job
//   DEMU1000053  24.6 CBM, barely fits a 25 CBM slot. Port Klang, EJ-2412-015
//   DEMU1000069  Port Klang, no job, 23.0 CBM. (Sprint 7: reduced from 31.2 so the live happy
//                flow never runs out of space; it takes the last free slot in 2TR3.)

const b = (id, shipper, description, cbm, extra = {}) => ({
  id,
  shipper,
  description,
  cbm,
  isLongLength: false,
  isOddSize: false,
  destination: null,
  exportJob: null,
  ...extra,
});

const JKT = { destination: 'Jakarta' };
const HCM = { destination: 'Ho Chi Minh' };
const PKG = { destination: 'Port Klang' };
const SIN = { destination: 'Singapore' };

export const CONTAINERS = [
  {
    id: 'DEMU1000011',
    direction: 'export',
    isLCL: true,
    bookings: [
      b('BKG-24101', 'Harbourline Trading', 'Packaged electronics', 8.2, { ...JKT, exportJob: 'EJ-2412-007' }),
      b('BKG-24102', 'Lumen Home Goods', 'Ceramic tiles, palletised', 9.6, { ...JKT, exportJob: 'EJ-2412-007' }),
      b('BKG-24103', 'Northbay Apparel', 'Garments in cartons', 4.6, { ...HCM }),
    ],
  },
  {
    id: 'DEMU1000027',
    direction: 'import',
    isLCL: true,
    bookings: [
      b('BKG-24111', 'Kestrel Foods', 'Canned goods', 6.4, { ...JKT, exportJob: 'EJ-2412-007' }),
      b('BKG-24112', 'Arden Stationery', 'Paper products', 5.1, { ...JKT, exportJob: 'EJ-2412-007' }),
      b('BKG-24113', 'Pinecrest Hardware', 'Hand tools', 7.3), // no final destination
    ],
  },
  {
    id: 'DEMU1000032',
    direction: 'export',
    isLCL: false,
    bookings: [
      b('BKG-24121', 'Meridian Engineering', 'Steel pipe, 11.8 m long-length', 21.5, { ...PKG, exportJob: 'EJ-2412-011', isLongLength: true }),
      b('BKG-24122', 'Meridian Engineering', 'Pipe fittings in crates', 6.0, { ...PKG, exportJob: 'EJ-2412-011' }),
      b('BKG-24123', 'Meridian Engineering', 'Flanges and gaskets', 3.2, { ...PKG, exportJob: 'EJ-2412-011' }),
    ],
  },
  {
    id: 'DEMU1000084',
    direction: 'import',
    isLCL: false,
    bookings: [
      b('BKG-24161', 'Castellan Power', 'Transformer unit, 3.1 m high', 12.0, { ...HCM, isOddSize: true }),
      b('BKG-24162', 'Castellan Power', 'Transformer spares, crated', 2.1, { ...HCM }),
    ],
  },
  {
    id: 'DEMU1000048',
    direction: 'import',
    isLCL: false,
    bookings: [
      b('BKG-24131', 'Greenleaf Retail', 'Household cleaning supplies', 5.8, { ...SIN }),
      b('BKG-24132', 'Greenleaf Retail', 'Kitchenware', 4.9, { ...SIN }),
      b('BKG-24133', 'Greenleaf Retail', 'Bath textiles', 3.7, { ...SIN }),
    ],
  },
  {
    id: 'DEMU1000053',
    direction: 'export',
    isLCL: false,
    bookings: [
      b('BKG-24141', 'Solace Furniture', 'Flat-pack furniture', 11.2, { ...PKG, exportJob: 'EJ-2412-015' }),
      b('BKG-24142', 'Solace Furniture', 'Upholstered chairs', 8.9, { ...PKG, exportJob: 'EJ-2412-015' }),
      b('BKG-24143', 'Solace Furniture', 'Table tops, crated', 4.5, { ...PKG, exportJob: 'EJ-2412-015' }),
    ],
  },
  {
    id: 'DEMU1000069',
    direction: 'import',
    isLCL: false,
    bookings: [
      b('BKG-24151', 'Vantage Auto Parts', 'Brake assemblies', 12.4, { ...PKG }),
      b('BKG-24152', 'Vantage Auto Parts', 'Tyres, stacked', 8.6, { ...PKG }),
      b('BKG-24153', 'Vantage Auto Parts', 'Filters in cartons', 2.0, { ...PKG }),
    ],
  },
];
