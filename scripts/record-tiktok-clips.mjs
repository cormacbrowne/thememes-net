// Records 9:16 TikTok clips of the live site. Usage: node scripts/record-tiktok-clips.mjs marketing/tiktok [clipName]
import { chromium } from 'playwright';
const OUT = process.argv[2]; const only = process.argv[3];
const W = 1080, H = 1920, Z = 1080 / 390;

function setup(top, endHtml) {
  const s = document.createElement('style');
  s.textContent = `
  #tt-cap{margin:0;inset:auto;position:fixed;left:16px;right:62px;top:118px;z-index:2147483647;pointer-events:none;
   font:800 26px/1.15 system-ui,sans-serif;color:#fff;text-align:center;padding:12px 14px;border-radius:14px;
   background:rgba(10,8,24,.82);border:2px solid #ff2d95;text-shadow:0 2px 0 #000}
  #tt-end{margin:0;border:0;padding:0;width:100%;height:100%;position:fixed;inset:0;z-index:2147483647;flex-direction:column;align-items:center;justify-content:center;
   background:#0b0a18;color:#fff;font:800 34px/1.2 system-ui,sans-serif;text-align:center;gap:18px}
  #tt-end:popover-open{display:flex}
  #tt-end b{color:#2ef2ff;font-size:40px}`;
  document.head.appendChild(s);
  const c = document.createElement('div'); c.id = 'tt-cap'; c.textContent = top; c.popover = 'manual'; document.body.appendChild(c); c.showPopover();
  const e = document.createElement('div'); e.id = 'tt-end'; e.innerHTML = endHtml; e.popover = 'manual'; document.body.appendChild(e);
  const chip = document.querySelector('.tm-invaders-boss-chip'); if (chip) chip.style.visibility = 'hidden';
  document.querySelectorAll('button,a,span').forEach((el) => {
    const t = el.innerText || '';
    if (el.children.length < 4 && /M\$|Bonus Run|Prize|Vault|Slots|MEMEDAQ/.test(t)) el.style.visibility = 'hidden';
  });
  document.querySelectorAll('div,p,span').forEach((el) => {
    if ((el.innerText || '').length < 60 && /Level Art/.test(el.innerText || '')) el.style.visibility = 'hidden';
  });
}
// place the caption just inside the top of the game canvas (empty play space)
const capOverGame = (p) => p.evaluate(() => {
  const cv = [...document.querySelectorAll('canvas')].sort((a, b) => a.clientWidth * a.clientHeight - b.clientWidth * b.clientHeight)[0];
  const z = parseFloat(document.documentElement.style.zoom) || 1;
  const top = cv.getBoundingClientRect().top / z;
  document.getElementById('tt-cap').style.top = Math.max(8, top + 14) + 'px';
});
const END = '<div>free in your browser</div><b>thememes.net</b><div style="font-size:26px;opacity:.85">link in bio</div>';
const cap = (p, txt) => p.evaluate((t) => {
  const c = document.getElementById('tt-cap');
  if (c.matches(':popover-open')) c.hidePopover();
  if (t) { c.textContent = t; c.showPopover(); }
}, txt);

function findMove() {
  const cells = [...document.querySelectorAll('.tm-crush2-cell')];
  const n = 8; const g = cells.map((c) => (c.textContent || '').trim());
  const at = (gr, r, c) => (r < 0 || c < 0 || r >= n || c >= n ? null : gr[r * n + c]);
  const run = (gr, r, c) => {
    const v = gr[r * n + c]; if (!v || v === '🌈' || v === '📼') return 0; let best = 0;
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      let k = 1;
      for (let i = 1; at(gr, r + dr * i, c + dc * i) === v; i++) k++;
      for (let i = 1; at(gr, r - dr * i, c - dc * i) === v; i++) k++;
      best = Math.max(best, k);
    }
    return best;
  };
  let bestMv = null, bestScore = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    const r2 = r + dr, c2 = c + dc; if (at(g, r2, c2) == null) continue;
    const a = r * n + c, b = r2 * n + c2;
    if (g[a] === '🌈' || g[b] === '🌈') return [a, b];
    const gr = g.slice(); [gr[a], gr[b]] = [gr[b], gr[a]];
    const sc = Math.max(run(gr, r, c), run(gr, r2, c2)) + r / 100;
    if (sc >= 3 && sc > bestScore) { bestScore = sc; bestMv = [a, b]; }
  }
  return bestMv;
}

