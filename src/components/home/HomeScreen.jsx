import { useEffect, useRef } from 'react';
import { useAppState } from '../../state/AppState.jsx';
import { dataFlags } from '../../data/derive.js';
import { SectionBar } from '../Shell.jsx';
import { IconArrowDown, IconCheck } from '../Icons.jsx';
import StepCard from './StepCard.jsx';
import ShipmentResult from './ShipmentResult.jsx';
import SpaceCheck from './SpaceCheck.jsx';
import AssignmentTable from '../plan/AssignmentTable.jsx';

const STEPS = [
  { key: 'retrieve', label: 'Retrieve & confirm data' },
  { key: 'verify', label: 'Verify & confirm space' },
  { key: 'generate', label: 'Generate allocation plan' },
];

function nextDayLabel() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function HomeScreen() {
  const { state, dispatch } = useAppState();
  const { steps, plan } = state;
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const run = (step, ms) => {
    dispatch({ type: 'STEP_RUNNING', step });
    timers.current.push(setTimeout(() => dispatch({ type: 'STEP_RAN', step }), ms));
  };

  const planDate = nextDayLabel();
  const flags = dataFlags(state.data.containers);
  const allAcked = flags.every((f) => state.acknowledgedFlags.includes(f.id));
  const correctionCount = state.correctionOrder.length;
  const showData = steps.retrieve === 'ran' || steps.retrieve === 'confirmed';
  const showSpace = steps.verify === 'ran' || steps.verify === 'confirmed';

  return (
    <div className="page">
      <SectionBar title={`Next-Day Allocation Planning · ${planDate}`} tone="green" />

      <div className="panel">
        <ol className="stepper">
          {STEPS.map((s, i) => (
            <li key={s.key} className={`stepper-item st-${steps[s.key]}`}>
              <span className="stepper-dot">{steps[s.key] === 'confirmed' || steps[s.key] === 'done' ? '✓' : i + 1}</span>
              <span className="stepper-label">{s.label}</span>
              {i < STEPS.length - 1 && <span className="stepper-line" />}
            </li>
          ))}
        </ol>
        <p className="framing-caption">
          Check the data and the space before generating. The plan is only as good as its inputs.
        </p>
      </div>

      <div className="steps">
        <StepCard
          n={1}
          title="Retrieve next day's shipment data"
          description={`Pull bookings and container details scheduled for ${planDate}, then confirm they look right.`}
          status={steps.retrieve}
          actionLabel="Retrieve data"
          runningLabel="Reading booking feed…"
          onRun={() => run('retrieve', 1300)}
          footer={
            steps.retrieve === 'ran' ? (
              <div className="confirm-row">
                <div className="ack-list">
                  {flags.length > 0 ? (
                    <>
                      <span className="ack-title">Acknowledge before continuing:</span>
                      {flags.map((f) => (
                        <label key={f.id} className="ack-item">
                          <input
                            type="checkbox"
                            checked={state.acknowledgedFlags.includes(f.id)}
                            onChange={() => dispatch({ type: 'TOGGLE_FLAG_ACK', id: f.id })}
                          />
                          {f.text}
                        </label>
                      ))}
                    </>
                  ) : (
                    <span className="ack-title">No data-quality flags.</span>
                  )}
                </div>
                <button
                  className="btn btn-primary"
                  disabled={!allAcked}
                  title={allAcked ? undefined : 'Acknowledge each flag first'}
                  onClick={() => dispatch({ type: 'CONFIRM_DATA' })}
                >
                  Confirm data
                </button>
              </div>
            ) : steps.retrieve === 'confirmed' ? (
              <span className="confirmed-note">
                <IconCheck size={13} /> Data confirmed
                {flags.length > 0 && ` · ${flags.length} flag${flags.length > 1 ? 's' : ''} acknowledged`}
              </span>
            ) : null
          }
        >
          {showData && <ShipmentResult containers={state.data.containers} />}
        </StepCard>

        <div className="step-arrow"><IconArrowDown size={16} /></div>

        <StepCard
          n={2}
          title="Verify available space"
          description="Check current occupancy on the floor plan, correct anything the system has wrong, then confirm."
          status={steps.verify}
          actionLabel="Verify space"
          runningLabel="Reading current warehouse state…"
          lockedHint="Unlocks once step 1 data is confirmed."
          onRun={() => run('verify', 1000)}
          footer={
            steps.verify === 'ran' ? (
              <div className="confirm-row">
                <span className="dim">
                  {correctionCount === 0
                    ? 'No corrections made. Confirm if the map matches the floor.'
                    : `${correctionCount} correction${correctionCount > 1 ? 's' : ''} applied. Plan generation will use the corrected space.`}
                </span>
                <button className="btn btn-primary" onClick={() => dispatch({ type: 'CONFIRM_SPACE' })}>
                  Confirm space is correct
                </button>
              </div>
            ) : steps.verify === 'confirmed' ? (
              <div className="confirm-row">
                <span className="confirmed-note">
                  <IconCheck size={13} /> Space confirmed
                  {correctionCount > 0 && ` with ${correctionCount} correction${correctionCount > 1 ? 's' : ''}`}
                </span>
                <span className="dim">
                  {plan
                    ? plan.recordedAt
                      ? 'Editing space discards the recorded plan. To change one location, overwrite it on the recorded plan instead.'
                      : 'Editing space discards the generated plan and any approvals.'
                    : ''}
                </span>
                <button className="btn" onClick={() => dispatch({ type: 'REOPEN_SPACE' })}>Edit space checks</button>
              </div>
            ) : null
          }
        >
          {showSpace && <SpaceCheck readOnly={steps.verify === 'confirmed'} />}
        </StepCard>

        <div className="step-arrow"><IconArrowDown size={16} /></div>

        <StepCard
          n={3}
          title="Generate allocation plan"
          description="Run the allocation rules against the confirmed data and corrected space, then propose a location for each cargo lot."
          status={steps.generate}
          actionLabel="Generate plan"
          runningLabel="Applying allocation rules…"
          lockedHint="Unlocks once step 2 space is confirmed."
          doneLabel="Plan generated"
          onRun={() => {
            dispatch({ type: 'STEP_RUNNING', step: 'generate' });
            timers.current.push(setTimeout(() => dispatch({ type: 'GENERATE_PLAN' }), 1200));
          }}
          footer={
            plan ? (
              <div className="confirm-row">
                {plan.recordedAt ? (
                  <span className="recorded-inline"><IconCheck size={13} /> Approved · Recorded in cFMS</span>
                ) : (
                  <span className="confirmed-note"><IconCheck size={13} /> Plan ready for review</span>
                )}
                <button className="btn btn-primary" onClick={() => dispatch({ type: 'NAVIGATE', view: 'plan' })}>
                  {plan.recordedAt ? 'Open recorded plan' : 'Open plan'}
                </button>
              </div>
            ) : null
          }
        >
          {plan && (
            <div className="result">
              <p className="summary-line">
                {state.data.lots.length} cargo lots from {state.data.containers.length} incoming containers: {plan.assignments.length} placed
                {plan.unallocated.length > 0
                  ? `, ${plan.unallocated.length} need${plan.unallocated.length === 1 ? 's' : ''} attention`
                  : ', none need attention'}.
              </p>
              <AssignmentTable lots={state.data.lots} plan={plan} />
              <p className="hint-line">
                Rules applied in order: zone eligibility → lot fits slot → destination &amp; job grouping → tie-breaker (placeholder, to be defined with users).
              </p>
            </div>
          )}
        </StepCard>
      </div>
    </div>
  );
}
