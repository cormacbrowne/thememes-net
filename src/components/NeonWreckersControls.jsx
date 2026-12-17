/** Hold-to-press touch button for the Wreckers on-screen pad. */
export function TouchButton({ touchRef, field, label, className, aria }) {
  const set = (e, val) => {
    if (val) {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // ignore capture errors
      }
    }
    const t = touchRef.current;
    t[field] = val;
    if (val) t.used = true;
  };
  return (
    <button
      type="button"
      className={`tm-nw-touch-btn ${className}`}
      aria-label={aria}
      onPointerDown={(e) => set(e, true)}
      onPointerUp={(e) => set(e, false)}
      onPointerCancel={(e) => set(e, false)}
      onLostPointerCapture={(e) => set(e, false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );
}
