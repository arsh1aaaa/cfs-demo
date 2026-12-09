import { IconLock, IconCheck } from '../Icons.jsx';

// status: 'locked' | 'ready' | 'running' | 'ran' (awaiting confirmation) | 'confirmed' | 'done'
export default function StepCard({
  n, title, description, status, actionLabel, runningLabel, lockedHint, doneLabel = 'Confirmed',
  onRun, footer, children,
}) {
  const locked = status === 'locked';
  const showRun = status === 'ready' || status === 'running';
  const finished = status === 'confirmed' || status === 'done';

  return (
    <section className={`step-card st-${status}`} aria-disabled={locked}>
      <header className="step-head">
        <span className="step-badge">{finished ? <IconCheck size={14} /> : n}</span>
        <div className="step-titles">
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <div className="step-action">
          {locked && <span className="locked-hint"><IconLock size={13} /> {lockedHint}</span>}
          {showRun && (
            <button className="btn btn-primary" disabled={status === 'running'} onClick={onRun}>
              {status === 'running' ? <><span className="spinner" /> {runningLabel}</> : actionLabel}
            </button>
          )}
          {status === 'ran' && <span className="status-pill pending">Awaiting your confirmation</span>}
          {finished && <span className="status-pill done">{doneLabel}</span>}
        </div>
      </header>
      {children && <div className="step-body">{children}</div>}
      {footer && <div className={`step-foot ${finished ? 'done' : ''}`}>{footer}</div>}
    </section>
  );
}
