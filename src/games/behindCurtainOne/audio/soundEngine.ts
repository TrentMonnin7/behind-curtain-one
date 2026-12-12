/**
 * Game-show sound effects (Web Audio API): synthesized at runtime, with optional
 * recorded clips (public/audio) replacing individual effects. All methods fail
 * silently when audio is unavailable; the game is fully playable without sound.
 */
export type SoundName =
  | 'drumroll'
  | 'revealDrumroll'
  | 'swish'
  | 'correct'
  | 'buzzer'
  | 'click'
  | 'applause'
  | 'applauseCheer'
  | 'jingle'
  | 'fanfare'
  | 'lose'
  | 'press';

const MUTE_KEY = 'bco:muted';

type Ctx = AudioContext;

const NOTE = (semitonesFromA4: number) => 440 * Math.pow(2, semitonesFromA4 / 12);
// Handy pitches
const C4 = NOTE(-9), E4 = NOTE(-5), G4 = NOTE(-2), C5 = NOTE(3), E5 = NOTE(7), G5 = NOTE(10),
  C6 = NOTE(15), G6 = NOTE(22), F4 = NOTE(-4), D5 = NOTE(5), B4 = NOTE(2);

export class SoundEngine {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private applauseBuf: AudioBuffer | null = null;
  private muted: boolean;
  private listeners = new Set<(muted: boolean) => void>();
  private disposed = false;
  /** Recorded clips that replace a synthesized effect once decoded. */
  private sampleSpecs = new Map<SoundName, { url: string; gain: number }>();
  private samples = new Map<SoundName, { buf: AudioBuffer; gain: number }>();
  private sampleLoads = new Map<SoundName, Promise<void>>();
  private musicUrl: string | null = null;
  private musicEl: HTMLAudioElement | null = null;
  private musicNode: MediaElementAudioSourceNode | null = null;
  private musicGain: GainNode | null = null;
  private musicFadeTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.muted = readMuted();
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibility);
    }
  }

  isMuted() {
    return this.muted;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
    if (muted) this.stopAll();
    this.listeners.forEach((l) => l(muted));
  }

  subscribe(listener: (muted: boolean) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Call from a user gesture so mobile browsers allow audio. */
  unlock() {
    const ctx = this.getCtx();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => undefined);
    // Retry any clip that could not be decoded before a context existed.
    this.sampleSpecs.forEach((_spec, name) => this.loadSample(name));
  }

  /**
   * Use a recorded clip for `name` instead of the synthesized version. The clip is
   * fetched and decoded straight away (an offline context needs no user tap), so
   * it is ready by the first time it is needed. If loading fails, the synth plays.
   */
  registerSample(name: SoundName, url: string, gain = 1) {
    this.sampleSpecs.set(name, { url, gain });
    this.loadSample(name);
  }

  /** A context that can decode audio before any user gesture. */
  private decodeCtx(): BaseAudioContext | null {
    if (this.ctx) return this.ctx;
    try {
      const OAC: typeof OfflineAudioContext | undefined =
        typeof window !== 'undefined'
          ? window.OfflineAudioContext ??
            (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext
          : undefined;
      return OAC ? new OAC(2, 1, 48000) : null;
    } catch {
      return null;
    }
  }

  private loadSample(name: SoundName) {
    const spec = this.sampleSpecs.get(name);
    if (!spec || this.disposed || this.samples.has(name) || this.sampleLoads.has(name)) return;
    if (typeof fetch === 'undefined') return;
    const dctx = this.decodeCtx();
    if (!dctx) return;
    const load = fetch(spec.url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`sample ${r.status}`))))
      .then((ab) => new Promise<AudioBuffer>((resolve, reject) => dctx.decodeAudioData(ab, resolve, reject)))
      .then((buf) => {
        this.samples.set(name, { buf, gain: spec.gain });
      })
      .catch(() => {
        this.sampleLoads.delete(name);
      });
    this.sampleLoads.set(name, load);
  }

  /**
   * Play an effect. `offset` (seconds) starts a recorded clip partway through,
   * and shortens the synthesized fallback by the same amount where it applies.
   */
  play(name: SoundName, opts: { offset?: number } = {}) {
    if (this.muted || this.disposed) return;
    const ctx = this.getCtx();
    if (!ctx || !this.master) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
    if (this.samples.has(name)) {
      this.playSample(name, opts.offset);
      return;
    }
    const pending = this.sampleLoads.get(name);
    if (pending) {
      // Clip still decoding: play it as soon as it is ready, unless that is too late.
      const asked = Date.now();
      pending.then(() => {
        if (this.muted || this.disposed || Date.now() - asked > 1500) return;
        if (this.samples.has(name)) this.playSample(name, opts.offset);
        else this.playSynth(name, opts.offset);
      });
      return;
    }
    this.playSynth(name, opts.offset);
  }

  private playSample(name: SoundName, offset = 0) {
    const sample = this.samples.get(name);
    if (!this.ctx || !this.master || !sample) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = sample.buf;
      const g = this.ctx.createGain();
      g.gain.value = sample.gain;
      src.connect(g).connect(this.master);
      src.start(0, Math.min(Math.max(0, offset), sample.buf.duration));
    } catch {
      /* ignore */
    }
  }

  private playSynth(name: SoundName, offset = 0) {
    if (!this.ctx || !this.master) return;
    try {
      if (name === 'revealDrumroll' && offset > 0) {
        drumroll(this, this.ctx, this.master, this.ctx.currentTime + 0.02, Math.max(0.3, 2.1 - offset));
        return;
      }
      SOUNDS[name](this, this.ctx, this.master, this.ctx.currentTime + 0.02);
    } catch {
      /* ignore synthesis failures */
    }
  }

  /**
   * Prepare a streamed music track (an <audio> element, so long tracks are
   * not decoded into memory). Safe to call repeatedly.
   */
  preloadMusic(url: string) {
    if (this.disposed || typeof Audio === 'undefined') return;
    if (this.musicEl && this.musicUrl === url) return;
    this.stopMusic();
    try {
      const el = new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', '');
      el.src = url;
      this.musicEl = el;
      this.musicUrl = url;
      this.musicNode = null;
      this.musicGain = null;
    } catch {
      this.musicEl = null;
    }
  }

  /** Route the music through Web Audio so it can fade smoothly (iOS ignores element volume). */
  private routeMusic() {
    const ctx = this.getCtx();
    if (!ctx || !this.musicEl || this.musicNode) return;
    try {
      this.musicNode = ctx.createMediaElementSource(this.musicEl);
      this.musicGain = ctx.createGain();
      this.musicNode.connect(this.musicGain).connect(ctx.destination);
    } catch {
      this.musicNode = null;
      this.musicGain = null;
    }
  }

  isMusicPlaying() {
    return !!this.musicEl && !this.musicEl.paused && !this.musicEl.ended;
  }

  /**
   * Play the track from the start; if it is already playing it simply carries on.
   * Must be called from a tap so mobile browsers allow playback.
   */
  playMusic(url: string, volume = 0.85) {
    if (this.muted || this.disposed) return;
    this.preloadMusic(url);
    const el = this.musicEl;
    if (!el || this.isMusicPlaying()) return;
    clearTimeout(this.musicFadeTimer);
    this.routeMusic();
    try {
      if (this.musicGain && this.ctx) {
        const t = this.ctx.currentTime;
        this.musicGain.gain.cancelScheduledValues(t);
        this.musicGain.gain.setValueAtTime(volume, t);
      } else {
        el.volume = volume;
      }
      el.currentTime = 0;
      const p = el.play();
      if (p && typeof p.catch === 'function') p.catch(() => undefined);
    } catch {
      /* playback unavailable */
    }
  }

  /** Fade the music out over `seconds`, then pause it. */
  fadeOutMusic(seconds = 0.8) {
    const el = this.musicEl;
    if (!el || el.paused) return;
    clearTimeout(this.musicFadeTimer);
    try {
      if (this.musicGain && this.ctx) {
        const g = this.musicGain.gain;
        const t = this.ctx.currentTime;
        g.cancelScheduledValues(t);
        g.setValueAtTime(g.value, t);
        g.linearRampToValueAtTime(0, t + seconds);
      }
    } catch {
      /* ignore */
    }
    this.musicFadeTimer = setTimeout(() => el.pause(), seconds * 1000 + 50);
  }

  stopMusic() {
    clearTimeout(this.musicFadeTimer);
    try {
      this.musicEl?.pause();
    } catch {
      /* ignore */
    }
  }

  /** Stop every scheduled sound, including music. */
  stopAll() {
    this.stopMusic();
    if (this.ctx && this.master) {
      try {
        const old = this.master;
        old.gain.cancelScheduledValues(this.ctx.currentTime);
        old.gain.setValueAtTime(0, this.ctx.currentTime);
        setTimeout(() => old.disconnect(), 50);
      } catch {
        /* ignore */
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.8;
      this.master.connect(this.ctx.destination);
    }
  }

  dispose() {
    this.disposed = true;
    this.stopAll();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibility);
    }
    if (this.musicEl) {
      this.musicEl.removeAttribute('src');
      this.musicEl = null;
    }
    this.ctx?.close().catch(() => undefined);
    this.ctx = null;
    this.master = null;
    this.listeners.clear();
  }

  // --- internals --------------------------------------------------------

  private onVisibility = () => {
    if (document.visibilityState === 'hidden') {
      this.stopAll();
      this.ctx?.suspend().catch(() => undefined);
    }
  };

  private getCtx(): Ctx | null {
    if (this.disposed) return null;
    if (this.ctx) return this.ctx;
    try {
      const AC: typeof AudioContext | undefined =
        typeof window !== 'undefined'
          ? window.AudioContext ??
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
          : undefined;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.8;
      this.master.connect(this.ctx.destination);
      return this.ctx;
    } catch {
      return null;
    }
  }

  noiseBuffer(ctx: Ctx): AudioBuffer {
    if (!this.noise) {
      const len = Math.floor(ctx.sampleRate * 2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
    }
    return this.noise;
  }

  applauseBuffer(ctx: Ctx): AudioBuffer {
    if (!this.applauseBuf) {
      const dur = 3.2;
      const sr = ctx.sampleRate;
      const len = Math.floor(sr * dur);
      const buf = ctx.createBuffer(2, len, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        const claps = 520;
        for (let c = 0; c < claps; c++) {
          // Denser in the middle, tapering at the end.
          const pos = Math.pow(Math.random(), 0.9) * (dur - 0.1);
          const start = Math.floor(pos * sr);
          const clapLen = Math.floor(sr * (0.006 + Math.random() * 0.012));
          const amp = 0.25 + Math.random() * 0.35;
          const swell = Math.min(1, pos / 0.35) * Math.min(1, (dur - pos) / 1.2);
          for (let i = 0; i < clapLen && start + i < len; i++) {
            const env = Math.exp(-i / (clapLen * 0.3));
            d[start + i] += (Math.random() * 2 - 1) * amp * env * swell;
          }
        }
      }
      this.applauseBuf = buf;
    }
    return this.applauseBuf;
  }
}

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

