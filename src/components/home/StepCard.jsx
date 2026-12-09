import { IconLock, IconCheck } from '../Icons.jsx';

// status: 'locked' | 'ready' | 'running' | 'ran' | 'confirmed'
export default function StepCard({
  n, title, description, status, actionLabel, runningLabel, lockedHint,
  actionDisabled, actionDisabledHint, onRun, footer, children,
}) {
  const locked = status === 'locked';
  const showRun = status === 'ready' || status === 'running';

  return (
    <section className={`step-card st-${status}`} aria-disabled={locked}>
      <header className="step-head">
        <span className="step-badge">{status === 'confirmed' ? <IconCheck size={14} /> : n}</span>
        <div className="step-titles">
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <div className="step-action">
          {locked && <span className="locked-hint"><IconLock size={13} /> {lockedHint}</span>}
          {showRun && (
            <button
              className="btn btn-primary"
              disabled={status === 'running' || actionDisabled}
              title={actionDisabled ? actionDisabledHint : undefined}
              onClick={onRun}
            >
              {status === 'running' ? <><span className="spinner" /> {runningLabel}</> : actionLabel}
            </button>
          )}
          {status === 'ran' && <span className="status-pill pending">Awaiting your confirmation</span>}
          {status === 'confirmed' && <span className="status-pill done">Confirmed</span>}
        </div>
      </header>
      {!locked && actionDisabled && actionDisabledHint && (
        <div className="step-body muted-note">{actionDisabledHint}</div>
      )}
      {children && <div className="step-body">{children}</div>}
      {footer && <div className={`step-foot ${status === 'confirmed' ? 'done' : ''}`}>{footer}</div>}
    </section>
  );
}
