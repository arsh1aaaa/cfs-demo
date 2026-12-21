import React, { createContext, useContext, useReducer } from 'react';
import { AREAS, SLOTS, DOCK, BUILDING } from '../data/layout.js';
import { CONTAINERS } from '../data/shipments.js';
import { EVENTS, START_CURSOR, START_CLOCK } from '../data/events.js';
import { buildLots } from '../data/derive.js';
import { lotProfile, slotEligibility } from '../engine/rules.js';
import { liveState } from '../engine/live.js';

// Live clerk flow (Sprint 7, brief v6). In memory only: reloading the page resets the demo.
//
// view: 'queue' | 'place' | 'rules'
// cursor: how many of EVENTS have happened (the simulated cFMS feed).
// placements: [{ lotId, slotId, at, by: 'suggested' | 'other' }], in the order they were made.
// corrections: the clerk's slot corrections, keyed by slot id (one per slot).

const initialState = {
  view: 'queue',
  openContainerId: null,
  data: { building: BUILDING, areas: AREAS, slots: SLOTS, dock: DOCK, containers: CONTAINERS, lots: buildLots(CONTAINERS) },
  cursor: START_CURSOR,
  clock: Math.max(START_CLOCK, EVENTS[START_CURSOR - 1]?.time ?? 0),
  lastEvent: null,
  placements: [],
  corrections: {},
};

function reducer(state, action) {
  switch (action.type) {
    case 'NAVIGATE':
      return { ...state, view: action.view };

    case 'NEXT_EVENT': {
      const e = EVENTS[state.cursor];
      if (!e) return state;
      return { ...state, cursor: state.cursor + 1, clock: Math.max(state.clock, e.time), lastEvent: e };
    }

    case 'OPEN_CONTAINER':
      return { ...state, view: 'place', openContainerId: action.containerId };
    case 'BACK_TO_QUEUE':
      return { ...state, view: 'queue', openContainerId: null };

    case 'PLACE': {
      // Re-checked here with the same rules the screen uses, so state never holds an illegal placement.
      const { lotId, slotId, by } = action;
      if (state.placements.some((p) => p.lotId === lotId)) return state;
      const live = liveState(state.data, state.corrections, state.placements);
      const lot = live.lotById[lotId];
      const slot = live.slots.find((s) => s.id === slotId);
      if (!lot || !slot || !slotEligibility(lotProfile(lot), slot, undefined).ok) return state;
      return { ...state, placements: [...state.placements, { lotId, slotId, at: state.clock, by }] };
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
