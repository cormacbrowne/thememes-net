// Builds public/seed/meme-airwalk-2026.gif: an original neon character air-walking up
// invisible steps (art ported from src/components/AirWalkMeme.jsx on gemini/air-walk).
// Frames are drawn on a canvas in headless Chromium (Playwright), then encoded with gifenc.
// Run:  npm i --no-save gifenc && node scripts/make-airwalk-gif.mjs
import { chromium } from 'playwright';
import gifenc from 'gifenc';
const { GIFEncoder, quantize, applyPalette } = gifenc;
import { readFileSync, writeFileSync } from 'node:fs';

const W = 480;
const H = 480;
const FRAMES = 32;
const DELAY_MS = 70;
const TOP = 'ME LEAVING 2026';
const BOTTOM = 'LIKE I HAD TRACTION THE WHOLE TIME';
const OUT = process.argv[2] || 'public/seed/meme-airwalk-2026.gif';

const font = readFileSync('public/fonts/orbitron-latin-wght.woff2').toString('base64');

function drawFrame(t, W, H, TOP, BOTTOM) {
  const c = document.getElementById('c');
  const g = c.getContext('2d');
  const TAU = Math.PI * 2;
  const BAR = 84;

  // Sky
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#040610');
  sky.addColorStop(0.65, '#0b0a22');
  sky.addColorStop(1, '#1b0d33');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);

  // World scrolls down-left by exactly two steps per loop, so the loop is seamless.
  const STEP_DX = 70;
  const STEP_DY = 46;
  const ox = -t * 2 * STEP_DX;
  const oy = t * 2 * STEP_DY;

  // Stars (slow parallax, wraps on a 2-step period)
  const stars = [[44, 62, '#19f0ff', 3], [118, 128, '#ff3ea5', 2], [196, 54, '#19f0ff', 3], [262, 104, '#f8fafc', 2],
    [344, 78, '#ff3ea5', 3], [74, 214, '#19f0ff', 2], [318, 206, '#19f0ff', 3], [430, 248, '#ff3ea5', 2],
    [410, 140, '#f8fafc', 2], [150, 300, '#f8fafc', 2], [40, 330, '#ff3ea5', 3], [250, 350, '#19f0ff', 2],
    [460, 330, '#f8fafc', 3], [100, 400, '#19f0ff', 2], [380, 410, '#ff3ea5', 2], [220, 180, '#f8fafc', 2]];
  for (const [x, y, col, s] of stars) {
    const px = (((x + ox * 0.35) % W) + W) % W;
    const py = BAR + ((((y + oy * 0.35 - BAR) % (H - 2 * BAR)) + (H - 2 * BAR)) % (H - 2 * BAR));
    const tw = 0.55 + 0.45 * Math.sin(TAU * (t * 2 + x * 0.01));
    g.globalAlpha = tw;
    g.fillStyle = col;
    g.fillRect(Math.round(px), Math.round(py), s, s);
  }
  g.globalAlpha = 1;

  // Far-below city grid, falling away
  g.strokeStyle = 'rgba(25,240,255,0.16)';
  g.lineWidth = 1;
  for (let k = 0; k < 6; k++) {
    const y = H - BAR - 6 + ((k * 14 + oy * 0.6) % 84) - 20;
    if (y > H - BAR - 60 && y < H - BAR) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }
  }

  // Walker anchor (centre of the stage) and stride phase: two strides per loop.
  const cx = 226;
  const cy = 236;
  const phase = TAU * 2 * t;
  const bob = -Math.abs(Math.sin(phase)) * 6;

  // Steps: one every STEP_DX/STEP_DY along the diagonal; each glows as a foot lands on it.
  for (let i = -3; i <= 4; i++) {
    const sx = cx - 26 + i * STEP_DX + ox;
    const sy = cy + 72 - i * STEP_DY + oy;
    // distance (in step units) from the foot's current position
    const d = Math.abs(i - t * 2 - 0.0);
    const glow = Math.max(0, 1 - d * 0.75);
    if (glow <= 0.02) continue;
    const col = i % 2 === 0 ? '#19f0ff' : '#ff3ea5';
    g.save();
    g.globalAlpha = glow;
    g.shadowColor = col;
    g.shadowBlur = 14 * glow;
    g.strokeStyle = col;
    g.lineWidth = 3;
    g.beginPath();
    g.roundRect(sx, sy, 64, 9, 3);
    g.stroke();
    g.shadowBlur = 0;
    g.fillStyle = '#39ff88';
    g.fillRect(sx - 3, sy + 3, 5, 4);
    g.fillRect(sx + 62, sy + 3, 5, 4);
    g.restore();
  }

  // Walker (ported from AirWalkMeme.jsx, scaled 1.35x)
  g.save();
  g.translate(cx, cy + bob);
  g.scale(1.35, 1.35);
  g.lineCap = 'round';

  // Scarf flutter
  const fl = Math.sin(phase * 2) * 4;
  g.fillStyle = '#ff3ea5';
  g.beginPath();
  g.moveTo(-8, -14);
  g.lineTo(-42, -19 + fl);
  g.lineTo(-34, -3 + fl * 0.6);
  g.lineTo(-8, 0);
  g.closePath();
  g.fill();

  const leg = (angle, stroke, shoe) => {
    g.save();
    g.translate(0, 22);
    g.rotate(angle);
    g.strokeStyle = stroke;
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, 32);
    g.stroke();
    g.fillStyle = shoe;
    g.beginPath();
    g.roundRect(-4, 29, 16, 7, 2);
    g.fill();
    g.restore();
  };
  const swing = Math.sin(phase) * 0.55;
  leg(swing, '#7c3aed', '#19f0ff');

  // Torso
  g.fillStyle = '#11162c';
  g.strokeStyle = '#19f0ff';
  g.lineWidth = 2.5;
  g.beginPath();
  g.roundRect(-14, -18, 28, 42, 3);
  g.fill();
  g.stroke();
  g.strokeStyle = '#ff3ea5';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-6, -4);
  g.lineTo(6, -4);
  g.stroke();

  leg(-swing, '#a855f7', '#ff3ea5');

  // Helmet + visor
  g.fillStyle = '#0f172a';
  g.strokeStyle = '#19f0ff';
  g.lineWidth = 2.5;
  g.beginPath();
  g.roundRect(-13, -44, 26, 24, 4);
  g.fill();
  g.stroke();
  g.save();
  g.shadowColor = '#19f0ff';
  g.shadowBlur = 8;
  g.fillStyle = '#19f0ff';
  g.beginPath();
  g.roundRect(-3, -36, 18, 7, 2);
  g.fill();
  g.restore();
  g.fillStyle = '#f8fafc';
  g.fillRect(7, -34, 6, 3);

  // Pumping arm
  g.save();
  g.translate(4, -9);
  g.rotate(-swing * 0.9 - 0.4);
  g.strokeStyle = '#19f0ff';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, 21);
  g.stroke();
  g.restore();
  g.restore();

  // Caption bars (classic meme layout, neon type)
  const bar = (y, text) => {
    g.fillStyle = '#05060d';
    g.fillRect(0, y, W, BAR);
    g.fillStyle = 'rgba(25,240,255,0.55)';
    g.fillRect(0, y === 0 ? BAR - 2 : y, W, 2);
    let size = 34;
    g.font = `900 ${size}px Orb`;
    const words = text.split(' ');
    let lines = [text];
    while (size > 18) {
      g.font = `900 ${size}px Orb`;
      if (g.measureText(text).width <= W - 32) { lines = [text]; break; }
      // try two lines
      let best = null;
      for (let k = 1; k < words.length; k++) {
        const a = words.slice(0, k).join(' ');
        const b = words.slice(k).join(' ');
        const w = Math.max(g.measureText(a).width, g.measureText(b).width);
        if (!best || w < best.w) best = { a, b, w };
      }
      if (best && best.w <= W - 32 && size <= 28) { lines = [best.a, best.b]; break; }
      size -= 2;
    }
    g.font = `900 ${size}px Orb`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const lh = size * 1.15;
    const y0 = y + BAR / 2 - ((lines.length - 1) * lh) / 2;
    lines.forEach((ln, idx) => {
      g.save();
      g.shadowColor = '#ff3ea5';
      g.shadowBlur = 10;
      g.fillStyle = '#f8fafc';
      g.fillText(ln, W / 2, y0 + idx * lh);
      g.restore();
    });
  };
  bar(0, TOP);
  bar(H - BAR, BOTTOM);

  // thememes.net stamp
  g.font = '700 13px Orb';
  g.textAlign = 'right';
  g.textBaseline = 'alphabetic';
  g.fillStyle = 'rgba(25,240,255,0.85)';
  g.fillText('thememes.net', W - 10, H - BAR - 10);

  return Array.from(g.getImageData(0, 0, W, H).data);
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage();
await page.setContent(`<style>@font-face{font-family:Orb;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:400 900}</style>
<canvas id="c" width="${W}" height="${H}"></canvas><span style="font-family:Orb;font-weight:900">.</span>`);
await page.evaluate(() => document.fonts.ready);
await page.evaluate(() => document.fonts.load('900 30px Orb'));

