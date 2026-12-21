import { useAppState } from '../../state/AppState.jsx';

// Tablet header for the place-cargo screen and the Rules page (Sprint 10: no clock and no
// "Next event"; the flow starts from the cFMS tally screens).
export default function Header() {
  const { state, dispatch } = useAppState();
  const onRules = state.view === 'rules';
  return (
    <header className="t-header">
      <div className="t-brand">
        <span className="brand-mark">CFS</span>
        <span className="t-brand-name">Location plan</span>
      </div>
      <div className="t-clock" />
      <div className="t-header-right">
        <button
          className="t-btn t-btn-ghost"
          onClick={() => dispatch(onRules ? { type: 'CLOSE_RULES' } : { type: 'NAVIGATE', view: 'rules' })}
        >
          {onRules ? 'Close rules' : 'Rules'}
        </button>
        <span className="proto-tag">Prototype · dummy data</span>
      </div>
    </header>
  );
}
