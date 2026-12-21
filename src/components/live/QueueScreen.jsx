import { useAppState } from '../../state/AppState.jsx';
import { queue } from '../../state/selectors.js';
import { fmtTime } from '../../data/events.js';
import { lotLabel } from '../../data/derive.js';
import { destColor } from '../map/FloorPlanMap.jsx';

const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

// Live queue (Sprint 7). Replaces the Home steps, the step 1 summary and the recorded-plan view.
export default function QueueScreen() {
  const { state, dispatch } = useAppState();
  const { needs, arrived } = queue(state);
  const lotById = Object.fromEntries(state.data.lots.map((l) => [l.id, l]));
  const placed = [...state.placements].reverse();

  return (
    <div className="q-screen">
      <section className="q-col q-main">
        <h2 className="q-head q-head-needs">
          Needs location <span className="q-count">{needs.length}</span>
        </h2>
        {needs.length === 0 ? (
          <div className="q-empty">Nothing to place. Containers appear here when unstuffing starts.</div>
        ) : (
          <div className="q-cards">
            {needs.map((e) => {
              const dests = [...new Set(e.lots.map((l) => l.destination).filter(Boolean))];
              return (
                <button key={e.container.id} className="q-card" onClick={() => dispatch({ type: 'OPEN_CONTAINER', containerId: e.container.id })}>
                  <div className="q-card-main">
                    <div className="q-card-id">{e.container.id}</div>
                    <div className="q-card-sub">
                      Unstuffing since {fmtTime(e.unstuffingAt)} · {plural(e.lots.length, 'lot')} · {e.cbm} CBM
                      {e.placed > 0 && <> · {e.placed} placed</>}
                    </div>
                    <div className="q-card-dests">
                      {dests.map((d) => (
                        <span key={d} className="dest-chip" style={{ background: destColor(d) }}>{d}</span>
                      ))}
                    </div>
                  </div>
                  <span className="q-card-go">Place ›</span>
                </button>
              );
            })}
          </div>
        )}

        <h2 className="q-head">
          Arrived – not started <span className="q-count">{arrived.length}</span>
        </h2>
        {arrived.length === 0 ? (
          <div className="q-empty small">No containers waiting.</div>
        ) : (
          <ul className="q-rows">
            {arrived.map((e) => (
              <li key={e.container.id}>
                <span className="q-row-id">{e.container.id}</span>
                <span className="dim">arrived {fmtTime(e.arrivedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="q-col q-side">
        <h2 className="q-head">
          Placed today <span className="q-count">{placed.length}</span>
        </h2>
        {placed.length === 0 ? (
          <div className="q-empty small">Nothing placed yet.</div>
        ) : (
          <ul className="q-rows q-placed">
            {placed.map((p) => {
              const lot = lotById[p.lotId];
              return (
                <li key={p.lotId}>
                  <span className="q-placed-slot">{p.slotId}</span>
                  <span className="q-placed-lot">
                    {lotLabel(lot)}
                    <span className="dim"> · from {lot.containerId}</span>
                  </span>
                  <span className="dim">{fmtTime(p.at)}</span>
                </li>
              );
            })}
          </ul>
        )}
        <p className="q-foot dim">Each placement is recorded in cFMS when the clerk taps Placed.</p>
      </section>
    </div>
  );
}
