// Synthesized sound effects and music (Web Audio API, no audio files).
// Music uses a pentatonic scale with woodblock (木魚) and gong (鑼) percussion
// to fit the temple-festival theme.

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

// D major pentatonic for the patrol theme, D minor-ish pentatonic for the boss
const TRACKS = {
  patrol: {
    bpm: 112,
    // 16 steps per bar, 4 bars. Numbers are MIDI notes, 0 = rest
    lead: [
      74, 0, 76, 0, 78, 0, 81, 0, 78, 0, 76, 0, 74, 0, 0, 0,
      71, 0, 74, 0, 76, 0, 74, 76, 78, 0, 0, 0, 76, 0, 0, 0,
      74, 0, 76, 0, 78, 0, 81, 0, 83, 0, 81, 0, 78, 0, 76, 0,
      78, 0, 76, 0, 74, 0, 71, 0, 74, 0, 0, 0, 0, 0, 0, 0,
    ],
    bass: [50, 50, 47, 45],
    wood: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    gongEvery: 4,
  },
  boss: {
    bpm: 148,
    lead: [
      74, 0, 77, 74, 79, 0, 77, 0, 81, 0, 79, 77, 74, 0, 72, 0,
      74, 0, 77, 74, 79, 0, 81, 0, 84, 0, 81, 0, 79, 0, 0, 0,
      86, 0, 84, 81, 84, 0, 81, 79, 81, 0, 79, 77, 79, 0, 77, 74,
      77, 0, 74, 72, 74, 0, 0, 74, 72, 0, 69, 0, 74, 0, 0, 0,
    ],
    bass: [50, 48, 46, 45],
    wood: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1],
    gongEvery: 2,
  },
};

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.sfxOn = true;
    this.musicOn = true;
    this.track = null;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 1;
      this.sfxBus.connect(this.master);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.musicOn ? 0.32 : 0;
      this.musicBus.connect(this.master);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setSfx(on) {
    this.sfxOn = on;
  }

  setMusic(on) {
    this.musicOn = on;
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(on ? 0.32 : 0, this.ctx.currentTime, 0.05);
  }

  // ---------- primitives ----------
  tone(bus, { type = 'square', f0 = 440, f1 = null, dur = 0.1, vol = 0.2, at = 0, attack = 0.005 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + at;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(bus, { dur = 0.1, vol = 0.2, freq = 1200, q = 1, type = 'bandpass', at = 0, f1 = null }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + at;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(bus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  // ---------- sound effects ----------
  play(name) {
    if (!this.ctx || !this.sfxOn) return;
    const B = this.sfxBus;
    switch (name) {
      case 'jump':
        this.tone(B, { type: 'square', f0: 330, f1: 660, dur: 0.12, vol: 0.12 });
        break;
      case 'djump':
        this.tone(B, { type: 'square', f0: 440, f1: 990, dur: 0.14, vol: 0.12 });
        this.noise(B, { dur: 0.12, vol: 0.08, freq: 3000, type: 'highpass' });
        break;
      case 'land':
        this.noise(B, { dur: 0.06, vol: 0.12, freq: 400, type: 'lowpass' });
        break;
      case 'swing':
        this.noise(B, { dur: 0.12, vol: 0.18, freq: 2400, f1: 600, q: 2 });
        break;
      case 'throw':
        this.tone(B, { type: 'triangle', f0: 900, f1: 1800, dur: 0.1, vol: 0.12 });
        this.noise(B, { dur: 0.1, vol: 0.06, freq: 5000, type: 'highpass' });
        break;
      case 'hit':
        this.tone(B, { type: 'square', f0: 220, f1: 80, dur: 0.09, vol: 0.18 });
        this.noise(B, { dur: 0.07, vol: 0.2, freq: 1500 });
        break;
      case 'kill':
        this.tone(B, { type: 'sawtooth', f0: 500, f1: 60, dur: 0.3, vol: 0.12 });
        this.noise(B, { dur: 0.25, vol: 0.16, freq: 900, f1: 200 });
        break;
      case 'hurt':
        this.tone(B, { type: 'square', f0: 300, f1: 90, dur: 0.25, vol: 0.2 });
        this.noise(B, { dur: 0.15, vol: 0.15, freq: 600, type: 'lowpass' });
        break;
      case 'coin':
        this.tone(B, { type: 'square', f0: 1318, dur: 0.06, vol: 0.08 });
        this.tone(B, { type: 'square', f0: 1760, dur: 0.12, vol: 0.08, at: 0.05 });
        break;
      case 'heal':
        [784, 988, 1175, 1568].forEach((f, i) => this.tone(B, { type: 'triangle', f0: f, dur: 0.15, vol: 0.12, at: i * 0.06 }));
        break;
      case 'checkpoint':
        this.gong(B, 0, 0.35);
        [587, 740, 880].forEach((f, i) => this.tone(B, { type: 'triangle', f0: f, dur: 0.3, vol: 0.1, at: 0.1 + i * 0.08 }));
        break;
      case 'shoot':
        this.tone(B, { type: 'triangle', f0: 600, f1: 300, dur: 0.12, vol: 0.08 });
        break;
      case 'fall':
        this.tone(B, { type: 'sine', f0: 600, f1: 80, dur: 0.5, vol: 0.18 });
        break;
      case 'roar':
        this.tone(B, { type: 'sawtooth', f0: 90, f1: 55, dur: 0.8, vol: 0.2, attack: 0.05 });
        this.noise(B, { dur: 0.7, vol: 0.18, freq: 500, f1: 150, q: 0.7 });
        break;
      case 'slam':
        this.tone(B, { type: 'sine', f0: 120, f1: 35, dur: 0.4, vol: 0.35 });
        this.noise(B, { dur: 0.3, vol: 0.25, freq: 300, type: 'lowpass' });
        break;
      case 'bossdie':
        for (let i = 0; i < 6; i++) this.noise(B, { dur: 0.35, vol: 0.2, freq: 800 - i * 100, at: i * 0.12 });
        this.gong(B, 0.6, 0.5);
        break;
      case 'win':
        [74, 78, 81, 86, 81, 86].forEach((n, i) => this.tone(B, { type: 'square', f0: midi(n), dur: 0.22, vol: 0.1, at: i * 0.14 }));
        this.gong(B, 0.9, 0.4);
        break;
      case 'lose':
        [69, 66, 62, 57].forEach((n, i) => this.tone(B, { type: 'triangle', f0: midi(n), dur: 0.35, vol: 0.14, at: i * 0.22 }));
        break;
      case 'select':
        this.tone(B, { type: 'square', f0: 880, dur: 0.06, vol: 0.08 });
        break;
      default:
        break;
    }
  }

  gong(bus, at = 0, vol = 0.3) {
    [110, 164.8, 221, 293].forEach((f, i) =>
      this.tone(bus, { type: 'sine', f0: f * 1.01, f1: f * 0.98, dur: 1.8 - i * 0.3, vol: vol / (i + 1), at, attack: 0.01 })
    );
    this.noise(bus, { dur: 0.5, vol: vol * 0.4, freq: 2500, q: 0.5, at });
  }

  woodblock(at, accent) {
    this.tone(this.musicBus, { type: 'sine', f0: accent ? 1250 : 980, f1: 700, dur: 0.06, vol: accent ? 0.35 : 0.22, at });
  }

  // ---------- music sequencer ----------
  playMusic(name) {
    if (!this.ctx) return;
    if (this.track === name) return;
    this.stopMusic();
    this.track = name;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 25);
  }

  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.track = null;
  }

  schedule() {
    const tr = TRACKS[this.track];
    if (!tr || !this.ctx) return;
    const stepDur = 60 / tr.bpm / 4;
    while (this.nextTime < this.ctx.currentTime + 0.15) {
      const at = this.nextTime - this.ctx.currentTime;
      const i = this.step % tr.lead.length;
      const bar = Math.floor(this.step / 16);
      const inBar = this.step % 16;
      const n = tr.lead[i];
      if (n) {
        this.tone(this.musicBus, { type: 'square', f0: midi(n), dur: stepDur * 1.8, vol: 0.07, at });
        this.tone(this.musicBus, { type: 'triangle', f0: midi(n + 12), dur: stepDur * 1.2, vol: 0.03, at });
      }
      if (inBar % 4 === 0) {
        const root = tr.bass[bar % tr.bass.length];
        this.tone(this.musicBus, { type: 'triangle', f0: midi(root - 12), dur: stepDur * 3.5, vol: 0.22, at });
        if (inBar === 8) this.tone(this.musicBus, { type: 'triangle', f0: midi(root - 5), dur: stepDur * 3, vol: 0.16, at });
      }
      if (tr.wood[inBar]) this.woodblock(at, inBar === 0);
      if (inBar === 0 && bar % tr.gongEvery === 0) this.gong(this.musicBus, at, 0.22);
      if (this.track === 'boss' && inBar % 2 === 1) this.noise(this.musicBus, { dur: 0.03, vol: 0.06, freq: 7000, type: 'highpass', at });
      this.nextTime += stepDur;
      this.step++;
    }
  }
}

export const audio = new AudioManager();
