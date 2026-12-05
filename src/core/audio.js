// All sound is synthesized with the Web Audio API — no audio files.
import { clamp } from './util.js';

const SCALES = {
  // gentle, warm modes (MIDI note numbers)
  calm: [50, 52, 54, 57, 59, 62, 64, 66, 69, 71, 74],
};
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class Audio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.mode = 'music'; // 'music' | 'nature'
    this.volume = 0.8;
    this.amb = {};
    this.duckAmt = 1;
    this.padT = 0;
    this.chordIdx = 0;
    this.cfg = {};
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch (e) {
      this.ctx = null;
      return;
    }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = this.enabled ? this.volume : 0;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    this.master.connect(comp).connect(c.destination);
    // soft "room" reverb made from decaying noise
    this.reverb = c.createConvolver();
    this.reverb.buffer = this.makeImpulse(3.2, 2.6);
    const rvGain = c.createGain();
    rvGain.gain.value = 0.35;
    this.reverb.connect(rvGain).connect(this.master);
    this.ambBus = c.createGain();
    this.musicBus = c.createGain();
    this.sfxBus = c.createGain();
    this.ambBus.gain.value = 0.9;
    this.musicBus.gain.value = this.mode === 'music' ? 0.5 : 0;
    this.sfxBus.gain.value = 0.8;
    this.ambBus.connect(this.master);
    this.musicBus.connect(this.master);
    this.musicBus.connect(this.reverb);
    this.sfxBus.connect(this.master);
    this.sfxBus.connect(this.reverb);
    this.noise = this.makeNoise(3);
    this.buildAmbience();
  }

  makeNoise(sec) {
    const c = this.ctx;
    const b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      last = last * 0.6 + w * 0.4; // slightly pink
      d[i] = last;
    }
    return b;
  }

  makeImpulse(sec, decay) {
    const c = this.ctx;
    const len = c.sampleRate * sec;
    const b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }

  noiseSrc() {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    s.loopStart = Math.random();
    return s;
  }

  buildAmbience() {
    const c = this.ctx;
    const mk = (filterType, freq, q, gain = 0) => {
      const src = this.noiseSrc();
      const f = c.createBiquadFilter();
      f.type = filterType;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = c.createGain();
      g.gain.value = gain;
      src.connect(f).connect(g).connect(this.ambBus);
      src.start();
      return { src, f, g };
    };
    this.amb.wind = mk('lowpass', 380, 0.7);
    this.amb.wind2 = mk('bandpass', 900, 3);
    this.amb.crowd = mk('bandpass', 520, 0.9);
    this.amb.rain = mk('highpass', 1400, 0.4);
    this.amb.sizzle = mk('highpass', 4200, 0.6);
    this.amb.water = mk('bandpass', 1800, 1.2);
    this.lfoT = 0;
  }

  setCity(cfg) {
    this.cfg = cfg || {};
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.master) this.master.gain.setTargetAtTime(on ? this.volume : 0, this.ctx.currentTime, 0.2);
  }
  setVolume(v) {
    this.volume = v;
    if (this.master && this.enabled) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
  }
  setMode(m) {
    this.mode = m;
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(m === 'music' ? 0.5 * this.duckAmt : 0, this.ctx.currentTime, 0.6);
  }
  duck(amount) {
    // amount 1 = normal, lower = quieter world (prayer)
    this.duckAmt = amount;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.ambBus.gain.setTargetAtTime(0.9 * amount, t, 0.8);
    this.musicBus.gain.setTargetAtTime(this.mode === 'music' ? 0.5 * Math.max(0.25, amount) : 0, t, 0.8);
  }

  // called every frame with the sky state so ambience follows the day
  update(dt, S, extra = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx;
    const t = c.currentTime;
    const cfg = this.cfg;
    this.lfoT += dt;
    const lfo = 0.5 + 0.5 * Math.sin(this.lfoT * 0.23) * Math.sin(this.lfoT * 0.071 + 1);
    const inside = extra.inside ? 0.35 : 1;
    const day = S.day;
    const set = (node, v, tc = 0.5) => node && node.g.gain.setTargetAtTime(Math.max(0, v), t, tc);
    set(this.amb.wind, (cfg.wind ?? 0.1) * (0.5 + lfo * 0.8) * inside);
    if (this.amb.wind) this.amb.wind.f.frequency.setTargetAtTime(250 + lfo * 380, t, 0.5);
    set(this.amb.wind2, (cfg.wind ?? 0.1) * 0.05 * lfo * inside);
    set(this.amb.crowd, (cfg.crowd ?? 0.05) * (0.3 + day * 0.7) * (0.7 + lfo * 0.3) * (extra.crowdBoost || 1));
    set(this.amb.rain, (cfg.rain ?? 0) * (extra.rain ?? 1) * inside);
    set(this.amb.sizzle, (cfg.sizzle ?? 0) * (extra.near?.sizzle || 0));
    set(this.amb.water, (cfg.water ?? 0) * 0.15 + (extra.near?.water || 0) * 0.05);

    // birds in the morning/daytime, crickets at night
    this.birdT = (this.birdT ?? 2) - dt;
    if (this.birdT < 0) {
      const morning = clamp(1 - Math.abs(S.hour - 8) / 4) * 0.8 + day * 0.2;
      if (Math.random() < (cfg.birds ?? 0.5) * morning * inside) this.bird();
      this.birdT = 1.5 + Math.random() * 4;
    }
    this.cricketT = (this.cricketT ?? 1) - dt;
    if (this.cricketT < 0) {
      if (Math.random() < (cfg.crickets ?? 0.5) * S.night * inside) this.cricket();
      this.cricketT = 0.6 + Math.random() * 1.8;
    }
    if (cfg.gulls) {
      this.gullT = (this.gullT ?? 4) - dt;
      if (this.gullT < 0) {
        if (day > 0.5 && Math.random() < cfg.gulls) this.gull();
        this.gullT = 4 + Math.random() * 7;
      }
    }

    // soft pad music
    if (this.mode === 'music') {
      this.padT -= dt;
      if (this.padT <= 0) {
        this.padChord(S);
        this.padT = 7.5;
      }
      this.noteT = (this.noteT ?? 3) - dt;
      if (this.noteT < 0) {
        this.bell(mtof(SCALES.calm[5 + Math.floor(Math.random() * 6)] + 12), 0.05, 2.5);
        this.noteT = 2.5 + Math.random() * 5;
      }
    }
  }

  padChord(S) {
    const prog = [
      [50, 57, 62, 66],
      [47, 54, 59, 62],
      [43, 50, 55, 59],
      [45, 52, 57, 61],
    ];
    const ch = prog[this.chordIdx++ % prog.length];
    const c = this.ctx;
    const t = c.currentTime;
    const dur = 9.5;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900 + S.day * 500;
    lp.connect(this.musicBus);
    for (const m of ch) {
      for (const det of [-5, 5]) {
        const o = c.createOscillator();
        o.type = 'triangle';
        o.frequency.value = mtof(m);
        o.detune.value = det;
        const g = c.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.03, t + 3);
        g.gain.setValueAtTime(0.03, t + dur - 3.5);
        g.gain.linearRampToValueAtTime(0, t + dur);
        o.connect(g).connect(lp);
        o.start(t);
        o.stop(t + dur + 0.1);
      }
    }
  }

  // ------------------------------------------------------------------ sfx
  tone(freq, { type = 'sine', gain = 0.1, attack = 0.005, decay = 0.6, when = 0, bus = this.sfxBus, detune = 0, glide = null } = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime + when;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + decay);
    o.detune.value = detune;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + attack + decay + 0.05);
  }

  bell(freq, gain = 0.08, decay = 1.6, when = 0) {
    this.tone(freq, { gain, decay, when });
    this.tone(freq * 2.01, { gain: gain * 0.35, decay: decay * 0.6, when });
    this.tone(freq * 3.02, { gain: gain * 0.12, decay: decay * 0.3, when });
  }

  noiseBurst({ gain = 0.1, freq = 1000, q = 1, type = 'bandpass', attack = 0.005, decay = 0.15, when = 0, sweep = null } = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime + when;
    const s = this.noiseSrc();
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + attack + decay);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    s.connect(f).connect(g).connect(this.sfxBus);
    s.start(t);
    s.stop(t + attack + decay + 0.1);
  }

  step(surface = 'stone') {
    if (!this.ctx) return;
    if (surface === 'snow') this.noiseBurst({ gain: 0.06, freq: 1400, q: 0.7, decay: 0.12, attack: 0.02 });
    else if (surface === 'wood') this.noiseBurst({ gain: 0.04, freq: 500, q: 2, decay: 0.08 });
    else if (surface === 'carpet') this.noiseBurst({ gain: 0.015, freq: 700, q: 1, decay: 0.08 });
    else this.noiseBurst({ gain: 0.035, freq: 1800, q: 1.5, decay: 0.06 });
  }

  collect() {
    this.bell(1318.5, 0.06, 0.8);
    this.bell(1975.5, 0.04, 1.2, 0.08);
  }
  golden() {
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => this.bell(f, 0.06, 1.8, i * 0.09));
  }
  deed() {
    // warm major chord + shimmer
    [523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, { type: 'triangle', gain: 0.07, attack: 0.08, decay: 1.8, when: i * 0.05 }));
    [1567.98, 2093].forEach((f, i) => this.bell(f, 0.03, 1.5, 0.25 + i * 0.12));
  }
  nightLight() {
    [659.25, 880, 1108.7, 1318.5, 1760].forEach((f, i) => this.bell(f, 0.05, 2.4, i * 0.14));
  }
  chime() {
    // soft alarm chime for the Tahajjud wake-up
    [783.99, 987.77, 1174.66].forEach((f, i) => this.bell(f, 0.06, 2, i * 0.35));
  }
  click() {
    this.tone(880, { gain: 0.03, decay: 0.08 });
  }
  page() {
    this.noiseBurst({ gain: 0.05, freq: 2500, q: 0.5, decay: 0.35, attack: 0.05, sweep: 900 });
  }
  door() {
    this.noiseBurst({ gain: 0.05, freq: 300, q: 1, decay: 0.25 });
    this.tone(180, { gain: 0.03, decay: 0.2, type: 'triangle' });
  }
  matUnroll() {
    this.noiseBurst({ gain: 0.05, freq: 800, q: 0.6, decay: 0.6, attack: 0.1, sweep: 300 });
  }
  water(dur = 2.5) {
    if (!this.ctx) return;
    this.noiseBurst({ gain: 0.06, freq: 2600, q: 0.8, decay: dur, attack: 0.2 });
    for (let i = 0; i < 10; i++) this.tone(600 + Math.random() * 900, { gain: 0.012, decay: 0.08, when: Math.random() * dur, glide: 1400 + Math.random() * 500 });
  }
  meow() {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(520, t);
    o.frequency.linearRampToValueAtTime(760, t + 0.15);
    o.frequency.linearRampToValueAtTime(480, t + 0.45);
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(900, t);
    f.frequency.linearRampToValueAtTime(1600, t + 0.2);
    f.frequency.linearRampToValueAtTime(800, t + 0.45);
    f.Q.value = 4;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.06, t + 0.06);
    g.gain.linearRampToValueAtTime(0, t + 0.5);
    o.connect(f).connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + 0.55);
  }
  purr(dur = 2) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime;
    const s = this.noiseSrc();
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 180;
    const am = c.createGain();
    am.gain.value = 0;
    const lfo = c.createOscillator();
    lfo.frequency.value = 24;
    const lg = c.createGain();
    lg.gain.value = 0.08;
    lfo.connect(lg).connect(am.gain);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + 0.3);
    g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(f).connect(am).connect(g).connect(this.sfxBus);
    s.start(t);
    lfo.start(t);
    s.stop(t + dur + 0.1);
    lfo.stop(t + dur + 0.1);
  }
  bird() {
    const base = 2200 + Math.random() * 1600;
    const n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) this.tone(base * (0.9 + Math.random() * 0.3), { gain: 0.012, attack: 0.01, decay: 0.09, when: i * 0.11, glide: base * (1.2 + Math.random() * 0.3), bus: this.ambBus });
  }
  cricket() {
    const f = 4300 + Math.random() * 400;
    for (let i = 0; i < 3; i++) this.tone(f, { gain: 0.006, attack: 0.004, decay: 0.03, when: i * 0.06, bus: this.ambBus });
  }
  gull() {
    for (let i = 0; i < 3; i++) this.tone(1300, { type: 'sawtooth', gain: 0.006, attack: 0.03, decay: 0.25, when: i * 0.3, glide: 900, bus: this.ambBus });
  }

  // a soft synthesized humming swell for prayer time (not an imitation of the adhan)
  prayerCall() {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime;
    const dur = 6.5;
    const voices = [146.83, 220, 293.66];
    for (const [i, f0] of voices.entries()) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f0;
      const vib = c.createOscillator();
      vib.frequency.value = 4.6 + i * 0.3;
      const vg = c.createGain();
      vg.gain.value = f0 * 0.006;
      vib.connect(vg).connect(o.frequency);
      // "mm / oo" formants
      const f1 = c.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.value = 320;
      f1.Q.value = 5;
      const f2 = c.createBiquadFilter();
      f2.type = 'lowpass';
      f2.frequency.value = 900;
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.09 / (i + 1), t + 2.4 + i * 0.4);
      g.gain.setValueAtTime(0.09 / (i + 1), t + dur - 2.5);
      g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(f1).connect(f2).connect(g);
      g.connect(this.sfxBus);
      o.start(t + i * 0.4);
      vib.start(t);
      o.stop(t + dur + 0.1);
      vib.stop(t + dur + 0.1);
    }
    this.bell(587.33, 0.04, 3, 0.2);
  }
}

export const audio = new Audio();
