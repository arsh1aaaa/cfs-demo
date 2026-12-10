import { useEffect, useRef, useState } from 'react';
import { useAppState } from '../../state/AppState.jsx';
import { containerProfile, slotEligibility } from '../../engine/rules.js';
import { respond, promptChips } from '../../ai/respond.js';
import { IconSpark, IconSend, IconCheck } from '../Icons.jsx';

// Plan-level "Ask AI" box (Sprint 4). Simulated: see src/ai/. The reviewer describes a problem in
// floor language; each response shows what the AI understood, what it checked and what it
// suggests. Nothing moves until a card is accepted.

let seq = 0;
const STAGE_MS = [600, 1500]; // understood → checking → suggestion

const defaultCard = { status: 'open', chosen: 0, showAlts: false };

// Can this card's chosen option still be applied to the current plan? Returns a message if not.
export function cardProblem(card, chosen, plan, containers) {
  const a = plan.assignments.find((x) => x.containerId === card.containerId);
  const current = a?.slotId ?? null;
  if (current !== card.fromSlotId) return `${card.containerId} has moved since this suggestion (now ${current ?? 'not placed'}). Ask again for a fresh one.`;
  const opt = card.options[chosen];
  if (!opt) return null;
  const holder = plan.assignments.find((x) => x.slotId === opt.slotId);
  if (holder && holder.containerId !== card.containerId) return `${opt.slotId} has since been given to ${holder.containerId}. Pick an alternative or ask again.`;
  const slot = plan.slots.find((s) => s.id === opt.slotId);
  const profile = containerProfile(containers.find((c) => c.id === card.containerId));
  const e = slotEligibility(profile, slot, undefined);
  if (!e.ok) return `${opt.slotId} can no longer take it: ${e.why.charAt(0).toLowerCase()}${e.why.slice(1)}. Pick an alternative or ask again.`;
  return null;
}

// The map overlay for the focused card (or focused info response).
export function overlayFor(ai, focusedId, plan, containers) {
  if (!focusedId) return null;
  for (const entry of ai.entries) {
    if (entry.stage < 2) continue;
    const r = entry.response;
    if (focusedId === entry.id) return r.problemSlots.length ? { from: null, to: null, alts: [], problems: r.problemSlots } : null;
    const card = r.cards.find((c) => c.id === focusedId);
    if (!card) continue;
    const st = { ...defaultCard, ...ai.cards[card.id] };
    if (st.status !== 'open') return null;
    const opt = card.options[st.chosen];
    const ok = opt && !cardProblem(card, st.chosen, plan, containers);
    return {
      from: card.fromSlotId,
      to: ok ? opt.slotId : null,
      alts: ok && st.showAlts ? card.options.filter((_, i) => i !== st.chosen).map((o) => o.slotId) : [],
      problems: r.problemSlots,
    };
  }
  return null;
}

