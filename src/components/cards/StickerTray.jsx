// Wave 1: Neon sticker drawer & 44px selected-sticker transform toolbar.
import { useState } from 'react';
import { STICKER_DEFS, STICKER_MAP } from './cardArtData.js';
import StickerSvg from './cardStickers.jsx';

export default function StickerTray({
  theme = 'xmas',
  stickers = [],
  maxStickers = 8,
  selectedIdx = -1,
  onAdd,
  onUpdate,
  onRemove,
  onClear
}) {
  const [filter, setFilter] = useState('match'); // 'match' | 'xmas' | 'newyear' | 'all'
  const effectiveTheme = filter === 'match' ? theme : filter;
  const visible = effectiveTheme === 'all' ? STICKER_DEFS : STICKER_DEFS.filter((d) => d.theme === effectiveTheme);
  const full = stickers.length >= maxStickers;
  const selected = selectedIdx >= 0 ? stickers[selectedIdx] : null;
  const selectedDef = selected ? STICKER_MAP[selected.id] : null;

  return (
    <div className="tm-xc-sticker-panel">
      <div className="tm-xc-sticker-head">
        <span className="tm-xc-sticker-count">
          Stickers ({stickers.length}/{maxStickers})
        </span>
        <div className="tm-xc-sticker-tabs" role="tablist" aria-label="Sticker categories">
          {[
            { id: 'match', label: theme === 'newyear' ? 'New Year' : 'Christmas' },
            { id: 'all', label: 'All 26' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className={`tm-xc-chip ${filter === tab.id ? 'is-on' : ''}`}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="tm-xc-sticker-grid" role="group" aria-label="Add a neon sticker">
        {visible.map((def) => (
          <button
            key={def.id}
            type="button"
            className="tm-xc-sticker-pick"
            disabled={full}
            onClick={() => onAdd?.(def.id)}
            title={full ? `Max ${maxStickers} stickers reached` : `Add ${def.label}`}
            aria-label={`Add ${def.label} sticker`}
          >
            <StickerSvg id={def.id} />
          </button>
        ))}
      </div>

      {selected && selectedDef && (
        <div className="tm-xc-sticker-bar" role="region" aria-label={`Edit ${selectedDef.label} sticker`}>
          <span className="tm-xc-sticker-bar-name">{selectedDef.label}</span>
          <div className="tm-xc-sticker-bar-btns">
            <button
              type="button"
              className="tm-xc-mini-btn"
              onClick={() => onUpdate?.(selectedIdx, { s: Math.max(50, (selected.s || 100) - 15) })}
              aria-label="Shrink sticker"
            >
              − Size
            </button>
            <button
              type="button"
              className="tm-xc-mini-btn"
              onClick={() => onUpdate?.(selectedIdx, { s: Math.min(200, (selected.s || 100) + 15) })}
              aria-label="Enlarge sticker"
            >
              + Size
            </button>
            <button
              type="button"
              className="tm-xc-mini-btn"
              onClick={() => onUpdate?.(selectedIdx, { r: ((selected.r || 0) - 15 + 540) % 360 - 180 })}
              aria-label="Rotate sticker left"
            >
              ↺
            </button>
            <button
              type="button"
              className="tm-xc-mini-btn"
              onClick={() => onUpdate?.(selectedIdx, { r: ((selected.r || 0) + 15 + 540) % 360 - 180 })}
              aria-label="Rotate sticker right"
            >
              ↻
            </button>
            <button
              type="button"
              className="tm-xc-mini-btn is-del"
              onClick={() => onRemove?.(selectedIdx)}
              aria-label="Remove selected sticker"
            >
              Remove
            </button>
          </div>
        </div>
      )}

      {stickers.length > 0 && (
        <div className="tm-xc-sticker-foot">
          <span className="tm-xc-sticker-tip">Tip: drag stickers on the card or tap one to resize &amp; tilt.</span>
          <button type="button" className="tm-xc-mini-btn" onClick={onClear}>
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}
