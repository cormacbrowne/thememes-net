import { useEffect, useState } from 'react';

// Keyboard map by KeyboardEvent.code so it works on any keyboard layout.
export const KEYS_1P = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  fire: ['Space', 'KeyF', 'KeyJ', 'KeyL', 'Enter'],
  nade: ['KeyG', 'KeyQ', 'KeyE', 'KeyK', 'ShiftLeft', 'ShiftRight']
};

export function useCoarsePointer() {
  const [coarse, setCoarse] = useState(() => {
    try {
      return window.matchMedia('(pointer: coarse)').matches;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    let mq;
    try {
      mq = window.matchMedia('(pointer: coarse)');
    } catch {
      return undefined;
    }
    const onChange = () => setCoarse(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return coarse;
}


/** Standard-mapping gamepad → car controls. */
export function readPad(pad) {
  if (!pad) return null;
  const ax = pad.axes?.[0] || 0;
  const ay = pad.axes?.[1] || 0;
  const b = (i) => pad.buttons?.[i];
  const pressed = (i) => Boolean(b(i)?.pressed);
  let steer = Math.abs(ax) > 0.2 ? ax : 0;
  if (pressed(14)) steer = -1;
  if (pressed(15)) steer = 1;
  let throttle = (b(7)?.value || 0) - (b(6)?.value || 0);
  if (pressed(12) || ay < -0.45) throttle = Math.max(throttle, 1);
  if (pressed(13) || ay > 0.55) throttle = Math.min(throttle, -1);
  return { steer, throttle, fire: pressed(0) || pressed(2), nade: pressed(1) || pressed(5) || pressed(3), start: pressed(9) };
}
