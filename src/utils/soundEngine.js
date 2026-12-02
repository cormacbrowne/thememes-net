// ==========================================
// CRAZY FUNNY WEB AUDIO SYNTHESIZER & iOS SAFARI UNLOCK ENGINE
// ==========================================

import { speakWithWebAudioFormants } from './phonemeSpeech';

export const SOUND_PACKS = [
  { id: 'goofy', label: '🤡 Goofy Cartoon', short: '🤡 Goofy' },
  { id: 'brainrot', label: '💀 Vine & Brainrot', short: '💀 Brainrot' },
  { id: 'mlg', label: '📯 Triple Airhorn', short: '📯 Horn' },
  { id: 'arcade', label: '🕹️ Cyber-Arcade', short: '🕹️ Arcade' }
];

export const SOUNDBOARD_PADS = [
  { id: 'vineboom', emoji: '💀', label: 'Vine Boom', color: '#ef4444' },
  { id: 'airhorn', emoji: '📯', label: 'Triple Horn', color: '#f97316' },
  { id: 'clown', emoji: '🤡', label: 'Clown Honk', color: '#ec4899' },
  { id: 'boing', emoji: '🌀', label: 'Cartoon Boing', color: '#00f3ff' },
  { id: 'whoopee', emoji: '💨', label: 'Reverb Fart', color: '#a3e635' },
  { id: 'trombone', emoji: '🎺', label: 'Sad Trombone', color: '#facc15' },
  { id: 'anime', emoji: '⚡', label: 'NANI?! Impact', color: '#a855f7' },
  { id: 'jackpot', emoji: '💰', label: 'Coin Jackpot', color: '#22c55e' },
  { id: 'siren', emoji: '🚔', label: 'Dank Police', color: '#3b82f6' },
  { id: 'duck', emoji: '🦆', label: 'Duck Army', color: '#eab308' },
  { id: 'violin', emoji: '🎻', label: 'Tiny Violin', color: '#f43f5e' },
  { id: 'gong', emoji: '💥', label: 'Damage Gong', color: '#d946ef' },
  { id: 'metalpipe', emoji: '🔔', label: 'Metal Pipe', color: '#38bdf8' },
  { id: 'cartoonrun', emoji: '🏃', label: 'Cartoon Run', color: '#fb923c' },
  { id: 'alienbeam', emoji: '👽', label: 'UFO Brainray', color: '#4ade80' },
  { id: 'xpcrash', emoji: '💻', label: 'Brain Crash', color: '#60a5fa' },
  { id: 'jinglebells', emoji: '🔔', label: 'Jingle Bells', color: '#f87171', seasonal: 'christmas' },
  { id: 'hohoho', emoji: '🎅', label: 'Ho Ho Ho!', color: '#ef4444', seasonal: 'christmas' }
];

