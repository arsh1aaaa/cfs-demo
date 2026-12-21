import { useAppState } from './state/AppState.jsx';
import Header from './components/live/Header.jsx';
import QueueScreen from './components/live/QueueScreen.jsx';
import PlaceCargo from './components/live/PlaceCargo.jsx';
import RulesView from './components/RulesView.jsx';

// Live clerk flow (Sprint 7, brief v6): a landscape-tablet app with two screens (live queue,
// place cargo) plus the read-only Rules page. The batch screens from Sprints 1–6 (Home steps,
// Plan view, Ask AI, recorded plan) are no longer wired in; their files are kept for reference.
export default function App() {
  const { state } = useAppState();
  return (
    <div className="t-app">
      <Header />
      <main className={`t-content ${state.view === 'rules' ? 'scroll' : ''}`}>
        {state.view === 'queue' && <QueueScreen />}
        {state.view === 'place' && <PlaceCargo key={state.openContainerId} />}
        {state.view === 'rules' && <RulesView />}
      </main>
    </div>
  );
}
