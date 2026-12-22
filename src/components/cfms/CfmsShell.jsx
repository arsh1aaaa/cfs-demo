import { useAppState } from '../../state/AppState.jsx';
import { IconMenu, IconHome, IconBox, IconTruck, IconChart, IconDoc, IconGear } from '../Icons.jsx';

// Mock cFMS frame (Sprint 10): navy page bar with a centred title and the module icon rail, as in
// the real CFS Import Tally screen. Decorative except for the Location map (Sprint 12) and Rules links.
export default function CfmsShell({ title, showBack = true, actions = true, children }) {
  const { dispatch } = useAppState();
  return (
    <div className="cf-app">
      <nav className="cf-rail" aria-hidden="true">
        {[IconMenu, IconHome, IconBox, IconTruck, IconChart, IconDoc, IconGear].map((I, i) => (
          <span key={i} className={`cf-rail-btn ${i === 2 ? 'on' : ''}`}><I /></span>
        ))}
      </nav>
      <div className="cf-main">
        <header className="cf-bar">
          <span className="cf-logo">cFMS</span>
          <h1 className="cf-title">{title}</h1>
          <div className="cf-bar-right">
            {showBack && <button className="cf-bar-btn" onClick={() => dispatch({ type: 'NAVIGATE', view: 'menu' })}>‹ Menu</button>}
            {actions && (
              <>
                <button className="cf-bar-btn" onClick={() => dispatch({ type: 'OPEN_MAP' })}>Location map</button>
                <button className="cf-bar-btn" onClick={() => dispatch({ type: 'NAVIGATE', view: 'rules' })}>Rules</button>
              </>
            )}
            <span className="proto-tag">Prototype · mock of cFMS</span>
          </div>
        </header>
        <div className="cf-content">{children}</div>
      </div>
    </div>
  );
}