// --- synthesis helpers ---------------------------------------------------

interface ToneOpts {
  type?: OscillatorType;
  gain?: number;
  attack?: number;
  release?: number;
  detune?: number;
  vibrato?: number;
  lowpass?: number;
  glideTo?: number;
}

function tone(ctx: Ctx, dest: AudioNode, freq: number, start: number, dur: number, o: ToneOpts = {}) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(freq, start);
  if (o.glideTo) osc.frequency.exponentialRampToValueAtTime(o.glideTo, start + dur);
  if (o.detune) osc.detune.value = o.detune;
  const peak = o.gain ?? 0.2;
  const attack = o.attack ?? 0.01;
  const release = o.release ?? Math.min(0.3, dur * 0.5);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + attack);
  g.gain.setValueAtTime(peak, Math.max(start + attack, start + dur - release));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  let node: AudioNode = osc;
  if (o.vibrato) {
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 5.5;
    lg.gain.value = o.vibrato;
    lfo.connect(lg).connect(osc.frequency);
    lfo.start(start);
    lfo.stop(start + dur + 0.05);
  }
  if (o.lowpass) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.lowpass;
    node.connect(f);
    node = f;
  }
  node.connect(g).connect(dest);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

function noiseBurst(
  eng: SoundEngine, ctx: Ctx, dest: AudioNode, start: number, dur: number,
  o: { gain?: number; type?: BiquadFilterType; freq?: number; q?: number; sweepTo?: number } = {},
) {
  const src = ctx.createBufferSource();
  src.buffer = eng.noiseBuffer(ctx);
  const f = ctx.createBiquadFilter();
  f.type = o.type ?? 'bandpass';
  f.frequency.setValueAtTime(o.freq ?? 1500, start);
  if (o.sweepTo) f.frequency.exponentialRampToValueAtTime(o.sweepTo, start + dur);
  f.Q.value = o.q ?? 1;
  const g = ctx.createGain();
  const peak = o.gain ?? 0.3;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + Math.min(0.01, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(f).connect(g).connect(dest);
  src.start(start, Math.random() * 1.5);
  src.stop(start + dur + 0.02);
}

function brassChord(ctx: Ctx, dest: AudioNode, freqs: number[], start: number, dur: number, gain = 0.07) {
  for (const f of freqs) {
    tone(ctx, dest, f, start, dur, { type: 'sawtooth', gain, attack: 0.03, lowpass: 2200, vibrato: dur > 0.4 ? 3 : 0 });
    tone(ctx, dest, f, start, dur, { type: 'sawtooth', gain: gain * 0.6, attack: 0.03, detune: 9, lowpass: 1800 });
  }
}

function drumroll(eng: SoundEngine, ctx: Ctx, dest: AudioNode, t: number, dur: number) {
  const hits = Math.floor(dur / 0.04);
  for (let i = 0; i < hits; i++) {
    const p = i / hits;
    noiseBurst(eng, ctx, dest, t + i * 0.04, 0.05, { gain: 0.08 + p * 0.22, freq: 1900, q: 0.8 });
  }
  // Closing accent with a soft cymbal.
  noiseBurst(eng, ctx, dest, t + dur, 0.12, { gain: 0.4, freq: 1700, q: 0.7 });
  noiseBurst(eng, ctx, dest, t + dur, 0.9, { gain: 0.12, type: 'highpass', freq: 6000 });
}

type Synth = (eng: SoundEngine, ctx: Ctx, dest: AudioNode, t: number) => void;

const SOUNDS: Record<SoundName, Synth> = {
  drumroll: (e, ctx, d, t) => drumroll(e, ctx, d, t, 1.0),
  // Fallback for the recorded word-intro drum roll: a roll ending on a hit at ~2.1s.
  revealDrumroll: (e, ctx, d, t) => drumroll(e, ctx, d, t, 2.1),
  swish: (e, ctx, d, t) => {
    noiseBurst(e, ctx, d, t, 0.9, { gain: 0.25, freq: 350, sweepTo: 2600, q: 0.6 });
  },
  correct: (_e, ctx, d, t) => {
    tone(ctx, d, C6, t, 0.35, { gain: 0.16, type: 'triangle' });
    tone(ctx, d, G6, t + 0.12, 0.6, { gain: 0.16, type: 'triangle', release: 0.45 });
  },
  buzzer: (_e, ctx, d, t) => {
    tone(ctx, d, 92, t, 0.7, { type: 'square', gain: 0.12, lowpass: 900, release: 0.08 });
    tone(ctx, d, 98, t, 0.7, { type: 'sawtooth', gain: 0.1, lowpass: 900, release: 0.08 });
  },
  click: (e, ctx, d, t) => {
    noiseBurst(e, ctx, d, t, 0.025, { gain: 0.35, type: 'highpass', freq: 2500 });
    tone(ctx, d, 1700, t, 0.02, { type: 'square', gain: 0.04, attack: 0.001, release: 0.015 });
  },
  press: (e, ctx, d, t) => {
    noiseBurst(e, ctx, d, t, 0.03, { gain: 0.18, freq: 900, q: 1.5 });
  },
  applause: (e, ctx, d, t) => {
    const src = ctx.createBufferSource();
    src.buffer = e.applauseBuffer(ctx);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 2200;
    f.Q.value = 0.5;
    const g = ctx.createGain();
    g.gain.value = 0.55;
    src.connect(f).connect(g).connect(d);
    src.start(t);
  },
  // Fallback for the recorded applause + cheering clip.
  applauseCheer: (e, ctx, d, t) => SOUNDS.applause(e, ctx, d, t),
  jingle: (_e, ctx, d, t) => {
    const mel = [C5, E5, G5, C6, G5, C6];
    mel.forEach((f, i) => tone(ctx, d, f, t + i * 0.13, i === mel.length - 1 ? 0.5 : 0.14, { type: 'square', gain: 0.05, lowpass: 3000 }));
    [C4, G4].forEach((f, i) => tone(ctx, d, f, t + i * 0.39, 0.3, { type: 'triangle', gain: 0.12 }));
    tone(ctx, d, C4, t + 0.78, 0.5, { type: 'triangle', gain: 0.12 });
  },
  fanfare: (_e, ctx, d, t) => {
    const seq: [number, number, number][] = [
      [G4, 0, 0.12], [G4, 0.14, 0.12], [G4, 0.28, 0.12], [C5, 0.42, 0.45],
      [B4, 0.9, 0.14], [C5, 1.06, 0.14], [D5, 1.22, 0.14], [E5, 1.38, 0.9],
    ];
    seq.forEach(([f, o, dur]) => brassChord(ctx, d, [f, f / 2], t + o, dur, 0.06));
    brassChord(ctx, d, [C4, E4, G4, C5], t + 1.38, 1.2, 0.05);
  },
  lose: (_e, ctx, d, t) => {
    // "Wah wah wah wahhh" trombone.
    const notes = [G4, NOTE(-3), F4, E4];
    notes.forEach((f, i) => {
      const long = i === notes.length - 1;
      tone(ctx, d, f / 2, t + i * 0.42, long ? 1.1 : 0.38, {
        type: 'sawtooth', gain: 0.12, lowpass: 900, attack: 0.05, vibrato: long ? 6 : 0,
        glideTo: long ? (f / 2) * 0.94 : undefined,
      });
    });
  },
};
