// Tiny synthesized SFX (no audio files to download).
let ctx = null, master = null, noiseBuf = null;
let muted = localStorage.getItem('sak_ses') === 'kapali';

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.85;
  master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
if (typeof window !== 'undefined') {
  const _autoUnlock = () => { unlockAudio(); };
  window.addEventListener('pointerdown', _autoUnlock, { passive: true });
  window.addEventListener('keydown', _autoUnlock, { passive: true });
}

export function setMuted(m) {
  muted = m;
  localStorage.setItem('sak_ses', m ? 'kapali' : 'acik');
  if (master) master.gain.value = m ? 0 : 0.85;
}
export function isMuted() { return muted; }

function noise(dur, { freq = 1000, q = 1, type = 'bandpass', gain = 0.5, attack = 0.005, decay, delay = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource(); src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + (decay ?? dur));
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t); src.stop(t + dur + 0.05);
}

function tone(freq, dur, { type = 'sine', gain = 0.3, slide = 0, delay = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

export const sfx = {
  click() { tone(660, 0.06, { type: 'square', gain: 0.08 }); },
  dogru() { tone(660, 0.12, { type: 'triangle', gain: 0.25 }); tone(990, 0.18, { type: 'triangle', gain: 0.25, delay: 0.09 }); },
  yanlis() { tone(220, 0.25, { type: 'sawtooth', gain: 0.15, slide: -80 }); },
  tik() { tone(1200, 0.04, { type: 'square', gain: 0.06 }); },
  vurus() { tone(90, 0.3, { type: 'sine', gain: 0.6, slide: -50 }); noise(0.15, { freq: 400, q: 0.8, gain: 0.4 }); },
  kirilma() { noise(0.5, { freq: 2500, q: 0.6, gain: 0.7, decay: 0.45 }); tone(70, 0.5, { type: 'sine', gain: 0.6, slide: -30 }); },
  saglam() { tone(523, 0.12, { type: 'triangle', gain: 0.3 }); tone(659, 0.12, { type: 'triangle', gain: 0.3, delay: 0.1 }); tone(784, 0.25, { type: 'triangle', gain: 0.3, delay: 0.2 }); },
  yapisma() { tone(140, 0.2, { type: 'square', gain: 0.25, slide: -60 }); noise(0.1, { freq: 300, gain: 0.3 }); },
  bulent() { tone(300, 0.15, { type: 'sawtooth', gain: 0.15, slide: 200 }); tone(500, 0.25, { type: 'sawtooth', gain: 0.15, slide: -250, delay: 0.15 }); },
  fis() { noise(0.35, { freq: 5000, q: 0.5, type: 'highpass', gain: 0.25, decay: 0.3 }); },
  cip() { noise(0.08, { freq: 3800, q: 2, gain: 0.5, decay: 0.07 }); tone(1800, 0.05, { type: 'square', gain: 0.08 }); },
  maske() { tone(120, 0.12, { type: 'triangle', gain: 0.35, slide: -40 }); noise(0.06, { freq: 900, gain: 0.2 }); },
  bitis() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, { type: 'triangle', gain: 0.25, delay: i * 0.12 })); },
};

// Continuous welding arc: crackling filtered noise.
export class ArcSound {
  constructor() { this.on = false; }
  start() {
    if (!ctx || this.on) return;
    this.on = true;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
    const bp = ctx.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 4200; bp.gain.value = 8;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(master);
    src.start();
    Object.assign(this, { src, g, hp });
  }
  // level 0..1: crackle intensity; harsh: long arc = louder hiss
  update(level, harsh = 0) {
    if (!this.on) return;
    const t = ctx.currentTime;
    const crackle = 0.12 + Math.random() * 0.22 * (1 + harsh * 2);
    this.g.gain.setTargetAtTime(level * crackle, t, 0.01);
    this.hp.frequency.setTargetAtTime(1800 + harsh * 1800, t, 0.05);
  }
  stop() {
    if (!this.on) return;
    this.on = false;
    const t = ctx.currentTime;
    this.g.gain.setTargetAtTime(0, t, 0.02);
    this.src.stop(t + 0.15);
  }
}

