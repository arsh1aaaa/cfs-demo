// Floor-plan map: plain SVG rendered from table-shaped rows (areas + slots), in metres.
// No map/diagram library on purpose: the same approach works in Oracle APEX
// (a Dynamic Content region / Template Component emitting this SVG from a SQL query,
// with slot clicks wired to a Dynamic Action that opens a modal dialog page).
//
// Reused by Sprint 2+ for the plan overlay: pass `renderSlotExtra` to draw on top of slots.
import { ZONE_TYPES } from '../../data/layout.js';
import { statusLabel } from '../../data/derive.js';

const PAD = { left: 2, top: 3, right: 2, bottom: 3 };

function slotText(s) {
  switch (s.status) {
    case 'free':
      return `${s.availableCbm} CBM`;
    case 'partial':
      return `${s.availableCbm}/${s.maxCbm}`;
    case 'occupied':
      return 'Occupied';
    case 'blocked':
      return 'Blocked';
    default:
      return '';
  }
}

// Shrink text to fit the available length (rough average glyph width ≈ 0.6 em).
const fit = (text, avail, max) => Math.min(max, avail / (text.length * 0.6));

function SlotLabel({ s }) {
  const vertical = s.w < 5.2 && s.h > s.w;
  const len = vertical ? s.h - 1 : s.w - 1;
  const idSize = fit(s.id, len, 1.15);
  const sub = slotText(s);
  const subSize = fit(sub, len, 1.0);
  if (vertical) {
    const cx = s.x + s.w / 2;
    const cy = s.y + s.h / 2;
    return (
      <g transform={`rotate(-90 ${cx} ${cy})`} className="slot-label">
        <text x={cx} y={cy - 0.2} textAnchor="middle" fontSize={idSize} fontWeight="600">{s.id}</text>
        <text x={cx} y={cy + subSize + 0.1} textAnchor="middle" fontSize={subSize} className="slot-sub">{sub}</text>
      </g>
    );
  }
  return (
    <g className="slot-label">
      <text x={s.x + 0.5} y={s.y + 0.5 + idSize} fontSize={idSize} fontWeight="600">{s.id}</text>
      <text x={s.x + 0.5} y={s.y + 0.9 + idSize + subSize} fontSize={subSize} className="slot-sub">{sub}</text>
    </g>
  );
}

