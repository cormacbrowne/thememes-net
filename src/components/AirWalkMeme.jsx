import './AirWalkMeme.css';

const DEFAULT_AIR_WALK_CAPTION = 'LEAVING 2026 LIKE I HAD TRACTION THE WHOLE TIME';

export default function AirWalkMeme({
  caption = DEFAULT_AIR_WALK_CAPTION,
  compact = false,
  className = ''
}) {
  return (
    <figure
      className={`tm-aw-card ${compact ? 'is-compact' : ''} ${className}`.trim()}
      data-testid="air-walk-meme"
    >
      <figcaption className="tm-aw-bar tm-aw-top">
        {caption}
      </figcaption>

      <div className="tm-aw-stage">
        <svg
          viewBox="0 0 360 320"
          className="tm-aw-svg"
          role="img"
          aria-label={`Animated neon character air-walking up invisible steps: ${caption}`}
        >
          <defs>
            <linearGradient id="tmAwSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#040610" />
              <stop offset="65%" stopColor="#0b0a22" />
              <stop offset="100%" stopColor="#1b0d33" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="360" height="320" fill="url(#tmAwSky)" />

          {/* Perspective floor falling away */}
          <g className="tm-aw-grid" stroke="rgba(25, 240, 255, 0.18)" strokeWidth="1">
            <line x1="0" y1="264" x2="360" y2="264" />
            <line x1="0" y1="282" x2="360" y2="282" />
            <line x1="0" y1="302" x2="360" y2="302" />
            <line x1="60" y1="255" x2="10" y2="320" />
            <line x1="140" y1="255" x2="105" y2="320" />
            <line x1="220" y1="255" x2="255" y2="320" />
            <line x1="300" y1="255" x2="350" y2="320" />
          </g>

          {/* Drifting night-sky cyber stars */}
          <g className="tm-aw-stars">
            <rect x="44" y="42" width="3" height="3" fill="#19f0ff" />
            <rect x="108" y="88" width="2" height="2" fill="#ff3ea5" />
            <rect x="176" y="34" width="3" height="3" fill="#19f0ff" />
            <rect x="242" y="74" width="2" height="2" fill="#f8fafc" />
            <rect x="304" y="48" width="3" height="3" fill="#ff3ea5" />
            <rect x="64" y="164" width="2" height="2" fill="#19f0ff" />
            <rect x="288" y="156" width="3" height="3" fill="#19f0ff" />
            <rect x="326" y="198" width="2" height="2" fill="#ff3ea5" />
          </g>

          {/* Invisible neon steps materializing underfoot in rhythm */}
          <g className="tm-aw-steps">
            <g className="tm-aw-step tm-aw-step-a">
              <rect x="128" y="220" width="48" height="7" rx="2" fill="none" stroke="#19f0ff" strokeWidth="2.5" />
              <rect x="126" y="222" width="4" height="3" fill="#39ff88" />
              <rect x="174" y="222" width="4" height="3" fill="#39ff88" />
            </g>
            <g className="tm-aw-step tm-aw-step-b">
              <rect x="184" y="186" width="48" height="7" rx="2" fill="none" stroke="#ff3ea5" strokeWidth="2.5" />
              <rect x="182" y="188" width="4" height="3" fill="#39ff88" />
              <rect x="230" y="188" width="4" height="3" fill="#39ff88" />
            </g>
            <g className="tm-aw-step tm-aw-step-c">
              <rect x="238" y="152" width="44" height="6" rx="2" fill="none" stroke="#19f0ff" strokeWidth="2" />
            </g>
          </g>

          {/* Original Pixel-Neon Air-Walker */}
          <g className="tm-aw-walker" transform="translate(178, 152)">
            {/* Fluttering pink cyber scarf */}
            <polygon className="tm-aw-scarf" points="-8,-14 -42,-19 -34,-3 -8,0" fill="#ff3ea5" />

            {/* Back leg */}
            <g className="tm-aw-leg-back">
              <line x1="-3" y1="22" x2="-12" y2="54" stroke="#7c3aed" strokeWidth="7" strokeLinecap="round" />
              <rect x="-15" y="51" width="15" height="7" rx="2" fill="#19f0ff" />
            </g>

            {/* Chunky hoodie torso */}
            <rect x="-14" y="-18" width="28" height="42" rx="3" fill="#11162c" stroke="#19f0ff" strokeWidth="2.5" />
            <line x1="-6" y1="-4" x2="6" y2="-4" stroke="#ff3ea5" strokeWidth="2" />

            {/* Front leg */}
            <g className="tm-aw-leg-front">
              <line x1="4" y1="22" x2="14" y2="54" stroke="#a855f7" strokeWidth="7" strokeLinecap="round" />
              <rect x="9" y="51" width="16" height="7" rx="2" fill="#ff3ea5" />
            </g>

            {/* Helmet & glowing cyan visor */}
            <rect x="-13" y="-44" width="26" height="24" rx="4" fill="#0f172a" stroke="#19f0ff" strokeWidth="2.5" />
            <rect x="-3" y="-36" width="18" height="7" rx="2" fill="#19f0ff" />
            <rect x="7" y="-34" width="6" height="3" rx="1" fill="#f8fafc" />

            {/* Pumping front arm */}
            <g className="tm-aw-arm">
              <line x1="4" y1="-9" x2="16" y2="9" stroke="#19f0ff" strokeWidth="6" strokeLinecap="round" />
            </g>
          </g>
        </svg>
      </div>

      <div className="tm-aw-bar tm-aw-bottom">
        <span>STEP 404 • GRAVITY NOT FOUND</span>
      </div>
    </figure>
  );
}
