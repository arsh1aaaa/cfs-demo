import { useAppState } from '../../state/AppState.jsx';
import { EVENTS, fmtTime, eventText } from '../../data/events.js';

// Tablet header (Sprint 7): app name, the simulated clock, "Next event" (stands in for the cFMS
// feed) and the Rules link.
export default function Header() {
  const { state, dispatch } = useAppState();
  const next = EVENTS[state.cursor];
  const onRules = state.view === 'rules';
  return (
    <header className="t-header">
      <div className="t-brand">
        <span className="brand-mark">CFS</span>
        <span className="t-brand-name">Cargo Location</span>
      </div>

      <div className="t-clock" aria-label="Simulated time">
        <span className="t-clock-time">{fmtTime(state.clock)}</span>
        {state.lastEvent && <span className="t-clock-last">{eventText(state.lastEvent)}</span>}
      </div>

      <div className="t-header-right">
        <button
          className="t-btn t-btn-next"
          disabled={!next}
          onClick={() => dispatch({ type: 'NEXT_EVENT' })}
          title={next ? `Simulates cFMS: ${fmtTime(next.time)} ${eventText(next)}` : 'No more events in the scripted day'}
        >
          {next ? `Next event · ${fmtTime(next.time)} ▸` : 'End of scripted day'}
        </button>
        <button
          className="t-btn t-btn-ghost"
          onClick={() => dispatch({ type: 'NAVIGATE', view: onRules ? (state.openContainerId ? 'place' : 'queue') : 'rules' })}
        >
          {onRules ? 'Close rules' : 'Rules'}
        </button>
        <span className="proto-tag">Prototype · dummy data</span>
      </div>
    </header>
  );
}
