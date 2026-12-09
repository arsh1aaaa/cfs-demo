import React, { createContext, useContext, useReducer } from 'react';
import { AREAS, SLOTS, DOCK, BUILDING } from '../data/layout.js';
import { CONTAINERS } from '../data/shipments.js';

// In-memory only: reloading the page resets the demo.
//
// Step status:
//   'locked'    predecessor not confirmed yet
//   'ready'     can be run
//   'running'   simulated fetch in progress
//   'ran'       result shown, awaiting the user's explicit confirmation
//   'confirmed' user confirmed; next step unlocked

const initialState = {
  view: 'home',
  data: { building: BUILDING, areas: AREAS, slots: SLOTS, dock: DOCK, containers: CONTAINERS },
  steps: { retrieve: 'ready', verify: 'locked', generate: 'locked' },
  acknowledgedFlags: [],
  // Step-2 corrections, keyed by slot id. One active correction per slot.
  corrections: {},
  correctionOrder: [], // slot ids, in the order they were (last) corrected, for the log
  plan: null, // populated in Sprint 2
};

function reducer(state, action) {
  const steps = state.steps;
  switch (action.type) {
    case 'NAVIGATE':
      return { ...state, view: action.view };

    case 'STEP_RUNNING':
      return { ...state, steps: { ...steps, [action.step]: 'running' } };
    case 'STEP_RAN':
      return { ...state, steps: { ...steps, [action.step]: 'ran' } };

    case 'TOGGLE_FLAG_ACK': {
      const has = state.acknowledgedFlags.includes(action.id);
      return {
        ...state,
        acknowledgedFlags: has
          ? state.acknowledgedFlags.filter((f) => f !== action.id)
          : [...state.acknowledgedFlags, action.id],
      };
    }
    case 'CONFIRM_DATA':
      return { ...state, steps: { ...steps, retrieve: 'confirmed', verify: 'ready' } };

    case 'APPLY_CORRECTION': {
      const { slotId, correction } = action;
      return {
        ...state,
        corrections: { ...state.corrections, [slotId]: correction },
        correctionOrder: [...state.correctionOrder.filter((id) => id !== slotId), slotId],
      };
    }
    case 'UNDO_CORRECTION': {
      const { [action.slotId]: _removed, ...rest } = state.corrections;
      return {
        ...state,
        corrections: rest,
        correctionOrder: state.correctionOrder.filter((id) => id !== action.slotId),
      };
    }
    case 'CONFIRM_SPACE':
      return { ...state, steps: { ...steps, verify: 'confirmed', generate: 'ready' } };
    case 'REOPEN_SPACE':
      // Editing space after confirming re-locks generation until it is confirmed again.
      return { ...state, steps: { ...steps, verify: 'ran', generate: 'locked' } };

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
