// WebAudio-synthesised sound: no audio files, everything is oscillators and filtered
// noise. The context starts on the first user gesture; M mutes. Shot mode never starts it.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambient = null;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);
    this.startAmbient();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.55;
  }

  // Gentle looping water: looped noise through a slow-breathing lowpass filter.
  startAmbient() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    const gain = ctx.createGain(); gain.gain.value = 0.16;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain); lfoGain.connect(gain.gain);
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start(); lfo.start();
    this.ambient = { src, gain };
  }

  tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  noise(dur, { freq = 900, gain = 0.2, q = 0.8, delay = 0, slideTo = null } = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t0);
    if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(g); g.connect(this.master);
    src.start(t0);
  }

  cast() { this.noise(0.45, { freq: 500, slideTo: 2400, gain: 0.14, q: 2.2 }); }
  plop() { this.tone(340, 0.16, { slideTo: 90, gain: 0.22 }); this.noise(0.12, { freq: 700, gain: 0.1 }); }
  nibble() { this.tone(880, 0.07, { type: 'triangle', gain: 0.08 }); }
  bite() { this.tone(1240, 0.12, { type: 'triangle', gain: 0.2 }); this.tone(1660, 0.16, { type: 'triangle', gain: 0.2, delay: 0.09 }); }
  hook() { this.noise(0.18, { freq: 1600, slideTo: 500, gain: 0.16, q: 1.4 }); this.tone(520, 0.14, { slideTo: 780, gain: 0.14 }); }
  splash(big = false) { this.noise(big ? 0.5 : 0.28, { freq: 1100, slideTo: 380, gain: big ? 0.3 : 0.16, q: 0.6 }); }
  reelTick() { this.tone(2100, 0.03, { type: 'square', gain: 0.03 }); }
  snap() { this.noise(0.08, { freq: 3200, gain: 0.3, q: 3 }); this.tone(190, 0.3, { slideTo: 60, gain: 0.16, delay: 0.03 }); }
  escape() { this.splash(true); this.tone(392, 0.35, { slideTo: 262, gain: 0.12, delay: 0.05 }); }
  catchJingle(rarity = 1) {
    const base = [523, 659, 784, 1046];
    base.forEach((f, i) => this.tone(f, 0.28, { type: 'triangle', gain: 0.16, delay: i * 0.09 }));
    if (rarity >= 4) [1318, 1568].forEach((f, i) => this.tone(f, 0.4, { type: 'triangle', gain: 0.15, delay: 0.38 + i * 0.11 }));
    this.splash(false);
  }
  coin() { this.tone(1568, 0.09, { type: 'square', gain: 0.07 }); this.tone(2093, 0.16, { type: 'square', gain: 0.07, delay: 0.07 }); }
  questDone() { [784, 988, 1175].forEach((f, i) => this.tone(f, 0.24, { type: 'triangle', gain: 0.14, delay: i * 0.08 })); }
  uiClick() { this.tone(740, 0.05, { type: 'triangle', gain: 0.08 }); }
  denied() { this.tone(220, 0.16, { type: 'square', gain: 0.06 }); }
  thunder() { this.noise(1.4, { freq: 140, slideTo: 60, gain: 0.22, q: 0.4 }); }
}
