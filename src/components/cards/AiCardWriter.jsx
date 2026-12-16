import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../supabaseClient.js';
import { AI_IDEA_MAX, fetchAiCaptionQuota, requestAiCaptions } from '../../utils/aiCaption.js';
import { CARD_LIMITS } from '../../data/xmasCards.js';
import { sfx } from '../../utils/soundEngine.js';
import { checkTexts } from '../../../supabase/functions/_shared/textFilter.js';
import './AiCardWriter.css';

/* eslint-disable react-refresh/only-export-components */
export const RECIPIENT_PLACEHOLDER = '[NAME]';

export const AI_CARD_SLOTS = Object.freeze([
  'Top caption (setup)',
  'Bottom caption (punchline)',
  'Card message using [NAME]'
]);

export const AI_CARD_QUESTIONS = Object.freeze([
  {
    key: 'vibe',
    label: 'Recipient Vibe',
    choices: ['Best Friend', 'Exhausted Coworker', 'Sibling Rival', 'Group Chat']
  },
  {
    key: 'year',
    label: 'How 2026 Went',
    choices: ['Somehow Survived', 'Plot Twist Chaos', 'Locked In', 'Need A 3-Week Nap']
  },
  {
    key: 'disaster',
    label: 'Festive Disaster',
    choices: ['Burnt Roast', 'Tinsel Catastrophe', 'Secret Santa Socks', 'Forgot Batteries']
  },
  {
    key: 'energy',
    label: 'Card Energy',
    choices: ['Wholesome Neon', 'Deadpan Roast', 'Chaotic Goblin']
  }
]);

export const DEFAULT_AI_CARD_ANSWERS = Object.freeze({
  vibe: 'Best Friend',
  year: 'Somehow Survived',
  disaster: 'Burnt Roast',
  energy: 'Wholesome Neon'
});

const CACHE_PREFIX = 'tm_ai_card_cache_v1:';

/** Signed-in accounts only: anonymous Supabase sessions are treated as signed out. */
export function isSignedInSession(session) {
  return Boolean(session?.user && !session.user.is_anonymous);
}

function pickChoice(questionKey, candidate) {
  const q = AI_CARD_QUESTIONS.find((item) => item.key === questionKey);
  if (!q) return '';
  return q.choices.includes(candidate) ? candidate : q.choices[0];
}

/**
 * Builds the `ai-caption` payload strictly from whitelisted Q&A picks + card picture alt.
 * By design, this function accepts NO recipient name so a name can never leak to the AI.
 */
export function buildAiCardRequest({ answers = DEFAULT_AI_CARD_ANSWERS, theme = 'xmas', pictureAlt = '' } = {}) {
  const vibe = pickChoice('vibe', answers?.vibe);
  const year = pickChoice('year', answers?.year);
  const disaster = pickChoice('disaster', answers?.disaster);
  const energy = pickChoice('energy', answers?.energy);
  const occasion = theme === 'newyear' ? 'New Year 2027 card' : 'Christmas card';
  const rawIdea = `${occasion} for ${vibe}; 2026: ${year}; disaster: ${disaster}; tone: ${energy}. Use ${RECIPIENT_PLACEHOLDER} for recipient.`;
  const idea = rawIdea.slice(0, AI_IDEA_MAX);
  const picture = String(pictureAlt || '').trim().slice(0, 160);
  const template = theme === 'newyear' ? 'New Year 2027 meme card' : 'Christmas meme card';
  return {
    idea,
    picture,
    template,
    slots: [...AI_CARD_SLOTS]
  };
}

