import { useAppState } from './state/AppState.jsx';
import Header from './components/live/Header.jsx';
import PlaceCargo from './components/live/PlaceCargo.jsx';
import RulesView from './components/RulesView.jsx';
import CfsMenu from './components/cfms/CfsMenu.jsx';
import ImportTally from './components/cfms/ImportTally.jsx';
import TallyCargo from './components/cfms/TallyCargo.jsx';

// Tally-driven flow (Sprint 10, brief v9): the prototype opens on a mock of the cFMS CFS Import
// Tally screen → Tally – Cargo for one item → "Generate location plan" → place cargo.
// Hidden but kept: the Sprint 7–9 live queue (src/components/live/QueueScreen.jsx) and the
// Sprints 1–6 batch screens.
export default function App() {
  const { state } = useAppState();
  if (state.view === 'menu') return <CfsMenu />;
  if (state.view === 'tally') return <ImportTally />;
  // Sprint 10b: Tally – Cargo is a pop-up over the dimmed tally list, as in cFMS.
  if (state.view === 'item') return <><ImportTally /><TallyCargo /></>;
  return (
    <div className="t-app">
      <Header />
      <main className={`t-content ${state.view === 'rules' ? 'scroll' : ''}`}>
        {state.view === 'place' && <PlaceCargo key={state.containerId} />}
        {state.view === 'map' && <PlaceCargo key="map" browse />}
        {state.view === 'rules' && <RulesView />}
      </main>
    </div>
  );
}