// Tiny 44.1kHz silent WAV data URI used to switch iOS Safari from 'ambient' (muted by silent switch)
// into 'playback' media channel on the very first touch/click gesture.
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.volume = 0.85;
    this.hapticsEnabled = true;
    this.sfxGain = null;
    this.hasUserGesture = false;
    this.unlocked = false;
    this.speechUnlocked = false;
    this._speechPriming = false;
    this.iosAudioEl = null;
    this.speechTimer = null;
    this.pack =
      (typeof window !== 'undefined' && localStorage.getItem('tm_sound_pack')) || 'goofy';
    this.noiseBuffer = null;
    this._unlockCallbacks = new Set();
    this._ctxStateBoundFor = null;

    if (typeof window !== 'undefined') {
      this._bindGlobalUnlockListeners();
    }
  }

  onAudioUnlock(cb) {
    if (typeof cb !== 'function') return () => {};
    this._unlockCallbacks.add(cb);
    return () => this._unlockCallbacks.delete(cb);
  }

  _notifyUnlockCallbacks() {
    this._unlockCallbacks.forEach((cb) => {
      try {
        cb();
      } catch {
        // Ignore subscriber errors
      }
    });
  }

  _bindCtxStateListener() {
    if (!this.ctx || this._ctxStateBoundFor === this.ctx) return;
    this._ctxStateBoundFor = this.ctx;
    try {
      this.ctx.addEventListener('statechange', () => {
        if (!this.ctx) return;
        if (this.ctx.state === 'running') {
          this._notifyUnlockCallbacks();
        } else if (
          (this.ctx.state === 'interrupted' || this.ctx.state === 'suspended') &&
          this.hasUserGesture &&
          typeof document !== 'undefined' &&
          !document.hidden
        ) {
          this._configureIosAudioSession();
          this.ctx.resume().catch(() => {});
        }
      });
    } catch {
      // Ignore if addEventListener is unavailable on AudioContext
    }
  }

  setPack(packId) {
    this.pack = packId;
    if (typeof window !== 'undefined') {
      localStorage.setItem('tm_sound_pack', packId);
    }
  }

  setVolume(nextVol) {
    const clamped = Math.min(1, Math.max(0, Number(nextVol)));
    this.volume = Number.isFinite(clamped) ? clamped : 0.85;
    if (this.sfxGain && this.ctx) {
      try {
        this.sfxGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      } catch {
        this.sfxGain.gain.value = this.volume;
      }
    }
  }

  setHapticsEnabled(flag) {
    this.hapticsEnabled = Boolean(flag);
  }

  _getOutputNode() {
    if (!this.ctx) return null;
    if (!this.sfxGain) {
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.volume;
      this.sfxGain.connect(this.ctx.destination);
    }
    return this.sfxGain;
  }

  _disconnectOnEnded(sourceNode, nodes = []) {
    if (!sourceNode || typeof sourceNode !== 'object') return;
    const allNodes = [sourceNode, ...nodes].filter(Boolean);
    sourceNode.onended = () => {
      sourceNode.onended = null;
      allNodes.forEach((node) => {
        try {
          node.disconnect();
        } catch {
          // ignore already-disconnected AudioNode
        }
      });
    };
  }

  _configureIosAudioSession() {
    try {
      // iOS 16.4+ / 17+ WebKit AudioSession API: forces media playback even when iPhone physical mute switch is ON
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
    } catch {
      // Ignore if unsupported
    }
  }

  _bindGlobalUnlockListeners() {
    const unlockHandler = () => {
      this.hasUserGesture = true;
      this.unlockIosAudio();
    };

    const events = ['touchend', 'pointerup', 'click', 'keydown'];
    events.forEach((evt) => {
      window.addEventListener(evt, unlockHandler, { passive: true, capture: true });
    });

    const resumeIfVisible = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (this.hasUserGesture && this.ctx) {
        this._configureIosAudioSession();
        if (this.ctx.state !== 'running') {
          this.ctx.resume().then(() => this._notifyUnlockCallbacks()).catch(() => {});
        } else {
          this._notifyUnlockCallbacks();
        }
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', resumeIfVisible);
    }
    window.addEventListener('pageshow', resumeIfVisible);
    window.addEventListener('focus', resumeIfVisible);
  }

  unlockIosAudio(options = {}) {
    if (!this.hasUserGesture) return;
    const { primeSpeech = true } = options;
    try {
      this._configureIosAudioSession();

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!this.ctx && AudioCtx) {
        this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      }

      if (this.ctx) {
        this._bindCtxStateListener();
        if (this.ctx.state !== 'running') {
          this.ctx.resume().then(() => this._notifyUnlockCallbacks()).catch(() => {});
        }

        // Play a 1-sample silent buffer to unlock iOS WebKit AudioContext inside the user gesture
        if (!this.unlocked) {
          const buffer = this.ctx.createBuffer(1, 1, 22050);
          const source = this.ctx.createBufferSource();
          source.buffer = buffer;
          source.connect(this.ctx.destination);
          if (source.start) {
            source.start(0);
          } else if (source.noteOn) {
            source.noteOn(0);
          }
          if (this.ctx.state === 'running') {
            this.unlocked = true;
          }
        }
        this._notifyUnlockCallbacks();
      }

      // Play tiny HTML5 <audio> WAV carrier once to force iOS out of ringer-switch mute mode
      if (!this.iosAudioEl && typeof Audio !== 'undefined') {
        this.iosAudioEl = new Audio(SILENT_WAV_DATA_URI);
        this.iosAudioEl.setAttribute('playsinline', 'true');
        this.iosAudioEl.volume = 0.01;
        const playPromise = this.iosAudioEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      }

      // Prime iOS Safari Web Speech API on the first real tap so subsequent K.I.T.T. & HAL 9000
      // speechSynthesis calls have an active audio/speech session. Only mark speechUnlocked from
      // onstart/onend so failed primes automatically retry on the next gesture.
      if (
        primeSpeech &&
        !this.speechUnlocked &&
        !this._speechPriming &&
        typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        typeof window.SpeechSynthesisUtterance === 'function'
      ) {
        try {
          const synth = window.speechSynthesis;
          synth.getVoices();
          if (!synth.speaking && !synth.pending) {
            this._speechPriming = true;
            const silentUtter = new window.SpeechSynthesisUtterance(' ');
            silentUtter.volume = 0.01;
            silentUtter.rate = 2.0;
            silentUtter.onstart = () => {
              this.speechUnlocked = true;
              this._speechPriming = false;
            };
            silentUtter.onend = () => {
              this.speechUnlocked = true;
              this._speechPriming = false;
            };
            silentUtter.onerror = () => {
              this._speechPriming = false;
            };
            synth.speak(silentUtter);
          }
        } catch {
          this._speechPriming = false;
        }
      }
    } catch {
      // Ignore unlock errors before interaction
    }
  }

  init() {
    if (typeof window === 'undefined') return;
    this.unlockIosAudio();
  }

  _getNoiseBuffer() {
    if (!this.ctx) return null;
    if (this.noiseBuffer) return this.noiseBuffer;
    const bufferSize = this.ctx.sampleRate * 1.2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  // ==========================================
  // CRAZY FUNNY PROCEDURAL MEME SOUND EFFECTS
  // ==========================================

  /**
   * 💀 VINE BOOM / 808 BASS DROP
   */
  playVineBoom() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      // Sub-bass 808 drop
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(24, now + 0.65);

      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.22, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.7);

      // Gritty harmonic punch transient
      const crunch = this.ctx.createOscillator();
      const crunchGain = this.ctx.createGain();
      crunch.type = 'triangle';
      crunch.frequency.setValueAtTime(220, now);
      crunch.frequency.exponentialRampToValueAtTime(55, now + 0.12);
      crunchGain.gain.setValueAtTime(0.24, now);
      crunchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      crunch.connect(crunchGain);
      crunchGain.connect(this._getOutputNode());
      crunch.start(now);
      crunch.stop(now + 0.24);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 📯 TRIPLE AIRHORN ("BWAH-BWAH-BWAAAAAH!")
   */
  playAirhorn() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const hits = [
        { start: 0, dur: 0.11 },
        { start: 0.13, dur: 0.11 },
        { start: 0.26, dur: 0.42 }
      ];
      const hornFreqs = [440, 446.5, 659.25, 880];

      hits.forEach((hit) => {
        const start = this.ctx.currentTime + hit.start;
        hornFreqs.forEach((f, idx) => {
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const gain = this.ctx.createGain();

          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f * 0.92, start);
          osc.frequency.exponentialRampToValueAtTime(f, start + 0.03);

          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(1150, start);
          filter.Q.setValueAtTime(1.6, start);

          const peak = idx < 2 ? 0.11 : 0.06;
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.linearRampToValueAtTime(peak, start + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.001, start + hit.dur);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this._getOutputNode());
          osc.start(start);
          osc.stop(start + hit.dur + 0.01);
        });
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🤡 GOOFY CLOWN HORN ("HONK-HOOONK!")
   */
  playClownHonk() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const notes = [
        { f1: 370, f2: 466.16, offset: 0, dur: 0.14 },
        { f1: 311.13, f2: 392.0, offset: 0.15, dur: 0.24 }
      ];

      notes.forEach((n) => {
        const start = this.ctx.currentTime + n.offset;
        [n.f1, n.f2].forEach((freq) => {
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const gain = this.ctx.createGain();

          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq * 0.88, start);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.05, start + n.dur * 0.5);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.95, start + n.dur);

          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(920, start);
          filter.Q.setValueAtTime(3.2, start);

          gain.gain.setValueAtTime(0.16, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + n.dur);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this._getOutputNode());
          osc.start(start);
          osc.stop(start + n.dur + 0.02);
        });
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🌀 CARTOON SPRING BOING ("BOIOIOING!")
   */
  playBoing(combo = 1) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const base = 180 + Math.min(combo * 35, 220);

      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 2.8, now + 0.34);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(22, now);
      lfoGain.gain.setValueAtTime(95, now);

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

      osc.connect(gain);
      gain.connect(this._getOutputNode());

      lfo.start(now);
      osc.start(now);
      lfo.stop(now + 0.36);
      osc.stop(now + 0.36);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 💨 WHOOPEE CUSHION / REVERB FART ("PRRRRRBTTT!")
   */
  playWhoopee() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const dur = 0.48;

      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.linearRampToValueAtTime(62, now + dur * 0.65);
      osc.frequency.linearRampToValueAtTime(46, now + dur);

      // Sputter flutter LFO
      lfo.type = 'square';
      lfo.frequency.setValueAtTime(28, now);
      lfo.frequency.linearRampToValueAtTime(14, now + dur);
      lfoGain.gain.setValueAtTime(32, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      filter.Q.setValueAtTime(4.5, now);

      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this._getOutputNode());

      lfo.start(now);
      osc.start(now);
      lfo.stop(now + dur);
      osc.stop(now + dur);

      // Burst of filtered noise for air cushion realism
      const noiseBuf = this._getNoiseBuffer();
      if (noiseBuf) {
        const noise = this.ctx.createBufferSource();
        const nFilter = this.ctx.createBiquadFilter();
        const nGain = this.ctx.createGain();
        noise.buffer = noiseBuf;
        nFilter.type = 'bandpass';
        nFilter.frequency.setValueAtTime(300, now);
        nGain.gain.setValueAtTime(0.08, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        noise.connect(nFilter);
        nFilter.connect(nGain);
        nGain.connect(this._getOutputNode());
        noise.start(now);
        noise.stop(now + dur);
      }
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎺 SAD TROMBONE ("WAH-WAH-WAH-WAAAAAH")
   */
  playSadTrombone() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const steps = [
        { freq: 293.66, start: 0, dur: 0.16 },
        { freq: 277.18, start: 0.17, dur: 0.16 },
        { freq: 261.63, start: 0.34, dur: 0.16 },
        { freq: 246.94, start: 0.51, dur: 0.44, vibrato: true }
      ];

      steps.forEach((s) => {
        const t = this.ctx.currentTime + s.start;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(s.freq, t);
        if (s.vibrato) {
          osc.frequency.linearRampToValueAtTime(s.freq * 0.91, t + s.dur);
          const vib = this.ctx.createOscillator();
          const vibGain = this.ctx.createGain();
          vib.frequency.setValueAtTime(7.5, t);
          vibGain.gain.setValueAtTime(8, t);
          vib.connect(vibGain);
          vibGain.connect(osc.frequency);
          vib.start(t);
          vib.stop(t + s.dur);
        }

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(850, t);

        gain.gain.setValueAtTime(0.16, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + s.dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(t);
        osc.stop(t + s.dur + 0.02);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * ⚡ ANIME "NANI?!" DRAMATIC SHOCK IMPACT
   */
  playAnimeShock() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const freqs = [220, 311.13, 440, 622.25, 880, 1244.5];

      freqs.forEach((f) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f * 1.15, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.85, now + 0.35);

        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(now);
        osc.stop(now + 0.38);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🪙 COIN JACKPOT SHOWER
   */
  playJackpot() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const notes = [987.77, 1318.51, 1174.66, 1567.98, 1318.51, 1975.53];
      notes.forEach((f, idx) => {
        const start = this.ctx.currentTime + idx * 0.06;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, start);
        gain.gain.setValueAtTime(0.18, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(start);
        osc.stop(start + 0.24);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎢 CARTOON SLIDE WHISTLE
   */
  playSlideWhistle(up = true) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(up ? 380 : 1280, now);
      osc.frequency.exponentialRampToValueAtTime(up ? 1420 : 320, now + 0.22);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.25);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🚔 DANK POLICE SIREN ("WEE-WOO-WEE-WOO!")
   */
  playPoliceSiren() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.linearRampToValueAtTime(980, now + 0.16);
      osc.frequency.linearRampToValueAtTime(580, now + 0.32);
      osc.frequency.linearRampToValueAtTime(980, now + 0.48);
      osc.frequency.linearRampToValueAtTime(560, now + 0.62);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.64);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.66);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🦆 RUBBER DUCK ARMY ("QUACK-QUACK-QUAAAACK!")
   */
  playRubberDuck() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const quacks = [
        { offset: 0, pitch: 440, dur: 0.11 },
        { offset: 0.12, pitch: 520, dur: 0.11 },
        { offset: 0.24, pitch: 390, dur: 0.22 }
      ];
      quacks.forEach((q) => {
        const start = this.ctx.currentTime + q.offset;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(q.pitch * 1.15, start);
        osc.frequency.exponentialRampToValueAtTime(q.pitch * 0.78, start + q.dur);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1350, start);
        filter.frequency.exponentialRampToValueAtTime(750, start + q.dur);
        filter.Q.setValueAtTime(4.2, start);

        gain.gain.setValueAtTime(0.24, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + q.dur);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(start);
        osc.stop(start + q.dur + 0.02);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎻 WORLD'S SMALLEST VIOLIN ("SAD SQUEAKY TREMOLO")
   */
  playTinyViolin() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const notes = [
        { f: 1174.66, start: 0, dur: 0.2 },
        { f: 1108.73, start: 0.2, dur: 0.2 },
        { f: 1046.5, start: 0.4, dur: 0.35 }
      ];
      notes.forEach((n) => {
        const t = this.ctx.currentTime + n.start;
        const osc = this.ctx.createOscillator();
        const vib = this.ctx.createOscillator();
        const vibGain = this.ctx.createGain();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(n.f, t);

        vib.frequency.setValueAtTime(9.5, t);
        vibGain.gain.setValueAtTime(18, t);
        vib.connect(vibGain);
        vibGain.connect(osc.frequency);

        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur);

        osc.connect(gain);
        gain.connect(this._getOutputNode());
        vib.start(t);
        osc.start(t);
        vib.stop(t + n.dur);
        osc.stop(t + n.dur + 0.01);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 💥 EMOTIONAL DAMAGE DRAMATIC GONG
   */
  playDamageGong() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const partials = [110, 168.5, 241.2, 319.8, 452.1, 618.4];
      partials.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.85);
        gain.gain.setValueAtTime(0.16 / (idx + 1), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(now);
        osc.stop(now + 0.9);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🔔 FALLING METAL PIPE / TACO BELL CLANG ("KLANGGG-ringgg!")
   */
  playMetalPipe() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      // Inharmonic metallic pipe frequencies with secondary bounce clatter
      const bounces = [0, 0.14, 0.25];
      const pipeFreqs = [528, 796, 1188, 1642, 2380, 3120];
      bounces.forEach((offset, bIdx) => {
        const start = now + offset;
        const scale = bIdx === 0 ? 1 : bIdx === 1 ? 0.55 : 0.35;
        pipeFreqs.forEach((f, idx) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = idx % 2 === 0 ? 'sine' : 'square';
          osc.frequency.setValueAtTime(f * (1 + bIdx * 0.015), start);
          const dur = (0.75 - idx * 0.08) * scale + 0.18;
          gain.gain.setValueAtTime((0.15 * scale) / (idx * 0.7 + 1), start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
          osc.connect(gain);
          gain.connect(this._getOutputNode());
          osc.start(start);
          osc.stop(start + dur + 0.02);
        });
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🏃 CARTOON SLIP-AND-RUN BONGOS + ZOOM WHISTLE
   */
  playCartoonRun() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const bongoHits = [240, 320, 240, 360, 260, 340, 240, 380, 280, 420];
      bongoHits.forEach((freq, idx) => {
        const start = this.ctx.currentTime + idx * 0.042;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.65, start + 0.038);
        gain.gain.setValueAtTime(0.22, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.04);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(start);
        osc.stop(start + 0.042);
      });
      // Supersonic zip whistle at the end
      const zipStart = this.ctx.currentTime + 0.42;
      const zOsc = this.ctx.createOscillator();
      const zGain = this.ctx.createGain();
      zOsc.type = 'sine';
      zOsc.frequency.setValueAtTime(340, zipStart);
      zOsc.frequency.exponentialRampToValueAtTime(1950, zipStart + 0.18);
      zGain.gain.setValueAtTime(0.2, zipStart);
      zGain.gain.exponentialRampToValueAtTime(0.001, zipStart + 0.2);
      zOsc.connect(zGain);
      zGain.connect(this._getOutputNode());
      zOsc.start(zipStart);
      zOsc.stop(zipStart + 0.21);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 👽 GOOFY ALIEN UFO THEREMIN BRAIN-RAY ("WOO-EEE-OOO-EEE!")
   */
  playAlienBeam() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const dur = 0.62;
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + dur * 0.5);
      osc.frequency.exponentialRampToValueAtTime(520, now + dur);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(14, now);
      lfoGain.gain.setValueAtTime(140, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(gain);
      gain.connect(this._getOutputNode());
      lfo.start(now);
      osc.start(now);
      lfo.stop(now + dur);
      osc.stop(now + dur + 0.01);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 💻 RETRO OS ERROR / BRAIN CRASH CHORD ("DUNNNN!")
   */
  playXpCrash() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const chord = [196.0, 293.66, 392.0, 466.16, 587.33];
      chord.forEach((f) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(now);
        osc.stop(now + 0.47);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🔔 JINGLE BELLS STINGER (100% procedural Web Audio chimes)
   */
  playJingleBells() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = [
        [659.25, 0, 0.14],
        [659.25, 0.15, 0.14],
        [659.25, 0.3, 0.24],
        [659.25, 0.56, 0.14],
        [659.25, 0.71, 0.14],
        [659.25, 0.86, 0.24],
        [659.25, 1.12, 0.13],
        [783.99, 1.26, 0.13],
        [523.25, 1.4, 0.15],
        [587.33, 1.56, 0.12],
        [659.25, 1.7, 0.36]
      ];
      notes.forEach(([freq, offset, dur]) => {
        const t = now + offset;
        const osc = this.ctx.createOscillator();
        const overtone = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        overtone.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(t);
        overtone.start(t);
        osc.stop(t + dur + 0.02);
        overtone.stop(t + dur + 0.02);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎅 JOLLY "HO HO HO!" SYNTH STINGER (100% procedural Web Audio formant laughs + sleigh chime)
   */
  playHoHoHo() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const bursts = [
        [0, 146.83, 123.47, 0.22],
        [0.24, 146.83, 116.54, 0.22],
        [0.48, 164.81, 110.0, 0.32]
      ];
      bursts.forEach(([offset, fStart, fEnd, dur]) => {
        const t = now + offset;
        const osc = this.ctx.createOscillator();
        const sub = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(fStart, t);
        osc.frequency.exponentialRampToValueAtTime(fEnd, t + dur);
        sub.type = 'triangle';
        sub.frequency.setValueAtTime(fStart * 0.5, t);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(540, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.22, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(filter);
        sub.connect(filter);
        filter.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(t);
        sub.start(t);
        osc.stop(t + dur + 0.02);
        sub.stop(t + dur + 0.02);
      });
      // Sparkly bell tail
      const bell = this.ctx.createOscillator();
      const bellGain = this.ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(1046.5, now + 0.78);
      bellGain.gain.setValueAtTime(0.09, now + 0.78);
      bellGain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
      bell.connect(bellGain);
      bellGain.connect(this._getOutputNode());
      bell.start(now + 0.78);
      bell.stop(now + 1.07);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🫧 GRATIFYING BUBBLE WRAP POP (pitch climbs with consecutive pops!)
   */
  playBubblePop(step = 0) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(10);
      const now = this.ctx.currentTime;
      const base = 360 + Math.min(step * 45, 720);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 2.1, now + 0.075);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.085);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🌈 8-BIT NYAN DISCO CHIPTUNE RIFF
   */
  playNyanRiff() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const notes = [659.25, 783.99, 1046.5, 987.77, 1046.5, 1174.66, 1318.51, 1567.98];
      notes.forEach((f, idx) => {
        const start = this.ctx.currentTime + idx * 0.065;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(f, start);
        gain.gain.setValueAtTime(0.11, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.06);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(start);
        osc.stop(start + 0.062);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎱 LAS VEGAS RETRO PINBALL BUMPER BELL & SOLENOID THUMP
   */
  playPinballBumper(variant = 0) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(16);
      const now = this.ctx.currentTime;
      const bellFreqs = [
        [1046.5, 1567.98],
        [1174.66, 1760.0],
        [1318.51, 1975.53],
        [1567.98, 2349.32]
      ];
      const pair = bellFreqs[variant % bellFreqs.length];

      // Mechanical solenoid thump
      const thump = this.ctx.createOscillator();
      const thumpGain = this.ctx.createGain();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(160, now);
      thump.frequency.exponentialRampToValueAtTime(48, now + 0.07);
      thumpGain.gain.setValueAtTime(0.28, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      thump.connect(thumpGain);
      thumpGain.connect(this._getOutputNode());
      thump.start(now);
      thump.stop(now + 0.08);

      // Retro Vegas EM bell chime
      pair.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.02);
        gain.gain.setValueAtTime(0.18, now + idx * 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22 + idx * 0.03);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(now + idx * 0.02);
        osc.stop(now + 0.26);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🕹️ PINBALL FLIPPER SOLENOID CLICK
   */
  playFlipperClick(isUp = true) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(8);
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(isUp ? 220 : 140, now);
      osc.frequency.exponentialRampToValueAtTime(isUp ? 540 : 90, now + 0.035);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.045);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🚀 PINBALL PLUNGER SPRING LAUNCH
   */
  playPlungerLaunch() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(22);
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.22);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.26);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🍬 CANDY CRUSH ESCALATING MATCH CHIME
   */
  playCandyMatch(cascade = 1) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(12);
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
      const baseIdx = Math.min(scale.length - 3, Math.max(0, cascade - 1));
      const notes = [scale[baseIdx], scale[baseIdx + 1], scale[baseIdx + 2]];

      notes.forEach((f, idx) => {
        const start = this.ctx.currentTime + idx * 0.055;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, start);
        osc.frequency.exponentialRampToValueAtTime(f * 1.06, start + 0.14);
        gain.gain.setValueAtTime(0.22, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(start);
        osc.stop(start + 0.17);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 💥 SPECIAL CANDY COLOR BOMB / ROW LASER BLAST
   */
  playSpecialBomb() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(30);
      this.playJackpot();
      setTimeout(() => this.playBoing(4), 90);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * ⚡ PINBALL & CRUSH POWER-UP COLLECT FANFARE
   */
  playPowerUpCollect() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(24);
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((f, idx) => {
        const start = this.ctx.currentTime + idx * 0.045;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(f, start);
        osc.frequency.exponentialRampToValueAtTime(f * 1.08, start + 0.14);
        gain.gain.setValueAtTime(0.18, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(start);
        osc.stop(start + 0.17);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🚨 MULTIBALL MADNESS SIREN & FANFARE
   */
  playMultiballSiren() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(35);
      this.playPoliceSiren();
      setTimeout(() => this.playJackpot(), 180);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🌀 PINBALL HIGH-SPEED SPINNER TICK
   */
  playSpinnerTick(step = 0) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      const f = 880 + (step % 8) * 110;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.25, now + 0.025);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.03);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * ⚡ NEON LASER BEAM ZAP (Striped Candy & Plasma Ball Saver)
   */
  playLaserZap() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(20);
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1680, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.22);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.25);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🍬 CANDY CRUSH MEME EDITION ESCALATING COMBO FANFARE
   */
  playCrushComboFanfare(tier = 1) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      if (tier >= 5) {
        this.playAirhorn();
        setTimeout(() => this.playDamageGong(), 160);
      } else if (tier === 4) {
        this.playJackpot();
        setTimeout(() => this.playAnimeShock(), 140);
      } else if (tier === 3) {
        this.playPowerUpCollect();
        setTimeout(() => this.playVineBoom(), 110);
      } else if (tier === 2) {
        this.playCandyMatch(4);
        setTimeout(() => this.playBoing(3), 90);
      } else {
        this.playCandyMatch(2);
      }
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🕹️ LAS VEGAS SLOT MACHINE MECHANICAL LEVER PULL (RATCHET + SPRING)
   */
  playSlotLeverPull() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(25);
      const clicks = [260, 310, 370, 440, 520, 640];
      clicks.forEach((f, idx) => {
        const start = this.ctx.currentTime + idx * 0.032;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, start);
        osc.frequency.exponentialRampToValueAtTime(f * 0.65, start + 0.025);
        gain.gain.setValueAtTime(0.18, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.028);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        this._disconnectOnEnded(osc, [gain]);
        osc.start(start);
        osc.stop(start + 0.03);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎰 LAS VEGAS SLOT DRUM MECHANICAL STOP THUD + CASINO CHIME
   */
  playSlotReelStop(reelIdx = 0) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(18);
      const now = this.ctx.currentTime;

      // Low mechanical drum brake thud
      const thud = this.ctx.createOscillator();
      const thudGain = this.ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(150, now);
      thud.frequency.exponentialRampToValueAtTime(46, now + 0.08);
      thudGain.gain.setValueAtTime(0.32, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      thud.connect(thudGain);
      thudGain.connect(this._getOutputNode());
      this._disconnectOnEnded(thud, [thudGain]);
      thud.start(now);
      thud.stop(now + 0.095);

      // Rising casino bell ping per reel (1 -> 2 -> 3)
      const bellNotes = [659.25, 783.99, 1046.5];
      const f = bellNotes[reelIdx % bellNotes.length];
      const bell = this.ctx.createOscillator();
      const bellGain = this.ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(f, now + 0.015);
      bellGain.gain.setValueAtTime(0.2, now + 0.015);
      bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      bell.connect(bellGain);
      bellGain.connect(this._getOutputNode());
      this._disconnectOnEnded(bell, [bellGain]);
      bell.start(now + 0.015);
      bell.stop(now + 0.2);
    } catch {
      // Ignore audio errors
    }
  }

  stopSlotRiser() {
    if (this._activeSlotRiser) {
      try {
        this._activeSlotRiser();
      } catch {
        // ignore
      }
      this._activeSlotRiser = null;
    }
  }

  /**
   * 🎛️ SUSPENSE RISER SYNTH TONE FOR ANTICIPATION REELS
   */
  playSlotRiser(durationMs = 1400) {
    this.stopSlotRiser();
    if (!this.enabled) return () => {};
    try {
      this.init();
      if (!this.ctx) return () => {};
      const now = this.ctx.currentTime;
      const durSec = Math.max(0.4, Math.min(3.0, durationMs / 1000));

      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(740, now + durSec);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(380, now);
      filter.frequency.exponentialRampToValueAtTime(2600, now + durSec);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.14);
      gain.gain.linearRampToValueAtTime(0.16, now + durSec - 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this._getOutputNode());
      this._disconnectOnEnded(osc, [filter, gain]);
      osc.start(now);
      osc.stop(now + durSec + 0.03);

      const stopFn = () => {
        try {
          const t = this.ctx?.currentTime || 0;
          gain.gain.cancelScheduledValues(t);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
          osc.stop(t + 0.04);
        } catch {
          // ignore
        }
      };
      this._activeSlotRiser = stopFn;
      return stopFn;
    } catch {
      return () => {};
    }
  }

  /**
   * 🕐 RISING CRAWL TICK PER SYMBOL DURING ANTICIPATION
   */
  playSlotTick(progress = 0) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
      const freq = 520 + clamped * 680;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      this._disconnectOnEnded(osc, [gain]);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 😌 SOFT LOW "AWW" TONE WHEN AN ANTICIPATION MISSES
   */
  playSlotAww() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(290, now);
      osc.frequency.exponentialRampToValueAtTime(155, now + 0.24);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      this._disconnectOnEnded(osc, [gain]);
      osc.start(now);
      osc.stop(now + 0.28);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🔔 LAS VEGAS SLOT BELL "DING-DING-DING!" STRIKES
   */
  playSlotDingDing(count = 3, intervalSec = 0.125) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(count >= 4 ? [25, 30, 35, 30, 50] : [20, 25, 30]);
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      const strikes = Math.max(1, Math.min(12, count));
      const baseFreqs = [1975.53, 2093.0, 2349.32, 2637.02];

      for (let i = 0; i < strikes; i += 1) {
        const t = now + i * intervalSec;
        const root = baseFreqs[i % baseFreqs.length];
        // Bell fundamental + inharmonic metallic clapper overtones
        [
          { freq: root, gain: 0.16, dur: 0.24 },
          { freq: root * 1.505, gain: 0.09, dur: 0.16 },
          { freq: root * 2.02, gain: 0.06, dur: 0.11 }
        ].forEach((part) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(part.freq, t);
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(part.gain, t + 0.004);
          gain.gain.exponentialRampToValueAtTime(0.0008, t + part.dur);
          osc.connect(gain);
          gain.connect(out);
          this._disconnectOnEnded(osc, [gain]);
          osc.start(t);
          osc.stop(t + part.dur + 0.02);
        });
      }
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🚨 LAS VEGAS BIG WIN CASINO SIREN + DING-DING-DING + COIN CASCADE
   */
  playSlotBigWinSiren({ mega = false } = {}) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(mega ? [45, 35, 85, 35, 110, 35, 140] : [35, 30, 75, 30, 95]);
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();

      // 1. Rotating Vegas Jackpot Beacon Siren (alternating sweeping alarm)
      const cycles = mega ? 5 : 3;
      const cycleDur = 0.42;
      const totalDur = cycles * cycleDur;

      const sirenOscA = this.ctx.createOscillator();
      const sirenOscB = this.ctx.createOscillator();
      const sirenFilter = this.ctx.createBiquadFilter();
      const sirenGain = this.ctx.createGain();

      sirenOscA.type = 'sawtooth';
      sirenOscB.type = 'triangle';
      sirenFilter.type = 'bandpass';
      sirenFilter.frequency.setValueAtTime(1150, now);
      sirenFilter.Q.setValueAtTime(1.8, now);

      for (let c = 0; c < cycles; c += 1) {
        const cStart = now + c * cycleDur;
        const cMid = cStart + cycleDur * 0.5;
        const cEnd = cStart + cycleDur;
        sirenOscA.frequency.setValueAtTime(540, cStart);
        sirenOscA.frequency.linearRampToValueAtTime(1080, cMid);
        sirenOscA.frequency.linearRampToValueAtTime(540, cEnd);

        sirenOscB.frequency.setValueAtTime(544, cStart);
        sirenOscB.frequency.linearRampToValueAtTime(1086, cMid);
        sirenOscB.frequency.linearRampToValueAtTime(544, cEnd);
      }

      sirenGain.gain.setValueAtTime(0.001, now);
      sirenGain.gain.linearRampToValueAtTime(mega ? 0.13 : 0.1, now + 0.04);
      sirenGain.gain.setValueAtTime(mega ? 0.12 : 0.095, now + totalDur - 0.18);
      sirenGain.gain.exponentialRampToValueAtTime(0.0008, now + totalDur);

      sirenOscA.connect(sirenFilter);
      sirenOscB.connect(sirenFilter);
      sirenFilter.connect(sirenGain);
      sirenGain.connect(out);
      this._disconnectOnEnded(sirenOscA);
      this._disconnectOnEnded(sirenOscB, [sirenFilter, sirenGain]);
      sirenOscA.start(now);
      sirenOscB.start(now);
      sirenOscA.stop(now + totalDur + 0.04);
      sirenOscB.stop(now + totalDur + 0.04);

      // 2. Rapid mechanical "DING-DING-DING-DING!" Casino Bell Alarm
      const bellCount = mega ? 10 : 6;
      const bellStep = mega ? 0.16 : 0.18;
      for (let i = 0; i < bellCount; i += 1) {
        const bt = now + 0.03 + i * bellStep;
        const pitch = i % 2 === 0 ? 2093.0 : 2637.02;
        [
          { f: pitch, g: 0.15, d: 0.2 },
          { f: pitch * 1.504, g: 0.08, d: 0.13 },
          { f: pitch * 2.01, g: 0.055, d: 0.09 }
        ].forEach((p) => {
          const bOsc = this.ctx.createOscillator();
          const bGain = this.ctx.createGain();
          bOsc.type = 'sine';
          bOsc.frequency.setValueAtTime(p.f, bt);
          bGain.gain.setValueAtTime(0.001, bt);
          bGain.gain.linearRampToValueAtTime(p.g, bt + 0.004);
          bGain.gain.exponentialRampToValueAtTime(0.0008, bt + p.d);
          bOsc.connect(bGain);
          bGain.connect(out);
          this._disconnectOnEnded(bOsc, [bGain]);
          bOsc.start(bt);
          bOsc.stop(bt + p.d + 0.02);
        });
      }

      // 3. Coin Hopper Spill Clatter behind the bells
      const coinCount = mega ? 12 : 7;
      for (let i = 0; i < coinCount; i += 1) {
        const ct = now + 0.22 + i * 0.11;
        const cf = 1396.91 + ((i * 317) % 1400);
        const cOsc = this.ctx.createOscillator();
        const cGain = this.ctx.createGain();
        cOsc.type = 'sine';
        cOsc.frequency.setValueAtTime(cf, ct);
        cOsc.frequency.exponentialRampToValueAtTime(cf * 1.08, ct + 0.07);
        cGain.gain.setValueAtTime(0.001, ct);
        cGain.gain.linearRampToValueAtTime(0.08, ct + 0.005);
        cGain.gain.exponentialRampToValueAtTime(0.0008, ct + 0.09);
        cOsc.connect(cGain);
        cGain.connect(out);
        this._disconnectOnEnded(cOsc, [cGain]);
        cOsc.start(ct);
        cOsc.stop(ct + 0.1);
      }
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * ⚡ VEGAS SLOT POWERUP ACTIVATION CHIME
   */
  playSlotPowerup(kind = 'boost') {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic([20, 20, 45]);
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      const notes =
        kind === 'coffee'
          ? [440, 554.37, 659.25, 880, 1108.73]
          : kind === 'voltage'
          ? [329.63, 493.88, 659.25, 987.77, 1318.51]
          : [523.25, 659.25, 783.99, 1046.5];

      notes.forEach((f, idx) => {
        const t = now + idx * 0.045;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = kind === 'voltage' ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(kind === 'voltage' ? 0.09 : 0.13, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain);
        gain.connect(out);
        this._disconnectOnEnded(osc, [gain]);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎡 VEGAS BONUS WHEEL PEG TICK & LANDING WIN
   */
  playSlotBonusWheelTick() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.025);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      this._disconnectOnEnded(osc, [gain]);
      osc.start(now);
      osc.stop(now + 0.035);
    } catch {
      // Ignore audio errors
    }
  }

  playSlotBonusWheelWin() {
    this.playSlotBigWinSiren({ mega: true });
  }

  /**
   * 🚁 AIRWOLF / BLUE THUNDER SUPERSONIC HELICOPTER FLYBY SFX (1984 TV-AUDIO)
   */
  playHelicopterFlyby(chopper = 'airwolf') {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      const isBlueThunder = chopper === 'bluethunder';
      const duration = isBlueThunder ? 2.5 : 2.8;

      // Stereo pan sweep across screen (Airwolf L->R, Blue Thunder R->L)
      const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
      if (panner) {
        panner.pan.setValueAtTime(isBlueThunder ? 0.9 : -0.9, now);
        panner.pan.linearRampToValueAtTime(isBlueThunder ? -0.9 : 0.9, now + duration);
        panner.connect(out);
      }
      const dest = panner || out;

      // Master envelope for Doppler swell
      const master = this.ctx.createGain();
      master.gain.setValueAtTime(0.001, now);
      master.gain.exponentialRampToValueAtTime(isBlueThunder ? 0.24 : 0.3, now + duration * 0.45);
      master.gain.exponentialRampToValueAtTime(0.001, now + duration);
      master.connect(dest);

      // Filtered white-noise turbine & rotor wash
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = noiseBuffer;

      const bandpass = this.ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(isBlueThunder ? 260 : 340, now);
      bandpass.frequency.exponentialRampToValueAtTime(isBlueThunder ? 640 : 980, now + duration * 0.42);
      bandpass.frequency.exponentialRampToValueAtTime(190, now + duration);
      bandpass.Q.value = isBlueThunder ? 2.4 : 1.7;

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(isBlueThunder ? 0.48 : 0.65, now);

      noise.connect(bandpass);
      bandpass.connect(noiseGain);
      noiseGain.connect(master);
      this._disconnectOnEnded(noise, [bandpass, noiseGain, master, panner]);
      noise.start(now);
      noise.stop(now + duration);

      // Chop-chop rotor blade thumps
      const thumpInterval = isBlueThunder ? 0.068 : 0.082;
      for (let t = 0.04; t < duration - 0.12; t += thumpInterval) {
        const osc = this.ctx.createOscillator();
        const thumpGain = this.ctx.createGain();
        const progress = t / duration;
        const swell = Math.sin(progress * Math.PI);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isBlueThunder ? 105 : 88, now + t);
        osc.frequency.exponentialRampToValueAtTime(34, now + t + 0.048);
        thumpGain.gain.setValueAtTime(0.001, now + t);
        thumpGain.gain.exponentialRampToValueAtTime(0.45 * swell + 0.05, now + t + 0.01);
        thumpGain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.052);
        osc.connect(thumpGain);
        thumpGain.connect(master);
        this._disconnectOnEnded(osc, [thumpGain]);
        osc.start(now + t);
        osc.stop(now + t + 0.058);
      }

      // 80s synth hero sting (Airwolf twin-turbine synth / Blue Thunder scanner beep)
      const heroNotes = isBlueThunder ? [659.25, 783.99, 987.77] : [220, 329.63, 440, 659.25];
      heroNotes.forEach((freq, idx) => {
        const st = now + 0.16 + idx * 0.14;
        const synth = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        synth.type = isBlueThunder ? 'square' : 'sawtooth';
        synth.frequency.setValueAtTime(freq, st);
        sg.gain.setValueAtTime(0.001, st);
        sg.gain.exponentialRampToValueAtTime(0.075, st + 0.03);
        sg.gain.exponentialRampToValueAtTime(0.001, st + 0.34);
        synth.connect(sg);
        sg.connect(dest);
        this._disconnectOnEnded(synth, [sg]);
        synth.start(st);
        synth.stop(st + 0.36);
      });
    } catch {
      // ignore Web Audio failure
    }
  }

  /**
   * 🧊 CANDY CRUSH FROSTED JELLY CRYSTAL SHATTER CHIME
   */
  playJellyShatter() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(15);
      const sparkles = [1318.51, 1567.98, 2093.0, 2637.02];
      sparkles.forEach((f, idx) => {
        const start = this.ctx.currentTime + idx * 0.028;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, start);
        gain.gain.setValueAtTime(0.14, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(start);
        osc.stop(start + 0.13);
      });
    } catch {
      // Ignore audio errors
    }
  }

  triggerHaptic(ms = 14) {
    if (!this.hasUserGesture || !this.hapticsEnabled) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // Ignore on unsupported devices
    }
  }

  /**
   * Trigger a specific pad on the Crazy Meme Soundboard
   */
  playSoundboardPad(padId) {
    this.triggerHaptic(18);
    switch (padId) {
      case 'vineboom':
        this.playVineBoom();
        break;
      case 'airhorn':
        this.playAirhorn();
        break;
      case 'clown':
        this.playClownHonk();
        break;
      case 'boing':
        this.playBoing(3);
        break;
      case 'whoopee':
        this.playWhoopee();
        break;
      case 'trombone':
        this.playSadTrombone();
        break;
      case 'anime':
        this.playAnimeShock();
        break;
      case 'jackpot':
        this.playJackpot();
        break;
      case 'siren':
        this.playPoliceSiren();
        break;
      case 'duck':
        this.playRubberDuck();
        break;
      case 'violin':
        this.playTinyViolin();
        break;
      case 'gong':
        this.playDamageGong();
        break;
      case 'metalpipe':
        this.playMetalPipe();
        break;
      case 'cartoonrun':
        this.playCartoonRun();
        break;
      case 'alienbeam':
        this.playAlienBeam();
        break;
      case 'xpcrash':
        this.playXpCrash();
        break;
      case 'jinglebells':
        this.playJingleBells();
        break;
      case 'hohoho':
        this.playHoHoHo();
        break;
      default:
        this.playBoing(2);
    }
  }

  // ==========================================
  // CONTEXT-AWARE GAMEPLAY TRIGGERS (PACK-DRIVEN)
  // ==========================================

  _playComboRisingPop(combo = 1) {
    if (!this.enabled || !this.hasUserGesture) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const clamped = Math.max(1, Math.min(8, Number(combo) || 1));
      // Musical pentatonic/major pitch climb with combo multiplier
      const baseFreq = 380 * Math.pow(2, ((clamped - 1) * 2) / 12);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.55, now + 0.085);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {
      // Ignore audio errors
    }
  }

  playPublishStinger() {
    if (!this.enabled || !this.hasUserGesture) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic([14, 24, 20]);
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((f, idx) => {
        const start = now + idx * 0.065;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx === notes.length - 1 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f, start);
        gain.gain.setValueAtTime(0.16, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + (idx === notes.length - 1 ? 0.34 : 0.16));
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(start);
        osc.stop(start + 0.36);
      });
    } catch {
      // Ignore audio errors
    }
  }

  playVote(isUp = true, combo = 1) {
    if (!this.enabled || !this.hasUserGesture) return;
    if (isUp) {
      this.triggerHaptic(10);
      // Always layer the pitch-rising combo pop so every upvote climbs cleanly
      this._playComboRisingPop(combo);
    }
    if (isUp && combo >= 4) {
      this.playAirhorn();
      return;
    }

    if (this.pack === 'goofy') {
      if (isUp) {
        if (combo >= 2) this.playBoing(combo);
      } else {
        if (Math.random() > 0.45) this.playWhoopee();
        else this.playSadTrombone();
      }
      return;
    }

    if (this.pack === 'brainrot') {
      if (isUp) {
        this.playVineBoom();
      } else {
        this.playWhoopee();
      }
      return;
    }

    if (this.pack === 'mlg') {
      if (isUp) {
        this.playAirhorn();
      } else {
        this.playSadTrombone();
      }
      return;
    }

    // Classic Cyber-Arcade Pack
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      if (isUp) {
        const baseFreq = 320 + Math.min(combo * 65, 650);
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this._getOutputNode());

        osc.type = combo >= 3 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.65, now + 0.15);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.16);
      } else {
        this.playSlideWhistle(false);
      }
    } catch {
      // Ignore audio errors
    }
  }

  playReaction(emoji = '🔥', combo = 1) {
    if (!this.enabled) return;
    if (emoji === '💀') {
      this.playVineBoom();
    } else if (emoji === '😂') {
      this.playClownHonk();
    } else if (emoji === '🗿') {
      this.playAnimeShock();
    } else if (emoji === '🔥') {
      if (combo >= 3) this.playAirhorn();
      else this.playBoing(combo);
    } else {
      this.playPop(combo);
    }
  }

  /**
   * 👾 Meme Invaders march: the classic 4-note descending heartbeat (one short, quiet
   * square-wave thump per formation step). Original synthesis, no samples.
   */
  playInvaderMarch(step = 0) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const notes = [196, 175, 156, 147];
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(notes[Math.abs(Math.floor(step)) % 4], now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {
      // Ignore audio errors
    }
  }

  playPop(combo = 1) {
    if (!this.enabled) return;
    if (this.pack === 'goofy') {
      this.playBoing(combo);
      return;
    }
    if (this.pack === 'brainrot') {
      this.playVineBoom();
      return;
    }
    if (this.pack === 'mlg') {
      this.playClownHonk();
      return;
    }

    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.type = 'sine';
      const freq = 480 + Math.min(combo * 45, 420);
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.09);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {
      // Ignore audio errors
    }
  }

  playMutate() {
    if (!this.enabled) return;
    if (this.pack === 'goofy') {
      this.playClownHonk();
      setTimeout(() => this.playBoing(3), 140);
      return;
    }
    if (this.pack === 'brainrot') {
      this.playAnimeShock();
      return;
    }
    if (this.pack === 'mlg') {
      this.playAirhorn();
      return;
    }

    try {
      this.init();
      if (!this.ctx) return;
      const freqs = [330, 493.88, 659.25, 987.77, 1318.51];
      freqs.forEach((f, idx) => {
        const now = this.ctx.currentTime + idx * 0.05;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.16);
      });
    } catch {
      // Ignore audio errors
    }
  }

  playLevelUp() {
    if (!this.enabled) return;
    this.playJackpot();
  }

  playToggle() {
    if (!this.enabled) return;
    if (this.pack === 'goofy') {
      this.playSlideWhistle(true);
      return;
    }
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.06);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch {
      // Ignore audio errors
    }
  }

  playClick() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.028);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      osc.start(now);
      osc.stop(now + 0.035);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🪙 COIN-OP METALLIC CHINK (Inserting arcade token / placing slot bet)
   */
  playCoinInsert() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [987.77, 1318.51].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        gain.gain.setValueAtTime(0.16, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.14);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.15);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🔔 WALL STREET 80s STOCK EXCHANGE BELL (Trade executed / Bull Surge)
   */
  playStockBell(isBull = true) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const freqs = isBull ? [880, 1174.66, 1760] : [523.25, 392, 311.13];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = isBull ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(f, now + idx * 0.045);
        gain.gain.setValueAtTime(0.13, now + idx * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.22);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.24);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🃏 CASINO CARD DEAL / SLIDE SNAP (Neon 21's Blackjack)
   */
  playCardDeal() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(10);
      const now = this.ctx.currentTime;
      const noise = this._getNoiseBuffer();
      if (noise) {
        const src = this.ctx.createBufferSource();
        src.buffer = noise;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1800, now);
        filter.frequency.exponentialRampToValueAtTime(3200, now + 0.055);
        filter.Q.setValueAtTime(2.2, now);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this._getOutputNode());
        src.start(now);
        src.stop(now + 0.07);
      }
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.045);
      oscGain.gain.setValueAtTime(0.11, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(oscGain);
      oscGain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.055);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🃏 HOLOGRAPHIC CARD FLIP REVEAL
   */
  playCardFlip() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(14);
      const now = this.ctx.currentTime;
      [660, 990, 1320].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.028);
        gain.gain.setValueAtTime(0.12, now + idx * 0.028);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.028 + 0.09);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(now + idx * 0.028);
        osc.stop(now + idx * 0.028 + 0.1);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🪙 CERAMIC CASINO CHIP STACK CLINK (Roulette & 21's)
   */
  playChipStack() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(12);
      const now = this.ctx.currentTime;
      [1480, 2240].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.025);
        gain.gain.setValueAtTime(0.15, now + idx * 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.025 + 0.075);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(now + idx * 0.025);
        osc.stop(now + idx * 0.025 + 0.08);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎡 ROULETTE WHEEL LAUNCH TURBINE WHOOSH
   */
  playRouletteSpin() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(22);
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.28);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.45);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.5);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * ⚪ ROULETTE POCKET FRET / DEFLECTOR BALL TICK
   */
  playRouletteBallTick(speedRatio = 0.5) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const baseFreq = 680 + Math.min(1, Math.max(0, speedRatio)) * 520;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.028);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.035);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * ⚡ NEON LIGHTNING MULTIPLIER STRIKE (Neon Strike Roulette & Pinball Fever)
   */
  playLightningStrike() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(28);
      const now = this.ctx.currentTime;
      const notes = [1567.98, 1174.66, 2093.0, 880, 2637.02];
      notes.forEach((f, idx) => {
        const start = now + idx * 0.032;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, start);
        osc.frequency.exponentialRampToValueAtTime(f * 0.55, start + 0.045);
        gain.gain.setValueAtTime(0.15, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.05);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(start);
        osc.stop(start + 0.055);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎱 PINBALL CABINET NUDGE THUMP
   */
  playPinballNudge() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(24);
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.13);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🤖 80s CYBER-ORACLE AI ASSISTANT SYNTH CHIME
   */
  playAiAssistantChime() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [587.33, 880, 1174.66, 1760].forEach((f, idx) => {
        const start = now + idx * 0.04;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, start);
        gain.gain.setValueAtTime(0.11, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(start);
        osc.stop(start + 0.13);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🚗 K.I.T.T. KNIGHT RIDER SUBTLE MICRO-SCANNER PRE-SPEECH CUE (90ms)
   */
  playKittScanner() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(12);
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(580, now + 0.08);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520, now);
      filter.Q.setValueAtTime(2.5, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this._getOutputNode());

      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🔴 HAL 9000 DISCOVERY ONE SUBTLE CONSOLE PRE-SPEECH PING (85ms)
   */
  playHalBeep() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(10);
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(784, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.08);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🪿 ROGUE CYBER-GOOSE HONK ("HONK.EXE")
   */
  playGooseHonk() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic([25, 30, 35]);
      const now = this.ctx.currentTime;

      [0, 0.14].forEach((offset, idx) => {
        const start = now + offset;
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        const base = idx === 0 ? 430 : 495;
        osc1.type = 'sawtooth';
        osc2.type = 'square';
        osc1.frequency.setValueAtTime(base, start);
        osc1.frequency.exponentialRampToValueAtTime(base * 1.24, start + 0.045);
        osc1.frequency.exponentialRampToValueAtTime(base * 0.88, start + 0.11);

        osc2.frequency.setValueAtTime(base * 1.5, start);
        osc2.frequency.exponentialRampToValueAtTime(base * 1.32, start + 0.11);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1150, start);
        filter.Q.setValueAtTime(4.2, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.22, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.115);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this._getOutputNode());

        osc1.start(start);
        osc2.start(start);
        osc1.stop(start + 0.12);
        osc2.stop(start + 0.12);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🗣️ K.I.T.T. & HAL 9000 CLEAR WEB-AUDIO FORMANT SPEECH SYNTHESIZER
   * Real English phoneme-to-formant synthesis for iPhone / Safari fallback & WebAudio Synth mode.
   */
  stopAiVocalFormants() {
    try {
      this._activeFormantSpeech?.stop?.();
      this._activeFormantSpeech = null;
    } catch {
      // Ignore stop errors
    }
  }

  playAiVocalFormants(text = '', personaId = 'kitt') {
    if (!this.enabled) return null;
    try {
      this.init();
      if (!this.ctx) return null;
      this.stopAiVocalFormants();
      const handle = speakWithWebAudioFormants(this.ctx, this._getOutputNode(), text, personaId);
      this._activeFormantSpeech = handle;
      return handle;
    } catch {
      // Ignore audio errors
      return null;
    }
  }

  /**
   * 🪙 NEON COIN DOZER '86: COIN INSERT & CHUTE DROP CLINK
   */
  playCoinDrop() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(12);
      const now = this.ctx.currentTime;
      // Metallic dual-ring arcade token clink
      [1820, 2740, 3640].forEach((freq, idx) => {
        const start = now + idx * 0.028;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.06, start + 0.07);
        gain.gain.setValueAtTime(0.11 / (idx + 1), start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.09);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(start);
        osc.stop(start + 0.1);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🪙 NEON COIN DOZER '86: COIN-ON-COIN COLLISION CLATTER
   */
  playCoinClink(intensity = 1) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const base = 2100 + Math.random() * 650;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.18, now + 0.045);
      const vol = Math.min(0.12, 0.045 * intensity);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(this._getOutputNode());
      osc.start(now);
      osc.stop(now + 0.06);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎁 NEON COIN DOZER '86: PRIZE / CASCADE TRAY DROP FANFARE
   */
  playPrizeDrop(isRare = false) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(isRare ? [30, 40, 60] : 24);
      const now = this.ctx.currentTime;
      const notes = isRare
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : [587.33, 880, 1174.66, 1760];
      notes.forEach((f, idx) => {
        const start = now + idx * 0.055;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = isRare ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f, start);
        gain.gain.setValueAtTime(0.14, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
        osc.connect(gain);
        gain.connect(this._getOutputNode());
        osc.start(start);
        osc.stop(start + 0.19);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🏆 VARIED WIN REWARD FANFARE ENGINE
   * Picks a fresh synthesized reward sound each win (never repeating the last one)
   * so players never know which celebratory soundscape they'll get!
   */
  playRandomWinFanfare({ tier = 'win', multiplier = 1 } = {}) {
    if (!this.enabled) return 'silent';
    const isMega = tier === 'jackpot' || tier === 'mega' || multiplier >= 5;
    const pool = isMega
      ? ['mega-jackpot', 'laser-fanfare', 'stadium-hype', 'flux-hyperwarp', 'coin-cascade']
      : ['laser-fanfare', 'coin-cascade', 'arcade-powerup', 'vegas-bell', 'stadium-hype', 'flux-hyperwarp'];

    const candidates = pool.filter((p) => p !== this._lastWinVariant);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || pool[0];
    this._lastWinVariant = chosen;

    try {
      this.init();
      if (!this.ctx) return chosen;
      this.triggerHaptic(isMega ? [35, 35, 70, 35, 90] : [25, 30, 50]);
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();

      const playTone = (freq, startOffset, dur, type = 'triangle', vol = 0.14, slideTo = null) => {
        const t = now + startOffset;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (slideTo) {
          osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        }
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(out);
        this._disconnectOnEnded(osc, [gain]);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      };

      if (chosen === 'laser-fanfare') {
        // Synthwave sawtooth brass arpeggio + cosmic octave shimmer
        [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
          playTone(f, i * 0.065, 0.24, 'sawtooth', 0.095);
          playTone(f * 0.5, i * 0.065, 0.22, 'triangle', 0.08);
        });
        [1046.5, 1318.51, 1567.98, 2093.0].forEach((f) => {
          playTone(f, 0.42, 0.48, 'sine', 0.08);
        });
      } else if (chosen === 'coin-cascade') {
        // Rapid sparkling metallic coin shower + warm major-9th chord
        [1318.5, 1760, 2093, 2637, 1975.5, 2349.3, 3135.96].forEach((f, i) => {
          playTone(f, i * 0.048, 0.14, 'sine', 0.12, f * 1.04);
        });
        [523.25, 659.25, 783.99, 1174.66].forEach((f) => {
          playTone(f, 0.34, 0.44, 'triangle', 0.09);
        });
      } else if (chosen === 'arcade-powerup') {
        // Retro 16-bit SNES/Genesis bouncy victory riff
        const seq = [
          [440, 0, 0.09],
          [554.37, 0.08, 0.09],
          [659.25, 0.16, 0.09],
          [880, 0.24, 0.18],
          [783.99, 0.38, 0.09],
          [880, 0.46, 0.38]
        ];
        seq.forEach(([f, off, dur]) => {
          playTone(f, off, dur, 'square', 0.065);
          playTone(f * 0.5, off, dur, 'triangle', 0.09);
        });
      } else if (chosen === 'vegas-bell') {
        // Classic casino bell trill + rising synth glissando
        for (let i = 0; i < 6; i += 1) {
          playTone(i % 2 === 0 ? 1567.98 : 2093.0, i * 0.055, 0.12, 'sine', 0.13);
        }
        playTone(440, 0.28, 0.34, 'triangle', 0.12, 1760);
        playTone(1046.5, 0.42, 0.42, 'sine', 0.12);
      } else if (chosen === 'stadium-hype') {
        // Hype double synth-horn blast + sub drop + high sparkle
        [293.66, 440, 587.33].forEach((f) => {
          playTone(f, 0, 0.15, 'sawtooth', 0.075);
          playTone(f * 1.12, 0.18, 0.32, 'sawtooth', 0.08);
        });
        playTone(130.81, 0.18, 0.38, 'sine', 0.18, 65.4);
        playTone(1760, 0.36, 0.28, 'sine', 0.11);
      } else if (chosen === 'flux-hyperwarp') {
        // 80s DeLorean / synthwave chord swell + stardust arpeggio
        playTone(220, 0, 0.36, 'sawtooth', 0.08, 880);
        [659.25, 880, 1108.73, 1318.51, 1760, 2217.46].forEach((f, i) => {
          playTone(f, 0.14 + i * 0.052, 0.24, 'triangle', 0.11);
        });
      } else {
        // mega-jackpot: multi-bar brass + coin fountain + booming sub
        [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0].forEach((f, i) => {
          playTone(f, i * 0.052, 0.28, 'sawtooth', 0.085);
        });
        [1567.98, 2093.0, 2637.02, 3135.96].forEach((f, i) => {
          playTone(f, 0.36 + i * 0.05, 0.22, 'sine', 0.11);
        });
        playTone(130.81, 0.36, 0.5, 'sine', 0.18, 82.4);
      }
    } catch {
      // Ignore audio errors
    }
    return chosen;
  }

  /**
   * 🌟 EXTRA-SPECIAL RARE BIG-WIN SOUNDSCAPES
   * Plays bespoke multi-stage audio spectacles for rare big-win animations.
   */
  playRareWinFanfare({ rareTheme = 'ufo-abduction' } = {}) {
    if (!this.enabled) return 'silent';
    try {
      this.init();
      if (!this.ctx) return `rare-${rareTheme}`;
      this.triggerHaptic([40, 30, 80, 30, 110, 35, 130]);
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();

      const playTone = (freq, startOffset, dur, type = 'triangle', vol = 0.12, slideTo = null) => {
        const t = now + startOffset;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (slideTo) {
          osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        }
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(out);
        this._disconnectOnEnded(osc, [gain]);
        osc.start(t);
        osc.stop(t + dur + 0.03);
      };

      const playNoiseBurst = (startOffset, dur, filterFreq, q = 1.5, vol = 0.12) => {
        const buf = this._getNoiseBuffer();
        if (!buf) return;
        const t = now + startOffset;
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(filterFreq, t);
        filter.Q.setValueAtTime(q, t);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        this._disconnectOnEnded(src, [filter, gain]);
        src.start(t);
        src.stop(t + dur + 0.02);
      };

      if (rareTheme === 'ufo-abduction') {
        // Tractor beam harmonic hum + space theremin sweep + cosmic chime arpeggio
        playTone(110, 0, 0.95, 'sine', 0.15, 220);
        playTone(113.5, 0, 0.95, 'triangle', 0.08, 224);
        playTone(440, 0.08, 0.45, 'sine', 0.1, 1318.51);
        [659.25, 830.61, 987.77, 1318.51, 1661.22, 1975.53, 2637.02].forEach((f, i) => {
          playTone(f, 0.24 + i * 0.065, 0.34, 'sine', 0.11);
        });
        [523.25, 783.99, 1046.5, 1567.98].forEach((f) => {
          playTone(f, 0.72, 0.75, 'triangle', 0.075);
        });
      } else if (rareTheme === 'meteor-vault') {
        // Meteor streak whoosh + molten vault slam + cascading 24k coin waterfall
        playNoiseBurst(0, 0.28, 1600, 1.2, 0.14);
        playTone(980, 0, 0.24, 'sawtooth', 0.08, 160);
        playTone(150, 0.22, 0.55, 'sine', 0.24, 38);
        [261.63, 329.63, 392.0, 523.25, 659.25, 783.99].forEach((f, i) => {
          playTone(f, 0.26 + i * 0.04, 0.42, 'sawtooth', 0.075);
        });
        [1567.98, 2093.0, 2637.02, 2349.32, 2793.83, 3135.96, 3520.0, 4186.01].forEach((f, i) => {
          playTone(f, 0.48 + i * 0.055, 0.22, 'sine', 0.1, f * 1.03);
        });
      } else if (rareTheme === 'hyperdrive-aurora') {
        // 88-MPH turbine charge + sonic boom + soaring 80s synthwave chord cascade
        playTone(92.5, 0, 0.44, 'sawtooth', 0.09, 1480);
        playTone(185, 0.42, 0.52, 'sine', 0.24, 44);
        [440, 554.37, 659.25, 880, 1108.73, 1318.51, 1760].forEach((f, i) => {
          playTone(f, 0.44 + i * 0.055, 0.36, 'sawtooth', 0.07);
          playTone(f * 0.5, 0.44 + i * 0.055, 0.34, 'triangle', 0.085);
        });
        [880, 1108.73, 1318.51, 1760, 2217.46].forEach((f) => {
          playTone(f, 0.85, 0.85, 'sine', 0.075);
        });
      } else {
        // arcade-fireworks: staggered whistles -> booming bursts -> championship fanfare
        [0, 0.38, 0.76].forEach((off, idx) => {
          const base = 520 + idx * 140;
          playTone(base, off, 0.2, 'sine', 0.08, base * 2.3);
          playTone(135, off + 0.2, 0.32, 'sine', 0.2, 42);
          playNoiseBurst(off + 0.2, 0.24, 2400 + idx * 450, 0.9, 0.14);
        });
        [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0].forEach((f, i) => {
          playTone(f, 0.98 + i * 0.048, 0.52, 'triangle', 0.11);
        });
      }
    } catch {
      // Ignore audio errors
    }
    return `rare-${rareTheme}`;
  }

  /**
   * 🚗⚡ DELOREAN DMC-12 — 88 MPH FLUX CAPACITOR TIME-WARP SFX
   */
  playDeLoreanWarp() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic([25, 25, 60, 25, 95]);
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();

      // 1. Rising turbine & flux capacitor charge sweep
      const sweep = this.ctx.createOscillator();
      const sweepGain = this.ctx.createGain();
      sweep.type = 'sawtooth';
      sweep.frequency.setValueAtTime(110, now);
      sweep.frequency.exponentialRampToValueAtTime(1760, now + 0.55);
      sweepGain.gain.setValueAtTime(0.02, now);
      sweepGain.gain.linearRampToValueAtTime(0.16, now + 0.48);
      sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      sweep.connect(sweepGain);
      sweepGain.connect(out);
      sweep.start(now);
      sweep.stop(now + 0.72);

      // 2. Time-barrier sonic boom at 88 MPH
      const boom = this.ctx.createOscillator();
      const boomGain = this.ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(220, now + 0.5);
      boom.frequency.exponentialRampToValueAtTime(42, now + 0.95);
      boomGain.gain.setValueAtTime(0.001, now + 0.49);
      boomGain.gain.linearRampToValueAtTime(0.28, now + 0.52);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
      boom.connect(boomGain);
      boomGain.connect(out);
      boom.start(now + 0.49);
      boom.stop(now + 1.0);

      // 3. Shimmering 1985 synth brass resolve
      [523.25, 783.99, 1046.5, 1318.51].forEach((f, idx) => {
        const t = now + 0.54 + idx * 0.04;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🏇 NEON DERBY — CALL TO POST BUGLE + STARTING GATE BELL
   */
  playDerbyBugle() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic([20, 40, 35]);
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();

      // Classic First Call brass arpeggio: G4 C5 E5 G5 E5 G5
      const notes = [
        { f: 392.0, t: 0, d: 0.13 },
        { f: 523.25, t: 0.14, d: 0.13 },
        { f: 659.25, t: 0.28, d: 0.13 },
        { f: 783.99, t: 0.42, d: 0.22 },
        { f: 659.25, t: 0.66, d: 0.12 },
        { f: 783.99, t: 0.8, d: 0.34 }
      ];
      notes.forEach(({ f, t, d }) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + t);
        gain.gain.setValueAtTime(0.001, now + t);
        gain.gain.linearRampToValueAtTime(0.12, now + t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + t + d);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + t);
        osc.stop(now + t + d + 0.03);
      });

      // Metallic starting gate bell clang right after bugle
      [1180, 1740, 2420].forEach((freq) => {
        const bell = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        bell.type = 'triangle';
        bell.frequency.setValueAtTime(freq, now + 1.02);
        g.gain.setValueAtTime(0.09, now + 1.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
        bell.connect(g);
        g.connect(out);
        bell.start(now + 1.02);
        bell.stop(now + 1.58);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🐎 HOOFBEAT GALLOP RHYTHM BURST
   */
  playDerbyGallop(intensity = 0.6) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      const vol = 0.06 + Math.min(1, Math.max(0, intensity)) * 0.08;

      [0, 0.085, 0.175].forEach((offset, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const base = idx === 2 ? 125 : 95 + idx * 14;
        osc.frequency.setValueAtTime(base, now + offset);
        osc.frequency.exponentialRampToValueAtTime(42, now + offset + 0.055);
        g.gain.setValueAtTime(vol, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06);
        osc.connect(g);
        g.connect(out);
        osc.start(now + offset);
        osc.stop(now + offset + 0.065);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎙️ EXCITED TRACK COMMENTATOR CADENCE + GRANDSTAND ROAR
   */
  playDerbyCommentatorPulse(excitement = 0.65) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      const level = Math.min(1, Math.max(0.2, excitement));

      // Rapid 4-syllable broadcast caller formant cadence ("DOWN-THE-STRETCH-NOW!")
      const syllables = [210, 265, 315, 290, 360].map((f) => f * (0.95 + level * 0.25));
      syllables.forEach((pitch, idx) => {
        const t = now + idx * 0.082;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(pitch, t);
        osc.frequency.linearRampToValueAtTime(pitch * 1.12, t + 0.055);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(920 + idx * 160, t);
        filter.Q.setValueAtTime(3.6, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.095 * level, t + 0.014);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.072);
        osc.connect(filter);
        filter.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.076);
      });

      // Stadium crowd murmur/roar swell
      const len = Math.floor(this.ctx.sampleRate * 0.45);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        data[i] = (Math.random() * 2 - 1) * 0.7;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const crowdFilter = this.ctx.createBiquadFilter();
      crowdFilter.type = 'bandpass';
      crowdFilter.frequency.setValueAtTime(750 + level * 550, now);
      crowdFilter.Q.setValueAtTime(0.75, now);
      const crowdGain = this.ctx.createGain();
      crowdGain.gain.setValueAtTime(0.001, now);
      crowdGain.gain.linearRampToValueAtTime(0.075 * level, now + 0.14);
      crowdGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      noise.connect(crowdFilter);
      crowdFilter.connect(crowdGain);
      crowdGain.connect(out);
      noise.start(now);
      noise.stop(now + 0.45);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 📸 PHOTO FINISH STROBE SHUTTER + CROWD WIRE ROAR
   */
  playDerbyPhotoFinish() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic([30, 20, 40]);
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      [0, 0.11, 0.22].forEach((offset) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(1950, now + offset);
        osc.frequency.exponentialRampToValueAtTime(640, now + offset + 0.032);
        g.gain.setValueAtTime(0.09, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.038);
        osc.connect(g);
        g.connect(out);
        osc.start(now + offset);
        osc.stop(now + offset + 0.042);
      });
      this.playDerbyCommentatorPulse(1);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🟡 POKER — CASINO CHIP STACK CLINK
   */
  playPokerChip(count = 2) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(12);
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      const hits = Math.min(4, Math.max(1, count));
      for (let i = 0; i < hits; i += 1) {
        const t = now + i * 0.042;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2480 + i * 260, t);
        osc.frequency.exponentialRampToValueAtTime(1420, t + 0.045);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.06);
      }
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * ✋ POKER — FELT TABLE CHECK KNOCK
   */
  playPokerCheck() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic(14);
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      [0, 0.09].forEach((off) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(165, now + off);
        osc.frequency.exponentialRampToValueAtTime(58, now + off + 0.06);
        g.gain.setValueAtTime(0.16, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.07);
        osc.connect(g);
        g.connect(out);
        osc.start(now + off);
        osc.stop(now + off + 0.075);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🔥 POKER — ALL-IN LASER STING + CHIP SLAM
   */
  playPokerAllIn() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic([30, 30, 60]);
      this.playPokerChip(4);
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      [261.63, 392.0, 523.25, 783.99].forEach((freq, idx) => {
        const t = now + idx * 0.05;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.1, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🃏 POKER — FOLD SLIDE / SHOWDOWN CHORD
   */
  playPokerFold() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.16);
      g.gain.setValueAtTime(0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch {
      // Ignore audio errors
    }
  }

  playPokerShowdown(won = true) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const notes = won ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 349.23, 293.66];
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      notes.forEach((f, idx) => {
        const t = now + idx * 0.065;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎱 80s ORACLE BALL — MYSTIC LIQUID SLOSH & CRYSTAL SHIMMER
   */
  playMagic8BallShake() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();

      // Liquid slosh noise burst through sweeping bandpass filter
      const dur = 0.65;
      const bufSize = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (0.4 + 0.6 * Math.sin((i / bufSize) * Math.PI));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(3.2, now);
      filter.frequency.setValueAtTime(320, now);
      filter.frequency.exponentialRampToValueAtTime(1150, now + 0.24);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.58);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.01, now);
      nGain.gain.linearRampToValueAtTime(0.16, now + 0.14);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(out);
      noise.start(now);

      // Bubbling 80s synth crystal shimmer notes
      [440, 587.33, 783.99, 659.25, 987.77].forEach((freq, idx) => {
        const t = now + idx * 0.085;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.12);
        g.gain.setValueAtTime(0.055, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.18);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎱 80s ORACLE BALL — SYNTHWAVE DESTINY REVEAL CHORD
   */
  playMagic8BallReveal(tone = 'positive') {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();

      const chords = {
        positive: [261.63, 329.63, 392.0, 493.88, 587.33, 783.99],
        neutral: [220.0, 293.66, 392.0, 523.25],
        negative: [146.83, 174.61, 207.65, 293.66]
      };
      const notes = chords[tone] || chords.positive;

      notes.forEach((freq, idx) => {
        const t = now + idx * 0.055;
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc1.type = tone === 'negative' ? 'sawtooth' : 'triangle';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(freq, t);
        osc2.frequency.setValueAtTime(freq * 1.006, t); // rich 80s Juno chorus detune
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(tone === 'negative' ? 0.07 : 0.09, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.95);
        osc1.connect(g);
        osc2.connect(g);
        g.connect(out);
        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + 1.0);
        osc2.stop(t + 1.0);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🧲 PINBALL MAGNA-SAVE ELECTROMAGNET HUM
   */
  playPinballMagnaSave() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.linearRampToValueAtTime(280, now + 0.45);
      lfo.frequency.setValueAtTime(26, now);
      lfoGain.gain.setValueAtTime(22, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.58);
      lfo.stop(now + 0.58);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🚗 80s ICONIC CAR TURBO & ENGINE SYNTH FLYBY
   */
  playEightiesCarWarp(carId = 'delorean') {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();

      if (carId === 'cosworth') {
        // Group A Turbo spool + wastegate chirp
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.35);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.65);
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      } else if (carId === 'porsche911') {
        // Air-cooled flat-six two-gear scream
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(360, now + 0.25);
        osc.frequency.setValueAtTime(230, now + 0.27);
        osc.frequency.exponentialRampToValueAtTime(510, now + 0.65);
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      } else if (carId === 'lagonda') {
        // Aston Martin Lagonda digital CRT chime + V8 glide
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(98, now);
        osc.frequency.exponentialRampToValueAtTime(310, now + 0.65);
        g.gain.setValueAtTime(0.13, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      } else {
        // DeLorean Flux Capacitor 88 MPH warp
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.55);
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      }

      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.78);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎱 NEON BINGO '86 — AIR-BLOWER BALL POP + SYNTH CHIME
   */
  playBingoBallPop() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();

      // Pneumatic tube pop
      const popOsc = this.ctx.createOscillator();
      const popGain = this.ctx.createGain();
      popOsc.type = 'sine';
      popOsc.frequency.setValueAtTime(190, now);
      popOsc.frequency.exponentialRampToValueAtTime(640, now + 0.09);
      popGain.gain.setValueAtTime(0.14, now);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      popOsc.connect(popGain);
      popGain.connect(out);
      popOsc.start(now);
      popOsc.stop(now + 0.12);

      // 80s DX7 bingo chime
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const t = now + 0.05 + idx * 0.045;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.075, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🖊️ VIRTUAL NEON DABBER PEN — SATISFYING SPONGY SPLAT + NEON SPARKLE
   */
  playBingoDab(colorIndex = 0) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      const baseNote = 440 + (colorIndex % 5) * 65;

      // Spongy ink thwock
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.07);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.09);

      // UV ink shimmer
      const shim = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      shim.type = 'triangle';
      shim.frequency.setValueAtTime(baseNote, now + 0.02);
      shim.frequency.exponentialRampToValueAtTime(baseNote * 1.5, now + 0.14);
      sg.gain.setValueAtTime(0.08, now + 0.02);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      shim.connect(sg);
      sg.connect(out);
      shim.start(now + 0.02);
      shim.stop(now + 0.17);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🦆 TWO LITTLE DUCKS — COMEDIC DOUBLE QUACK-QUACK SYNTH
   */
  playBingoDuckQuack() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();

      [0, 0.2].forEach((offset) => {
        const t = now + offset;
        const osc = this.ctx.createOscillator();
        const filt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(340, t);
        osc.frequency.linearRampToValueAtTime(270, t + 0.13);
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(950, t);
        filt.frequency.linearRampToValueAtTime(1450, t + 0.05);
        filt.frequency.linearRampToValueAtTime(720, t + 0.14);
        filt.Q.setValueAtTime(4.2, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(filt);
        filt.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.17);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🎉 VALID BINGO! STADIUM CROWD ROAR + 80s JACKPOT FANFARE
   */
  playBingoCrowdCheer() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();

      // Crowd white-noise roar shaped through warm bandpass
      const dur = 1.4;
      const bufSize = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1100, now);
      bp.frequency.linearRampToValueAtTime(1800, now + 0.45);
      bp.Q.setValueAtTime(0.85, now);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.14, now + 0.12);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(out);
      noise.start(now);
      noise.stop(now + dur);

      // 80s celebratory brass arpeggio
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
        const t = now + i * 0.08;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2600, t);
        g.gain.setValueAtTime(0.085, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.58);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * ⚠️ RIVAL BINGO ALERT! Dramatic 80s game-show chime when another player claims a row or House
   */
  playRivalBingoAlert() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic([35, 30, 50]);
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      const notes = [880, 698.46, 880, 587.33];
      notes.forEach((freq, i) => {
        const t = now + i * 0.11;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.17);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 👑 FULL HOUSE CHAMPIONSHIP GRAND FANFARE (Multi-horn 80s brass + arpeggio + crowd roar + coins!)
   */
  playBingoGrandFanfare() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      this.triggerHaptic([60, 40, 80, 40, 120, 40, 160]);
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();

      // 1. Stadium roar swell
      const roarDur = 2.2;
      const bufSize = Math.floor(this.ctx.sampleRate * roarDur);
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(950, now);
      bp.frequency.linearRampToValueAtTime(2200, now + 0.8);
      bp.Q.setValueAtTime(0.75, now);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.16, now + 0.2);
      ng.gain.exponentialRampToValueAtTime(0.001, now + roarDur);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(out);
      noise.start(now);
      noise.stop(now + roarDur);

      // 2. Triumphant 80s brass fanfare melody: C5-C5-C5-G5-E5-G5-C6!
      const fanfareNotes = [
        { f: 523.25, t: 0.0, d: 0.14 },
        { f: 523.25, t: 0.16, d: 0.14 },
        { f: 523.25, t: 0.32, d: 0.14 },
        { f: 783.99, t: 0.48, d: 0.38 },
        { f: 659.25, t: 0.88, d: 0.18 },
        { f: 783.99, t: 1.08, d: 0.22 },
        { f: 1046.5, t: 1.32, d: 1.1 }
      ];
      fanfareNotes.forEach(({ f, t, d }) => {
        const start = now + t;
        [f, f * 0.5, f * 1.498].forEach((partFreq, idx) => {
          const osc = this.ctx.createOscillator();
          const lp = this.ctx.createBiquadFilter();
          const g = this.ctx.createGain();
          osc.type = idx === 1 ? 'triangle' : 'sawtooth';
          osc.frequency.setValueAtTime(partFreq, start);
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(2800, start);
          g.gain.setValueAtTime(0.001, start);
          g.gain.linearRampToValueAtTime(idx === 0 ? 0.11 : 0.055, start + 0.025);
          g.gain.exponentialRampToValueAtTime(0.001, start + d);
          osc.connect(lp);
          lp.connect(g);
          g.connect(out);
          osc.start(start);
          osc.stop(start + d + 0.04);
        });
      });

      // 3. Sparkling coin cascade tail
      [1318.5, 1567.98, 2093.0, 2637.02, 2093.0, 3135.96].forEach((freq, i) => {
        const t = now + 1.45 + i * 0.09;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.09, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 🍅 FALSE BINGO CALL! CROWD "BOOOOOO!" + SAD TROMBONE + TOMATO SPLAT
   */
  playBingoCrowdBoo() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();

      // Low descending "BOOOOO" crowd chorus
      [148, 155, 163].forEach((startFreq) => {
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(startFreq, now);
        osc.frequency.linearRampToValueAtTime(startFreq * 0.72, now + 0.95);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(480, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.055, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 1.02);
      });

      // Comic Wah-Wah-Waaah trombone steps
      [311.13, 293.66, 277.18, 261.63].forEach((freq, idx) => {
        const t = now + 0.18 + idx * 0.21;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        if (idx === 3) {
          osc.frequency.linearRampToValueAtTime(freq * 0.84, t + 0.42);
        }
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + (idx === 3 ? 0.45 : 0.19));
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 📞 FAKE TEAMS / ZOOM INCOMING BOSS CALL MARIMBA RINGTONE
   */
  playTeamsRingtone() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this._getOutputNode();
      const pattern = [587.33, 659.25, 783.99, 659.25, 987.77, 783.99];
      pattern.forEach((freq, i) => {
        const t = now + i * 0.13;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.09, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.2);
      });
    } catch {
      // Ignore audio errors
    }
  }
}

export const sfx = new SoundEngine();
