/**
 * Time Capsule 2026 ("Chrome Vault") — 100% client-side helpers.
 * Photos stay strictly in browser memory; zero network calls, zero uploads, zero storage.
 */
import { checkTexts } from '../../supabase/functions/_shared/textFilter.js';

export const CAPSULE_MAX_W = 1080;
export const CAPSULE_MAX_H = 1350;
export const CAPSULE_MIN_FRAME = 640;
export const CAPSULE_CAPTION_LINES = 3;
export const CAPSULE_OPEN_DATE = '2027-12-31';
export const CAPSULE_STAMP_SITE = 'www.thememes.net';
export const CAPSULE_LIMITS = Object.freeze({ top: 70, bottom: 70 });

export const CAPSULE_TAGS = Object.freeze([
  'Survived 2026',
  'Sleep Optional',
  'Plot Twist Year',
  'Main Character Energy',
  'Send More Coffee'
]);

/** Fits an image cleanly inside maxW x maxH while keeping aspect ratio. */
export function fitCapsuleDimensions(width, height, maxW = CAPSULE_MAX_W, maxH = CAPSULE_MAX_H) {
  const w = Math.max(1, Math.floor(Number(width) || 0));
  const h = Math.max(1, Math.floor(Number(height) || 0));
  const scale = Math.min(1, maxW / w, maxH / h);
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale))
  };
}

/** Validates capsule captions & tag against site House Rules. */
export function validateCapsuleText({ top = '', bottom = '', tag = '' } = {}) {
  const res = checkTexts([String(top || ''), String(bottom || ''), String(tag || '')]);
  if (res.decision === 'reject') {
    return { ok: false, category: res.category || 'blocked' };
  }
  return { ok: true, category: '' };
}

/** Builds the stamped lines rendered onto the exported PNG. */
export function buildCapsuleStampLines({ tag = '', openDate = CAPSULE_OPEN_DATE } = {}) {
  return {
    sealLine: `CRYO-SEALED: OPEN ${openDate}`,
    siteLine: `${CAPSULE_STAMP_SITE} · TIME CAPSULE 2026`,
    tagLine: String(tag || '').trim()
  };
}

function wrapLines(ctx, text, maxW, maxLines = 3) {
  const words = String(text || '').toUpperCase().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

/**
 * Renders the composite Time Capsule 2026 PNG onto `canvas` completely locally.
 */
export function renderTimeCapsuleCanvas(
  canvas,
  { image = null, top = '', bottom = '', tag = CAPSULE_TAGS[0], openDate = CAPSULE_OPEN_DATE } = {}
) {
  if (!canvas) return null;
  const srcW = image?.naturalWidth || image?.width || 900;
  const srcH = image?.naturalHeight || image?.height || 1000;
  const mediaBox = fitCapsuleDimensions(srcW, srcH, CAPSULE_MAX_W - 80, CAPSULE_MAX_H - 220);
  // Frame never smaller than CAPSULE_MIN_FRAME on either side: very tall or wide photos are
  // letterboxed inside it, so captions, the seal and the thememes.net stamp always fit (QA).
  const frame = {
    width: Math.max(CAPSULE_MIN_FRAME, mediaBox.width),
    height: Math.max(CAPSULE_MIN_FRAME, mediaBox.height)
  };

  const pad = 40;
  const footerH = 140;
  const W = frame.width + pad * 2;
  const H = frame.height + pad + footerH;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Brushed chrome vault backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#07060f');
  bg.addColorStop(0.5, '#110d22');
  bg.addColorStop(1, '#1b1536');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Holographic cyan foil outer border
  ctx.strokeStyle = '#19f0ff';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  const imgX = pad;
  const imgY = pad;
  if (image) {
    ctx.fillStyle = '#0b0a18';
    ctx.fillRect(imgX, imgY, frame.width, frame.height);
    ctx.drawImage(
      image,
      imgX + Math.round((frame.width - mediaBox.width) / 2),
      imgY + Math.round((frame.height - mediaBox.height) / 2),
      mediaBox.width,
      mediaBox.height
    );
  } else {
    ctx.fillStyle = '#0b0a18';
    ctx.fillRect(imgX, imgY, frame.width, frame.height);
    ctx.strokeStyle = 'rgba(25, 240, 255, 0.2)';
    ctx.lineWidth = 2;
    for (let x = imgX + 48; x < imgX + frame.width; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, imgY);
      ctx.lineTo(x, imgY + frame.height);
      ctx.stroke();
    }
    for (let y = imgY + 48; y < imgY + frame.height; y += 48) {
      ctx.beginPath();
      ctx.moveTo(imgX, y);
      ctx.lineTo(imgX + frame.width, y);
      ctx.stroke();
    }
  }

  // Meme captions
  const fontSize = Math.max(36, Math.round(frame.width * 0.068));
  ctx.font = `900 ${fontSize}px Anton, Impact, 'Arial Black', sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#07060f';
  ctx.fillStyle = '#f4f1ff';

  if (top.trim()) {
    const lines = wrapLines(ctx, top, frame.width - 48, CAPSULE_CAPTION_LINES);
    lines.forEach((line, i) => {
      const y = imgY + 28 + fontSize * (i + 1);
      ctx.strokeText(line, W / 2, y);
      ctx.fillText(line, W / 2, y);
    });
  }

  if (bottom.trim()) {
    const lines = wrapLines(ctx, bottom, frame.width - 48, CAPSULE_CAPTION_LINES);
    lines.forEach((line, i) => {
      const y = imgY + frame.height - 96 - fontSize * (lines.length - 1 - i);
      ctx.strokeText(line, W / 2, y);
      ctx.fillText(line, W / 2, y);
    });
  }

  // Neon cryo-seal stamp on bottom-right of media (clear of bottom caption)
  const { sealLine, siteLine, tagLine } = buildCapsuleStampLines({ tag, openDate });
  ctx.save();
  ctx.translate(imgX + frame.width - 165, imgY + frame.height - 42);
  ctx.rotate(-0.07);
  ctx.fillStyle = 'rgba(17, 13, 34, 0.9)';
  ctx.strokeStyle = '#ff2e88';
  ctx.lineWidth = 4;
  ctx.fillRect(-140, -28, 280, 56);
  ctx.strokeRect(-140, -28, 280, 56);
  ctx.font = '800 17px Oxanium, system-ui, sans-serif';
  ctx.fillStyle = '#ffd9ea';
  ctx.textAlign = 'center';
  ctx.fillText(sealLine, 0, 6);
  ctx.restore();

  // Footer stamp with tag & thememes.net mark
  const footY = imgY + frame.height + 44;
  ctx.textAlign = 'center';
  if (tagLine) {
    ctx.font = '700 28px Oxanium, Outfit, sans-serif';
    ctx.fillStyle = '#e2fdff';
    ctx.fillText(`# ${tagLine}`, W / 2, footY);
  }
  ctx.font = '700 22px Outfit, system-ui, sans-serif';
  ctx.fillStyle = '#a59fc4';
  ctx.fillText(siteLine, W / 2, footY + 46);

  return canvas;
}
