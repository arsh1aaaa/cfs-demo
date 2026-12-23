import React, { createContext, useContext, useReducer } from 'react';
import { AREAS, SLOTS, DOCK, BUILDING } from '../data/layout.js';
import { CONTAINERS } from '../data/shipments.js';
import { buildLots } from '../data/derive.js';
import { offerFor } from '../engine/live.js';

// Tally-driven flow (Sprint 10, brief v9). In memory only: reloading the page resets the demo.
//
// view: 'menu'   Sprint 14: CFS Operations landing page
//       'tally'  mock of cFMS CFS Import Tally
//       'item'   mock of cFMS Tally – Cargo for one cargo item, with "Generate location plan"
//       'place'  the place-cargo map for the whole container
//       'map'    Sprint 12: the location map with no container (find cargo, slot contents)
//       'rules'  read-only rules
// placements: [{ lotId, slotId, at, by: 'recommended' | 'other', movedFrom? }], one per lot.
// corrections: slot corrections, keyed by slot id (one per slot).
// The Sprint 7–9 live queue and its event clock are hidden; their files are kept.

const nowMinutes = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

const initialState = {
  view: 'menu',
  prevView: 'menu',
  containerId: CONTAINERS[0].id,
  itemId: null,
  data: { building: BUILDING, areas: AREAS, slots: SLOTS, dock: DOCK, containers: CONTAINERS, lots: buildLots(CONTAINERS) },
  placements: [],
  corrections: {},
};

function reducer(state, action) {
  switch (action.type) {
    case 'NAVIGATE':
      return { ...state, view: action.view, prevView: state.view === 'rules' ? state.prevView : state.view };
    case 'CLOSE_RULES':
      return { ...state, view: state.prevView };

    case 'SELECT_CONTAINER':
      return { ...state, containerId: action.containerId, itemId: null };
    case 'OPEN_ITEM':
      return { ...state, view: 'item', itemId: action.itemId };
    case 'GENERATE_PLAN':
      return { ...state, view: 'place' };
    case 'OPEN_MAP': {
      const from = state.view === 'rules' ? state.prevView : state.view;
      return { ...state, view: 'map', prevView: from, mapFrom: from };
    }
    case 'BACK_TO_TALLY':
      return { ...state, view: 'tally' };

    case 'PLACE': {
      const { lotId, slotId, by, cbm } = action;
      const lot = state.data.lots.find((l) => l.id === lotId);
      if (!lot) return state;
      if (state.placements.some((p) => p.lotId === lotId && p.slotId === slotId)) return state;

      if (cbm != null) {
        const entry = { lotId, slotId, at: nowMinutes(), by, cbm };
        return { ...state, placements: [...state.placements, entry] };
      }

      const prev = state.placements.find((p) => p.lotId === lotId);
      if (prev?.slotId === slotId) return state;
      const offer = offerFor(lot, state.data, state.corrections, state.placements);
      const slot = offer.slots.find((s) => s.id === slotId);
      if (!slot || !offer.checkOf(slot).ok) return state;
      const entry = { lotId, slotId, at: nowMinutes(), by, ...(prev ? { movedFrom: prev.slotId } : {}) };
      return { ...state, placements: [...state.placements.filter((p) => p.lotId !== lotId), entry] };
    }

    case 'UPDATE_LOCATION': {
      const { lotId, slotId } = action;
      const lot = state.data.lots.find((l) => l.id === lotId);
      if (!lot) return state;
      const prev = state.placements.find((p) => p.lotId === lotId);
      if (!prev || prev.slotId === slotId) return state;
      const entry = { lotId, slotId, at: nowMinutes(), by: 'update', movedFrom: prev.slotId };
      return { ...state, placements: [...state.placements.filter((p) => p.lotId !== lotId), entry] };
    }

    case 'APPLY_CORRECTION':
      return { ...state, corrections: { ...state.corrections, [action.slotId]: action.correction } };
    case 'UNDO_CORRECTION': {
      const { [action.slotId]: _removed, ...rest } = state.corrections;
      return { ...state, corrections: rest };
    }

    default:
      return state;
  }
}

const Ctx = createContext(null);

export function AppStateProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>;
}

export function useAppState() {
  return useContext(Ctx);
}
