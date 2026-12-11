// T-056: Meme Xmas Cardz. /cards/christmas makes a card, /c/<code> opens one.
// A light standalone page (like /memes/christmas). The card lives in its link; the M$ bonus is
// a fixed house amount claimed once per card in the recipient's own browser.
import { useEffect, useMemo, useState } from 'react';
import {
  CARDS_INTRO,
  CARDS_FAQ,
  CARDS_PATH,
  CARD_BONUS,
  CARD_LIMITS,
  CARD_PICTURES,
  cardBonusBlock,
  cardPath,
  cardTextProblem,
  decodeCard,
  newCardId,
  recordCardClaim,
  rememberMadeCard
} from '../data/xmasCards.js';
import { loadTokenBalance, saveTokenBalance, getTodayDateString } from '../utils/tokenEconomy.js';
import { track } from '../utils/analytics.js';
import './HallOfFamePage.css';
import './XmasCardsPage.css';

const SITE = 'https://www.thememes.net';
const AI_LABEL = 'AI-generated image';
const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function CardFace({ card }) {
  const pic = CARD_PICTURES[card.p];
  return (
    <figure className="tm-xc-card">
      <div className="tm-xc-media">
        <img src={pic.src} alt={`${pic.alt} (${AI_LABEL})`} width={pic.width} height={pic.height} decoding="async" />
        {card.top && <p className="tm-xc-line tm-xc-top">{card.top}</p>}
        {card.bottom && <p className="tm-xc-line tm-xc-bottom">{card.bottom}</p>}
      </div>
      <figcaption className="tm-xc-names">
        {card.to && <span>To {card.to}</span>}
        {card.from && <span>From {card.from}</span>}
        <span className="tm-xc-ai">{AI_LABEL}</span>
      </figcaption>
    </figure>
  );
}

function wrapLines(ctx, text, maxW) {
  const words = text.toUpperCase().split(/\s+/).filter(Boolean);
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
  return lines.slice(0, 3);
}

