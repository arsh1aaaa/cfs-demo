import { useAppState } from '../../state/AppState.jsx';
import CfmsShell from './CfmsShell.jsx';
import { IconGear } from '../Icons.jsx';

const TILES = [
  { label: 'CFS - Import Documents', color: '#2f62e6' },
  { label: 'CFS - Export Documents', color: '#3f9d4a' },
  { label: 'CFS - Receipt', color: '#0e7490' },
  { label: 'CFS Planning', color: '#7c3aed' },
  { label: 'CFS Planning - Import', color: '#84cc16' },
  { label: 'CFS Planning - Export', color: '#9aa0b4' },
  { label: 'CFS Tally - Import', color: '#6b7280', action: 'tally' },
  { label: 'CFS Tally - Export', color: '#ea580c' },
  { label: 'CFS Receiving', color: '#dc2626' },
  { label: 'CFS Container Status', color: '#ec4899' },
  { label: 'CFS - Photos', color: '#6b7280' },
  { label: 'CFS - Dashboard', color: '#d97706' },
  { label: 'CFS - Cargo Tracking', color: '#0891b2', action: 'map' },
];

export default function CfsMenu() {
  const { dispatch } = useAppState();
  const go = (action) => {
    if (action === 'tally') dispatch({ type: 'NAVIGATE', view: 'tally' });
    if (action === 'map') dispatch({ type: 'OPEN_MAP' });
  };
  return (
    <CfmsShell title="CFS Operations" showBack={false} actions={false}>
      <div className="cf-menu-grid">
        {TILES.map((t) => (
          <button
            key={t.label}
            className="cf-menu-tile"
            disabled={!t.action}
            onClick={t.action ? () => go(t.action) : undefined}
          >
            <span className="cf-menu-icon" style={{ background: t.color }}>
              <IconGear size={28} />
            </span>
            <span className="cf-menu-label">{t.label}</span>
          </button>
        ))}
      </div>
    </CfmsShell>
  );
}