// Continuous filtered noise (water, air hiss, vacuum pump…). set(level 0..1) fades it.
export class LoopNoise {
  constructor({ freq = 1200, type = 'bandpass', q = 0.8, gain = 0.25 } = {}) { Object.assign(this, { freq, type, q, gainMax: gain, on: false }); }
  start() {
    if (!ctx || this.on) return;
    this.on = true;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = this.type; f.frequency.value = this.freq; f.Q.value = this.q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(master); src.start();
    Object.assign(this, { src, f, g });
  }
  set(level, freq) {
    if (!this.on) this.start();
    if (!this.g) return;
    this.g.gain.setTargetAtTime(this.gainMax * level, ctx.currentTime, 0.05);
    if (freq) this.f.frequency.setTargetAtTime(freq, ctx.currentTime, 0.05);
  }
  stop() { if (!this.on) return; this.on = false; try { this.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); this.src.stop(ctx.currentTime + 0.3); } catch {} }
}
export const sfx2 = {
  vana() { tone(180, 0.1, { type: 'square', gain: 0.12, slide: -60 }); noise(0.08, { freq: 1500, gain: 0.15 }); },
  fisCek() { tone(240, 0.06, { type: 'square', gain: 0.18 }); noise(0.05, { freq: 3000, gain: 0.2 }); },
  sprey() { noise(0.4, { freq: 6000, q: 0.4, type: 'highpass', gain: 0.25, decay: 0.38 }); },
  fiskirma() { noise(0.9, { freq: 900, q: 0.4, gain: 0.6, decay: 0.85 }); },
  telefon() { [0, 0.18].forEach(d => { tone(880, 0.12, { type: 'square', gain: 0.08, delay: d }); tone(1100, 0.12, { type: 'square', gain: 0.06, delay: d + 0.06 }); }); },
  kombi() { tone(392, 0.15, { type: 'triangle', gain: 0.2 }); tone(523, 0.25, { type: 'triangle', gain: 0.2, delay: 0.14 }); noise(0.6, { freq: 300, q: 0.5, gain: 0.25, attack: 0.2, decay: 0.55 }); },
  // Realistic automotive SFX (louder, fuller mechanical texture)
  circir() { tone(2400, 0.025, { type: 'square', gain: 0.18, slide: -900 }); noise(0.032, { freq: 3600, q: 2.2, gain: 0.42, decay: 0.03 }); },
  mars() {
    // Realistic starter motor cranking (3 compression strokes) + engine catch roar!
    [0, 0.17, 0.34].forEach(d => {
      tone(98, 0.14, { type: 'sawtooth', gain: 0.32, slide: 42, delay: d });
      tone(196, 0.13, { type: 'triangle', gain: 0.22, slide: 60, delay: d });
      noise(0.12, { freq: 480, q: 1.4, gain: 0.28, delay: d });
    });
    tone(72, 0.65, { type: 'sawtooth', gain: 0.38, slide: 95, delay: 0.50 });
    tone(144, 0.60, { type: 'triangle', gain: 0.26, slide: 110, delay: 0.50 });
    noise(0.55, { freq: 320, q: 0.8, gain: 0.34, delay: 0.50 });
  },
  marsBos() {
    // Dead battery solenoid rapid click-click-click
    [0, 0.13, 0.26, 0.39].forEach(d => {
      tone(950, 0.035, { type: 'square', gain: 0.24, slide: -300, delay: d });
      noise(0.035, { freq: 2800, q: 1.5, gain: 0.28, delay: d });
    });
  },
  lift() {
    tone(95, 1.05, { type: 'sawtooth', gain: 0.24, slide: 22 });
    tone(190, 1.0, { type: 'triangle', gain: 0.15, slide: 35 });
    noise(1.05, { freq: 380, q: 0.8, gain: 0.32, decay: 1.0 });
  },
  kilit() {
    // Heavy steel safety lock CLANG
    tone(260, 0.14, { type: 'square', gain: 0.34, slide: -140 });
    tone(680, 0.12, { type: 'triangle', gain: 0.25, slide: -220 });
    noise(0.09, { freq: 2200, q: 1.8, gain: 0.42 });
  },
  obdBip() { tone(1650, 0.07, { type: 'sine', gain: 0.22 }); tone(2200, 0.11, { type: 'sine', gain: 0.22, delay: 0.08 }); },
  kivilcim() { noise(0.34, { freq: 4500, q: 0.4, type: 'highpass', gain: 0.72, decay: 0.32 }); tone(160, 0.22, { type: 'sawtooth', gain: 0.34, slide: -95 }); },
  kapiAc() { tone(140, 0.12, { type: 'triangle', gain: 0.28, slide: -55 }); noise(0.11, { freq: 900, q: 1.1, gain: 0.3 }); },
};