const clips = {
  cracked: { url: '/fake-cracked-iphone-screen', async run(p) {
    await cap(p, '');
    await p.getByRole('button', { name: 'Start' }).first().click().catch(() => {});
    await p.waitForTimeout(1500);
    await p.evaluate(() => { const c = document.getElementById('tt-cap'); c.style.top = '410px'; });
    await cap(p, 'Hand your mate your phone… 📱💥');
    for (const [x, y] of [[200, 380], [110, 250], [290, 520], [170, 470]]) { await p.mouse.click(x, y); await p.waitForTimeout(2000); }
    await cap(p, "(it's fake 😅 nothing broke)"); await p.waitForTimeout(2000);
  } },
  crush: { url: '/games/meme-crush', async run(p) {
    await p.evaluate(() => [...document.querySelectorAll('.tm-crush2-cell')].pop().scrollIntoView({ block: 'end' }));
    await cap(p, 'Match 5 → rainbow bomb 🌈💣');
    const end = Date.now() + 12000;
    while (Date.now() < end) {
      const mv = await p.evaluate(findMove);
      if (mv) { const cells = await p.$$('.tm-crush2-cell'); await cells[mv[0]].click(); await p.waitForTimeout(120); await cells[mv[1]].click(); }
      await p.waitForTimeout(1500);
    }
  } },
  riders: { url: '/games/grid-riders', async run(p) {
    await cap(p, "2 players. 1 phone. Don't get boxed in 🏍️");
    await p.locator('.tm-riders-mode-btn').nth(1).click().catch(() => {});
    await p.evaluate(() => [...document.querySelectorAll('canvas')].sort((a, b) => a.clientWidth * a.clientHeight - b.clientWidth * b.clientHeight)[0].scrollIntoView({ block: 'end' })); await capOverGame(p);
    await p.keyboard.press('Space'); await p.waitForTimeout(800);
    const seq = [['ArrowUp', 'w'], ['ArrowLeft', 'd'], ['ArrowDown', 's'], ['ArrowLeft', 'a'], ['ArrowUp', 'w'], ['ArrowRight', 'd']];
    for (const [a, b] of seq) {
      await p.keyboard.press(a); await p.keyboard.press(b); await p.waitForTimeout(1200);
      if (await p.getByText(/WINS THE GRID/i).count()) { await p.waitForTimeout(900); await p.keyboard.press('Space'); }
    }
  } },
  invaders: { url: '/games/meme-invaders', async run(p) {
    await cap(p, "80s shooter. Boss = today's top meme 👾");
    await p.evaluate(() => [...document.querySelectorAll('canvas')].sort((a, b) => a.clientWidth * a.clientHeight - b.clientWidth * b.clientHeight)[0].scrollIntoView({ block: 'end' })); await capOverGame(p);
    await p.keyboard.press('Space'); await p.waitForTimeout(500);
    const end = Date.now() + 11000; let dir = 'ArrowLeft', t = 0;
    while (Date.now() < end) {
      await p.keyboard.down(dir); await p.keyboard.press('Space'); await p.waitForTimeout(250); await p.keyboard.up(dir);
      if (++t % 6 === 0) dir = dir === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
    }
  } },
};

