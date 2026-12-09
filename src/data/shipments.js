// Next day's shipment data: illustrative dummy bookings, not real.
//
// Each container carries a direction ('import' = unstuffing, 'export' = stuffing)
// and an isLCL flag. Cargo flags sit on each booking; container-level flags are
// derived from its bookings (see src/data/derive.js).
//
// Rule cases covered (brief §4):
//   DEMU1000011  export LCL, 3 bookings consolidated into one slot
//                (incl. one booking with an UNCONFIRMED outgoing-container mapping)
//   DEMU1000027  import LCL, paired with DEMU1000011: import and export must not share a slot
//   DEMU1000032  contains a long-length booking, so it must go to LL
//   DEMU1000084  contains an over-height / odd-size booking, so it must go to ODD
//   DEMU1000048  local import cargo, so it must go to LC
//   DEMU1000053  24.6 CBM, barely fits a 25 CBM slot (sizing edge case: fits)
//   DEMU1000069  31.2 CBM, larger than any FREE general slot (sizing edge case: no eligible slot,
//                unless the user corrects CB1-01 to "actually free" in step 2)

const b = (id, shipper, description, cbm, extra = {}) => ({
  id,
  shipper,
  description,
  cbm,
  isLongLength: false,
  isOddSize: false,
  isLocalImport: false,
  mappingConfirmed: true,
  outgoingContainer: null,
  ...extra,
});

export const CONTAINERS = [
  {
    id: 'DEMU1000011',
    direction: 'export',
    isLCL: true,
    bookings: [
      b('BKG-24101', 'Harbourline Trading', 'Packaged electronics', 8.2, { outgoingContainer: 'DEXU7700012' }),
      b('BKG-24102', 'Lumen Home Goods', 'Ceramic tiles, palletised', 9.6, { outgoingContainer: 'DEXU7700012' }),
      b('BKG-24103', 'Northbay Apparel', 'Garments in cartons', 4.6, { outgoingContainer: null, mappingConfirmed: false }),
    ],
  },
  {
    id: 'DEMU1000027',
    direction: 'import',
    isLCL: true,
    bookings: [
      b('BKG-24111', 'Kestrel Foods', 'Canned goods', 6.4),
      b('BKG-24112', 'Arden Stationery', 'Paper products', 5.1),
      b('BKG-24113', 'Pinecrest Hardware', 'Hand tools', 7.3),
    ],
  },
  {
    id: 'DEMU1000032',
    direction: 'export',
    isLCL: false,
    bookings: [
      b('BKG-24121', 'Meridian Engineering', 'Steel pipe, 11.8 m long-length', 21.5, { isLongLength: true, outgoingContainer: 'DEXU7700034' }),
      b('BKG-24122', 'Meridian Engineering', 'Pipe fittings in crates', 6.0, { outgoingContainer: 'DEXU7700034' }),
      b('BKG-24123', 'Meridian Engineering', 'Flanges and gaskets', 3.2, { outgoingContainer: 'DEXU7700034' }),
    ],
  },
  {
    id: 'DEMU1000084',
    direction: 'import',
    isLCL: false,
    bookings: [
      b('BKG-24161', 'Castellan Power', 'Transformer unit, 3.1 m high', 12.0, { isOddSize: true }),
      b('BKG-24162', 'Castellan Power', 'Transformer spares, crated', 2.1),
    ],
  },
  {
    id: 'DEMU1000048',
    direction: 'import',
    isLCL: false,
    bookings: [
      b('BKG-24131', 'Greenleaf Retail', 'Household cleaning supplies', 5.8, { isLocalImport: true }),
      b('BKG-24132', 'Greenleaf Retail', 'Kitchenware', 4.9, { isLocalImport: true }),
      b('BKG-24133', 'Greenleaf Retail', 'Bath textiles', 3.7, { isLocalImport: true }),
    ],
  },
  {
    id: 'DEMU1000053',
    direction: 'export',
    isLCL: false,
    bookings: [
      b('BKG-24141', 'Solace Furniture', 'Flat-pack furniture', 11.2, { outgoingContainer: 'DEXU7700056' }),
      b('BKG-24142', 'Solace Furniture', 'Upholstered chairs', 8.9, { outgoingContainer: 'DEXU7700056' }),
      b('BKG-24143', 'Solace Furniture', 'Table tops, crated', 4.5, { outgoingContainer: 'DEXU7700056' }),
    ],
  },
  {
    id: 'DEMU1000069',
    direction: 'import',
    isLCL: false,
    bookings: [
      b('BKG-24151', 'Vantage Auto Parts', 'Brake assemblies', 12.4),
      b('BKG-24152', 'Vantage Auto Parts', 'Tyres, stacked', 13.1),
      b('BKG-24153', 'Vantage Auto Parts', 'Filters in cartons', 5.7),
    ],
  },
];
