// Floor-plan map: plain SVG rendered from table-shaped rows (areas + slots), in metres.
// No map/diagram library on purpose: the same approach works in Oracle APEX
// (a Dynamic Content region / Template Component emitting this SVG from a SQL query,
// with slot clicks wired to a Dynamic Action that opens a modal dialog page).
//
// Two modes, one component:
//   - space mode (Home, step 2): slots are coloured by status and show their free CBM
//   - plan mode (Plan view): pass `planBySlot` (slotId → assignment); planned slots show the
//     container and the rule that placed it. `renderSlotExtra` can draw anything on top.
import { ZONE_TYPES } from '../../data/layout.js';
import { statusLabel } from '../../data/derive.js';

const PAD = { left: 2, top: 3, right: 2, bottom: 3 };

function slotSub(s) {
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

// lines: [{ t, max, bold?, cls? }], stacked top to bottom. Narrow tall slots are rotated.
function SlotLabel({ s, lines }) {
  const vertical = s.w < 5.2 && s.h > s.w;
  const len = vertical ? s.h - 1 : s.w - 1;
  const sized = lines.map((l) => ({ ...l, size: fit(l.t, len, l.max) }));
  const gap = 0.3;
  const total = sized.reduce((n, l) => n + l.size + gap, 0) - gap;

  if (vertical) {
    const cx = s.x + s.w / 2;
    const cy = s.y + s.h / 2;
    // In the rotated frame, stacking down in y spreads the lines across the slot's width.
    let y = cy - total / 2;
    return (
      <g transform={`rotate(-90 ${cx} ${cy})`} className="slot-label">
        {sized.map((l, i) => {
          y += l.size;
          const el = (
            <text key={i} x={cx} y={y} textAnchor="middle" fontSize={l.size} fontWeight={l.bold ? 600 : 400} className={l.cls}>
              {l.t}
            </text>
          );
          y += gap;
          return el;
        })}
      </g>
    );
  }

  let y = s.y + 0.4;
  return (
    <g className="slot-label">
      {sized.map((l, i) => {
        y += l.size;
        const el = (
          <text key={i} x={s.x + 0.5} y={y} fontSize={l.size} fontWeight={l.bold ? 600 : 400} className={l.cls}>
            {l.t}
          </text>
        );
        y += gap;
        return el;
      })}
    </g>
  );
}

export default function FloorPlanMap({
  building, areas, slots, dock, selectedId, onSlotClick, interactive = true,
  planBySlot, renderSlotExtra, pick, aiOverlay,
}) {
  const slotById = Object.fromEntries(slots.map((s) => [s.id, s]));
  const centre = (s) => ({ x: s.x + s.w / 2, y: s.y + s.h / 2 });
  const vb = `${-PAD.left} ${-PAD.top} ${building.width + PAD.left + PAD.right} ${building.height + PAD.top + PAD.bottom}`;
  const stallW = (dock.x2 - dock.x1) / dock.levellers;
  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
  const planMode = !!planBySlot;

  return (
    <div className="floorplan">
      <svg viewBox={vb} className="floorplan-svg" role="img" aria-label="Warehouse floor plan">
        <defs>
          <pattern id="hatch" width="1.2" height="1.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="1.2" stroke="#c9ccd6" strokeWidth="0.35" />
          </pattern>
          <marker id="ai-arrowhead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" className="ai-arrowhead" />
          </marker>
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
          const plan = planBySlot ? planBySlot[s.id] : undefined;
          const pk = pick ? pick[s.id] : undefined; // reassign mode: { kind: 'ok' | 'no' | 'cur', why, conflict, target }
          const lines = plan
            ? [
                { t: s.id, max: 1.1, bold: true },
                { t: plan.containerId.replace(/^DEMU/, ''), max: 1.05, bold: true, cls: 'slot-cont' },
                {
                  t: plan.overwritten ? '✎ Overwritten' : plan.status === 'approved' ? '✓ Approved' : plan.slotIssue ? 'Slot unavailable' : plan.reason.short,
                  max: 0.9,
                  cls: 'slot-sub',
                },
              ]
            : [
                { t: s.id, max: 1.15, bold: true },
                { t: slotSub(s), max: 1.0, cls: 'slot-sub' },
              ];
          return (
            <g
              key={s.id}
              className={`slot st-${plan ? plan.status : s.status} ${pk ? `pick-${pk.kind}` : ''} ${pk?.conflict ? 'pick-swap' : ''} ${pk?.target ? 'pick-target' : ''} ${selected ? 'selected' : ''} ${plan?.slotIssue ? 'slot-issue' : ''} ${plan?.overwritten ? 'overwritten' : ''} ${interactive ? 'clickable' : ''} ${area.openQuestion ? 'open-q' : ''}`}
              onClick={interactive && onSlotClick ? () => onSlotClick(s.id) : undefined}
            >
              <title>
                {`${s.id} · ${ZONE_TYPES[s.zone].label}\n${statusLabel(s)}\nMax ${s.maxCbm} CBM · ≈ ${s.approxM2} m²`}
                {plan ? `\n${plan.status === 'approved' ? 'Approved' : 'Proposed'}: ${plan.containerId}\n${plan.reason.text}` : ''}
                {plan?.slotIssue ? `\nSlot reported unavailable: ${plan.slotIssue}` : ''}
                {plan?.overwritten ? `\nManually overwritten after approval (was ${plan.overwritten.from})` : ''}
                {pk?.kind === 'no' ? `\nCannot move here: ${pk.why}` : ''}
                {pk?.kind === 'cur' ? '\nCurrent slot' : ''}
                {pk?.kind === 'ok' && pk.conflict ? `\nEligible, but would displace ${pk.conflict}` : ''}
                {pk?.kind === 'ok' && !pk.conflict ? '\nEligible: click to move here' : ''}
                {s.corrected ? `\nUser-corrected: ${s.correction.reason}` : ''}
                {area.openQuestion ? '\nOpen question: LL in the truck-bay strip, to confirm with users' : ''}
              </title>
              <rect x={s.x} y={s.y} width={s.w} height={s.h} className="slot-rect" />
              <SlotLabel s={s} lines={lines} />
              {s.corrected && (
                <path d={`M ${s.x + s.w - 2} ${s.y} L ${s.x + s.w} ${s.y} L ${s.x + s.w} ${s.y + 2} Z`} className="corrected-mark" />
              )}
              {renderSlotExtra && renderSlotExtra(s, plan)}
            </g>
          );
        })}

        {/* Area outlines (group slots visually) */}
        {areas.filter((a) => ZONE_TYPES[a.type].allocatable).map((a) => (
          <rect key={`o${a.id}`} x={a.x} y={a.y} width={a.w} height={a.h} className={`area-outline ${a.openQuestion ? 'open-q' : ''}`} />
        ))}

        {/* AI suggestion overlay (Plan view, Ask AI): problem slots, alternatives, the suggested
            slot, and a dashed arrow from the container's current slot to the suggestion. */}
        {aiOverlay && (
          <g className="ai-overlay">
            {aiOverlay.problems.filter((id) => slotById[id]).map((id) => {
              const s = slotById[id];
              return (
                <g key={`p${id}`}>
                  <rect x={s.x + 0.25} y={s.y + 0.25} width={s.w - 0.5} height={s.h - 0.5} className="ai-problem" />
                  <text x={s.x + s.w - 0.5} y={s.y + 1.9} textAnchor="end" fontSize={1.5} className="ai-problem-mark">✕</text>
                </g>
              );
            })}
            {aiOverlay.alts.filter((id) => slotById[id]).map((id) => {
              const s = slotById[id];
              return <rect key={`a${id}`} x={s.x + 0.3} y={s.y + 0.3} width={s.w - 0.6} height={s.h - 0.6} className="ai-alt" />;
            })}
            {aiOverlay.to && slotById[aiOverlay.to] && (() => {
              const t = slotById[aiOverlay.to];
              const f = aiOverlay.from ? slotById[aiOverlay.from] : null;
              const b = centre(t);
              let arrow = null;
              if (f) {
                const a = centre(f);
                const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
                const trim = Math.min(2.2, len / 3); // stop short of the target's centre label
                arrow = (
                  <line
                    x1={a.x} y1={a.y}
                    x2={b.x - ((b.x - a.x) / len) * trim} y2={b.y - ((b.y - a.y) / len) * trim}
                    className="ai-arrow" markerEnd="url(#ai-arrowhead)"
                  />
                );
              }
              return (
                <>
                  <rect x={t.x + 0.3} y={t.y + 0.3} width={t.w - 0.6} height={t.h - 0.6} className="ai-target" />
                  {arrow}
                  <g className="ai-tag">
                    <rect x={t.x + t.w - 4} y={t.y + t.h - 2.6} width={3.4} height={2} rx={1} />
                    <text x={t.x + t.w - 2.3} y={t.y + t.h - 1.15} textAnchor="middle" fontSize={1.2} fontWeight="700">AI</text>
                  </g>
                </>
              );
            })()}
          </g>
        )}

        {/* Compass */}
        <text x={building.width + 0.5} y={-0.8} fontSize={1.4} textAnchor="end" className="compass">N ↑</text>
      </svg>

      <div className="map-legend">
        {planMode && <span><i className="lg st-proposed" /> Proposed</span>}
        {planMode && <span><i className="lg st-approved" /> Approved</span>}
        {planMode && Object.values(planBySlot).some((a) => a.overwritten) && <span><i className="lg lg-overwritten" /> Manually overwritten</span>}
        <span><i className="lg st-free" /> Free</span>
        <span><i className="lg st-partial" /> Partly available</span>
        <span><i className="lg st-occupied" /> Occupied</span>
        <span><i className="lg st-blocked" /> Blocked</span>
        <span><i className="lg lg-corrected" /> User-corrected</span>
        <span><i className="lg lg-fixed" /> Not allocatable</span>
        {planMode && <span><i className="lg-warn">⚠</i> Mapping unconfirmed</span>}
        {aiOverlay && <span><i className="lg lg-ai" /> AI suggestion</span>}
        {aiOverlay && aiOverlay.problems.length > 0 && <span><i className="lg lg-ai-problem" /> Reported problem</span>}
        <span className="legend-zones">
          CB Cargo Bay · 2TR 2 Tier Rack · ODD Odd Size · LL Long Length · LC Local Cargo
        </span>
      </div>
    </div>
  );
}