// Taps every Web Audio graph on the page into one MediaRecorder, so the site's own
// synthesised sound is captured (Playwright's video has no audio track).
function audioTap() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx || window.__ttAudio) return;
  const tapCtx = new Ctx();
  const mix = tapCtx.createMediaStreamDestination();
  const st = (window.__ttAudio = { chunks: [], t0: 0, rec: null });
  const origConnect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...rest) {
    const r = origConnect.call(this, dest, ...rest);
    try {
      if (dest instanceof AudioDestinationNode && this.context !== tapCtx && this.context instanceof Ctx) {
        const ctx = this.context;
        if (!ctx.__ttTap) {
          ctx.__ttTap = ctx.createMediaStreamDestination();
          origConnect.call(tapCtx.createMediaStreamSource(ctx.__ttTap.stream), mix);
        }
        origConnect.call(this, ctx.__ttTap, rest[0] || 0);
      }
    } catch { /* never break the page's own audio */ }
    return r;
  };
  st.rec = new MediaRecorder(mix.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 192000 });
  st.rec.ondataavailable = (e) => { if (e.data.size) st.chunks.push(e.data); };
  // The recorder only gets samples while tapCtx is running, so start it (and the clock) then.
  const begin = () => {
    if (st.rec.state !== 'inactive' || tapCtx.state !== 'running') return;
    st.rec.start(250); st.t0 = performance.timeOrigin + performance.now();
  };
  tapCtx.onstatechange = begin; begin();
  // Wall-clock time of the first audible sound: used to line the audio up with the video.
  const an = tapCtx.createAnalyser(); an.fftSize = 512; origConnect.call(tapCtx.createMediaStreamSource(mix.stream), an);
  const buf = new Float32Array(an.fftSize);
  const poll = setInterval(() => {
    an.getFloatTimeDomainData(buf);
    if (buf.some((x) => Math.abs(x) > 0.05)) { st.tFirst = performance.timeOrigin + performance.now() - 6; clearInterval(poll); }
  }, 5);
  const kick = () => tapCtx.resume().then(begin);
  kick(); addEventListener('pointerdown', kick, true); addEventListener('keydown', kick, true);
}
const stopAudio = (p) => p.evaluate(async () => {
  const st = window.__ttAudio; if (!st || st.rec.state === 'inactive') return null;
  await new Promise((res) => { st.rec.onstop = res; st.rec.stop(); });
  const buf = new Uint8Array(await new Blob(st.chunks, { type: 'audio/webm' }).arrayBuffer());
  let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { t0: st.t0, tFirst: st.tFirst, b64: btoa(s) };
});