export default function FloorPlanMap({
  building, areas, slots, dock, selectedId, onSlotClick, interactive = true, renderSlotExtra,
}) {
  const vb = `${-PAD.left} ${-PAD.top} ${building.width + PAD.left + PAD.right} ${building.height + PAD.top + PAD.bottom}`;
  const stallW = (dock.x2 - dock.x1) / dock.levellers;
  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));

  return (
    <div className="floorplan">
      <svg viewBox={vb} className="floorplan-svg" role="img" aria-label="Warehouse floor plan">
        <defs>
          <pattern id="hatch" width="1.2" height="1.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="1.2" stroke="#c9ccd6" strokeWidth="0.35" />
          </pattern>
        </defs>

        {/* Truck-bay apron (north strip) */}
        <rect x={0} y={0} width={building.width} height={building.dockWallY} className="apron" />
        {Array.from({ length: dock.levellers + 1 }, (_, i) => (
          <line key={`st${i}`} x1={dock.x1 + i * stallW} y1={0.6} x2={dock.x1 + i * stallW} y2={dock.y} className="stall-line" />
        ))}
        {Array.from({ length: dock.levellers }, (_, i) => (
          <rect key={`lv${i}`} x={dock.x1 + i * stallW + stallW * 0.2} y={dock.y - 1.5} width={stallW * 0.6} height={1.3} className="leveller" />
        ))}

        {/* Column grid */}
        {building.colGrid.map((x) => (
          <line key={`cx${x}`} x1={x} y1={-1.5} x2={x} y2={building.height + 1} className="grid-line" />
        ))}
        {building.rowGrid.map((y) => (
          <line key={`cy${y}`} x1={-1} y1={y} x2={building.width + 1} y2={y} className="grid-line" />
        ))}

        {/* Building shell */}
        <rect x={0} y={0} width={building.width} height={building.height} className="building" />
        <line x1={0} y1={building.dockWallY} x2={building.width} y2={building.dockWallY} className="wall" />
        <line x1={building.centralWallX} y1={building.dockWallY} x2={building.centralWallX} y2={building.height} className="wall" />

        {/* Dock marker */}
        <line x1={dock.x1} y1={dock.y} x2={dock.x2} y2={dock.y} className="dock-line" />
        <g className="dock-label">
          <rect x={38} y={4.2} width={23} height={3.6} rx={1.8} />
          <text x={49.5} y={6.75} textAnchor="middle" fontSize={1.6} fontWeight="700">▼ DOCK · truck bays</text>
        </g>

        {/* Non-allocatable areas */}
        {areas.filter((a) => !ZONE_TYPES[a.type].allocatable).map((a) => (
          <g key={a.id} className="area-fixed">
            <title>{`${ZONE_TYPES[a.type].label}${a.note ? ` (${a.note})` : ''}: not an allocation target`}</title>
            <rect x={a.x} y={a.y} width={a.w} height={a.h} fill="url(#hatch)" />
            <rect x={a.x} y={a.y} width={a.w} height={a.h} className="area-fixed-outline" />
            <text
              x={a.x + a.w / 2}
              y={a.y + a.h / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={fit(a.type === 'HRS' ? 'HRS · 80 m²' : a.type, a.w - 0.8, 1.4)}
            >
              {a.type === 'HRS' ? `HRS · ${a.note}` : a.type}
            </text>
          </g>
        ))}

        {/* Slots */}
        {slots.map((s) => {
          const area = areaById[s.area];
          const selected = s.id === selectedId;
          return (
            <g
              key={s.id}
              className={`slot st-${s.status} ${selected ? 'selected' : ''} ${interactive ? 'clickable' : ''} ${area.openQuestion ? 'open-q' : ''}`}
              onClick={interactive && onSlotClick ? () => onSlotClick(s.id) : undefined}
            >
              <title>
                {`${s.id} · ${ZONE_TYPES[s.zone].label}\n${statusLabel(s)}\nMax ${s.maxCbm} CBM · ≈ ${s.approxM2} m²`}
                {s.corrected ? `\nUser-corrected: ${s.correction.reason}` : ''}
                {area.openQuestion ? '\nOpen question: LL in the truck-bay strip, to confirm with users' : ''}
              </title>
              <rect x={s.x} y={s.y} width={s.w} height={s.h} className="slot-rect" />
              <SlotLabel s={s} />
              {s.corrected && (
                <path d={`M ${s.x + s.w - 2} ${s.y} L ${s.x + s.w} ${s.y} L ${s.x + s.w} ${s.y + 2} Z`} className="corrected-mark" />
              )}
              {renderSlotExtra && renderSlotExtra(s)}
            </g>
          );
        })}

        {/* Area outlines (group slots visually) */}
        {areas.filter((a) => ZONE_TYPES[a.type].allocatable).map((a) => (
          <rect key={`o${a.id}`} x={a.x} y={a.y} width={a.w} height={a.h} className={`area-outline ${a.openQuestion ? 'open-q' : ''}`} />
        ))}

        {/* Compass */}
        <text x={building.width + 0.5} y={-0.8} fontSize={1.4} textAnchor="end" className="compass">N ↑</text>
      </svg>

      <div className="map-legend">
        <span><i className="lg st-free" /> Free</span>
        <span><i className="lg st-partial" /> Partly available</span>
        <span><i className="lg st-occupied" /> Occupied</span>
        <span><i className="lg st-blocked" /> Blocked</span>
        <span><i className="lg lg-corrected" /> User-corrected</span>
        <span><i className="lg lg-fixed" /> Not allocatable</span>
        <span className="legend-zones">
          CB Cargo Bay · 2TR 2 Tier Rack · ODD Odd Size · LL Long Length · LC Local Cargo
        </span>
      </div>
    </div>
  );
}
