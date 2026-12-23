// Floor-plan map: plain SVG rendered from table-shaped rows (areas + slots), in metres.
// No map/diagram library on purpose: the same approach works in Oracle APEX
// (a Dynamic Content region / Template Component emitting this SVG from a SQL query,
// with slot clicks wired to a Dynamic Action that opens a modal dialog page).
//
// Two modes, one component:
//   - space mode (Home, step 2): slots are coloured by status and show their free CBM
//   - plan mode (Plan view): pass `planBySlot` (slotId → assignment) and `profileById`
//     (lotId → lot profile); planned slots show the lot's export job and destination and the
//     rule that placed it. `renderSlotExtra` can draw anything on top.
// In both modes each area carries a band in the colour of the final destination(s) holding it
// (brief v5, rule 3). In plan mode an export job with several lots is outlined as a labelled group.
import { ZONE_TYPES } from '../../data/layout.js';
import { statusLabel } from '../../data/derive.js';
import { areaHolders, adjacent } from '../../engine/rules.js';

// One colour per POD (APEX: a lookup table). Kept clear of the slot status colours.
export const DEST_COLORS = {
  IDJKT: '#0e7490',
  MYPKG: '#86198f',
  VNCLI: '#a16207',
  SGSIN: '#475569',
  JPUKB: '#9f1239',
};
export const destColor = (d) => DEST_COLORS[d] ?? '#334155';

// Export-job groups on the plan: the slots holding each job's lots, split into runs of adjacent
// slots. Only jobs with more than one lot are drawn.
// entries: [{ lotId, slotId }]
function jobGroups(entries, profileById, slotById) {
  const byJob = {};
  for (const a of entries) {
    const j = profileById[a.lotId]?.exportJob;
    const s = slotById[a.slotId];
    if (j && s && !(byJob[j] ??= []).includes(s)) byJob[j].push(s);
  }
  const groups = [];
  for (const [job, ss] of Object.entries(byJob)) {
    if (ss.length < 2) continue;
    const left = [...ss];
    const comps = [];
    while (left.length) {
      const comp = [left.shift()];
      for (let i = 0; i < comp.length; i++) {
        for (let k = left.length - 1; k >= 0; k--) if (adjacent(comp[i], left[k])) comp.push(...left.splice(k, 1));
      }
      comps.push(comp);
    }
    comps.forEach((comp) => {
      const x = Math.min(...comp.map((t) => t.x));
      const y = Math.min(...comp.map((t) => t.y));
      const x2 = Math.max(...comp.map((t) => t.x + t.w));
      const y2 = Math.max(...comp.map((t) => t.y + t.h));
      groups.push({ job, x, y, w: x2 - x, h: y2 - y, split: comps.length > 1, slots: comp.map((t) => t.id) });
    });
  }
  return groups;
}

const PAD = { left: 2, top: 3, right: 2, bottom: 3 };
const BAND_H = 1.15; // destination band height (m)

