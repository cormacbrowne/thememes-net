import { useEffect, useRef, useState } from 'react';
import {
  CAPSULE_LIMITS,
  CAPSULE_OPEN_DATE,
  CAPSULE_STAMP_SITE,
  CAPSULE_TAGS,
  renderTimeCapsuleCanvas,
  validateCapsuleText
} from '../utils/timeCapsule.js';
import './TimeCapsule2026.css';

function isReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement?.dataset?.reducedMotion === 'on' ||
      document.documentElement?.classList?.contains('tm-calm') ||
      document.documentElement?.classList?.contains('tm-lite-perf'))
  );
}

export default function TimeCapsule2026() {
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [top, setTop] = useState('');
  const [bottom, setBottom] = useState('');
  const [tag, setTag] = useState(CAPSULE_TAGS[0]);
  const [dragActive, setDragActive] = useState(false);
  const [sealing, setSealing] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);
  const urlRef = useRef('');

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  const loadFile = (file) => {
    if (!file || !file.type?.startsWith('image/')) {
      setError('Pick an image file from your device.');
      return;
    }
    setError('');
    setStatus('');
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const nextUrl = URL.createObjectURL(file);
    urlRef.current = nextUrl;
    setPhotoUrl(nextUrl);
    setPhotoName(file.name || 'local-photo');
  };

  const clearPhoto = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = '';
    setPhotoUrl('');
    setPhotoName('');
    setStatus('');
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const textCheck = validateCapsuleText({ top, bottom, tag });

  // One download per tap: a double tap must not save two files (QA).
  const sealBusyRef = useRef(false);
  const handleSealAndDownload = async () => {
    if (sealBusyRef.current) return;
    sealBusyRef.current = true;
    window.setTimeout(() => {
      sealBusyRef.current = false;
    }, 1200);
    setError('');
    setStatus('');
    if (!textCheck.ok) {
      setError('Some of that wording is not allowed (House Rules). Edit it before sealing.');
      return;
    }

    let loadedImg = null;
    if (photoUrl) {
      loadedImg = new Image();
      loadedImg.src = photoUrl;
      try {
        await loadedImg.decode();
      } catch {
        setError('Could not read that image in your browser.');
        return;
      }
    }

    if (!isReducedMotion()) {
      setSealing(true);
      window.setTimeout(() => setSealing(false), 680);
    }

    const canvas = document.createElement('canvas');
    renderTimeCapsuleCanvas(canvas, {
      image: loadedImg,
      top,
      bottom,
      tag,
      openDate: CAPSULE_OPEN_DATE
    });

    canvas.toBlob((blob) => {
      if (!blob) {
        setError('Could not build PNG on this browser.');
        return;
      }
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = 'time-capsule-2026.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(dlUrl), 2000);
      setStatus(`Sealed locally as time-capsule-2026.png with the ${CAPSULE_STAMP_SITE} stamp.`);
    }, 'image/png');
  };

  return (
    <div className="tm-tc-page" data-testid="time-capsule-page">
      <main className="tm-tc-shell">
        <div className="tm-tc-topbar">
          <a href="/" className="tm-tc-back">
            ← Back to Memes &amp; Arcade
          </a>
        </div>

        <header className="tm-tc-hero">
          <h1>Chrome Vault: Time Capsule 2026</h1>
          <p>
            Snap or drop a 2026 photo, add your caption, and stamp a cryo-sealed PNG for New Year 2027.
          </p>
        </header>

        <div className="tm-tc-privacy-banner" role="note" data-testid="tc-privacy-banner">
          <span>Private to your device — photos never leave your browser.</span>
        </div>

        <div className="tm-tc-grid">
          <section className="tm-tc-vault" aria-label="Time capsule preview">
            <div className="tm-tc-vault-stage">
              {photoUrl ? (
                <img src={photoUrl} alt="Your 2026 capsule preview" className="tm-tc-vault-img" />
              ) : (
                <div className="tm-tc-placeholder">
                  <strong>Chrome Vault Ready</strong>
                  <span>Choose a photo on the right — processed 100% locally in memory.</span>
                </div>
              )}
              {top && <p className="tm-tc-line tm-tc-top">{top}</p>}
              {bottom && <p className="tm-tc-line tm-tc-bottom">{bottom}</p>}
              <span className="tm-tc-cryo-seal">CRYO-SEALED: OPEN {CAPSULE_OPEN_DATE}</span>
              {sealing && <div className="tm-tc-sweep" aria-hidden="true" />}
            </div>
            <div className="tm-tc-vault-foot">
              <span className="tm-tc-tag-badge"># {tag}</span>
              <span className="tm-tc-stamp-site">
                {CAPSULE_STAMP_SITE} · TIME CAPSULE 2026
              </span>
            </div>
          </section>

          <section className="tm-tc-panel" aria-label="Capsule controls">
            <h2>1. Local photo (stays on device)</h2>
            <label
              className={`tm-tc-dropzone ${dragActive ? 'is-drag' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                loadFile(e.dataTransfer?.files?.[0]);
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="tm-tc-file-input"
                onChange={(e) => loadFile(e.target.files?.[0])}
                data-testid="tc-file-input"
              />
              <strong>{photoName ? `Loaded: ${photoName}` : 'Tap to pick or take a photo'}</strong>
              <span>Or drag &amp; drop an image here</span>
            </label>
            <p className="tm-tc-rights">
              Only use photos you took or have permission to use, and ask friends before adding their faces.
            </p>

            <h2>2. Caption &amp; 2026 tag</h2>
            <label className="tm-tc-field">
              Top line
              <input
                type="text"
                value={top}
                maxLength={CAPSULE_LIMITS.top}
                onChange={(e) => setTop(e.target.value)}
                placeholder="ME ENTERING 2026"
              />
            </label>
            <label className="tm-tc-field">
              Bottom line
              <input
                type="text"
                value={bottom}
                maxLength={CAPSULE_LIMITS.bottom}
                onChange={(e) => setBottom(e.target.value)}
                placeholder="SOMEHOW STILL STANDING"
              />
            </label>

            <div className="tm-tc-tags" role="group" aria-label="2026 memory tag">
              {CAPSULE_TAGS.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={tag === t}
                  className={`tm-tc-tag-btn ${tag === t ? 'is-on' : ''}`}
                  onClick={() => setTag(t)}
                >
                  {t}
                </button>
              ))}
            </div>

            {!textCheck.ok && (
              <p className="tm-tc-status is-err" role="alert">
                Some wording isn&apos;t allowed (House Rules). Change it to seal your capsule.
              </p>
            )}
            {error && (
              <p className="tm-tc-status is-err" role="alert">
                {error}
              </p>
            )}
            {status && (
              <p className="tm-tc-status" role="status">
                {status}
              </p>
            )}

            <div className="tm-tc-actions">
              <button
                type="button"
                className="tm-tc-btn is-seal"
                onClick={handleSealAndDownload}
                disabled={!textCheck.ok}
                data-testid="tc-seal-btn"
              >
                Stamp &amp; Seal PNG
              </button>
              {photoUrl && (
                <button type="button" className="tm-tc-btn" onClick={clearPhoto}>
                  Clear photo
                </button>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