export default function AskAIPanel({ context, setContext, focusedId, setFocusedId, inputRef, onAccept, onManual, onOpenContainer }) {
  const { state, dispatch } = useAppState();
  const { ai, plan, data } = state;
  const [text, setText] = useState('');
  const timers = useRef([]);
  const convoRef = useRef(null);
  const busy = ai.entries.some((e) => e.stage < 2);

  // Timers don't survive leaving the Plan view: reveal anything left half-way.
  useEffect(() => {
    ai.entries.filter((e) => e.stage < 2).forEach((e) => dispatch({ type: 'AI_STAGE', id: e.id, stage: 2 }));
    return () => timers.current.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lastStage = ai.entries.length ? `${ai.entries.length}:${ai.entries[ai.entries.length - 1].stage}` : '';
  useEffect(() => {
    const el = convoRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastStage]);

  const submit = (raw, ctx = context) => {
    const message = raw.trim();
    if (!message || busy) return;
    const id = `ai${++seq}`;
    const response = respond(message, { data, plan, corrections: state.corrections, context: ctx, id });
    dispatch({ type: 'AI_ADD', entry: { id, message, stage: 0, response, context: ctx } });
    if (response.reports.length) dispatch({ type: 'REPORT_SLOTS', reports: response.reports });
    timers.current.push(setTimeout(() => dispatch({ type: 'AI_STAGE', id, stage: 1 }), STAGE_MS[0]));
    timers.current.push(
      setTimeout(() => {
        dispatch({ type: 'AI_STAGE', id, stage: 2 });
        const first = response.cards.find((c) => c.options.length) ?? null;
        setFocusedId(first ? first.id : response.problemSlots.length ? id : null);
      }, STAGE_MS[1])
    );
    setText('');
    setContext(null);
  };

  const cardState = (id) => ({ ...defaultCard, ...ai.cards[id] });
  const setCard = (cardId, patch) => dispatch({ type: 'AI_CARD', cardId, patch });

  // After a card is closed (accepted / dismissed / refined), focus the next open card of the same reply.
  const focusNext = (entry, closedId) => {
    const next = entry.response.cards.find((c) => c.id !== closedId && cardState(c.id).status === 'open' && c.options.length);
    setFocusedId(next ? next.id : null);
  };

  const chips = promptChips(plan);

  return (
    <section className="ai-panel" id="ask-ai">
      <div className="ai-head">
        <span className="ai-title"><IconSpark size={15} /> Ask AI</span>
        <span className="ai-sub">
          Describe a problem on the floor in your own words: a slot, an area or a container. The AI reads it, the rules engine checks what's allowed, and you decide.
        </span>
      </div>

      {ai.entries.length > 0 && (
        <div className="ai-convo" ref={convoRef}>
          {ai.entries.map((entry) => (
            <div key={entry.id} className="ai-turn">
              <div className="ai-user">
                {entry.context && <span className="ai-ctx-tag">{entry.context.refine ? 'Refining' : 'About'} {entry.context.containerId}</span>}
                {entry.message}
              </div>
              <Reply
                entry={entry}
                plan={plan}
                containers={data.containers}
                cardState={cardState}
                focusedId={focusedId}
                onFocus={setFocusedId}
                chips={chips}
                onChip={(c) => submit(c, null)}
                busy={busy}
                actions={{
                  choose: (card, i) => { setCard(card.id, { chosen: i }); setFocusedId(card.id); },
                  toggleAlts: (card) => { setCard(card.id, { showAlts: !cardState(card.id).showAlts }); setFocusedId(card.id); },
                  accept: (card) => {
                    const st = cardState(card.id);
                    const opt = card.options[st.chosen];
                    onAccept(card, opt);
                    setCard(card.id, { status: 'accepted', acceptedSlot: opt.slotId });
                    focusNext(entry, card.id);
                  },
                  dismiss: (card) => { setCard(card.id, { status: 'dismissed' }); focusNext(entry, card.id); },
                  refine: (card) => {
                    const prev = entry.context?.refine && entry.context.containerId === card.containerId ? entry.context.exclude : [];
                    setContext({ containerId: card.containerId, refine: true, exclude: [...new Set([...prev, ...card.options.map((o) => o.slotId)])] });
                    setCard(card.id, { status: 'refined' });
                    focusNext(entry, card.id);
                    inputRef.current?.focus();
                  },
                  manual: (card) => onManual(card.containerId),
                  open: (card) => onOpenContainer(card.containerId),
                }}
              />
            </div>
          ))}
        </div>
      )}

      <form
        className="ai-input"
        onSubmit={(e) => {
          e.preventDefault();
          submit(text);
        }}
      >
        {context && (
          <span className="ai-ctx-tag">
            {context.refine ? 'Refining' : 'About'} {context.containerId}
            <button type="button" className="ai-ctx-x" onClick={() => setContext(null)} aria-label="Clear container">×</button>
          </span>
        )}
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            context
              ? context.refine
                ? `What should change? e.g. "closer to the dock", "not in CB", "somewhere else"`
                : `What's the issue with ${context.containerId}? e.g. "needs to be closer to the dock"`
              : 'e.g. "CB2-03 is wet" or "forklift is down at 2TR2"'
          }
          aria-label="Ask AI"
        />
        <button className="btn btn-primary" type="submit" disabled={busy || !text.trim()}>
          <IconSend size={13} /> Ask
        </button>
      </form>
      <div className="ai-chips">
        <span className="dim">Try:</span>
        {chips.map((c) => (
          <button key={c} className="ai-chip" disabled={busy} onClick={() => submit(c, null)}>{c}</button>
        ))}
      </div>
    </section>
  );
}

function Reply({ entry, plan, containers, cardState, focusedId, onFocus, chips, onChip, busy, actions }) {
  const r = entry.response;

  if (entry.stage === 0) {
    return <div className="ai-reply ai-thinking"><span className="ai-dots"><i /><i /><i /></span> Reading your message…</div>;
  }

  const sim = <div className="ai-sim">Simulated AI response</div>;

  if (r.kind === 'declined' || r.kind === 'fallback') {
    if (entry.stage < 2) return <div className="ai-reply ai-thinking"><span className="ai-dots"><i /><i /><i /></span> Thinking…</div>;
    return (
      <div className={`ai-reply ai-note ${r.kind}`}>
        <p>{r.text}</p>
        <div className="ai-chips inline">
          {chips.map((c) => <button key={c} className="ai-chip" disabled={busy} onClick={() => onChip(c)}>{c}</button>)}
        </div>
        {sim}
      </div>
    );
  }

  const multi = r.cards.length > 1;
  const understood = (
    <div className="ai-section">
      <div className="ai-label">What I understood</div>
      <ul>{r.understood.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </div>
  );

  if (entry.stage === 1) {
    return (
      <div className="ai-reply">
        <div className="ai-card">{understood}
          <div className="ai-thinking"><span className="ai-dots"><i /><i /><i /></span> Checking candidate slots against the rules…</div>
        </div>
      </div>
    );
  }

  if (r.kind === 'info') {
    return (
      <div className={`ai-reply ${focusedId === entry.id ? 'focused' : ''}`} onClick={() => onFocus(entry.id)}>
        <div className="ai-card">
          {understood}
          <div className="ai-section"><div className="ai-label">My suggestion</div><p className="ai-text">{r.text}</p></div>
          {sim}
        </div>
      </div>
    );
  }

  return (
    <div className="ai-reply">
      {multi && <div className="ai-card ai-shared">{understood}<div className="ai-text dim">One card per affected container, each accepted separately.</div></div>}
      <div className={multi ? 'ai-card-grid' : ''}>
        {r.cards.map((card) => (
          <SuggestionCard
            key={card.id}
            card={card}
            st={cardState(card.id)}
            understood={multi ? null : understood}
            problem={cardProblem(card, cardState(card.id).chosen, plan, containers)}
            focused={focusedId === card.id}
            onFocus={() => onFocus(card.id)}
            actions={actions}
            sim={sim}
          />
        ))}
      </div>
    </div>
  );
}

function SuggestionCard({ card, st, understood, problem, focused, onFocus, actions, sim }) {
  const opt = card.options[st.chosen];
  const head = (
    <div className="ai-card-head">
      Suggestion for <strong>{card.containerId}</strong>
      {card.position && <span className="dim"> · {card.position}</span>}
    </div>
  );

  if (st.status === 'accepted') {
    return (
      <div className="ai-card done">
        {head}
        <p className="ai-done"><IconCheck size={13} /> Accepted. {card.containerId} moved {card.fromSlotId ? `${card.fromSlotId} → ` : 'to '}<strong>{st.acceptedSlot}</strong>. It's back to proposed: approve it in the Reviewer panel.</p>
        <button className="link-btn" onClick={() => actions.open(card)}>Open in Reviewer</button>
        {sim}
      </div>
    );
  }
  if (st.status === 'dismissed' || st.status === 'refined') {
    return (
      <div className="ai-card closed">
        {head}
        <p className="dim ai-text">{st.status === 'dismissed' ? 'Dismissed. Nothing was changed.' : 'Refining below. Nothing was changed.'}</p>
        {sim}
      </div>
    );
  }

  return (
    <div className={`ai-card ${focused ? 'focused' : ''}`} onClick={onFocus}>
      {head}
      {understood ?? (
        <div className="ai-section">
          <div className="ai-label">What I understood</div>
          <ul><li>{card.containerId} is planned in {card.fromSlotId}, which can't be used now.</li></ul>
        </div>
      )}
      <div className="ai-section">
        <div className="ai-label">What I checked</div>
        <ul>{card.checked.map((l, i) => <li key={i}>{l}</li>)}</ul>
      </div>
      <div className="ai-section ai-suggest">
        <div className="ai-label">My suggestion</div>
        {card.none ? (
          <>
            <p className="ai-text">{card.none}</p>
            <div className="ai-actions" onClick={(e) => e.stopPropagation()}>
              {card.noSpace ? (
                <button className="btn btn-primary" onClick={() => actions.open(card)}>Open in Reviewer</button>
              ) : (
                <button className="btn btn-primary" onClick={() => actions.manual(card)}>Do it manually</button>
              )}
              <button className="btn" onClick={() => actions.refine(card)}>Refine</button>
              <button className="btn" onClick={() => actions.dismiss(card)}>Dismiss</button>
            </div>
          </>
        ) : (
          <>
            <div className="ai-move">
              {card.fromSlotId ? <><span className="ai-from">{card.fromSlotId}</span> → </> : 'Place in '}
              <strong className="ai-to">{opt.slotId}</strong>
            </div>
            <p className="ai-text">{opt.text}.</p>
            <p className="ai-pass"><IconCheck size={12} /> Passed the rules check: zone, fits slot, no import/export mix. Doesn't displace any container.</p>
            {st.showAlts && card.options.length > 1 && (
              <div className="ai-alts" onClick={(e) => e.stopPropagation()}>
                {card.options.map((o, i) => (
                  <button key={o.slotId} className={`ai-alt-item ${i === st.chosen ? 'on' : ''}`} onClick={() => actions.choose(card, i)}>
                    <strong>{o.slotId}</strong>{i === 0 ? <span className="flag flag-lcl">Best</span> : null}
                    <span className="dim"> {o.text}</span>
                  </button>
                ))}
              </div>
            )}
            {problem && <p className="ai-stale">{problem}</p>}
            <div className="ai-actions" onClick={(e) => e.stopPropagation()}>
              <button className="btn btn-primary" disabled={!!problem} onClick={() => actions.accept(card)}>
                <IconCheck size={13} /> Accept
              </button>
              {card.options.length > 1 && (
                <button className="btn" onClick={() => actions.toggleAlts(card)}>
                  {st.showAlts ? 'Hide alternatives' : `Show alternatives (${card.options.length - 1})`}
                </button>
              )}
              <button className="btn" onClick={() => actions.refine(card)}>Refine</button>
              <button className="btn" onClick={() => actions.manual(card)}>Do it manually</button>
              <button className="btn" onClick={() => actions.dismiss(card)}>Dismiss</button>
            </div>
          </>
        )}
      </div>
      {sim}
    </div>
  );
}
