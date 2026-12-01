import { useState, useEffect, useRef } from 'react';
import {
  REPORT_REASONS,
  REPORT_NOTE_MAX,
  SUPPORT_REASONS
} from '../../supabase/functions/_shared/moderationQueue.js';
import { isReportableHandle, isReportableId } from '../utils/reports';
import './ReportSheet.css';

function ReportSafetyLinks() {
  return (
    <nav className="tm-report-links" aria-label="Safety and rules links">
      <a href="/rules">📜 House Rules</a>
      <a href="/takedown">🚩 Takedown</a>
      <a href="/contact">✉️ Contact</a>
    </nav>
  );
}

/** T-030 (legal condition 5): support lines after Self-harm, Bullying or Involves a child reports. */
const SUPPORT_LINES = [
  { name: 'Childline', detail: '0800 1111', href: 'tel:08001111' },
  { name: 'Samaritans', detail: '116 123', href: 'tel:116123' },
  { name: 'Beat', detail: '0808 801 0677', href: 'tel:08088010677' },
  { name: 'Report Remove', detail: 'childline.org.uk', href: 'https://www.childline.org.uk/info-advice/bullying-abuse-safety/online-mobile-safety/remove-nude-image-shared-online/' },
  { name: 'CEOP', detail: 'ceop.police.uk', href: 'https://www.ceop.police.uk/Safety-Centre/' },
  { name: 'Emergency', detail: '999', href: 'tel:999' }
];