// Continuous realistic 4-cylinder engine idle / misfire + subtle workshop ambience loop!
export class EngineSound {
  constructor() { this.on = false; this.mode = 'off'; this.t = 0; }
  start() {
    if (!ctx || this.on) return;
    this.on = true;
    // Fundamental + 2nd harmonic combustion oscillators through warm exhaust lowpass
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 34;
    const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 68;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 185; lp.Q.value = 2.4;
    const g = ctx.createGain(); g.gain.value = 0;
    o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(master);
    o1.start(); o2.start();
    // Belt squeal oscillator (only audible when serpentine belt is loose)
    const sqO = ctx.createOscillator(); sqO.type = 'sine'; sqO.frequency.value = 2850;
    const sqG = ctx.createGain(); sqG.gain.value = 0;
    sqO.connect(sqG); sqG.connect(master);
    sqO.start();
    // Subtle industrial garage room tone / ventilation hum
    const ambSrc = ctx.createBufferSource(); ambSrc.buffer = noiseBuf; ambSrc.loop = true;
    const ambF = ctx.createBiquadFilter(); ambF.type = 'lowpass'; ambF.frequency.value = 240;
    const ambG = ctx.createGain(); ambG.gain.value = 0.055;
    ambSrc.connect(ambF); ambF.connect(ambG); ambG.connect(master);
    ambSrc.start();
    Object.assign(this, { o1, o2, lp, g, sqO, sqG, ambSrc, ambG });
  }
  update(dt, running, misfire = false, squeal = false) {
    if (!this.on) { if (ctx) this.start(); else return; }
    this.t += dt;
    const now = ctx.currentTime;
    if (!running) {
      this.g.gain.setTargetAtTime(0.0001, now, 0.08);
      this.sqG.gain.setTargetAtTime(0.0001, now, 0.05);
      return;
    }
    // Smooth 850 RPM idle vs rough misfiring cough
    const stutter = misfire ? (Math.sin(this.t * 17) > 0.4 ? 0.35 : 1.0) : 1.0;
    const baseHz = misfire ? 28 + Math.sin(this.t * 11) * 5.5 : 34 + Math.sin(this.t * 3.5) * 0.8;
    this.o1.frequency.setTargetAtTime(baseHz, now, 0.03);
    this.o2.frequency.setTargetAtTime(baseHz * 2, now, 0.03);
    this.lp.frequency.setTargetAtTime(squeal ? 420 : (misfire ? 240 : 175), now, 0.05);
    this.g.gain.setTargetAtTime(0.28 * stutter, now, 0.04);
    if (squeal) {
      const chirp = Math.max(0, Math.sin(this.t * 24)) * 0.055;
      this.sqO.frequency.setTargetAtTime(2750 + Math.sin(this.t * 15) * 260, now, 0.03);
      this.sqG.gain.setTargetAtTime(chirp, now, 0.03);
    } else {
      this.sqG.gain.setTargetAtTime(0.0001, now, 0.05);
    }
  }
  stop() {
    if (!this.on) return;
    this.on = false;
    const now = ctx.currentTime;
    try {
      this.g.gain.setTargetAtTime(0.0001, now, 0.04);
      this.sqG.gain.setTargetAtTime(0.0001, now, 0.04);
      this.ambG.gain.setTargetAtTime(0.0001, now, 0.04);
      this.o1.stop(now + 0.15); this.o2.stop(now + 0.15); this.sqO.stop(now + 0.15); this.ambSrc.stop(now + 0.15);
    } catch {}
  }
}
sfx2.adim = () => { noise(0.09, { freq: 260, q: 0.7, type: 'lowpass', gain: 0.22, decay: 0.08 }); };
