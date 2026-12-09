import { useEffect, useRef } from 'react';
import { useAppState } from './state/AppState.jsx';
import { Rail, TopBar } from './components/Shell.jsx';
import HomeScreen from './components/home/HomeScreen.jsx';
import PlanView from './components/plan/PlanView.jsx';

export default function App() {
  const { state } = useAppState();
  const contentRef = useRef(null);

  // Each screen opens at the top, rather than inheriting the previous screen's scroll position.
  useEffect(() => {
    contentRef.current?.scrollTo(0, 0);
  }, [state.view]);

  return (
    <div className="app">
      <Rail />
      <div className="main">
        <TopBar />
        <main className="content" ref={contentRef}>
          {state.view === 'home' && <HomeScreen />}
          {state.view === 'plan' && state.plan && <PlanView />}
        </main>
      </div>
    </div>
  );
}