async function renderCardPng(card) {
  const pic = CARD_PICTURES[card.p];
  const img = new Image();
  img.src = pic.src;
  await img.decode();
  try {
    await document.fonts?.load?.('64px Anton');
  } catch {
    // fall back to Impact
  }
  const W = 1080;
  const H = Math.round((W * pic.height) / pic.width);
  const FOOT = 110;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H + FOOT;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, W, H);
  const size = 70;
  ctx.font = `${size}px Anton, Impact, 'Arial Black', sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#000';
  ctx.fillStyle = '#fff';
  const draw = (text, fromTop) => {
    const lines = wrapLines(ctx, text, W - 60);
    lines.forEach((l, i) => {
      const y = fromTop ? 30 + size * (i + 1) : H - 30 - size * (lines.length - 1 - i);
      ctx.strokeText(l, W / 2, y);
      ctx.fillText(l, W / 2, y);
    });
  };
  if (card.top) draw(card.top, true);
  if (card.bottom) draw(card.bottom, false);
  ctx.fillStyle = '#0b0a18';
  ctx.fillRect(0, H, W, FOOT);
  ctx.font = "600 34px system-ui, sans-serif";
  ctx.fillStyle = '#ffd25a';
  const names = [card.to && `To ${card.to}`, card.from && `From ${card.from}`].filter(Boolean).join('  ·  ');
  ctx.fillText(names || 'Merry Christmas', W / 2, H + 50);
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillStyle = '#9fb3c8';
  ctx.fillText(`${AI_LABEL} · www.thememes.net`, W / 2, H + 90);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

async function downloadCard(card) {
  const blob = await renderCardPng(card);
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'thememes-xmas-card.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  track('xmas_card', { action: 'download' });
}

function Creator() {
  const today = getTodayDateString();
  const pictures = useMemo(() => CARD_PICTURES.filter((p) => p.from <= today), [today]);
  const [p, setP] = useState(pictures[pictures.length - 1]?.id ?? 0);
  const [to, setTo] = useState('');
  const [from, setFrom] = useState('');
  const [top, setTop] = useState(CARD_PICTURES[p]?.top || '');
  const [bottom, setBottom] = useState(CARD_PICTURES[p]?.bottom || '');
  const [id] = useState(newCardId);
  const [status, setStatus] = useState('');

  const card = { id, p, to, from, top, bottom };
  const problem = cardTextProblem(card);
  const path = cardPath(card);
  const link = `${SITE}${path}`;
  const shareText = `🎄 I made you a meme Christmas card${to ? `, ${to}` : ''}! Open it:`;

  const pick = (pic) => {
    if (top === (CARD_PICTURES[p]?.top || '')) setTop(pic.top);
    if (bottom === (CARD_PICTURES[p]?.bottom || '')) setBottom(pic.bottom);
    setP(pic.id);
  };

  const share = async () => {
    rememberMadeCard(id);
    track('xmas_card', { action: 'share' });
    if (navigator.share) {
      try {
        await navigator.share({ title: 'A meme Christmas card for you', text: shareText, url: link });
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

  return (
    <>
      <section className="tm-xc-maker" aria-label="Make your card">
        <div className="tm-xc-preview">
          <CardFace card={{ ...card, to: to.trim(), from: from.trim() }} />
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
                className={`tm-xc-pick ${pic.id === p ? 'is-on' : ''}`}
                onClick={() => pick(pic)}
              >
                <img src={pic.src} alt={pic.alt} loading="lazy" width="96" height="85" />
              </button>
            ))}
          </div>
          <h2>2. Write the joke</h2>
          <label>
            Top text
            <input value={top} maxLength={CARD_LIMITS.line} onChange={(e) => setTop(e.target.value)} placeholder="Optional" />
          </label>
          <label>
            Bottom text
            <input value={bottom} maxLength={CARD_LIMITS.line} onChange={(e) => setBottom(e.target.value)} />
          </label>
          <h2>3. Who is it for?</h2>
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
            🎁 Comes with <strong>M${CARD_BONUS} free play-money</strong> from the arcade for whoever opens it. It
            doesn&apos;t come out of your balance. MemeDollarz are never bought, have no cash value and can&apos;t be
            cashed out. Links, emails and phone numbers are removed from card text.
          </p>
          {problem && (
            <p className="tm-xc-status is-bad" role="alert">
              Some of that wording isn't allowed on cards (House Rules). Change it to send your card.
            </p>
          )}
          <div className="tm-xc-actions" hidden={Boolean(problem)}>
            <button type="button" className="tm-xc-btn is-main" onClick={share}>
              📨 Send card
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
                rememberMadeCard(id);
                downloadCard(card);
              }}
            >
              ⬇ Download
            </button>
          </div>
          {status && (
            <p className="tm-xc-status" role="status">
              {status}
            </p>
          )}
        </div>
      </section>
    </>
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
          🎄 Make a meme card
        </a>
      </section>
    );
  }

  if (!open) {
    return (
      <section className="tm-xc-envelope">
        <p className="tm-xc-kicker">You&apos;ve got a meme card</p>
        <h1>{card.from ? `From ${card.from}` : 'From a friend'} 🎄</h1>
        <button type="button" className="tm-xc-btn is-main tm-xc-open" onClick={() => setOpen(true)}>
          ✉️ Open your card
        </button>
      </section>
    );
  }

  const claim = () => {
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
              🎉 <strong>M${CARD_BONUS} added!</strong> Free play-money for the arcade games. No cash value.
            </p>
            <a className="tm-xc-btn is-main" href="/games">
              🕹️ Play now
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
              🎁 Claim your free MemeDollarz &amp; play
            </button>
          </>
        )}
        <a className="tm-xc-btn" href={CARDS_PATH}>
          🎄 Send a meme card back
        </a>
      </div>
      <p className="tm-xc-fine">
        The words on this card were written by the sender, not THE MEMES.net.{' '}
        <a href={`mailto:contact@thememes.net?subject=${encodeURIComponent('Report a Christmas card')}&body=${encodeURIComponent(`Card link: ${SITE}/c/${code}`)}`}>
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

  return (
    <div className="tm-hof-page">
      <main className="tm-hof-shell tm-xc-shell">
        <div className="tm-hof-topbar">
          <a href="/" className="tm-hof-back">
            ← Back to Memes &amp; Arcade
          </a>
          <a href="/memes/christmas" className="tm-hof-back">
            🎄 Christmas memes
          </a>
        </div>
        <header className="tm-hof-hero">
          <h1>🎄 Meme Christmas Cards</h1>
          <p>{CARDS_INTRO[0]}</p>
        </header>
        <Creator />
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
