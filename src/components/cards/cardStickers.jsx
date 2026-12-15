// Wave 1: Pure React component rendering a neon SVG sticker from cardArtData.
import { STICKER_MAP } from './cardArtData.js';

function renderNode(n, i) {
  const common = {
    fill: n.f || 'none',
    stroke: n.s || 'none',
    strokeWidth: n.w || undefined,
    strokeLinecap: n.cap || 'round',
    strokeLinejoin: 'round',
    strokeDasharray: n.dash || undefined
  };
  if (n.t === 'circle') return <circle key={i} cx={n.cx} cy={n.cy} r={n.r} {...common} />;
  if (n.t === 'ellipse') return <ellipse key={i} cx={n.cx} cy={n.cy} rx={n.rx} ry={n.ry} {...common} />;
  if (n.t === 'rect') return <rect key={i} x={n.x} y={n.y} width={n.width} height={n.height} rx={n.rx || 0} {...common} />;
  if (n.t === 'line') return <line key={i} x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} {...common} />;
  if (n.t === 'polygon') return <polygon key={i} points={n.p} {...common} />;
  if (n.t === 'polyline') return <polyline key={i} points={n.p} {...common} />;
  if (n.t === 'path') return <path key={i} d={n.d} {...common} />;
  if (n.t === 'text') {
    return (
      <text
        key={i}
        x={n.x}
        y={n.y}
        textAnchor="middle"
        fill={n.f}
        fontSize={n.size}
        fontWeight="900"
        fontFamily={n.ff || 'sans-serif'}
      >
        {n.txt}
      </text>
    );
  }
  return null;
}

export default function StickerSvg({ id, className = '' }) {
  const def = STICKER_MAP[id];
  if (!def) return null;
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true" focusable="false">
      {def.nodes.map(renderNode)}
    </svg>
  );
}
