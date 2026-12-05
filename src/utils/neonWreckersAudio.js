import { sfx } from './soundEngine';

// ---------- tiny synth sounds through the site's sound engine (after a user gesture only) ----------
function tone(freq, endFreq, dur, type = 'square', vol = 0.06, delay = 0) {
  if (!sfx.enabled) return;
  try {
    sfx.init();
    const ctx = sfx.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(sfx._getOutputNode());
    sfx._disconnectOnEnded?.(osc, [gain]);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // ignore audio errors
  }
}

function crunch(dur, vol, cutoff) {
  if (!sfx.enabled) return;
  try {
    sfx.init();
    const ctx = sfx.ctx;
    const buffer = sfx._getNoiseBuffer?.();
    if (!ctx || !buffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, t);
    filter.frequency.exponentialRampToValueAtTime(80, t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfx._getOutputNode());
    sfx._disconnectOnEnded?.(src, [filter, gain]);
    src.start(t);
    src.stop(t + dur + 0.02);
  } catch {
    // ignore audio errors
  }
}

export const SOUNDS = {
  shoot: () => tone(920, 380, 0.07, 'square', 0.03),
  hit: () => tone(260, 110, 0.09, 'square', 0.05),
  throw: () => tone(260, 720, 0.16, 'triangle', 0.06),
  boom: () => {
    crunch(0.5, 0.32, 1100);
    tone(110, 38, 0.4, 'sine', 0.22);
  },
  ko: (withCrunch = true) => {
    if (withCrunch) crunch(0.8, 0.38, 700);
    [523, 392, 330, 262].forEach((f, i) => tone(f, f * 0.98, 0.1, 'square', 0.05, i * 0.07));
  },
  jump: () => tone(200, 980, 0.28, 'square', 0.04),
  land: () => crunch(0.12, 0.14, 500),
  bump: () => crunch(0.07, 0.1, 380),
  pickup: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.07, 'square', 0.045, i * 0.05)),
  count: () => tone(440, 440, 0.12, 'square', 0.06),
  go: () => tone(880, 880, 0.3, 'square', 0.07),
  win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, f, 0.12, 'square', 0.05, i * 0.1)),
  lose: () => [392, 349, 311, 262].forEach((f, i) => tone(f, f * 0.97, 0.18, 'triangle', 0.06, i * 0.16))
};

/**
 * Plays a batch of engine events with per-sound throttles, so bursts don't stack and clip.
 * `skip(ev)` lets the online mode drop sounds it already played from its own local car.
 */
export function createEventPlayer() {
  const clock = { shoot: 0, bump: 0, hit: 0, boom: 0 };
  return function playEvents(events, now, skip = null) {
    for (const ev of events) {
      if (skip && skip(ev)) continue;
      if (ev.type === 'shoot') {
        if (now - clock.shoot > 70) {
          clock.shoot = now;
          SOUNDS.shoot();
        }
      } else if (ev.type === 'bump' || ev.type === 'land') {
        if (now - clock.bump > 160) {
          clock.bump = now;
          SOUNDS[ev.type]();
        }
      } else if (ev.type === 'hit') {
        if (now - clock.hit > 60) {
          clock.hit = now;
          SOUNDS.hit();
        }
      } else if (ev.type === 'boom') {
        if (now - clock.boom > 120) {
          clock.boom = now;
          SOUNDS.boom();
        }
      } else if (ev.type === 'ko') {
        // A KO from a blast already has the boom's crunch: skip a second one to avoid clipping.
        SOUNDS.ko(!events.some((e) => e.type === 'boom'));
      } else if (Object.hasOwn(SOUNDS, ev.type)) {
        SOUNDS[ev.type]();
      }
    }
  };
}
