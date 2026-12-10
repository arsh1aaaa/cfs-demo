import { useAppState } from '../state/AppState.jsx';
import {
  IconMenu, IconHome, IconMap, IconRules, IconBox, IconTruck, IconChart, IconDoc, IconGear,
  IconSearch, IconRefresh, IconBell, IconUser,
} from './Icons.jsx';

const NAV = [
  { view: 'home', label: 'Home: next-day planning', Icon: IconHome },
  { view: 'plan', label: 'Plan / location map', Icon: IconMap, needsPlan: true },
  { view: 'rules', label: 'Allocation rules (read-only)', Icon: IconRules },
];

// Decorative rail entries, echoing the cFMS module rail. Not interactive.
const DECOR = [IconBox, IconTruck, IconChart, IconDoc, IconGear];

export function Rail() {
  const { state, dispatch } = useAppState();
  return (
    <nav className="rail" aria-label="Main">
      <div className="rail-btn rail-menu"><IconMenu /></div>
      {NAV.map(({ view, label, Icon, needsPlan }) => {
        const disabled = needsPlan && !state.plan;
        return (
          <button
            key={view}
            className={`rail-btn ${state.view === view ? 'active' : ''}`}
            title={disabled ? `${label} (available once a plan is generated)` : label}
            disabled={disabled}
            onClick={() => dispatch({ type: 'NAVIGATE', view })}
          >
            <Icon />
          </button>
        );
      })}
      <div className="rail-sep" />
      {DECOR.map((Icon, i) => (
        <div key={i} className="rail-btn decor" aria-hidden="true"><Icon /></div>
      ))}
    </nav>
  );
}

const TITLES = { home: 'Cargo Location Planning', plan: 'Location Map', rules: 'Allocation Rules' };

export function TopBar() {
  const { state } = useAppState();
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark">CFS</span>
        <span className="brand-sub">Freight Management</span>
      </div>
      <h1 className="topbar-title">{state.view === 'plan' && state.plan?.recordedAt ? 'Recorded Plan' : TITLES[state.view]}</h1>
      <div className="topbar-right">
        <span className="proto-tag">Prototype · dummy data</span>
        <div className="toolbar">
          <IconSearch size={15} />
          <IconRefresh size={15} />
          <IconBell size={15} />
        </div>
        <div className="user-chip"><IconUser size={15} /> DEMO USER</div>
      </div>
    </header>
  );
}

export function SectionBar({ title, tone = 'green', right }) {
  return (
    <div className={`section-bar tone-${tone}`}>
      <span className="section-caret">▾</span>
      <span className="section-title">{title}</span>
      {right && <span className="section-right">{right}</span>}
    </div>
  );
}
