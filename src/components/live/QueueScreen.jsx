import { useAppState } from '../../state/AppState.jsx';
import { queue } from '../../state/selectors.js';
import { fmtTime } from '../../data/events.js';
import { destColor } from '../map/FloorPlanMap.jsx';

const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

// Live queue (Sprints 7–9). One column: Needs location, then Arrived – not started.
// There is no "placed today" list (Sprint 9): placed cargo shows on the map, and the record
// lives in cFMS. A container drops off the queue once all its cargo is placed.
export default function QueueScreen() {
  const { state, dispatch } = useAppState();
  const { needs, arrived } = queue(state);

  return (
    <div className="q-screen">
      <section className="q-col">
        <h2 className="q-head">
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
                <span className="q-row-time">arrived {fmtTime(e.arrivedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