/** Inserts the recipient name locally after the AI returns, or cleans up the placeholder if blank. */
export function insertRecipientName(text, recipientName = '') {
  const src = String(text ?? '');
  const cleanName = String(recipientName ?? '').trim().slice(0, CARD_LIMITS.name);
  if (cleanName) {
    return src.replace(/\[(?:NAME|RECIPIENT)\]|\{\{NAME\}\}/gi, cleanName);
  }
  return src
    .replace(/,\s*(?:\[(?:NAME|RECIPIENT)\]|\{\{NAME\}\})/gi, '')
    .replace(/(?:\[(?:NAME|RECIPIENT)\]|\{\{NAME\}\})\s*,\s*/gi, '')
    .replace(/\[(?:NAME|RECIPIENT)\]|\{\{NAME\}\}/gi, 'friend')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** Personalizes raw AI options locally, caps to card limits, and filters against House Rules. */
export function personalizeAiOptions(options = [], recipientName = '', limits = CARD_LIMITS) {
  if (!Array.isArray(options)) return [];
  const out = [];
  for (const opt of options) {
    const lines = Array.isArray(opt?.lines) ? opt.lines : [];
    const rawTop = lines[0] ?? opt?.top ?? '';
    const rawBottom = lines.length >= 2 ? lines[1] : opt?.bottom ?? '';
    const rawMsg = lines.length >= 3 ? lines[2] : '';

    const top = insertRecipientName(rawTop, recipientName).slice(0, limits.line);
    const bottom = insertRecipientName(rawBottom, recipientName).slice(0, limits.line);
    const msg = insertRecipientName(rawMsg, recipientName).slice(0, limits.message);
    if (!top && !bottom && !msg) continue;
    const verdict = checkTexts([top, bottom, msg]);
    if (verdict.decision === 'reject') continue;
    out.push({ top, bottom, msg });
  }
  return out;
}

/** Calls `ai-caption` without ever sending `recipientName`, then inserts `recipientName` locally. */
export async function requestAiCardDraft({
  client,
  answers = DEFAULT_AI_CARD_ANSWERS,
  recipientName = '',
  theme = 'xmas',
  pictureAlt = '',
  requestFn = requestAiCaptions
}) {
  const cleanName = String(recipientName ?? '').trim();
  if (cleanName) {
    const nameCheck = checkTexts([cleanName]);
    if (nameCheck.decision === 'reject') {
      return {
        ok: false,
        error: 'rejected',
        message: "That recipient name isn't allowed on cards (House Rules)."
      };
    }
  }

  const req = buildAiCardRequest({ answers, theme, pictureAlt });
  const res = await requestFn(client, req);
  if (!res?.ok) {
    return {
      ok: false,
      error: res?.error || 'network',
      message: res?.message || 'Could not generate AI card right now.',
      quota: res?.quota || null
    };
  }

  const personalized = personalizeAiOptions(res.options, cleanName, CARD_LIMITS);
  if (!personalized.length) {
    return {
      ok: false,
      error: 'no_safe_captions',
      message: 'The AI draft did not pass House Rules. Try another combo.',
      quota: res.quota || null
    };
  }

  return {
    ok: true,
    rawOptions: res.options,
    options: personalized,
    quota: res.quota || null
  };
}
/* eslint-enable react-refresh/only-export-components */

function readSessionCache(cacheKey) {
  try {
    const raw = window.sessionStorage.getItem(`${CACHE_PREFIX}${cacheKey}`);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) && parsed.length ? parsed : null;
  } catch {
    return null;
  }
}

function writeSessionCache(cacheKey, rawOptions) {
  try {
    window.sessionStorage.setItem(`${CACHE_PREFIX}${cacheKey}`, JSON.stringify(rawOptions));
  } catch {
    // ignore storage failures
  }
}