function ReportSupportLines() {
  return (
    <div className="tm-report-support" data-testid="report-support-lines">
      <p className="tm-report-support-title">Need to talk to someone? Free and private:</p>
      <ul>
        {SUPPORT_LINES.map((l) => (
          <li key={l.name}>
            <a href={l.href} target={l.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">
              <strong>{l.name}</strong> {l.detail}
            </a>
          </li>
        ))}
      </ul>
      <p className="tm-report-support-note">In an emergency, call 999.</p>
    </div>
  );
}

const TABBABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

function isRadioInput(el) {
  return Boolean(el && el.tagName === 'INPUT' && el.type === 'radio' && el.name);
}

function sameRadioGroup(a, b) {
  return isRadioInput(a) && isRadioInput(b) && a.name === b.name;
}

function getTabbableElements(root) {
  if (!root) return [];
  const all = Array.from(root.querySelectorAll(TABBABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement
  );
  const radioChoice = new Map();
  for (const el of all) {
    if (!isRadioInput(el)) continue;
    if (!radioChoice.has(el.name) || el.checked) {
      radioChoice.set(el.name, el);
    }
  }
  return all.filter((el) => !isRadioInput(el) || radioChoice.get(el.name) === el);
}

/**
 * Report sheet (task 33.5 + 2.6).
 * `target` = { kind: 'meme', meme }
 *          | { kind: 'comment', comment, meme }
 *          | { kind: 'battle_entry', entry, battle }
 *          | { kind: 'profile', handle }.
 */
export default function ReportSheet({ target, onClose, onSubmit, onHideForMe }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const firstRef = useRef(null);
  const sheetRef = useRef(null);
  const openerRef = useRef(null);

  useEffect(() => {
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    if (
      active &&
      typeof active.focus === 'function' &&
      active !== document.body &&
      !sheetRef.current?.contains(active)
    ) {
      openerRef.current = active;
    }
    const initial = firstRef.current || getTabbableElements(sheetRef.current)[0];
    initial?.focus();
    return () => {
      const opener = openerRef.current;
      if (opener && opener.isConnected && typeof opener.focus === 'function') {
        opener.focus();
      }
    };
  }, []);

  useEffect(() => {
    if (done) {
      firstRef.current?.focus();
    }
  }, [done]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const sheet = sheetRef.current;
      if (!sheet) return;
      const tabbables = getTabbableElements(sheet);
      if (tabbables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = tabbables[0];
      const last = tabbables[tabbables.length - 1];
      const active = document.activeElement;
      if (e.shiftKey) {
        if (!sheet.contains(active) || active === first || sameRadioGroup(active, first)) {
          e.preventDefault();
          last.focus();
        }
      } else if (!sheet.contains(active) || active === last || sameRadioGroup(active, last)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!target) return null;
  const kind = target.kind || 'meme';
  const reportable =
    kind === 'profile'
      ? isReportableHandle(target.handle)
      : kind === 'battle_entry'
        ? isReportableId(target.entry?.id)
        : kind === 'comment'
          ? isReportableId(target.comment?.id)
          : isReportableId(target.meme?.id);

  const label =
    kind === 'profile'
      ? `profile @${String(target.handle || '').replace(/^@+/, '')}`
      : kind === 'battle_entry'
        ? `caption entry by @${target.entry?.author_name || 'Anon'}`
        : kind === 'comment'
          ? `comment by @${target.comment?.author_name || 'Anon'}`
          : `"${String(target.meme?.title || 'this meme').slice(0, 40)}"`;

  const canHideLocally = kind !== 'profile' && typeof onHideForMe === 'function';

  const submit = async (e) => {
    e.preventDefault();
    if (!reason || busy) return;
    setBusy(true);
    setError('');
    const res = await onSubmit({ reason, note: note.trim() });
    setBusy(false);
    if (res?.ok) setDone({ ...res, reason });
    else setError(res?.message || 'Could not send the report.');
  };

  return (
    <div className="tm-report-backdrop" onClick={onClose} role="presentation">
      <div
        ref={sheetRef}
        className="tm-report-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tm-report-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tm-report-grab" aria-hidden="true" />
        {done ? (
          <div className="tm-report-done">
            <div className="tm-report-done-emoji">🛡️</div>
            <h2 id="tm-report-title">Thanks, report sent</h2>
            <p>
              {done.alreadyReported
                ? 'You had already reported this one. Our moderators will take a look.'
                : done.hidden
                ? 'It has been hidden for everyone while a moderator checks it.'
                : kind === 'profile'
                ? 'Our moderators will review this profile report.'
                : 'Our moderators will take a look. We have hidden it from your feed.'}
            </p>
            <button type="button" className="tm-report-primary" onClick={onClose} ref={firstRef}>
              Done
            </button>
            {SUPPORT_REASONS.includes(done.reason) && <ReportSupportLines />}
            <ReportSafetyLinks />
          </div>
        ) : (
          <form onSubmit={submit}>
            <h2 id="tm-report-title">🚩 Report {label}</h2>
            {reportable ? (
              <>
                <p className="tm-report-sub">What is wrong with it? Reports are private.</p>
                <div className="tm-report-reasons" role="radiogroup" aria-label="Reason">
                  {REPORT_REASONS.map((r, i) => (
                    <label key={r.id} className={`tm-report-reason${reason === r.id ? ' is-on' : ''}`}>
                      <input
                        type="radio"
                        name="tm-report-reason"
                        value={r.id}
                        checked={reason === r.id}
                        onChange={() => setReason(r.id)}
                        ref={i === 0 ? firstRef : undefined}
                      />
                      <span aria-hidden="true">{r.emoji}</span> {r.label}
                    </label>
                  ))}
                </div>
                {reason === 'me' && (
                  <p className="tm-report-warn">
                    Thank you. This is hidden straight away while a moderator checks it.
                  </p>
                )}
                {reason === 'child' && (
                  <p className="tm-report-warn">
                    Thank you. This is hidden straight away and checked first. Please do not share or
                    download it. If a child is in danger, contact the police.
                  </p>
                )}
                <textarea
                  className="tm-report-note"
                  placeholder="Anything else we should know? (optional)"
                  maxLength={REPORT_NOTE_MAX}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                />
                {error && <p className="tm-report-error" role="alert">{error}</p>}
                <button type="submit" className="tm-report-primary" disabled={!reason || busy}>
                  {busy ? 'Sending…' : 'Send report'}
                </button>
              </>
            ) : (
              <p className="tm-report-sub">
                {kind === 'profile'
                  ? 'That handle cannot be reported automatically. Use Takedown or Contact below if you need help.'
                  : 'This is a sample item from @TheMemesHQ, so it can’t be reported. You can hide it from your view instead.'}
              </p>
            )}
            {canHideLocally && (
              <>
                <div className="tm-report-divider"><span>or</span></div>
                <button
                  type="button"
                  className="tm-report-secondary"
                  onClick={() => {
                    onHideForMe(target);
                    onClose();
                  }}
                  ref={reportable ? undefined : firstRef}
                >
                  🙈 Just hide it for me (no report)
                </button>
              </>
            )}
            <button
              type="button"
              className="tm-report-cancel"
              onClick={onClose}
              ref={!reportable && !canHideLocally ? firstRef : undefined}
            >
              Cancel
            </button>
            <ReportSafetyLinks />
          </form>
        )}
      </div>
    </div>
  );
}
