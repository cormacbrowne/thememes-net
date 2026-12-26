// T-056 + Wave 1: Meme Christmas & New Year 2027 Cards with Neon Stickers & Personal Messages.
// /cards/christmas makes a card, /c/<code> opens one. The card lives in its link; the M$ bonus is
// a fixed house amount claimed once per card in the recipient's own browser.
import { useEffect, useMemo, useState } from 'react';
import {
  CARDS_INTRO,
  CARDS_FAQ,
  CARDS_PATH,
  CARD_BONUS,
  CARD_LIMITS,
  CARD_PICTURES,
  CARD_WISHES,
  cardBonusBlock,
  cardPath,
  cardTextProblem,
  decodeCard,
  newCardId,
  recordCardClaim,
  rememberMadeCard
} from '../data/xmasCards.js';
import { loadTokenBalance, saveTokenBalance, getTodayDateString } from '../utils/tokenEconomy.js';
import { isNewYearCardSeason } from '../utils/cardSeason.js';
import { track } from '../utils/analytics.js';
import { sfx } from '../utils/soundEngine.js';
import StickerStage from './cards/StickerStage.jsx';
import StickerTray from './cards/StickerTray.jsx';
import { stickerToSvgDataUrl, drawNewYearSceneToCanvas } from './cards/cardArtData.js';
import NewYearSceneArt from './cards/NewYearSceneArt.jsx';
import AiCardWriter from './cards/AiCardWriter.jsx';
import './HallOfFamePage.css';
import './XmasCardsPage.css';

const SITE = 'https://www.thememes.net';
const AI_LABEL = 'AI-generated image';
const VECTOR_LABEL = 'Original neon art';
const reducedMotion = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement?.dataset?.reducedMotion === 'on');

function CardFace({
  card,
  editable = false,
  selectedSticker = -1,
  onSelectSticker,
  onMoveSticker,
  aiWritten = false
}) {
  const pic = CARD_PICTURES[card.p] || CARD_PICTURES[0];
  const isNewYear = card.theme === 'newyear' || pic.theme === 'newyear';
  const artLabel = pic.aiGenerated ? AI_LABEL : VECTOR_LABEL;
  const noteText = (card.msg || '').trim();

  return (
    <figure className={`tm-xc-card ${isNewYear ? 'is-ny' : ''}`}>
      <div className="tm-xc-media">
        {pic.svgScene ? (
          <NewYearSceneArt sceneId={pic.svgScene} alt={pic.alt} />
        ) : (
          <img
            src={pic.src}
            alt={pic.aiGenerated ? `${pic.alt} (${AI_LABEL})` : pic.alt}
            width={pic.width}
            height={pic.height}
            decoding="async"
          />
        )}
        {card.top && <p className="tm-xc-line tm-xc-top">{card.top}</p>}
        {card.bottom && <p className="tm-xc-line tm-xc-bottom">{card.bottom}</p>}
        <StickerStage
          stickers={card.stickers || []}
          editable={editable}
          selectedIdx={selectedSticker}
          onSelect={onSelectSticker}
          onMove={onMoveSticker}
        />
      </div>
      {noteText && (
        <div className="tm-xc-message-box">
          <p className="tm-xc-message-text">{noteText}</p>
        </div>
      )}
      <figcaption className="tm-xc-names">
        {card.to && <span>To {card.to}</span>}
        {card.from && <span>From {card.from}</span>}
        {(aiWritten || card.ai === 1) && (
          <span className="tm-xc-ai-written" data-testid="card-ai-written-pill">
            AI-written
          </span>
        )}
        <span className="tm-xc-ai">{artLabel}</span>
      </figcaption>
    </figure>
  );
}