export default function AiCardWriter({
  theme = 'xmas',
  pictureAlt = '',
  recipientName = '',
  onApply,
  isAiWritten = false
}) {
  const [signedIn, setSignedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [answers, setAnswers] = useState(() => ({ ...DEFAULT_AI_CARD_ANSWERS }));
  const [quota, setQuota] = useState(null);
  const [busy, setBusy] = useState(false);
  const [rawOptions, setRawOptions] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [status, setStatus] = useState('');
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    let live = true;
    const syncSession = (session) => {
      if (!live) return;
      const ok = isSignedInSession(session);
      setSignedIn(ok);
      setAuthChecked(true);
      if (ok) {
        fetchAiCaptionQuota(supabase).then((q) => {
          if (live && q) setQuota(q);
        });
      } else {
        setQuota(null);
      }
    };

    supabase.auth
      .getSession()
      .then(({ data }) => syncSession(data?.session || null))
      .catch(() => {
        if (live) {
          setSignedIn(false);
          setAuthChecked(true);
        }
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      syncSession(session || null);
    });

    return () => {
      live = false;
      sub?.subscription?.unsubscribe?.();
    };
  }, []);

  const personalizedOptions = useMemo(
    () => personalizeAiOptions(rawOptions, recipientName, CARD_LIMITS),
    [rawOptions, recipientName]
  );

  const cacheKey = `${theme}|${pictureAlt}|${answers.vibe}|${answers.year}|${answers.disaster}|${answers.energy}`;

  const applyDraft = (draft, idx = 0) => {
    setSelectedIdx(idx);
    onApply?.(draft);
  };

  const handleGenerate = async () => {
    if (busy || !signedIn) return;
    sfx.playClick?.();
    setStatus('');
    setIsError(false);

    const cleanName = String(recipientName ?? '').trim();
    if (cleanName && checkTexts([cleanName]).decision === 'reject') {
      setIsError(true);
      setStatus("That recipient name isn't allowed on cards (House Rules).");
      return;
    }

    const cached = readSessionCache(cacheKey);
    if (cached) {
      const localOpts = personalizeAiOptions(cached, cleanName, CARD_LIMITS);
      if (localOpts.length) {
        setRawOptions(cached);
        applyDraft(localOpts[0], 0);
        setStatus('Loaded cached AI draft — edit any text below before sending.');
        return;
      }
    }

    setBusy(true);
    const res = await requestAiCardDraft({
      client: supabase,
      answers,
      recipientName: cleanName,
      theme,
      pictureAlt
    });
    setBusy(false);
    if (res.quota) setQuota(res.quota);

    if (!res.ok) {
      setIsError(true);
      setStatus(res.message);
      return;
    }

    writeSessionCache(cacheKey, res.rawOptions);
    setRawOptions(res.rawOptions);
    applyDraft(res.options[0], 0);
    setStatus('AI-written draft applied — edit any line below before sending.');
  };

  const quotaText =
    quota && typeof quota.remaining === 'number' && typeof quota.limit === 'number'
      ? `${quota.remaining}/${quota.limit} AI uses left`
      : '';

  return (
    <section className="tm-aicw" aria-label="Santa's Neon Terminal AI card writer">
      <div className="tm-aicw-head">
        <h3 className="tm-aicw-title">Santa&apos;s Neon Terminal</h3>
        <div className="tm-aicw-badges">
          {isAiWritten && (
            <span className="tm-aicw-label-pill" data-testid="ai-written-badge">
              AI-written
            </span>
          )}
          {quotaText && (
            <span className="tm-aicw-quota" data-testid="ai-quota-pill">
              {quotaText}
            </span>
          )}
        </div>
      </div>

      <p className="tm-aicw-privacy">
        Signed-in accounts only. Your recipient&apos;s name is never sent to the AI. We add it on your device after the draft is written.
      </p>

      {!authChecked ? (
        <p className="tm-aicw-status" role="status">
          Checking sign-in status…
        </p>
      ) : !signedIn ? (
        <div className="tm-aicw-auth" data-testid="ai-signin-prompt">
          <p>
            Sign in with an account to unlock AI-written holiday cards. Guests stay free to write or pick preset
            wishes below.
          </p>
          <a className="tm-aicw-btn" href="/?auth=1" target="_blank" rel="noopener">
            Sign in to use AI writer (opens a new tab)
          </a>
        </div>
      ) : (
        <>
          <div className="tm-aicw-grid">
            {AI_CARD_QUESTIONS.map((q) => (
              <div key={q.key} className="tm-aicw-q">
                <span className="tm-aicw-q-label">{q.label}</span>
                <div className="tm-aicw-pills" role="group" aria-label={q.label}>
                  {q.choices.map((choice) => {
                    const active = answers[q.key] === choice;
                    return (
                      <button
                        key={choice}
                        type="button"
                        aria-pressed={active}
                        className={`tm-aicw-pill ${active ? 'is-on' : ''}`}
                        onClick={() => {
                          sfx.playClick?.();
                          setAnswers((prev) => ({ ...prev, [q.key]: choice }));
                        }}
                      >
                        {choice}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="tm-aicw-actions">
            <button
              type="button"
              className="tm-aicw-btn"
              onClick={handleGenerate}
              disabled={busy}
              data-testid="ai-generate-btn"
            >
              {busy ? 'Writing card…' : 'Generate AI Card'}
            </button>
          </div>

          {personalizedOptions.length > 0 && (
            <div className="tm-aicw-options" role="list" aria-label="AI card options">
              {personalizedOptions.map((opt, idx) => (
                <button
                  key={`${opt.top}|${opt.bottom}|${idx}`}
                  type="button"
                  role="listitem"
                  className={`tm-aicw-opt ${idx === selectedIdx ? 'is-picked' : ''}`}
                  onClick={() => {
                    sfx.playClick?.();
                    applyDraft(opt, idx);
                  }}
                >
                  <strong>{opt.top || opt.bottom}</strong>
                  {opt.top && opt.bottom ? ` — ${opt.bottom}` : ''}
                  {opt.msg ? ` · ${opt.msg}` : ''}
                </button>
              ))}
            </div>
          )}

          {status && (
            <p className={`tm-aicw-status ${isError ? 'is-err' : ''}`} role="status">
              {status}
            </p>
          )}
        </>
      )}
    </section>
  );
}
