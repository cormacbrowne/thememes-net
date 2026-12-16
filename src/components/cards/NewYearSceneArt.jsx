// Wave 1: 4 original 80s neon SVG/CSS art scenes for New Year 2027 cards.
export default function NewYearSceneArt({ sceneId, alt }) {
  return (
    <div className={`tm-ny-scene tm-ny-scene--${sceneId}`} role="img" aria-label={alt}>
      <svg viewBox="0 0 1080 960" className="tm-ny-scene-svg" aria-hidden="true">
        <defs>
          <linearGradient id="nyBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#07060f" />
            <stop offset="55%" stopColor="#1b1536" />
            <stop offset="100%" stopColor="#07060f" />
          </linearGradient>
          <linearGradient id="nySun" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffd9ea" />
            <stop offset="45%" stopColor="#ff2e88" />
            <stop offset="100%" stopColor="#8a3dff" />
          </linearGradient>
          <linearGradient id="nyCyan" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e2fdff" />
            <stop offset="100%" stopColor="#19f0ff" />
          </linearGradient>
        </defs>
        <rect width="1080" height="960" fill="url(#nyBg)" />
        <circle cx="140" cy="120" r="3" fill="#e2fdff" opacity="0.8" />
        <circle cx="290" cy="80" r="2.5" fill="#ffd9ea" opacity="0.7" />
        <circle cx="480" cy="140" r="2" fill="#19f0ff" opacity="0.85" />
        <circle cx="710" cy="90" r="3" fill="#e2fdff" opacity="0.75" />
        <circle cx="890" cy="150" r="2.5" fill="#ff2e88" opacity="0.8" />
        <circle cx="960" cy="240" r="2" fill="#3dff9a" opacity="0.7" />
        <circle cx="120" cy="270" r="2" fill="#19f0ff" opacity="0.65" />

        <g stroke="#19f0ff" strokeOpacity="0.32" strokeWidth="2">
          <line x1="0" y1="620" x2="1080" y2="620" />
          <line x1="0" y1="665" x2="1080" y2="665" />
          <line x1="0" y1="725" x2="1080" y2="725" />
          <line x1="0" y1="805" x2="1080" y2="805" />
          <line x1="0" y1="905" x2="1080" y2="905" />
          <line x1="540" y1="620" x2="540" y2="960" />
          <line x1="420" y1="620" x2="140" y2="960" />
          <line x1="660" y1="620" x2="940" y2="960" />
          <line x1="300" y1="620" x2="-160" y2="960" />
          <line x1="780" y1="620" x2="1240" y2="960" />
        </g>

        {sceneId === 'ny-2027-drop' && (
          <g>
            <circle cx="540" cy="420" r="210" fill="url(#nySun)" opacity="0.92" />
            <rect x="310" y="450" width="460" height="14" fill="#110d22" />
            <rect x="310" y="486" width="460" height="18" fill="#110d22" />
            <rect x="310" y="528" width="460" height="24" fill="#110d22" />
            <rect x="200" y="330" width="680" height="220" rx="28" fill="#07060f" fillOpacity="0.72" stroke="#19f0ff" strokeWidth="5" />
            <text x="540" y="476" textAnchor="middle" fill="#e2fdff" stroke="#19f0ff" strokeWidth="3" fontSize="158" fontWeight="900" fontFamily="Orbitron, Oxanium, sans-serif">
              2027
            </text>
            <g stroke="#ff2e88" strokeWidth="5" strokeLinecap="round">
              <line x1="180" y1="220" x2="180" y2="140" />
              <line x1="180" y1="220" x2="250" y2="170" />
              <line x1="180" y1="220" x2="110" y2="170" />
              <line x1="180" y1="220" x2="240" y2="270" />
              <line x1="180" y1="220" x2="120" y2="270" />
            </g>
            <g stroke="#3dff9a" strokeWidth="5" strokeLinecap="round">
              <line x1="900" y1="230" x2="900" y2="150" />
              <line x1="900" y1="230" x2="970" y2="185" />
              <line x1="900" y1="230" x2="830" y2="185" />
              <line x1="900" y1="230" x2="955" y2="285" />
              <line x1="900" y1="230" x2="845" y2="285" />
            </g>
          </g>
        )}

        {sceneId === 'ny-disco-grid' && (
          <g>
            <line x1="540" y1="0" x2="540" y2="240" stroke="#19f0ff" strokeWidth="6" />
            <polygon points="540,420 120,210 170,130" fill="#ff2e88" opacity="0.16" />
            <polygon points="540,420 960,210 910,130" fill="#19f0ff" opacity="0.16" />
            <polygon points="540,420 260,620 420,620" fill="#8a3dff" opacity="0.2" />
            <polygon points="540,420 820,620 660,620" fill="#3dff9a" opacity="0.16" />
            <circle cx="540" cy="410" r="185" fill="#110d22" stroke="#e2fdff" strokeWidth="6" />
            <ellipse cx="540" cy="410" rx="95" ry="185" fill="none" stroke="#19f0ff" strokeWidth="4" />
            <line x1="355" y1="410" x2="725" y2="410" stroke="#ff2e88" strokeWidth="4" />
            <line x1="378" y1="320" x2="702" y2="320" stroke="#19f0ff" strokeWidth="3" />
            <line x1="378" y1="500" x2="702" y2="500" stroke="#19f0ff" strokeWidth="3" />
            <rect x="480" y="330" width="56" height="56" fill="#ffd9ea" opacity="0.9" />
            <rect x="546" y="422" width="56" height="56" fill="#19f0ff" opacity="0.85" />
            <rect x="415" y="422" width="52" height="52" fill="#ff2e88" opacity="0.8" />
          </g>
        )}

        {sceneId === 'ny-midnight-clock' && (
          <g>
            <circle cx="540" cy="430" r="245" fill="none" stroke="#8a3dff" strokeWidth="4" strokeDasharray="16 14" />
            <circle cx="540" cy="430" r="205" fill="#110d22" stroke="#ff2e88" strokeWidth="8" />
            <circle cx="540" cy="430" r="176" fill="none" stroke="#19f0ff" strokeWidth="3" />
            <line x1="540" y1="430" x2="540" y2="275" stroke="#e2fdff" strokeWidth="10" strokeLinecap="round" />
            <line x1="540" y1="430" x2="540" y2="305" stroke="#ff2e88" strokeWidth="6" strokeLinecap="round" />
            <circle cx="540" cy="430" r="14" fill="#19f0ff" />
            <rect x="380" y="510" width="320" height="54" rx="12" fill="#07060f" stroke="#3dff9a" strokeWidth="3" />
            <text x="540" y="547" textAnchor="middle" fill="#3dff9a" fontSize="34" fontWeight="900" fontFamily="Orbitron, monospace">
              00:00:00
            </text>
          </g>
        )}

        {sceneId === 'ny-resolution-loading' && (
          <g>
            <rect x="140" y="230" width="800" height="390" rx="22" fill="#110d22" stroke="#19f0ff" strokeWidth="5" />
            <rect x="140" y="230" width="800" height="56" rx="22" fill="#1b1536" />
            <circle cx="190" cy="258" r="10" fill="#ff2e88" />
            <circle cx="225" cy="258" r="10" fill="#3dff9a" />
            <circle cx="260" cy="258" r="10" fill="#19f0ff" />
            <text x="540" y="360" textAnchor="middle" fill="#e2fdff" fontSize="42" fontWeight="900" fontFamily="Orbitron, Oxanium, sans-serif">
              NEW YEAR RESOLUTIONS
            </text>
            <rect x="210" y="408" width="660" height="64" rx="14" fill="#07060f" stroke="#ff2e88" strokeWidth="4" />
            <rect x="224" y="422" width="600" height="36" rx="8" fill="url(#nyCyan)" />
            <text x="540" y="545" textAnchor="middle" fill="#3dff9a" fontSize="36" fontWeight="800" fontFamily="Oxanium, monospace">
              99% — ESTIMATED TIME: 2028
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