function wrapLines(ctx, text, maxW, maxLines = 3, uppercase = true) {
  const src = uppercase ? text.toUpperCase() : text;
  const words = src.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

async function renderCardPng(card) {
  const pic = CARD_PICTURES[card.p] || CARD_PICTURES[0];
  try {
    await document.fonts?.load?.('64px Anton');
  } catch {
    // fall back to Impact
  }
  const W = 1080;
  const H = Math.round((W * pic.height) / pic.width);
  const note = (card.msg || '').trim();
  const NOTE_H = note ? 130 : 0;
  const FOOT = 110;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H + NOTE_H + FOOT;
  const ctx = canvas.getContext('2d');

  if (pic.svgScene) {
    drawNewYearSceneToCanvas(ctx, pic.svgScene, W, H);
  } else {
    const img = new Image();
    img.src = pic.src;
    await img.decode();
    ctx.drawImage(img, 0, 0, W, H);
  }

  // Captions
  const size = 70;
  ctx.font = `${size}px Anton, Impact, 'Arial Black', sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#000';
  ctx.fillStyle = '#fff';
  const drawCaption = (text, fromTop) => {
    const lines = wrapLines(ctx, text, W - 60, 3, true);
    lines.forEach((l, i) => {
      const y = fromTop ? 30 + size * (i + 1) : H - 30 - size * (lines.length - 1 - i);
      ctx.strokeText(l, W / 2, y);
      ctx.fillText(l, W / 2, y);
    });
  };
  if (card.top) drawCaption(card.top, true);
  if (card.bottom) drawCaption(card.bottom, false);

  // Stickers
  for (const st of card.stickers || []) {
    const url = stickerToSvgDataUrl(st.id);
    if (!url) continue;
    const sImg = new Image();
    sImg.src = url;
    try {
      await sImg.decode();
      const baseSize = 150 * ((st.s || 100) / 100);
      const cx = (st.x / 100) * W;
      const cy = (st.y / 100) * H;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(((st.r || 0) * Math.PI) / 180);
      ctx.drawImage(sImg, -baseSize / 2, -baseSize / 2, baseSize, baseSize);
      ctx.restore();
    } catch {
      // skip sticker if decode fails
    }
  }

  // Personal note strip
  if (note) {
    ctx.fillStyle = '#110d22';
    ctx.fillRect(0, H, W, NOTE_H);
    ctx.strokeStyle = '#19f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H + 1);
    ctx.lineTo(W, H + 1);
    ctx.stroke();
    ctx.font = '600 28px Outfit, system-ui, sans-serif';
    ctx.fillStyle = '#f4f1ff';
    ctx.textAlign = 'center';
    const noteLines = wrapLines(ctx, note, W - 96, 3, false);
    const startY = H + (NOTE_H - (noteLines.length - 1) * 34) / 2 + 10;
    noteLines.forEach((line, idx) => ctx.fillText(line, W / 2, startY + idx * 34));
  }

  // Footer
  const footY = H + NOTE_H;
  ctx.fillStyle = '#07060f';
  ctx.fillRect(0, footY, W, FOOT);
  ctx.font = '700 34px Outfit, system-ui, sans-serif';
  ctx.fillStyle = '#ffb800';
  ctx.textAlign = 'center';
  const defaultGreet = card.theme === 'newyear' ? 'Happy New Year 2027' : 'Merry Christmas';
  const names = [card.to && `To ${card.to}`, card.from && `From ${card.from}`].filter(Boolean).join('  ·  ');
  ctx.fillText(names || defaultGreet, W / 2, footY + 48);
  ctx.font = '24px Outfit, system-ui, sans-serif';
  ctx.fillStyle = '#a59fc4';
  const artLabel = pic.aiGenerated ? AI_LABEL : VECTOR_LABEL;
  ctx.fillText(`${artLabel}${card.ai ? ' · AI-written text' : ''} · www.thememes.net`, W / 2, footY + 88);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

async function downloadCard(card) {
  const blob = await renderCardPng(card);
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = card.theme === 'newyear' ? 'thememes-2027-card.png' : 'thememes-xmas-card.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  track('xmas_card', { action: 'download' });
}

function Creator({ initialTheme = 'xmas' }) {
  const today = getTodayDateString();
  const [theme, setTheme] = useState(initialTheme === 'newyear' ? 'newyear' : 'xmas');
  const pictures = useMemo(
    () => CARD_PICTURES.filter((pic) => pic.from <= today && pic.theme === theme),
    [today, theme]
  );
  const [p, setP] = useState(() => {
    const list = CARD_PICTURES.filter((pic) => pic.from <= today && pic.theme === theme);
    return list[list.length - 1]?.id ?? 0;
  });
  const [to, setTo] = useState('');
  const [from, setFrom] = useState('');
  const [top, setTop] = useState(() => CARD_PICTURES[p]?.top || '');
  const [bottom, setBottom] = useState(() => CARD_PICTURES[p]?.bottom || '');
  const [msg, setMsg] = useState('');
  const [stickers, setStickers] = useState([]);
  const [selectedSticker, setSelectedSticker] = useState(-1);
  const [id] = useState(newCardId);
  const [status, setStatus] = useState('');
  const [aiWritten, setAiWritten] = useState(false);

  const switchTheme = (nextTheme) => {
    if (nextTheme === theme) return;
    sfx.playClick();
    setTheme(nextTheme);
    const list = CARD_PICTURES.filter((pic) => pic.from <= today && pic.theme === nextTheme);
    const nextPic = list[list.length - 1] || CARD_PICTURES[0];
    setP(nextPic.id);
    setTop(nextPic.top || '');
    setBottom(nextPic.bottom || '');
    setAiWritten(false);
    setStatus('');
  };

  const card = { id, p, theme, to, from, top, bottom, msg, stickers, ...(aiWritten ? { ai: 1 } : {}) };
  const problem = cardTextProblem(card);
  const path = cardPath(card);
  const link = `${SITE}${path}`;
  const isNy = theme === 'newyear';
  const shareText = isNy
    ? `🪩 I made you a Happy New Year 2027 meme card${to ? `, ${to}` : ''}! Open it:`
    : `🎄 I made you a meme Christmas card${to ? `, ${to}` : ''}! Open it:`;

  const pick = (pic) => {
    sfx.playClick();
    if (top === (CARD_PICTURES[p]?.top || '')) setTop(pic.top);
    if (bottom === (CARD_PICTURES[p]?.bottom || '')) setBottom(pic.bottom);
    setP(pic.id);
  };

  const addSticker = (stickerId) => {
    if (stickers.length >= CARD_LIMITS.maxStickers) return;
    sfx.playClick();
    const slot = stickers.length;
    const offsets = [
      [22, 22], [78, 22], [20, 76], [80, 76],
      [50, 18], [50, 80], [16, 48], [84, 48]
    ];
    const [x, y] = offsets[slot % offsets.length];
    const next = [...stickers, { id: stickerId, x, y, s: 100, r: (slot % 2 ? -8 : 8) }];
    setStickers(next);
    setSelectedSticker(next.length - 1);
  };

  const moveSticker = (idx, x, y) => {
    setStickers((prev) => prev.map((item, i) => (i === idx ? { ...item, x, y } : item)));
  };

  const updateSticker = (idx, patch) => {
    sfx.playClick();
    setStickers((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const removeSticker = (idx) => {
    sfx.playClick();
    setStickers((prev) => prev.filter((_, i) => i !== idx));
    setSelectedSticker(-1);
  };

  const clearStickers = () => {
    sfx.playClick();
    setStickers([]);
    setSelectedSticker(-1);
  };

  const share = async () => {
    sfx.playClick();
    rememberMadeCard(id);
    track('xmas_card', { action: 'share' });
    if (navigator.share) {
      try {
        await navigator.share({
          title: isNy ? 'A New Year 2027 meme card for you' : 'A meme Christmas card for you',
          text: shareText,
          url: link
        });
        return;
      } catch {
        // cancelled: fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setStatus('Link copied. Paste it anywhere to send your card.');
    } catch {
      setStatus(link);
    }
  };

  const wishes = CARD_WISHES[theme] || CARD_WISHES.xmas;

  return (
    <section className="tm-xc-maker" aria-label="Make your card">
      <div className="tm-xc-preview">
        <div className="tm-xc-theme-bar" role="tablist" aria-label="Card season theme">
          {isNewYearCardSeason() ? (
            <>
              <button
                type="button"
                role="tab"
                aria-selected={theme === 'newyear'}
                className={`tm-xc-theme-tab ${theme === 'newyear' ? 'is-on' : ''}`}
                onClick={() => switchTheme('newyear')}
              >
                New Year 2027
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={theme === 'xmas'}
                className={`tm-xc-theme-tab ${theme === 'xmas' ? 'is-on' : ''}`}
                onClick={() => switchTheme('xmas')}
              >
                Christmas
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                role="tab"
                aria-selected={theme === 'xmas'}
                className={`tm-xc-theme-tab ${theme === 'xmas' ? 'is-on' : ''}`}
                onClick={() => switchTheme('xmas')}
              >
                Christmas
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={theme === 'newyear'}
                className={`tm-xc-theme-tab ${theme === 'newyear' ? 'is-on' : ''}`}
                onClick={() => switchTheme('newyear')}
              >
                New Year 2027
              </button>
            </>
          )}
        </div>
        <CardFace
          card={{ ...card, to: to.trim(), from: from.trim() }}
          editable
          selectedSticker={selectedSticker}
          onSelectSticker={setSelectedSticker}
          onMoveSticker={moveSticker}
          aiWritten={aiWritten}
        />
      </div>

      <div className="tm-xc-form">
        <h2>1. Pick a picture</h2>
        <div className="tm-xc-picks" role="radiogroup" aria-label="Card picture">
          {pictures.map((pic) => (
            <button
              key={pic.id}
              type="button"
              role="radio"
              aria-checked={pic.id === p}
              aria-label={pic.alt}
              className={`tm-xc-pick ${pic.id === p ? 'is-on' : ''}`}
              onClick={() => pick(pic)}
            >
              {pic.svgScene ? (
                <NewYearSceneArt sceneId={pic.svgScene} alt={pic.alt} />
              ) : (
                <img src={pic.src} alt={pic.alt} loading="lazy" width="96" height="85" />
              )}
            </button>
          ))}
        </div>

        <h2>2. Add neon stickers</h2>
        <StickerTray
          theme={theme}
          stickers={stickers}
          maxStickers={CARD_LIMITS.maxStickers}
          selectedIdx={selectedSticker}
          onAdd={addSticker}
          onUpdate={updateSticker}
          onRemove={removeSticker}
          onClear={clearStickers}
        />

        <h2>3. Write the joke &amp; note</h2>
        <AiCardWriter
          theme={theme}
          pictureAlt={CARD_PICTURES[p]?.alt || ''}
          recipientName={to}
          isAiWritten={aiWritten}
          onApply={(draft) => {
            if (typeof draft.top === 'string') setTop(draft.top);
            if (typeof draft.bottom === 'string') setBottom(draft.bottom);
            if (typeof draft.msg === 'string' && draft.msg) setMsg(draft.msg);
            setAiWritten(true);
          }}
        />
        <label>
          Top text
          <input value={top} maxLength={CARD_LIMITS.line} onChange={(e) => setTop(e.target.value)} placeholder="Optional" />
        </label>
        <label>
          Bottom text
          <input value={bottom} maxLength={CARD_LIMITS.line} onChange={(e) => setBottom(e.target.value)} />
        </label>

        <label className="tm-xc-msg-label">
          <span className="tm-xc-msg-head">
            <span>Personal message</span>
            <span className="tm-xc-char-count">{msg.length}/{CARD_LIMITS.message}</span>
          </span>
          <textarea
            rows={3}
            value={msg}
            maxLength={CARD_LIMITS.message}
            onChange={(e) => setMsg(e.target.value)}
            placeholder={
              isNy
                ? 'Write a Happy New Year 2027 note or Goodbye 2026 joke (max 200 chars)...'
                : 'Write a proper Christmas message inside the card (max 200 chars)...'
            }
          />
        </label>

        <div className="tm-xc-wishes" aria-label="Quick message starters">
          {wishes.map((w, idx) => (
            <button
              key={w}
              type="button"
              className="tm-xc-chip"
              onClick={() => {
                sfx.playClick();
                setMsg(w.slice(0, CARD_LIMITS.message));
              }}
            >
              Wish #{idx + 1}
            </button>
          ))}
        </div>

        <h2>4. Who is it for?</h2>
        <div className="tm-xc-row">
          <label>
            To
            <input value={to} maxLength={CARD_LIMITS.name} onChange={(e) => setTo(e.target.value)} placeholder="Nan" />
          </label>
          <label>
            From
            <input value={from} maxLength={CARD_LIMITS.name} onChange={(e) => setFrom(e.target.value)} placeholder="Your name" />
          </label>
        </div>

        <p className="tm-xc-note">
          Comes with <strong>M${CARD_BONUS} free play-money</strong> from the arcade for whoever opens it. It
          doesn&apos;t come out of your balance. MemeDollarz are never bought, have no cash value and can&apos;t be
          cashed out. Links, emails and phone numbers are removed from card text.
        </p>

        {problem && (
          <p className="tm-xc-status is-bad" role="alert">
            Some of that wording isn&apos;t allowed on cards (House Rules). Change it to send your card.
          </p>
        )}

        <div className="tm-xc-actions" hidden={Boolean(problem)}>
          <button type="button" className="tm-xc-btn is-main" onClick={share}>
            Send card
          </button>
          <a
            className="tm-xc-btn"
            href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${link}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              rememberMadeCard(id);
              track('xmas_card', { action: 'whatsapp' });
            }}
          >
            WhatsApp
          </a>
          <button
            type="button"
            className="tm-xc-btn"
            onClick={() => {
              sfx.playClick();
              rememberMadeCard(id);
              downloadCard(card);
            }}
          >
            Download PNG
          </button>
        </div>

        {status && (
          <p className="tm-xc-status" role="status">
            {status}
          </p>
        )}
      </div>
    </section>
  );
}

function Recipient({ code }) {
  const card = useMemo(() => decodeCard(code), [code]);
  const [open, setOpen] = useState(() => reducedMotion());
  const today = getTodayDateString();
  const [block, setBlock] = useState(() => (card ? cardBonusBlock(card.id, today) : ''));
  const [claimed, setClaimed] = useState(false);

  useEffect(() => {
    if (card) track('xmas_card', { action: 'open' });
  }, [card]);

  if (!card) {
    return (
      <section className="tm-xc-envelope">
        <h1>This card link is broken</h1>
        <p>Part of the link may be missing. Ask the sender to copy it again, or make your own card.</p>
        <a className="tm-xc-btn is-main" href={CARDS_PATH}>
          Make a meme card
        </a>
      </section>
    );
  }

  const pic = CARD_PICTURES[card.p] || CARD_PICTURES[0];
  const isNewYear = card.theme === 'newyear' || pic.theme === 'newyear';

  if (!open) {
    return (
      <section className="tm-xc-envelope">
        <p className="tm-xc-kicker">
          {isNewYear ? 'Happy New Year 2027 card' : "You've got a meme card"}
        </p>
        <h1>{card.from ? `From ${card.from}` : 'From a friend'}</h1>
        <button
          type="button"
          className="tm-xc-btn is-main tm-xc-open"
          onClick={() => {
            sfx.playClick();
            setOpen(true);
          }}
        >
          Open your card
        </button>
      </section>
    );
  }

  const claim = () => {
    sfx.playClick();
    if (!recordCardClaim(card.id, today)) {
      setBlock(cardBonusBlock(card.id, today) || 'claimed');
      return;
    }
    saveTokenBalance(loadTokenBalance() + CARD_BONUS);
    setClaimed(true);
    track('xmas_card', { action: 'claim' });
  };

  const blockText = {
    own: 'This is a card you made, so the bonus is saved for whoever you send it to.',
    claimed: 'The bonus on this card has already been claimed on this device.',
    daily: 'You have claimed today’s card bonuses. Come back tomorrow for more.'
  }[block];

  return (
    <section className={`tm-xc-reveal ${reducedMotion() ? '' : 'is-anim'}`}>
      <CardFace card={card} />
      <div className="tm-xc-claim">
        {claimed ? (
          <>
            <p>
              <strong>M${CARD_BONUS} added!</strong> Free play-money for the arcade games. No cash value.
            </p>
            <a className="tm-xc-btn is-main" href="/games">
              Play now
            </a>
          </>
        ) : blockText ? (
          <p>{blockText}</p>
        ) : (
          <>
            <p>
              This card comes with <strong>M${CARD_BONUS}</strong> from the arcade. MemeDollarz are free play-money: never
              bought, no cash value, can&apos;t be cashed out.
            </p>
            <button type="button" className="tm-xc-btn is-claim" onClick={claim}>
              Claim M${CARD_BONUS} play-money &amp; play
            </button>
          </>
        )}
        <div className="tm-xc-actions">
          <a className="tm-xc-btn" href={CARDS_PATH}>
            Send a meme card back
          </a>
          <button
            type="button"
            className="tm-xc-btn"
            onClick={() => {
              sfx.playClick();
              downloadCard(card);
            }}
          >
            Download PNG
          </button>
        </div>
      </div>
      <p className="tm-xc-fine">
        {card.ai === 1
          ? 'The words on this card were chosen by the sender with help from an AI writer, not by THE MEMES.net.'
          : 'The words on this card were written by the sender, not THE MEMES.net.'}{' '}
        <a
          href={`mailto:contact@thememes.net?subject=${encodeURIComponent(
            isNewYear ? 'Report a New Year card' : 'Report a Christmas card'
          )}&body=${encodeURIComponent(`Card link: ${SITE}/c/${code}`)}`}
        >
          Report this card
        </a>
      </p>
    </section>
  );
}

export default function XmasCardsPage({ pathname = '' }) {
  const m = pathname.match(/^\/c\/([A-Za-z0-9_-]+)\/?$/);
  if (m) {
    return (
      <div className="tm-hof-page">
        <main className="tm-hof-shell tm-xc-shell">
          <Recipient code={m[1]} />
        </main>
      </div>
    );
  }

  const nySeason = isNewYearCardSeason();
  const search = typeof window !== 'undefined' ? window.location?.search || '' : '';
  const initialTheme = search.includes('theme=xmas')
    ? 'xmas'
    : search.includes('theme=newyear') || nySeason
    ? 'newyear'
    : 'xmas';

  return (
    <div className="tm-hof-page">
      <main className="tm-hof-shell tm-xc-shell">
        <div className="tm-hof-topbar">
          <a href="/" className="tm-hof-back">
            ← Back to Memes &amp; Arcade
          </a>
          <a href="/memes/christmas" className="tm-hof-back">
            Christmas memes
          </a>
        </div>
        <header className="tm-hof-hero tm-xc-hero">
          <h1>{nySeason ? '2027 New Year’s & Festive Meme Cards' : 'Meme Christmas & New Year 2027 Cards'}</h1>
          <p>{CARDS_INTRO[0]}</p>
        </header>
        <Creator initialTheme={initialTheme} />
        <section className="tm-xc-about">
          {CARDS_INTRO.slice(1).map((t) => (
            <p key={t.slice(0, 24)}>{t}</p>
          ))}
          <h2>Questions</h2>
          {CARDS_FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </section>
      </main>
    </div>
  );
}