const frames = [];
for (let i = 0; i < FRAMES; i++) {
  const data = await page.evaluate(drawFrame.toString().replace(/^function drawFrame/, '(function') + `)(${i / FRAMES}, ${W}, ${H}, ${JSON.stringify(TOP)}, ${JSON.stringify(BOTTOM)})`);
  frames.push(Uint8Array.from(data));
}
if (process.env.PREVIEW) {
  await page.evaluate(drawFrame.toString().replace(/^function drawFrame/, '(function') + `)(${Number(process.env.PREVIEW_T || 0.25)}, ${W}, ${H}, ${JSON.stringify(TOP)}, ${JSON.stringify(BOTTOM)})`);
  await page.locator('#c').screenshot({ path: process.env.PREVIEW });
}
await browser.close();

// One global palette from a sample of frames keeps the file small and colours stable.
const sample = new Uint8Array(W * H * 4 * 4);
[0, 8, 16, 24].forEach((f, k) => sample.set(frames[f], k * W * H * 4));
const palette = quantize(sample, 96);
const gif = GIFEncoder();
frames.forEach((rgba, i) => {
  const index = applyPalette(rgba, palette);
  gif.writeFrame(index, W, H, i === 0 ? { palette, delay: DELAY_MS, repeat: 0 } : { delay: DELAY_MS });
});
gif.finish();
writeFileSync(OUT, gif.bytes());
console.log(`${OUT}: ${(gif.bytes().length / 1024).toFixed(0)} KB, ${FRAMES} frames`);
