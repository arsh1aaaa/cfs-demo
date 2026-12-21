import { AREAS, SLOTS, ZONE_TYPES } from '../data/layout.js';
import { SectionBar } from './Shell.jsx';

// Sprint 5: read-only list of the active allocation rules, in the order the engine applies them
// (src/engine/rules.js). No editing controls: self-service rule configuration is out of scope.

const RULES = [
  {
    name: 'Zone eligibility',
    body: (
      <>
        <ul className="rule-points">
          <li>Long-length cargo → <strong>Long Length Storage (LL)</strong></li>
          <li>Over-height / odd-size cargo → <strong>Odd Size (ODD)</strong></li>
          <li>Local cargo (final destination Singapore) → <strong>Local Cargo (LC)</strong></li>
          <li>All other cargo → <strong>Cargo Bay (CB)</strong> or <strong>2 Tier Rack (2TR)</strong></li>
        </ul>
        <p>
          A lot with mixed cargo follows its most restrictive booking. Staging, kiosks, high-risk
          storage and the office are not allocation targets.
        </p>
      </>
    ),
  },
  {
    name: 'Lot fits slot',
    body: (
      <p>
        Each cargo lot takes one slot that can hold it (by CBM), using the latest slot state: the system
        reading, the clerk's corrections and everything placed so far today. Cargo for different final
        destinations never shares a slot, and cargo with no final destination never goes into a partly filled slot.
      </p>
    ),
  },
  {
    name: 'Destination & job grouping',
    body: (
      <>
        <p>
          Each area (CB1, 2TR2 …) is held by one <strong>final destination</strong>: cargo already there
          holds it, and the first lot placed in an unclaimed area claims it. A lot goes, in order of preference:
        </p>
        <ol className="rule-points">
          <li>next to the rest of its <strong>export job</strong>, in an area its destination holds;</li>
          <li>anywhere in an area its destination already holds;</li>
          <li>in an area no destination holds yet;</li>
          <li>only if nothing else fits, in another destination's area. The map marks that area as <strong>shared</strong>.</li>
        </ol>
        <p>
          Transshipment cargo whose export job isn't opened yet still goes to its destination's area, without a job
          group. Cargo with no final destination is placed by cargo type only and never claims an area.
        </p>
      </>
    ),
  },
  {
    name: 'Tie-breaker between suitable slots',
    placeholder: true,
    body: (
      <p>
        Placeholder, <strong>“to be defined with users”</strong>. For now the prototype picks the closest fit
        (least spare CBM), then the lowest slot id.
      </p>
    ),
  },
];

export default function RulesView() {
  const zones = Object.entries(ZONE_TYPES).map(([type, z]) => ({
    type,
    ...z,
    areas: AREAS.filter((a) => a.type === type).length,
    slots: SLOTS.filter((s) => s.zone === type).length,
  }));

  return (
    <div className="page">
      <SectionBar title="Active allocation rules" tone="green" right={<span>Read-only</span>} />
      <div className="panel">
        <p className="framing-caption">
          When a container starts unstuffing, the rules engine applies these in order to each of its cargo lots (the bookings of one incoming container that share a final destination and export job) and suggests one slot per lot. “Why this slot?” names the rule that decided it.
        </p>
        <ol className="rules-list">
          {RULES.map((r, i) => (
            <li key={r.name} className="rule-item">
              <span className="rule-num">{i + 1}</span>
              <div className="rule-content">
                <div className="rule-name">
                  {r.name}
                  {r.placeholder && <span className="flag flag-warn">Placeholder</span>}
                </div>
                {r.body}
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="rules-zones">
        <SectionBar title="Zones on the floor plan" tone="pink" />
        <div className="table-wrap flush">
          <table className="grid-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Zone</th>
                <th className="num">Areas</th>
                <th className="num">Slots</th>
                <th>Allocation target</th>
              </tr>
            </thead>
            <tbody>
              {zones.map((z) => (
                <tr key={z.type}>
                  <td><strong>{z.type}</strong></td>
                  <td>{z.label}</td>
                  <td className="num">{z.areas}</td>
                  <td className="num">{z.allocatable ? z.slots : '–'}</td>
                  <td>{z.allocatable ? 'Yes' : <span className="dim">No, drawn for orientation only</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted-note rules-foot">Rules can't be edited here. Changing them is outside this prototype.</p>
      </div>
    </div>
  );
}
