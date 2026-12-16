// Wave 1: Interactive sticker overlay stage (creator drag/select + recipient render).
import { useRef } from 'react';
import { STICKER_MAP } from './cardArtData.js';
import StickerSvg from './cardStickers.jsx';

export default function StickerStage({
  stickers = [],
  editable = false,
  selectedIdx = -1,
  onSelect,
  onMove
}) {
  const stageRef = useRef(null);
  const dragRef = useRef(null);

  if (!editable && (!stickers || stickers.length === 0)) return null;

  const handlePointerDown = (idx, e) => {
    if (!editable) return;
    e.stopPropagation();
    onSelect?.(idx);
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    const st = stickers[idx];
    dragRef.current = {
      idx,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: st.x,
      origY: st.y,
      w: rect.width,
      h: rect.height
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }
  };

  const handlePointerMove = (idx, e) => {
    const d = dragRef.current;
    if (!d || d.idx !== idx || d.pointerId !== e.pointerId) return;
    const dxPct = ((e.clientX - d.startX) / d.w) * 100;
    const dyPct = ((e.clientY - d.startY) / d.h) * 100;
    const nx = Math.max(5, Math.min(95, Math.round(d.origX + dxPct)));
    const ny = Math.max(5, Math.min(95, Math.round(d.origY + dyPct)));
    onMove?.(idx, nx, ny);
  };

  const handlePointerUp = (idx, e) => {
    const d = dragRef.current;
    if (d && d.idx === idx && d.pointerId === e.pointerId) {
      dragRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  return (
    <div
      ref={stageRef}
      className={`tm-xc-sticker-stage ${editable ? 'is-editable' : ''}`}
      onClick={(e) => {
        if (editable && e.target === stageRef.current) onSelect?.(-1);
      }}
    >
      {stickers.map((st, idx) => {
        const def = STICKER_MAP[st.id];
        if (!def) return null;
        const style = {
          left: `${st.x}%`,
          top: `${st.y}%`,
          transform: `translate(-50%, -50%) scale(${(st.s || 100) / 100}) rotate(${st.r || 0}deg)`
        };
        if (!editable) {
          return (
            <span key={`${st.id}-${idx}`} className="tm-xc-sticker-item" style={style} aria-hidden="true">
              <StickerSvg id={st.id} />
            </span>
          );
        }
        const isSelected = idx === selectedIdx;
        return (
          <button
            key={`${st.id}-${idx}`}
            type="button"
            className={`tm-xc-sticker-item is-edit ${isSelected ? 'is-selected' : ''}`}
            style={style}
            aria-label={`${def.label} sticker (drag to move)`}
            aria-pressed={isSelected}
            onPointerDown={(e) => handlePointerDown(idx, e)}
            onPointerMove={(e) => handlePointerMove(idx, e)}
            onPointerUp={(e) => handlePointerUp(idx, e)}
            onPointerCancel={(e) => handlePointerUp(idx, e)}
            onClick={(e) => {
              e.stopPropagation();
              onSelect?.(idx);
            }}
          >
            <StickerSvg id={st.id} />
          </button>
        );
      })}
    </div>
  );
}
