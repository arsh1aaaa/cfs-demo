import { useAppState } from './state/AppState.jsx';
import { Rail, TopBar } from './components/Shell.jsx';
import HomeScreen from './components/home/HomeScreen.jsx';

export default function App() {
  const { state } = useAppState();
  return (
    <div className="app">
      <Rail />
      <div className="main">
        <TopBar />
        <main className="content">
          {state.view === 'home' && <HomeScreen />}
        </main>
      </div>
    </div>
  );
}