function slotSub(s, live) {
  switch (s.status) {
    case 'free':
      return `${s.availableCbm} CBM`;
    case 'partial':
      return live ? `${s.availableCbm} CBM free` : `${s.availableCbm}/${s.maxCbm}`;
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
// Horizontal labels also shrink to fit the slot's height, leaving room for an area's
// destination band along the bottom.
function SlotLabel({ s, lines }) {
  const vertical = s.w < 5.2 && s.h > s.w;
  const len = vertical ? s.h - 1 : s.w - 1;
  let sized = lines.map((l) => ({ ...l, size: fit(l.t, len, l.max) }));
  const gap = 0.3;
  let total = sized.reduce((n, l) => n + l.size + gap, 0) - gap;
  const room = vertical ? s.w - 0.6 : s.h - 0.4 - BAND_H - 0.2;
  if (total > room) {
    const k = room / total;
    sized = sized.map((l) => ({ ...l, size: l.size * k }));
    total = room;
  }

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
  planBySlot, profileById = {}, renderSlotExtra, pick, aiOverlay,
  live = false, highlight = {}, focusArea = null, picking = false, fmt = String,
  lotSelected = false, ownLotIds = null, focusJob = null, findMode = false,
  crop = null, tallyView = false,
}) {
  const slotById = Object.fromEntries(slots.map((s) => [s.id, s]));
  const centre = (s) => ({ x: s.x + s.w / 2, y: s.y + s.h / 2 });
  const topY = tallyView ? building.dockWallY - 1 : -PAD.top;
  const fullVb = `${-PAD.left} ${topY} ${building.width + PAD.left + PAD.right} ${building.height - topY + PAD.bottom}`;
  const vb = crop === 'west'
    ? `${-PAD.left} ${topY} ${building.centralWallX + PAD.left + 1} ${building.height - topY + PAD.bottom}`
    : crop === 'east'
      ? `${building.centralWallX - 1} ${topY} ${building.width - building.centralWallX + PAD.right + 2} ${building.height - topY + PAD.bottom}`
      : fullVb;
  const stallW = (dock.x2 - dock.x1) / dock.levellers;
  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
  const planMode = !!planBySlot;
  // Live mode (Sprint 7): slots carry `placed` (today's placements); holders come from the live
  // slot state itself.
  const placedEntries = live ? slots.flatMap((s) => s.placed ?? []) : [];
  const holders = areaHolders(slots, planMode ? Object.values(planBySlot) : [], profileById);
  const groups = planMode
    ? jobGroups(Object.values(planBySlot), profileById, slotById)
    : live
      ? jobGroups(placedEntries, profileById, slotById)
      : [];
  // Live, lot selected (Sprint 10c): only areas with a blue or green slot keep their outline and
  // POD band; only the selected lot's export job keeps its outline.
  const focusMode = live && lotSelected;
  const relevantAreas = new Set(
    slots.filter((s) => highlight[s.id] === 'focus' || highlight[s.id] === 'allowed').map((s) => s.area)
  );
  const showArea = (id) => !focusMode || relevantAreas.has(id);
  const shownGroups = focusMode ? groups.filter((g) => g.job === focusJob && relevantAreas.has(slotById[g.slots[0]].area)) : groups;
  const destinations = [...new Set(Object.values(holders).flatMap((set) => [...set]))].sort();
  const sharedAreas = Object.entries(holders).filter(([, set]) => set.size > 1).map(([id]) => id);

  return (
    <div className={`floorplan ${live ? 'live-map' : ''}`}>
      <svg viewBox={vb} className="floorplan-svg" role="img" aria-label="Warehouse floor plan">
        <defs>
          <pattern id="hatch" width="1.2" height="1.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="1.2" stroke="#c9ccd6" strokeWidth="0.35" />
          </pattern>
          <marker id="ai-arrowhead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" className="ai-arrowhead" />
          </marker>
        </defs>

        {/* Truck-bay apron (north strip) — hidden in tally view */}
        {!tallyView && <rect x={0} y={0} width={building.width} height={building.dockWallY} className="apron" />}
        {!tallyView && Array.from({ length: dock.levellers + 1 }, (_, i) => (
          <line key={`st${i}`} x1={dock.x1 + i * stallW} y1={0.6} x2={dock.x1 + i * stallW} y2={dock.y} className="stall-line" />
        ))}
        {!tallyView && Array.from({ length: dock.levellers }, (_, i) => (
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

        {/* Dock marker — hidden in tally view */}
        {!tallyView && <line x1={dock.x1} y1={dock.y} x2={dock.x2} y2={dock.y} className="dock-line" />}
        {!tallyView && (
          <g className="dock-label">
            <rect x={38} y={4.2} width={23} height={3.6} rx={1.8} />
            <text x={49.5} y={6.75} textAnchor="middle" fontSize={1.6} fontWeight="700">▼ DOCK · truck bays</text>
          </g>
        )}

        {/* Non-allocatable areas — hidden in tally view */}
        {!tallyView && areas.filter((a) => !ZONE_TYPES[a.type].allocatable).map((a) => (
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
          const lastPlaced = live && s.placed?.length ? s.placed[s.placed.length - 1] : null;
          const prof = plan ? profileById[plan.lotId] : lastPlaced ? profileById[lastPlaced.lotId] : null;
          const tags = prof?.tags ?? null;
          const hl = highlight[s.id]; // live: 'focus' | 'suggest' | 'allowed' | 'current' | 'eligible'
          // Live colours (Sprint 10c / 13). Lot selected: green = recommended, white = offered,
          // everything else black with no text. No lot selected (overview mode, Sprint 13): white =
          // has cargo, green = completely empty; tapping shows contents. Find mode: amber for
          // matched slots, overview colours for the rest.
          const full = s.status === 'occupied' || s.status === 'blocked';
          const hasCargo = s.status === 'occupied' || s.status === 'partial' || s.status === 'blocked';
          const ownHere = live && !lotSelected && ownLotIds && (s.placed ?? []).some((p) => ownLotIds.has(p.lotId));
          const overview = live && !lotSelected; // overview mode: no lot being placed
          const lvBase = !live ? ''
            : hl === 'found' ? 'lv-found' // Sprint 12: find mode
            : hl === 'focus' ? 'lv-rec'
            : hl === 'allowed' ? 'lv-offer'
            : overview ? (hasCargo ? 'lv-occupied' : 'lv-empty') // Sprint 13: overview
            : lotSelected || full ? 'lv-full' // placing mode: everything not offered is black
            : 'lv-open';
          const blank = live && lvBase === 'lv-full' && hl !== 'current' && !ownHere;
          const lv = `${lvBase}${live && hl === 'current' ? ' lv-current' : ''}${blank ? ' lv-blank' : ''}`;
          const plainLive = live && (hl === 'focus' || hl === 'allowed' || hl === 'found' || (!ownHere && hl !== 'current'));
          const lines = lastPlaced && !plainLive
            ? [
                { t: s.id, max: 1.0, bold: true },
                { t: tags[0], max: 1.0, bold: true, cls: 'slot-cont' },
                { t: tags[1], max: 0.85, cls: 'slot-cont2' },
                { t: `✓ Placed ${fmt(lastPlaced.at)}${s.placed.length > 1 ? ` (+${s.placed.length - 1})` : ''}`, max: 0.85, cls: 'slot-sub' },
              ]
            : plan
            ? [
                { t: s.id, max: 1.0, bold: true },
                { t: tags[0], max: 1.0, bold: true, cls: 'slot-cont' },
                { t: tags[1], max: 0.85, cls: 'slot-cont2' },
                {
                  t: plan.overwritten ? '✎ Overwritten' : plan.status === 'approved' ? '✓ Approved' : plan.slotIssue ? 'Slot unavailable' : plan.reason.short,
                  max: 0.85,
                  cls: 'slot-sub',
                },
              ]
            : [
                { t: s.id, max: 1.15, bold: true },
                { t: slotSub(s, live), max: 1.0, cls: 'slot-sub' },
              ];
          return (
            <g
              key={s.id}
              className={`slot st-${plan ? plan.status : lastPlaced ? 'placed' : s.status} ${lv} ${hl && !live ? `hl-${hl}` : ''} ${picking && hl !== 'eligible' ? 'dimmed' : ''} ${pk ? `pick-${pk.kind}` : ''} ${pk?.conflict ? 'pick-swap' : ''} ${pk?.target ? 'pick-target' : ''} ${selected ? 'selected' : ''} ${plan?.slotIssue ? 'slot-issue' : ''} ${plan?.overwritten ? 'overwritten' : ''} ${interactive ? 'clickable' : ''} ${area.openQuestion ? 'open-q' : ''}`}
              onClick={interactive && onSlotClick ? () => onSlotClick(s.id) : undefined}
            >
              <title>
                {`${s.id} · ${ZONE_TYPES[s.zone].label}\n${statusLabel(s)}\nMax ${s.maxCbm} CBM · ≈ ${s.approxM2} m²`}
                {lastPlaced ? `\nPlaced today: ${s.placed.map((p) => profileById[p.lotId]?.tag ?? p.lotId).join(', ')}` : ''}
                {plan ? `\n${plan.status === 'approved' ? 'Approved' : 'Proposed'}: ${prof?.tag ?? plan.lotId}\n${plan.reason.text}` : ''}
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
              {!blank && <SlotLabel s={s} lines={lines} />}
              {s.corrected && (
                <path d={`M ${s.x + s.w - 2} ${s.y} L ${s.x + s.w} ${s.y} L ${s.x + s.w} ${s.y + 2} Z`} className="corrected-mark" />
              )}
              {renderSlotExtra && renderSlotExtra(s, plan)}
            </g>
          );
        })}

        {/* Area outlines (group slots visually) */}
        {areas.filter((a) => ZONE_TYPES[a.type].allocatable && showArea(a.id)).map((a) => (
          <rect key={`o${a.id}`} x={a.x} y={a.y} width={a.w} height={a.h} className={`area-outline ${a.openQuestion ? 'open-q' : ''}`} />
        ))}

        {/* Live: the area of the suggested slot for the lot in hand. */}
        {focusArea && areaById[focusArea] && (() => {
          const a = areaById[focusArea];
          return <rect x={a.x - 0.45} y={a.y - 0.45} width={a.w + 0.9} height={a.h + 0.9} rx={0.6} className="area-focus" />;
        })()}

        {/* Destination band per area: which final destination(s) hold it (rule 3). */}
        {areas.filter((a) => holders[a.id] && showArea(a.id)).map((a) => {
          const ds = [...holders[a.id]].sort();
          const bh = BAND_H;
          const shared = ds.length > 1;
          const tagW = shared ? Math.min(3.4, a.w * 0.25) : 0;
          const segW = (a.w - tagW) / ds.length;
          return (
            <g key={`d${a.id}`} className={`area-dest ${ds.length > 1 ? 'shared' : ''}`}>
              <title>{ds.length > 1 ? `${a.id}: shared by ${ds.join(' and ')} (no other area had room)` : `${a.id}: held by ${ds[0]} for the day`}</title>
              {shared && (
                <g>
                  <rect x={a.x} y={a.y + a.h - bh} width={tagW} height={bh} className="band-shared" />
                  <text x={a.x + tagW / 2} y={a.y + a.h - bh / 2} textAnchor="middle" dominantBaseline="central" fontSize={fit('SHARED', tagW - 0.3, 0.8)}>
                    SHARED
                  </text>
                </g>
              )}
              {ds.map((d, i) => (
                <g key={d}>
                  <rect x={a.x + tagW + i * segW} y={a.y + a.h - bh} width={segW} height={bh} fill={destColor(d)} />
                  <text
                    x={a.x + tagW + i * segW + segW / 2}
                    y={a.y + a.h - bh / 2}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={fit(d, segW - 0.4, 0.85)}
                  >
                    {d}
                  </text>
                </g>
              ))}
              {shared && <rect x={a.x} y={a.y} width={a.w} height={a.h} className="area-shared-outline" />}
            </g>
          );
        })}

        {/* Export-job groups: the job's adjacent slots, outlined and labelled. */}
        {shownGroups.map((g) => {
          const label = `Job# ${g.job}${g.split ? ' (split)' : ''}`;
          const tw = label.length * 0.52 + 1;
          return (
            <g key={`j${g.job}${g.slots[0]}`} className={`job-group ${g.split ? 'split' : ''}`}>
              <title>{`Export job ${g.job}: ${g.slots.join(', ')}${g.split ? ' (the job is split: not all its lots are next to each other)' : ''}`}</title>
              <rect x={g.x + 0.15} y={g.y + 0.15} width={g.w - 0.3} height={g.h - 0.3} className="job-outline" />
              <rect x={g.x + g.w / 2 - tw / 2} y={g.y - 1.75} width={tw} height={1.6} rx={0.8} className="job-tag" />
              <text x={g.x + g.w / 2} y={g.y - 0.95} textAnchor="middle" dominantBaseline="central" fontSize={0.95} className="job-tag-text">
                {label}
              </text>
            </g>
          );
        })}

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

      {live ? (
        // Live legends: lot selected → three placing colours; find mode → found + overview;
        // overview (Sprint 13) → has cargo / empty.
        <div className="map-legend live-legend">
          {findMode ? (
            <>
              <span><i className="lg lg-found" /> Found</span>
              <span><i className="lg lg-occupied" /> Has cargo</span>
              <span><i className="lg lg-empty" /> Empty</span>
            </>
          ) : lotSelected ? (
            <>
              <span><i className="lg lg-rec" /> Recommended</span>
              <span><i className="lg lg-offer" /> Can go here</span>
              <span><i className="lg lg-full" /> Not available</span>
            </>
          ) : (
            <>
              <span><i className="lg lg-occupied" /> Has cargo</span>
              <span><i className="lg lg-empty" /> Empty</span>
            </>
          )}
        </div>
      ) : (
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
        {planMode && Object.values(planBySlot).some((a) => profileById[a.lotId] && !profileById[a.lotId].destination) && <span><i className="lg-warn">⚠</i> No final destination</span>}
        {groups.length > 0 && <span><i className="lg lg-job" /> Export job group</span>}
        {destinations.length > 0 && (
          <span className="legend-dests">
            Area held by:
            {destinations.map((d) => (
              <span key={d} className="dest-chip" style={{ background: destColor(d) }}>{d}</span>
            ))}
            {sharedAreas.length > 0 && <span className="dim"> · shared: {sharedAreas.join(', ')}</span>}
          </span>
        )}
        {aiOverlay && <span><i className="lg lg-ai" /> AI suggestion</span>}
        {aiOverlay && aiOverlay.problems.length > 0 && <span><i className="lg lg-ai-problem" /> Reported problem</span>}
        <span className="legend-zones">
          CB Cargo Bay · 2TR 2 Tier Rack · ODD Odd Size · LL Long Length · LC Local Cargo
        </span>
      </div>
      )}
    </div>
  );
}
