import { useCallback, useEffect, useRef, useState, Suspense } from 'react';
import lazyWithRetry from '../utils/lazyWithRetry';

const DankPetWidget = lazyWithRetry(() => import('./DankPetWidget'));

const FIRST_VISIT_MIN_MS = 45_000;
const FIRST_VISIT_MAX_MS = 75_000;
const NEXT_VISIT_MIN_MS = 180_000;
const NEXT_VISIT_MAX_MS = 300_000;
const STAY_DURATION_MS = 20_000;
const DISMISSED_STORAGE_KEY = 'tm_chaos_visit_dismissed_v1';

function randomBetween(minMs, maxMs) {
  return minMs + Math.floor(Math.random() * (maxMs - minMs + 1));
}

function readDismissed() {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage?.getItem(DISMISSED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeDismissed() {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage?.setItem(DISMISSED_STORAGE_KEY, '1');
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

function isEditableElement(el) {
  if (!el || typeof el !== 'object') return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
}

/**
 * Schedules occasional 20s visits from the "DO NOT PRESS" button on the feed.
 * Only lazy-loads DankPetWidget once a visit actually begins.
 */
export default function ChaosVisit({
  viewMode = 'feed',
  litePerfMode = false,
  blocked = false,
  payphoneOpen = false,
  onEarnPetXp,
  onWinPinataReward,
  pinataClaimedToday = false,
  onClaimPayphoneCoinReturn,
  payphoneClaimedToday = false,
  onTriggerBossMode,
  onLaunchStampede,
  onChangeChaosMutator,
  memes = [],
  onSelectViewMode
}) {
  const [dismissed, setDismissed] = useState(readDismissed);
  const [visiting, setVisiting] = useState(false);
  const [visitCount, setVisitCount] = useState(0);
  const [eventActive, setEventActive] = useState(false);
  const [docHidden, setDocHidden] = useState(() =>
    typeof document !== 'undefined' ? Boolean(document.hidden) : false
  );
  const [inputFocused, setInputFocused] = useState(() =>
    typeof document !== 'undefined' ? isEditableElement(document.activeElement) : false
  );

  const canRun = viewMode === 'browse' && !litePerfMode && !dismissed && !payphoneOpen;
  const baseSuppressed = !canRun || blocked || docHidden;
  const isSuppressed = baseSuppressed || inputFocused;

  const baseSuppressedRef = useRef(baseSuppressed);
  const eventActiveRef = useRef(eventActive);
  const hadEventRef = useRef(false);

  useEffect(() => {
    baseSuppressedRef.current = baseSuppressed;
  }, [baseSuppressed]);

  useEffect(() => {
    eventActiveRef.current = eventActive;
  }, [eventActive]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const onVisibility = () => setDocHidden(Boolean(document.hidden));
    const onFocusIn = (e) => setInputFocused(isEditableElement(e.target));
    const onFocusOut = (e) => {
      setInputFocused(isEditableElement(e.relatedTarget));
    };
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  // Schedule next visit: 45-75s on initial feed open, then every 3-5 minutes.
  useEffect(() => {
    if (!canRun || visiting) return undefined;

    let timerId = null;
    const scheduleNext = (delayMs) => {
      timerId = setTimeout(() => {
        // Read focus live: a focused field that unmounts may never fire focusout.
        const typing = isEditableElement(document.activeElement);
        setInputFocused(typing);
        if (baseSuppressedRef.current || typing) {
          scheduleNext(randomBetween(NEXT_VISIT_MIN_MS, NEXT_VISIT_MAX_MS));
          return;
        }
        setVisitCount((c) => c + 1);
        setVisiting(true);
      }, delayMs);
    };

    const initialDelay =
      visitCount === 0
        ? randomBetween(FIRST_VISIT_MIN_MS, FIRST_VISIT_MAX_MS)
        : randomBetween(NEXT_VISIT_MIN_MS, NEXT_VISIT_MAX_MS);
    scheduleNext(initialDelay);

    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [canRun, visiting, visitCount]);

  // End the visit after 20s unless a mini-event is running; once it finishes, leave immediately.
  useEffect(() => {
    if (!visiting) {
      hadEventRef.current = false;
      return undefined;
    }
    if (eventActive) {
      return undefined;
    }
    if (hadEventRef.current) {
      hadEventRef.current = false;
      const doneTimer = setTimeout(() => setVisiting(false), 0);
      return () => clearTimeout(doneTimer);
    }
    const stayTimer = setTimeout(() => {
      if (!eventActiveRef.current) {
        setVisiting(false);
      }
    }, STAY_DURATION_MS);
    return () => clearTimeout(stayTimer);
  }, [visiting, eventActive]);

  // Leave immediately if a modal, game, payphone, hidden tab, or focused input interrupts mid-visit.
  useEffect(() => {
    if (!visiting) return undefined;
    if (!canRun || blocked || (!eventActive && isSuppressed)) {
      const leaveTimer = setTimeout(() => {
        setVisiting(false);
        setEventActive(false);
      }, 0);
      return () => clearTimeout(leaveTimer);
    }
    return undefined;
  }, [visiting, eventActive, isSuppressed, canRun, blocked]);

  const handleDismissVisit = useCallback(() => {
    writeDismissed();
    setDismissed(true);
    setVisiting(false);
    setEventActive(false);
  }, []);

  const handleEventActiveChange = useCallback((active) => {
    if (active) hadEventRef.current = true;
    setEventActive(Boolean(active));
  }, []);

  const shouldMount = visiting && canRun && !blocked && (eventActive || !isSuppressed);
  if (!shouldMount) return null;

  return (
    <Suspense fallback={null}>
      <DankPetWidget
        visit
        viewMode={viewMode}
        onDismissVisit={handleDismissVisit}
        onEventActiveChange={handleEventActiveChange}
        onEarnPetXp={onEarnPetXp}
        onWinPinataReward={onWinPinataReward}
        pinataClaimedToday={pinataClaimedToday}
        onClaimPayphoneCoinReturn={onClaimPayphoneCoinReturn}
        payphoneClaimedToday={payphoneClaimedToday}
        onTriggerBossMode={onTriggerBossMode}
        onLaunchStampede={onLaunchStampede}
        onChangeChaosMutator={onChangeChaosMutator}
        memes={memes}
        onSelectViewMode={onSelectViewMode}
      />
    </Suspense>
  );
}