// Joins the silent video and the captured audio by playing both in Chrome and re-recording.
async function mux(browser, dir, name, sync) {
  const http = await import('node:http'); const fs = await import('node:fs');
  const server = http.createServer((req, res) => {
    const f = dir + '/raw' + decodeURIComponent(req.url.split('?')[0]);
    if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end('<body style="margin:0;background:#000"></body>'); }
    if (!fs.existsSync(f)) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', f.endsWith('.webm') ? 'video/webm' : 'application/octet-stream'); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const p = await browser.newPage();
  await p.goto(`http://127.0.0.1:${port}/`);
  const out = await p.evaluate(async ([name, sync]) => {
    // sync = { tMarker, tFirst }: page wall-clock times of the magenta marker frame and the first sound.
    const v = document.createElement('video'); v.src = `/${name}-silent.webm`; v.preload = 'auto'; v.muted = true; v.playsInline = true;
    document.body.append(v);
    await new Promise((r) => (v.oncanplaythrough = r));
    const ac = new AudioContext(); await ac.resume();
    const dec = await ac.decodeAudioData(await (await fetch(`/${name}-audio.webm`)).arrayBuffer());
    const d = dec.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) <= 0.05) i++;
    const audioWallStart = sync.tFirst - (i / dec.sampleRate) * 1000; // wall time of audio sample 0
    const dest = ac.createMediaStreamDestination();
    const stream = new MediaStream([...v.captureStream().getVideoTracks(), ...dest.stream.getAudioTracks()]);
    const rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9,opus', videoBitsPerSecond: 10_000_000, audioBitsPerSecond: 192000 });
    const chunks = []; rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const cv = document.createElement('canvas'); cv.width = cv.height = 8; const g = cv.getContext('2d', { willReadFrequently: true });
    let markerT = null;
    await new Promise((started) => {
      const tick = (now, meta) => {
        g.drawImage(v, 0, 0, 8, 8); const [r, gg, bb] = g.getImageData(4, 4, 1, 1).data;
        const isMarker = r > 200 && gg < 80 && bb > 200;
        if (isMarker && markerT == null) markerT = meta.mediaTime;
        if (!isMarker && markerT != null && rec.state === 'inactive') {
          // Start recording on the first frame after the marker; place the audio on the same clock.
          rec.start(500);
          const mA = markerT + (audioWallStart - sync.tMarker) / 1000; // media time of audio sample 0
          const lag = (performance.now() - now) / 1000; // time since this frame was shown
          const offset = meta.mediaTime + lag - mA;
          const src = ac.createBufferSource(); src.buffer = dec; src.connect(dest);
          if (offset >= 0) src.start(0, offset); else src.start(ac.currentTime - offset);
          started();
        }
        if (!v.ended) v.requestVideoFrameCallback(tick);
      };
      v.requestVideoFrameCallback(tick); v.play();
    });
    await new Promise((r) => (v.onended = r)); rec.stop(); await new Promise((r) => (rec.onstop = r));
    const buf = new Uint8Array(await new Blob(chunks).arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, [name, sync]);
  await p.close(); server.close();
  // Chrome's MediaRecorder leaves the duration out of the file (TikTok then reads it as endless);
  // a stream-copy remux with Playwright's bundled ffmpeg writes it in.
  const merged = `${dir}/raw/${name}-merged.webm`;
  fs.writeFileSync(merged, Buffer.from(out, 'base64'));
  const { execFileSync } = await import('node:child_process'); const path = await import('node:path'); const os = await import('node:os');
  const pwDir = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(os.homedir(), process.platform === 'win32' ? 'AppData/Local/ms-playwright' : '.cache/ms-playwright');
  const ffDir = fs.readdirSync(pwDir).find((d) => d.startsWith('ffmpeg'));
  const ff = ffDir && fs.readdirSync(path.join(pwDir, ffDir)).find((f) => f.startsWith('ffmpeg'));
  if (ff) execFileSync(path.join(pwDir, ffDir, ff), ['-hide_banner', '-loglevel', 'error', '-y', '-i', merged, '-c', 'copy', `${dir}/${name}.webm`]);
  else { fs.copyFileSync(merged, `${dir}/${name}.webm`); console.warn('no ffmpeg found: duration not fixed for', name); }
}

const fsm = await import('node:fs');
const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
for (const [name, c] of Object.entries(clips)) {
  if (only && only !== name) continue;
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true,
    recordVideo: { dir: OUT + '/raw', size: { width: W, height: H } }, colorScheme: 'dark' });
  await ctx.addInitScript((z) => {
    const apply = () => { document.documentElement.style.zoom = String(z); };
    if (document.documentElement) apply(); document.addEventListener('DOMContentLoaded', apply);
  }, Z);
  await ctx.addInitScript(audioTap);
  const p = await ctx.newPage();
  await p.goto('https://thememes.net' + c.url, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1200);
  await p.evaluate(([t, e]) => (0, eval)('(' + t + ')')(...e), [setup.toString(), ['', END]]);
  // Sync marker: a solid magenta frame at a known time; the merge finds it and cuts everything before it.
  const tMarker = await p.evaluate(async () => {
    const m = document.createElement('div'); m.popover = 'manual';
    m.style.cssText = 'margin:0;border:0;padding:0;position:fixed;inset:0;width:100%;height:100%;background:#ff00ff';
    document.body.appendChild(m); m.showPopover();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const t = performance.timeOrigin + performance.now();
    await new Promise((r) => setTimeout(r, 400)); m.hidePopover(); m.remove();
    return t;
  });
  await c.run(p);
  await p.evaluate(() => {
    const c = document.getElementById('tt-cap'); if (c.matches(':popover-open')) c.hidePopover();
    document.getElementById('tt-end').showPopover();
  });
  await p.waitForTimeout(2500);
  const audio = await stopAudio(p);
  const v = p.video(); await ctx.close(); await v.saveAs(`${OUT}/raw/${name}-silent.webm`);
  if (!audio || !audio.tFirst) { fsm.copyFileSync(`${OUT}/raw/${name}-silent.webm`, `${OUT}/${name}.webm`); console.log('saved (no audio)', name); continue; }
  fsm.writeFileSync(`${OUT}/raw/${name}-audio.webm`, Buffer.from(audio.b64, 'base64'));
  await mux(b, OUT, name, { tMarker, tFirst: audio.tFirst });
  console.log('saved with sound', name, 'first sound', Math.round(audio.tFirst - tMarker), 'ms after marker');
}
await b.close();
