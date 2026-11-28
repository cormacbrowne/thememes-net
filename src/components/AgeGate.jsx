import { useEffect, useId, useState } from 'react';
import {
  AGE_GATE_COPY as COPY,
  confirmOver16,
  declareAge,
  declareVegasAge,
  getAgeStatus,
  getVegasStatus
} from '../utils/ageGate';
import './AgeGate.css';

/**
 * T-030 (D-010 D2/D3): neutral self-declared age question.
 *   variant 'account' → 16+ (sign-up and first upload); variant 'vegas' → 18+ (Vegas Room);
 *   variant 'comment' → one-time "I'm 16 or over" confirmation before the first comment.
 * Account and Vegas ask for the age as a number so the question does not nudge.
 * Only yes/no answers and the time are stored (src/utils/ageGate.js), never the age.
 * onPass() runs after a passing answer; onCancel closes the gate.
 * `modal` wraps it in the standard backdrop; otherwise it renders inline.
 */
export default function AgeGate({ variant = 'account', onPass, onCancel, modal = false }) {
  const isVegas = variant === 'vegas';
  const isComment = variant === 'comment';
  const inputId = useId();
  const titleId = `${inputId}-title`;
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [state, setState] = useState(() => {
    const st = isVegas ? getVegasStatus() : getAgeStatus();
    return st.status === 'locked' || st.status === 'refused' ? 'refused' : 'ask';
  });

  const submit = (e) => {
    e.preventDefault();
    const res = isVegas ? declareVegasAge(value) : declareAge(value);
    if (res.status === 'invalid') {
      setError(COPY.invalid);
      return;
    }
    if (res.status === 'ok') {
      onPass?.();
      return;
    }
    setState('refused');
  };

  const answerComment = (over16) => {
    const res = confirmOver16(over16);
    if (res.status === 'ok') {
      onPass?.();
      return;
    }
    setState('refused');
  };

  const body =
    state !== 'refused' && isComment ? (
      <div className="tm-age-gate" data-testid="age-gate-comment">
        <h2 id={titleId} className="tm-age-gate-title">{COPY.commentTitle}</h2>
        <p className="tm-age-gate-body">{COPY.commentBody}</p>
        <div className="tm-age-gate-actions">
          <button type="button" className="tm-btn tm-btn-primary" onClick={() => answerComment(true)}>
            {COPY.over16}
          </button>
          <button type="button" className="tm-btn" onClick={() => answerComment(false)}>
            {COPY.under16}
          </button>
        </div>
      </div>
    ) : state === 'refused' ? (
      <div className="tm-age-gate" role="alert" data-testid="age-gate-refused">
        <h2 id={titleId} className="tm-age-gate-title">{isVegas ? COPY.vegasTitle : COPY.refusedTitle}</h2>
        <p className="tm-age-gate-body">{isVegas ? COPY.refusedVegas : COPY.refusedAccount}</p>
        {onCancel && (
          <button type="button" className="tm-btn" onClick={onCancel}>
            OK
          </button>
        )}
      </div>
    ) : (
      <form className="tm-age-gate" onSubmit={submit} data-testid={`age-gate-${variant}`}>
        <h2 id={titleId} className="tm-age-gate-title">{isVegas ? COPY.vegasTitle : COPY.accountTitle}</h2>
        <p className="tm-age-gate-body">{isVegas ? COPY.vegasBody : COPY.accountBody}</p>
        <label className="tm-age-gate-label" htmlFor={inputId}>
          {COPY.label}
        </label>
        <input
          id={inputId}
          className="tm-input tm-age-gate-input"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={3}
          autoComplete="off"
          autoFocus={modal}
          value={value}
          onChange={(e) => {
            setValue(e.target.value.replace(/[^0-9]/g, ''));
            setError('');
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-err` : undefined}
        />
        {error && (
          <p id={`${inputId}-err`} className="tm-age-gate-error">
            {error}
          </p>
        )}
        <div className="tm-age-gate-actions">
          <button type="submit" className="tm-btn tm-btn-primary" disabled={!value}>
            {COPY.submit}
          </button>
          {onCancel && (
            <button type="button" className="tm-btn" onClick={onCancel}>
              {COPY.cancel}
            </button>
          )}
        </div>
      </form>
    );

  useEffect(() => {
    if (!modal || !onCancel) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, onCancel]);

  if (!modal) return body;
  return (
    <div className="tm-modal-backdrop" onClick={onCancel}>
      <div
        className="tm-modal tm-age-gate-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        {body}
      </div>
    </div>
  );
}
