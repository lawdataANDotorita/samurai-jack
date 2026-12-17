'use strict';
/* ============================================================
   THE WANDERING BLADE
   An original lone-samurai slash & rescue game.
   Canvas + Web Audio only — no external assets.
   ============================================================ */

// ============================================================
// 1. CONFIG
// ============================================================
const W = 1280, H = 720;
const BAR = 56;            // cinematic letterbox bar height
const GROUND = 598;        // world ground line
const FT = "'Shojumaru', Georgia, serif";
const FB = "'Oswald', 'Arial Narrow', sans-serif";

const CONFIG = {
  gravity: 2500,
  hero: { speed: 340, jump: 960, hp: 100, lives: 3 },
  focus: { max: 100, drain: 34, regen: 10, min: 15, slow: 0.25, iaiRange: 440, iaiDamage: 7 },
  attack: { dur: 0.26, active: [0.05, 0.17], reach: 120, comboWindow: 0.34 },
  parryWindow: 0.2,
  invuln: 0.9,
  comboWindow: 2.4,
};

const PAL = {
  hero: {
    gi: '#3a4aa8', giDark: '#28347e', hakama: '#232a5e', hakamaDark: '#191e46',
    sash: '#c8323c', under: '#ece4d2', skin: '#eec9a0', skinShadow: '#cf9f78',
    skinLight: '#fbe3c4', hair: '#18161f', band: '#c8323c', sandal: '#6b4a2e',
    blade: '#e2e9f1', bladeEdge: '#ffffff', handle: '#1e2246', tsuba: '#2b2420',
  },
  cream: '#f3e6c8', ink: '#0d0b10', red: '#c8323c',
};

const STAGES = [
  { name: 'The Bamboo Sea', sub: 'Chapter I', scenery: 'bamboo', ambient: 'leaves', boss: 0, len: 4400,
    sky: ['#f8e2a8', '#f2a868', '#d8644e'], sun: { x: 0.7, y: 0.34, r: 74, c: '#fff4d4' },
    far1: '#cf8a72', far2: '#a4606a', mid: '#6b8a52', mid2: '#56743f', near: '#2f4a30',
    ground: '#3a2c2a', groundTop: '#5e4636', stone: '#2c211f', fg: '#1a2a1d', minions: ['drone'], cages: 3 },
  { name: 'Canyon of Old Bones', sub: 'Chapter II', scenery: 'mesa', ambient: 'dust', boss: 1, len: 4800,
    sky: ['#fcedb4', '#f6b856', '#e07a3c'], sun: { x: 0.28, y: 0.3, r: 64, c: '#fff8de' },
    far1: '#eaa874', far2: '#cf814f', mid: '#b5562f', mid2: '#97452a', near: '#ead5aa', nearDark: '#6e2f1d',
    ground: '#6b3220', groundTop: '#8e4f2e', stone: '#4e2416', fg: '#341509', minions: ['drone', 'drone', 'gunner'], cages: 3 },
  { name: 'The Neon Hive', sub: 'Chapter III', scenery: 'city', ambient: 'rain', boss: 2, len: 5200,
    sky: ['#2a1a55', '#45277a', '#82357f'], sun: { x: 0.8, y: 0.26, r: 58, c: '#f4dcff' },
    far1: '#3f2d72', far2: '#2e215c', mid: '#22184a', mid2: '#1a123a', near: '#120c26',
    ground: '#160f28', groundTop: '#33275a', stone: '#0d0919', fg: '#08060f', minions: ['drone', 'gunner', 'heavy'], cages: 4,
    neon: ['#ff3e8a', '#35e0ff', '#ffd35a', '#9bff6a'] },
  { name: 'Marsh of Whispers', sub: 'Chapter IV', scenery: 'marsh', ambient: 'mist', boss: 3, len: 5400,
    sky: ['#dcebd2', '#a6cdb8', '#61998f'], sun: { x: 0.36, y: 0.32, r: 70, c: '#f6fbea' },
    far1: '#89b4a2', far2: '#668f82', mid: '#416b60', mid2: '#365a50', near: '#22413a',
    ground: '#2a3b33', groundTop: '#4f6d5c', stone: '#1c2a24', water: '#7aa99f', fg: '#13241f', minions: ['drone', 'gunner', 'heavy'], cages: 4 },
  { name: 'Temple of Falling Ash', sub: 'Chapter V', scenery: 'temple', ambient: 'snow', boss: 4, len: 5600,
    sky: ['#f1f3f7', '#c9d1e2', '#8b98ba'], sun: { x: 0.62, y: 0.3, r: 66, c: '#ffffff' },
    far1: '#a7b2ca', far2: '#7d88a8', mid: '#4f5672', mid2: '#3e4460', near: '#2a2e44', torii: '#7a2a2e',
    ground: '#e3e9f2', groundTop: '#ffffff', stone: '#c3cddd', fg: '#262a3e', minions: ['drone', 'gunner', 'heavy', 'heavy'], cages: 4 },
];

const MINIONS = {
  drone:  { hp: 3, speed: 150, w: 40, h: 104, range: 95, reach: 88, windup: 0.6, dmg: 10, recover: 0.65, score: 100, glint: [26, -70] },
  gunner: { hp: 2, speed: 120, w: 46, h: 56, hover: 84, keep: 360, windup: 0.8, dmg: 8, recover: 1.3, score: 150, glint: [24, -112] },
  heavy:  { hp: 8, speed: 85, w: 70, h: 134, range: 130, reach: 145, windup: 0.9, dmg: 18, recover: 0.95, score: 300, glint: [56, -126] },
};

// ============================================================
// 2. UTILITIES
// ============================================================
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const ease = {
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  inOut: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
};
const prog = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  const c = A.map((v, i) => Math.round(lerp(v, B[i], t)));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
function hexA(hex, a) { const [r, g, b] = hexRgb(hex); return `rgba(${r},${g},${b},${a})`; }
function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

// ============================================================
// 3. AUDIO  (Web Audio — original synthesized score & sfx)
// ============================================================
const Sound = (() => {
  let ac = null, master, musicBus, musicFilter, sfxBus, noiseBuf, windGain;
  let muted = false, mode = 'none', nextT = 0, step = 0, mel = 5;
  const SCALE = [0, 2, 3, 7, 8];       // hirajōshi-style pentatonic
  const ROOT = 146.83;                  // D3
  const note = (d, oct = 0) => {
    const n = SCALE.length, o = Math.floor(d / n), i = ((d % n) + n) % n;
    return ROOT * Math.pow(2, (SCALE[i] + 12 * (o + oct)) / 12);
  };

  function impulse(sec, decay) {
    const len = Math.floor(ac.sampleRate * sec), buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.85; master.connect(ac.destination);
    const rev = ac.createConvolver(); rev.buffer = impulse(2.8, 2.6);
    const revGain = ac.createGain(); revGain.gain.value = 0.32; rev.connect(revGain); revGain.connect(master);
    musicFilter = ac.createBiquadFilter(); musicFilter.type = 'lowpass'; musicFilter.frequency.value = 18000;
    musicBus = ac.createGain(); musicBus.gain.value = 0.5;
    musicBus.connect(musicFilter); musicFilter.connect(master); musicFilter.connect(rev);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.75; sfxBus.connect(master);
    const send = ac.createGain(); send.gain.value = 0.22; sfxBus.connect(send); send.connect(rev);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // wind bed
    const wn = ac.createBufferSource(); wn.buffer = noiseBuf; wn.loop = true;
    const wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 520; wf.Q.value = 0.9;
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.11;
    const lg = ac.createGain(); lg.gain.value = 320; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    windGain = ac.createGain(); windGain.gain.value = 0;
    wn.connect(wf); wf.connect(windGain); windGain.connect(master); wn.start();
    nextT = ac.currentTime + 0.1;
    setInterval(schedule, 40);
  }

  // ---------- building blocks ----------
  function noise(t, dur, o = {}) {
    if (!ac) return;
    const { type = 'bandpass', freq = 1000, f2 = null, q = 1, vol = 0.3, attack = 0.005, dest = sfxBus } = o;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  function tone(t, o = {}) {
    if (!ac) return;
    const { freq = 440, f2 = null, type = 'sine', dur = 0.2, vol = 0.2, attack = 0.005, dest = sfxBus } = o;
    const osc = ac.createOscillator(); osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (f2) osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(dest); osc.start(t); osc.stop(t + dur + 0.05);
  }
  // plucked koto / shamisen-like voice
  function koto(t, freq, dur = 1.2, vol = 0.2, dest = musicBus) {
    const o1 = ac.createOscillator(); o1.type = 'sawtooth';
    o1.frequency.setValueAtTime(freq * 1.012, t); o1.frequency.exponentialRampToValueAtTime(freq, t + 0.06);
    const o2 = ac.createOscillator(); o2.type = 'triangle'; o2.frequency.value = freq * 2.004;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 5;
    f.frequency.setValueAtTime(Math.min(16000, freq * 9), t);
    f.frequency.exponentialRampToValueAtTime(freq * 1.3, t + 0.4);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const g2 = ac.createGain(); g2.gain.value = 0.35;
    o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(dest);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  // breathy bamboo flute
  function flute(t, freq, dur, vol = 0.1) {
    const o = ac.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(freq * 0.94, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.28);
    const vib = ac.createOscillator(); vib.frequency.value = 5.2;
    const vg = ac.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(freq * 0.013, t + dur * 0.6);
    vib.connect(vg); vg.connect(o.frequency);
    const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    const nf = ac.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = freq * 2; nf.Q.value = 3;
    const ng = ac.createGain(); ng.gain.value = 0.55;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.2);
    g.gain.setValueAtTime(vol, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g); n.connect(nf); nf.connect(ng); ng.connect(g); g.connect(musicBus);
    o.start(t); vib.start(t); n.start(t, Math.random());
    o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05); n.stop(t + dur + 0.05);
  }
  // taiko drum
  function taiko(t, vol = 0.6, pitch = 1, dest = musicBus) {
    const o = ac.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(150 * pitch, t); o.frequency.exponentialRampToValueAtTime(46 * pitch, t + 0.28);
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.7);
    noise(t, 0.09, { type: 'lowpass', freq: 900, vol: vol * 0.45, dest });
  }
  const rim = (t, vol = 0.1) => noise(t, 0.04, { type: 'highpass', freq: 3000, vol, dest: musicBus });

  // ---------- generative score ----------
  function schedule() {
    if (!ac || mode === 'none') { if (ac) nextT = ac.currentTime + 0.05; return; }
    while (nextT < ac.currentTime + 0.15) {
      playStep(step, nextT);
      const bpm = mode === 'duel' ? 132 : mode === 'sad' ? 60 : 78;
      nextT += 60 / bpm / 2;
      step++;
    }
  }
  function playStep(s, t) {
    if (mode === 'calm') {
      const bar = Math.floor(s / 16) % 4;
      if (s % 16 === 0) { koto(t, note([0, -2, 0, 1][bar], -1), 3.2, 0.16); taiko(t, 0.22, 0.8); }
      if (s % 2 === 0 && Math.random() < 0.5) {
        mel = clamp(mel + pick([-2, -1, -1, 1, 1, 2]), 2, 11);
        koto(t, note(mel), 1.8, 0.13);
        if (Math.random() < 0.25) koto(t + 0.08, note(mel + 2), 1.4, 0.08);
      }
      if (s % 32 === 8) flute(t, note(pick([5, 6, 7, 8, 9])), 2.8, 0.09);
    } else if (mode === 'duel') {
      const p = s % 16;
      const pat = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0];
      if (pat[p]) taiko(t, p % 8 === 0 ? 0.75 : 0.45, p % 4 === 0 ? 1 : 1.3);
      if (p % 2 === 1) rim(t, 0.07);
      const ost = [0, 3, 2, 3, 0, 3, 4, 3];
      if (s % 2 === 0) koto(t, note(ost[(s / 2) % 8], -1), 0.45, 0.14);
      const m = s % 32;
      if (m === 0 || m === 12 || m === 20) koto(t, note(5 + Math.floor(Math.random() * 5)), 1.1, 0.16);
      if (s % 64 === 48) flute(t, note(8), 1.6, 0.09);
    } else if (mode === 'sad') {
      if (s % 8 === 0) koto(t, note([4, 3, 2, 0][Math.floor(s / 8) % 4], -1), 2.5, 0.13);
      if (s % 16 === 4) flute(t, note([7, 6, 5, 4][Math.floor(s / 16) % 4]), 3, 0.08);
    }
  }

  const now = () => ac ? ac.currentTime : 0;
  const S = {
    init,
    get ready() { return !!ac; },
    get muted() { return muted; },
    setMode(m) { if (m !== mode) { mode = m; step = 0; } },
    wind(level) { if (ac) windGain.gain.setTargetAtTime(level * 0.12, now(), 0.6); },
    toggleMute() { muted = !muted; if (ac) master.gain.setTargetAtTime(muted ? 0 : 0.85, now(), 0.05); },
    swish(p = 1) { if (ac) noise(now(), 0.17, { freq: 900 * p, f2: 4200 * p, q: 1.3, vol: 0.32 }); },
    hit(big) {
      if (!ac) return; const t = now();
      tone(t, { freq: big ? 170 : 240, f2: 60, type: 'square', dur: 0.12, vol: 0.14 });
      noise(t, 0.09, { type: 'highpass', freq: 2500, vol: 0.25 });
    },
    clang() {
      if (!ac) return; const t = now();
      [880, 1333, 2093, 2960].forEach((f, i) => tone(t, { freq: f, type: i % 2 ? 'square' : 'triangle', dur: 0.6 - i * 0.1, vol: 0.06 }));
      noise(t, 0.05, { type: 'highpass', freq: 4000, vol: 0.3 });
    },
    crash() {
      if (!ac) return; const t = now();
      noise(t, 0.5, { type: 'lowpass', freq: 3200, f2: 200, vol: 0.42 });
      tone(t, { freq: 110, f2: 40, type: 'square', dur: 0.3, vol: 0.12 });
      for (let i = 1; i < 4; i++) tone(t + i * 0.05, { freq: rand(1500, 3200), type: 'square', dur: 0.05, vol: 0.04 });
    },
    crack() {
      if (!ac) return; const t = now();
      for (let i = 0; i < 3; i++) noise(t + i * 0.035, 0.05, { type: 'highpass', freq: 1800, vol: 0.4 });
      tone(t, { freq: 300, f2: 120, type: 'triangle', dur: 0.1, vol: 0.14 });
    },
    glint() {
      if (!ac) return; const t = now();
      tone(t, { freq: 2400, f2: 3300, dur: 0.25, vol: 0.07 });
      tone(t + 0.04, { freq: 3600, dur: 0.22, vol: 0.04 });
    },
    focus(on) {
      if (!ac) return; const t = now();
      if (on) {
        tone(t, { freq: 700, f2: 120, dur: 0.5, vol: 0.14 });
        noise(t, 0.6, { freq: 400, f2: 150, vol: 0.14 });
        musicFilter.frequency.setTargetAtTime(450, t, 0.08);
      } else {
        musicFilter.frequency.setTargetAtTime(18000, t, 0.15);
        tone(t, { freq: 200, f2: 600, dur: 0.2, vol: 0.07 });
      }
    },
    crit() {
      if (!ac) return; const t = now();
      noise(t, 0.35, { freq: 600, f2: 7000, q: 0.8, vol: 0.5 });
      taiko(t, 0.9, 0.9, sfxBus);
      tone(t + 0.02, { freq: 1760, dur: 1.6, vol: 0.1 });
      tone(t + 0.02, { freq: 2637, dur: 1.2, vol: 0.05 });
    },
    hurt() {
      if (!ac) return; const t = now();
      tone(t, { freq: 260, f2: 80, type: 'sawtooth', dur: 0.3, vol: 0.16 });
      noise(t, 0.15, { type: 'lowpass', freq: 1200, vol: 0.25 });
    },
    death() {
      if (!ac) return; const t = now();
      tone(t, { freq: 392, f2: 98, type: 'triangle', dur: 1.6, vol: 0.18 });
      taiko(t, 0.7, 0.7, sfxBus);
    },
    jump() { if (ac) { const t = now(); tone(t, { freq: 260, f2: 520, dur: 0.12, vol: 0.07 }); noise(t, 0.1, { freq: 1500, vol: 0.07 }); } },
    reflect() {
      if (!ac) return; const t = now();
      tone(t, { freq: 1200, f2: 2600, type: 'square', dur: 0.15, vol: 0.06 });
      S.clang();
    },
    bolt() { if (ac) tone(now(), { freq: 1300, f2: 300, type: 'square', dur: 0.18, vol: 0.05 }); },
    shock() {
      if (!ac) return; const t = now();
      taiko(t, 0.8, 0.6, sfxBus);
      noise(t, 0.6, { type: 'lowpass', freq: 500, f2: 80, vol: 0.4 });
    },
    whoosh() { if (ac) noise(now(), 0.5, { freq: 300, f2: 2200, q: 0.7, vol: 0.28, attack: 0.05 }); },
    whip() {
      if (!ac) return; const t = now();
      noise(t, 0.12, { freq: 2000, f2: 6000, vol: 0.3 });
      noise(t + 0.12, 0.03, { type: 'highpass', freq: 3000, vol: 0.55 });
    },
    gong() {
      if (!ac) return; const t = now();
      [55, 83.2, 166, 247].forEach((f, i) => tone(t, { freq: f, dur: 4 - i * 0.6, vol: 0.2 / (i + 1), attack: 0.01 }));
      noise(t, 0.3, { type: 'lowpass', freq: 400, vol: 0.3 });
    },
    freed() { if (ac) { const t = now(); [0, 2, 4, 7].forEach((d, i) => koto(t + i * 0.07, note(d + 5), 1, 0.15, sfxBus)); } },
    sting() {
      if (!ac) return; const t = now();
      [0, 1, 2, 3, 4, 5, 7].forEach((d, i) => koto(t + i * 0.06, note(d + 3), 1.6, 0.13, sfxBus));
      taiko(t, 0.6, 1, sfxBus);
    },
    wipe(dur) { if (ac) noise(now(), dur, { freq: 2600, q: 0.6, vol: 0.1, attack: 0.3 }); },
    breath() { if (ac) noise(now(), 0.65, { freq: 900, f2: 450, q: 0.5, vol: 0.16, attack: 0.08 }); },
    ting() { if (ac) { const t = now(); tone(t, { freq: 3520, dur: 1.4, vol: 0.09 }); tone(t, { freq: 5274, dur: 0.8, vol: 0.04 }); } },
    sheathe() {
      if (!ac) return; const t = now();
      noise(t, 0.28, { freq: 3000, f2: 7000, q: 2, vol: 0.2, attack: 0.02 });
      const c = t + 0.28;
      tone(c, { freq: 1900, type: 'square', dur: 0.04, vol: 0.14 });
      noise(c, 0.06, { type: 'highpass', freq: 3000, vol: 0.5 });
      tone(c, { freq: 2600, type: 'triangle', dur: 0.5, vol: 0.06 });
    },
    puzzled() {
      if (!ac) return; const t = now();
      tone(t, { freq: 620, f2: 300, type: 'triangle', dur: 0.45, vol: 0.06 });
      tone(t + 0.5, { freq: 300, f2: 680, type: 'triangle', dur: 0.4, vol: 0.05 });
    },
    shatter() { S.crash(); if (ac) { const t = now(); for (let i = 0; i < 6; i++) tone(t + i * 0.03, { freq: rand(2500, 5000), dur: 0.3, vol: 0.03 }); } },
  };
  return S;
})();

// ============================================================
// 4. STATE
// ============================================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

function loadHi() { try { return parseInt(localStorage.getItem('wanderingBladeHi') || '0', 10) || 0; } catch (e) { return 0; } }
function saveHi() { try { localStorage.setItem('wanderingBladeHi', String(G.hi)); } catch (e) { /* ignore */ } }

const G = {
  state: 'title', time: 0, titleT: 0,
  stageIdx: 0, score: 0, hi: loadHi(), lives: CONFIG.hero.lives,
  hero: null, enemies: [], projectiles: [], particles: [], cages: [], villagers: [],
  floaters: [], slashFx: [], glints: [], amb: [],
  camX: 0, lastCamX: 0, lockX: null, arenaX: 0, stageLen: 0, minX: 0, maxX: 0,
  waves: [], waveIdx: 0, spawnQ: [], phase: 'walk', boss: null, introT: 0, introFired: {},
  shake: 0, flash: 0, hurtFlash: 0, freeze: 0, timeScale: 1, focusAmt: 0,
  combo: 0, comboTimer: 0, banner: null, goT: 0, freed: 0, cagesTotal: 0,
  cine: null, clearT: 0, clearBonus: 0, overT: 0, nextId: 1,
};

// ============================================================
// 5. INPUT  (keyboard + touch)
// ============================================================
const keys = { left: false, right: false, jump: false, slash: false, block: false, focus: false };
const pressed = {};
const NOKEYS = {};
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  KeyJ: 'slash', KeyX: 'slash', KeyK: 'block', KeyC: 'block',
  ShiftLeft: 'focus', ShiftRight: 'focus', KeyL: 'focus',
  KeyP: 'pause', Escape: 'pause', KeyM: 'mute', Enter: 'confirm',
};
function press(a) { if (!keys[a]) pressed[a] = true; keys[a] = true; }
function release(a) { keys[a] = false; }

window.addEventListener('keydown', e => {
  const a = KEYMAP[e.code];
  if (!a) return;
  e.preventDefault();
  Sound.init();
  if (a === 'mute') { if (!e.repeat) Sound.toggleMute(); return; }
  if (e.repeat) return;
  press(a);
});
window.addEventListener('keyup', e => { const a = KEYMAP[e.code]; if (a) release(a); });
window.addEventListener('blur', () => {
  Object.keys(keys).forEach(k => keys[k] = false);
  if (G.state === 'play') G.state = 'paused';
});
canvas.addEventListener('pointerdown', () => { Sound.init(); pressed.confirm = true; });

const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
if (isTouch) document.getElementById('touch-controls').classList.remove('hidden');
document.querySelectorAll('#touch-controls button').forEach(btn => {
  const a = btn.dataset.key;
  const down = e => { e.preventDefault(); Sound.init(); press(a); pressed.confirm = true; btn.classList.add('on'); };
  const up = e => { e.preventDefault(); release(a); btn.classList.remove('on'); };
  btn.addEventListener('touchstart', down, { passive: false });
  btn.addEventListener('touchend', up, { passive: false });
  btn.addEventListener('touchcancel', up, { passive: false });
  btn.addEventListener('mousedown', down);
  btn.addEventListener('mouseup', up);
  btn.addEventListener('mouseleave', up);
});
const confirmPressed = () => pressed.confirm || pressed.jump || pressed.slash;

function resize() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = Math.floor(W * s) + 'px';
  canvas.style.height = Math.floor(H * s) + 'px';
}
window.addEventListener('resize', resize);
resize();

// ============================================================
// 6. DRAW HELPERS (flat shapes, no outlines)
// ============================================================
let FLASH = false;     // paint everything white (hit flash)
let PAINT = null;      // paint everything one colour (silhouette)
const col = c => FLASH ? '#ffffff' : (PAINT || c);
function poly(pts, color) {
  ctx.fillStyle = col(color);
  ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath(); ctx.fill();
}
function polyP(points, color) { // [[x,y],...]
  ctx.fillStyle = col(color);
  ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath(); ctx.fill();
}
function ell(x, y, rx, ry, color, rot = 0) {
  ctx.fillStyle = col(color);
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2); ctx.fill();
}
function rectF(x, y, w, h, color) { ctx.fillStyle = col(color); ctx.fillRect(x, y, w, h); }
function line(x1, y1, x2, y2, color, w) {
  ctx.strokeStyle = col(color); ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function star(x, y, r, color, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const k = r * 0.16;
  poly([0, -r, k, -k, r, 0, k, k, 0, r, -k, k, -r, 0, -k, -k], color);
  ctx.restore();
}
function text(str, x, y, size, color, align = 'left', font = FB, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.font = `${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y); ctx.restore();
}
function brush(x, y, w, h, color, seed) {
  const r = seeded(seed);
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x, y + h * 0.55);
  for (let i = 0; i <= 24; i++) ctx.lineTo(x + w * i / 24, y + (r() - 0.5) * h * 0.22 + (i < 2 ? h * 0.25 : 0));
  for (let j = 0; j <= 7; j++) ctx.lineTo(x + w + r() * 34 - (j % 2) * 18, y + h * j / 7);
  for (let i = 24; i >= 0; i--) ctx.lineTo(x + w * i / 24, y + h + (r() - 0.5) * h * 0.22 - (i < 2 ? h * 0.2 : 0));
  ctx.closePath(); ctx.fill();
}
function seal(x, y, s, glyph) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.06);
  rectF(-s / 2, -s / 2, s, s, '#b8262f');
  text(glyph, 0, 2, s * 0.62, '#f6ead0', 'center', "'Noto Serif JP', serif");
  ctx.restore();
}

// ============================================================
// 7. ENTITIES
// ============================================================
function makeHero(x) {
  return {
    kind: 'hero', x, y: GROUND, vx: 0, vy: 0, face: 1, onGround: true,
    hp: CONFIG.hero.hp, inv: 0, hurtT: 0, atk: null, comboStep: 0, comboT: 0, queued: false,
    blocking: false, blockT: 9, focus: CONFIG.focus.max, focusing: false,
    runPhase: 0, iaiT: 0, dead: false, deadT: 0, w: 36, h: 112,
  };
}
const heroRect = h => ({ x: h.x - 18, y: h.y - 112, w: 36, h: 112 });
const bodyRect = e => ({ x: e.x - e.w / 2, y: e.y - e.h - (e.hover || 0), w: e.w, h: e.h });

function makeMinion(type, x) {
  const M = MINIONS[type];
  const si = G.stageIdx;
  return {
    id: G.nextId++, kind: 'minion', type, x, y: GROUND, vx: 0, vy: 0, face: -1,
    hp: M.hp + (type === 'drone' ? Math.floor(si / 2) : 0), w: M.w, h: M.h, hover: M.hover || 0,
    windup: M.windup * (1 - 0.05 * si), state: 'idle', t: 0, cd: rand(0.9, 1.9), tell: false,
    flash: 0, anim: rand(0, 10), doomed: 0, dead: false, hitDone: false,
  };
}

const BOSSES = [
  {
    name: 'IRON RŌNIN UNIT-7', title: 'the machine that forgot its master', hp: 28, speed: 170, prefDist: 210, w: 60, h: 150,
    glint: [70, -150], draw: drawRonin,
    attacks: [
      { type: 'melee', windup: 0.65, reach: 160, lunge: 380, dmg: 14, count: 1, recover: 0.75, w: 3 },
      { type: 'melee', windup: 0.8, reach: 150, lunge: 300, dmg: 10, count: 3, recover: 0.95, w: 2 },
      { type: 'dash', windup: 0.9, speed: 900, dur: 0.55, dmg: 16, recover: 0.9, w: 2 },
    ],
    face: {
      skin: '#5d6b7c', shade: '#46525f', bg: '#1d2430', bg2: '#2a3444', white: '#151a21', iris: '#ff3b30', pupil: 'lens',
      shape: 'round', ew: 66, eh: 66, ir: 46, gap: 150, brow: '#38424f', browH: 22, socket: '#2b333d', lid: '#20262e',
      decor: decorRonin, sweat: '#9fd8ff',
    },
  },
  {
    name: 'KESSA THE HUNTRESS', title: 'every head has a price', hp: 32, speed: 200, prefDist: 330, w: 50, h: 136,
    glint: [36, -96], draw: drawKessa,
    attacks: [
      { type: 'whip', windup: 0.6, reach: 300, dmg: 12, recover: 0.75, w: 3 },
      { type: 'projectile', shot: 'bolt', windup: 0.7, count: 3, spread: 0.16, speed: 600, dmg: 9, recover: 0.85, w: 3 },
      { type: 'dive', windup: 0.5, dmg: 16, recover: 1.0, w: 2 },
    ],
    face: {
      skin: '#c98a6a', shade: '#a86c50', bg: '#16393b', bg2: '#1f4d50', white: '#f6efe6', iris: '#22b3a6', pupil: 'round',
      shape: 'almond', ew: 92, eh: 40, ir: 30, gap: 165, brow: '#2a1830', browH: 12, socket: '#b57a5c', lid: '#1a0f1e',
      decor: decorKessa, after: afterKessa, sweat: '#bfe6ff',
    },
  },
  {
    name: 'GRIMTUSK', title: 'warlord of the neon pits', hp: 38, speed: 150, prefDist: 230, w: 92, h: 150,
    glint: [80, -150], draw: drawGrimtusk,
    attacks: [
      { type: 'dash', windup: 1.0, speed: 1000, dur: 0.8, dmg: 20, recover: 1.2, w: 3 },
      { type: 'slam', windup: 0.8, jump: 950, dmg: 14, recover: 1.0, w: 2 },
      { type: 'melee', windup: 0.7, reach: 170, lunge: 200, dmg: 16, count: 1, recover: 0.9, w: 2 },
    ],
    face: {
      skin: '#6b4630', shade: '#553624', bg: '#3a0f18', bg2: '#521624', white: '#f2d17a', iris: '#7a1d12', pupil: 'round',
      shape: 'almond', ew: 64, eh: 34, ir: 20, gap: 150, brow: '#2e1b12', browH: 30, socket: '#4d311f', lid: '#25150c',
      decor: decorGrim, after: afterGrim, sweat: '#cfeaff',
    },
  },
  {
    name: 'MOTHER HYDRA', title: 'she who coils beneath', hp: 42, speed: 120, prefDist: 300, w: 80, h: 170,
    glint: [96, -168], draw: drawHydra,
    attacks: [
      { type: 'projectile', shot: 'acid', windup: 0.75, count: 3, dmg: 10, recover: 0.85, w: 3 },
      { type: 'whip', windup: 0.75, reach: 330, dmg: 14, recover: 0.85, w: 3 },
      { type: 'slam', windup: 0.9, jump: 820, dmg: 14, recover: 1.1, w: 1 },
    ],
    face: {
      skin: '#3f7d5c', shade: '#2f6248', bg: '#0f2a22', bg2: '#16392e', white: '#dce45e', iris: '#b5a02a', pupil: 'slit',
      shape: 'almond', ew: 96, eh: 46, ir: 40, gap: 175, brow: '#2c5a41', browH: 26, socket: '#2a5a42', lid: '#1b3a2b',
      decor: decorHydra, sweat: '#d6f0ff',
    },
  },
  {
    name: 'THE ASH SHOGUN', title: 'lord of the burning sky', hp: 50, speed: 180, prefDist: 330, w: 70, h: 165, float: true,
    glint: [74, -150], draw: drawShogun,
    attacks: [
      { type: 'teleport', windup: 0.45, dmg: 16, recover: 0.6, w: 3 },
      { type: 'projectile', shot: 'ember', windup: 0.75, count: 5, spread: 0.2, speed: 460, dmg: 9, recover: 0.85, w: 3 },
      { type: 'dive', windup: 0.6, dmg: 18, recover: 1.0, w: 2 },
      { type: 'dash', windup: 0.8, speed: 950, dur: 0.6, dmg: 16, recover: 0.9, w: 2 },
    ],
    face: {
      skin: '#ddd3c4', shade: '#bfb3a2', bg: '#1a0d0b', bg2: '#2e1410', white: '#140c0c', iris: '#ff7a2a', pupil: 'ember',
      shape: 'almond', ew: 90, eh: 38, ir: 30, gap: 160, brow: '#1e1818', browH: 9, socket: '#a8998a', lid: '#120c0c',
      decor: decorShogun, after: afterShogun, sweat: '#ffffff',
    },
  },
];

function makeBoss(def, x) {
  const si = G.stageIdx;
  return {
    id: G.nextId++, kind: 'boss', def, x, y: GROUND, vx: 0, vy: 0, face: -1, onGround: true,
    hp: def.hp, maxHp: def.hp, w: def.w, h: def.h, state: 'intro', t: 0, cd: 1, atk: null,
    tell: false, flash: 0, phase: 1, anim: 0, fly: false, alpha: 1, doomed: 0, windDur: 0.5, si,
  };
}

// ---------- particles & effects ----------
function spawnP(p) { G.particles.push(Object.assign({ t: 0, g: 0, rot: 0, vr: 0, drag: 0 }, p)); }
function sparks(x, y, dir, n, color = '#ffd66b') {
  for (let i = 0; i < n; i++) {
    const a = (dir > 0 ? 0 : Math.PI) + rand(-0.9, 0.9);
    const s = rand(250, 700);
    spawnP({ type: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 100, g: 900, life: rand(0.2, 0.5), color: Math.random() < 0.3 ? '#ffffff' : color });
  }
}
function smoke(x, y, n, color = 'rgba(60,55,60,0.5)') {
  for (let i = 0; i < n; i++) spawnP({ type: 'smoke', x: x + rand(-30, 30), y: y + rand(-40, 40), vx: rand(-60, 60), vy: rand(-80, -10), life: rand(0.5, 1.1), size: rand(14, 30), color });
}
function chips(x, y, n, color) {
  for (let i = 0; i < n; i++) spawnP({ type: 'chip', x, y, vx: rand(-260, 260), vy: rand(-520, -160), g: 1500, life: rand(0.6, 1.2), size: rand(4, 9), color, rot: rand(0, 6), vr: rand(-12, 12), bounce: true });
}
function ring(x, y, color = '#ffffff', size = 80) { spawnP({ type: 'ring', x, y, vx: 0, vy: 0, life: 0.35, size, color }); }
function floater(x, y, str, color = PAL.cream, size = 24) { G.floaters.push({ x, y, str, color, size, t: 0, life: 1.1 }); }
function addScore(n) {
  const mult = 1 + Math.min(4, Math.floor(G.combo / 5)) * 0.5;
  const v = Math.round(n * mult);
  G.score += v;
  if (G.score > G.hi) G.hi = G.score;
  return v;
}

// ============================================================
// 8. GAME LOGIC — stage setup
// ============================================================
function buildStage(i) {
  const S = STAGES[i];
  G.stageIdx = i;
  G.stageLen = S.len;
  G.arenaX = S.len - W;
  G.enemies = []; G.projectiles = []; G.particles = []; G.cages = []; G.villagers = [];
  G.floaters = []; G.slashFx = []; G.spawnQ = [];
  G.camX = 0; G.lastCamX = 0; G.lockX = null; G.phase = 'walk'; G.boss = null; G.introT = 0; G.introFired = {};
  G.waves = []; G.waveIdx = 0; G.freed = 0; G.combo = 0; G.goT = 0; G.timeScale = 1; G.focusAmt = 0;
  const nW = 3 + (i >= 2 ? 1 : 0) + (i >= 4 ? 1 : 0);
  const startX = 520, endX = G.arenaX - 380;
  const spacing = (endX - startX) / nW;
  for (let w = 0; w < nW; w++) {
    const count = Math.min(7, 2 + Math.floor(w * 0.8) + i);
    const spawns = [];
    for (let k = 0; k < count; k++) {
      let type = pick(S.minions);
      if (w === 0 && k === 0) type = 'drone';
      spawns.push({ type, side: (w === 0 || k % 2 === 0) ? 1 : -1, delay: k * 0.75 });
    }
    G.waves.push({ camX: startX + w * spacing, spawns });
  }
  const nC = S.cages;
  const robes = ['#d98a3a', '#7aa25a', '#c25a7a', '#5a8ac2', '#c2a25a', '#9a6ac2'];
  for (let c = 0; c < nC; c++) {
    const x = startX + (c + 0.55) * ((G.arenaX - startX) / nC) + W * 0.35;
    if (x < G.stageLen - W * 0.4) G.cages.push({ id: G.nextId++, x, y: GROUND, hp: 3, broken: false, shake: 0, robe: pick(robes) });
  }
  G.cagesTotal = G.cages.length;
  G.minX = 30; G.maxX = G.stageLen - 30;
  G.banner = { title: S.name, sub: S.sub, t: 0, dur: 3.2 };
  initAmbient();
}

function startGame(stage = 0) {
  G.score = 0; G.lives = CONFIG.hero.lives;
  buildStage(stage);
  G.hero = makeHero(220);
  G.state = 'play';
  Sound.setMode('calm'); Sound.wind(0.25);
}
function nextStage() {
  const hero = G.hero;
  buildStage(G.stageIdx + 1);
  G.hero = makeHero(220);
  G.hero.focus = hero.focus;
  G.state = 'play';
  Sound.setMode('calm'); Sound.wind(0.25);
}
function gameOver() {
  G.state = 'gameover'; G.overT = 0;
  if (G.score >= G.hi) { G.hi = G.score; }
  saveHi();
  Sound.setMode('sad'); Sound.wind(0.5);
}

// ============================================================
// 9. GAME LOGIC — hero
// ============================================================
function physics(o, dt) {
  o.vy += CONFIG.gravity * dt;
  o.x += o.vx * dt; o.y += o.vy * dt;
  if (o.y >= GROUND) { o.y = GROUND; o.vy = 0; o.onGround = true; } else o.onGround = false;
}
function endFocus(h) {
  if (!h.focusing) return;
  h.focusing = false; Sound.focus(false);
}
function updateHero(h, dt, locked) {
  if (h.dead) {
    h.deadT += dt; h.vx *= 0.92; physics(h, dt);
    if (h.deadT > 2.4) { if (G.lives > 0) respawnHero(h); else gameOver(); }
    return;
  }
  const K = locked ? NOKEYS : keys, P = locked ? NOKEYS : pressed;
  const F = CONFIG.focus, A = CONFIG.attack;
  h.inv -= dt; h.hurtT -= dt; h.blockT += dt; h.comboT -= dt; h.iaiT -= dt;

  // --- focus (stillness) ---
  const canFocus = h.onGround && !h.atk && h.hurtT <= 0;
  if (K.focus && canFocus && !h.focusing && h.focus >= F.min) {
    h.focusing = true; Sound.focus(true); ring(h.x, h.y - 60, '#ffffff', 140);
  }
  if (h.focusing && (!K.focus || h.focus <= 0 || !canFocus)) endFocus(h);
  if (h.focusing) h.focus = Math.max(0, h.focus - F.drain * dt);
  else h.focus = Math.min(F.max, h.focus + F.regen * dt);

  // --- slash ---
  if (P.slash && h.hurtT <= 0) {
    if (h.focusing) {
      const tgt = findIaiTarget(h);
      endFocus(h);
      if (tgt) { doIai(h, tgt); return; }
      startAttack(h);
    } else if (!h.atk) startAttack(h);
    else h.queued = true;
  }

  // --- block / parry ---
  if (P.block) h.blockT = 0;
  h.blocking = !!K.block && h.onGround && !h.atk && !h.focusing && h.hurtT <= 0;

  // --- movement ---
  const dir = (K.right ? 1 : 0) - (K.left ? 1 : 0);
  let target = 0;
  if (!h.focusing && !h.blocking && h.hurtT <= 0) {
    target = dir * CONFIG.hero.speed * (h.atk ? 0.25 : 1);
    if (dir && !h.atk) h.face = dir;
  }
  if (h.hurtT <= 0) h.vx = lerp(h.vx, target, Math.min(1, dt * (h.onGround ? 14 : 6)));
  if (P.jump && h.onGround && !h.focusing && h.hurtT <= 0) { h.vy = -CONFIG.hero.jump; h.onGround = false; Sound.jump(); }
  physics(h, dt);
  h.x = clamp(h.x, G.minX, G.maxX);
  if (Math.abs(h.vx) > 30 && h.onGround) h.runPhase += dt * Math.abs(h.vx) * 0.045;

  // --- attack timeline ---
  if (h.atk) {
    h.atk.t += dt;
    if (h.atk.t >= A.active[0] && h.atk.t <= A.active[1]) heroHitCheck(h);
    if (h.atk.t >= A.dur) {
      h.atk = null; h.comboT = A.comboWindow;
      if (h.queued) { h.queued = false; startAttack(h); }
    }
  }
}
function startAttack(h) {
  h.comboStep = h.comboT > 0 ? (h.comboStep + 1) % 3 : 0;
  h.atk = { t: 0, step: h.comboStep, hit: new Set() };
  h.comboT = 0; h.queued = false;
  Sound.swish(h.comboStep === 2 ? 0.75 : 1 + h.comboStep * 0.15);
  if (h.onGround) h.vx += h.face * (h.comboStep === 2 ? 260 : 130);
}
function heroAtkRect(h) {
  const reach = CONFIG.attack.reach * (h.atk.step === 2 ? 1.25 : 1);
  return { x: h.face > 0 ? h.x - 12 : h.x - reach + 12, y: h.y - 135, w: reach, h: 130 };
}
function heroHitCheck(h) {
  const r = heroAtkRect(h), hit = h.atk.hit, dmg = h.atk.step === 2 ? 2 : 1;
  for (const e of G.enemies) {
    if (!e.dead && !e.doomed && !hit.has(e.id) && overlap(r, bodyRect(e))) { hit.add(e.id); hitEnemy(e, dmg, h); }
  }
  const b = G.boss;
  if (b && b.state !== 'intro' && b.state !== 'dying' && b.alpha > 0.5 && !hit.has(b.id) && overlap(r, bodyRect(b))) {
    hit.add(b.id); hitEnemy(b, dmg, h);
  }
  for (const c of G.cages) {
    if (!c.broken && !hit.has(c.id) && overlap(r, { x: c.x - 40, y: c.y - 104, w: 80, h: 104 })) { hit.add(c.id); hitCage(c); }
  }
  for (const p of G.projectiles) {
    if (p.owner === 'enemy' && p.reflectable && !hit.has(p.id) && overlap(r, { x: p.x - p.r - 6, y: p.y - p.r - 6, w: p.r * 2 + 12, h: p.r * 2 + 12 })) {
      hit.add(p.id); reflect(p, h);
    }
  }
}
function reflect(p, h) {
  const sp = Math.hypot(p.vx, p.vy) * 1.35;
  p.owner = 'hero'; p.vx = h.face * sp; p.vy = -30; p.g = 0; p.life = p.t + 2;
  Sound.reflect(); floater(p.x, p.y - 20, 'REFLECT', '#9fe8ff', 20);
  sparks(p.x, p.y, h.face, 8, '#9fe8ff');
}
function findIaiTarget(h) {
  let best = null, bd = 1e9;
  const list = G.enemies.filter(e => !e.doomed && !e.dead);
  if (G.boss && G.boss.hp > 0 && G.boss.state !== 'dying') list.push(G.boss);
  for (const e of list) {
    if (!e.tell) continue;
    const d = Math.abs(e.x - h.x);
    if (d < CONFIG.focus.iaiRange && d < bd) { best = e; bd = d; }
  }
  return best;
}
function doIai(h, e) {
  const dir = Math.sign(e.x - h.x) || h.face;
  const x0 = h.x;
  h.x = clamp(e.x + dir * (e.w / 2 + 80), G.minX, G.maxX);
  h.face = dir; h.vx = 0; h.inv = 0.7; h.atk = null; h.iaiT = 0.55;
  G.slashFx.push({ x1: x0, x2: h.x, y: h.y - 72, t: 0, life: 0.7 });
  e.tell = false;
  G.freeze = 0.42; G.flash = 0.55; G.shake = 18;
  Sound.crit();
  floater(e.x, e.y - e.h - (e.hover || 0) - 30, 'IAI!', '#ff4040', 40);
  h.focus = Math.max(0, h.focus - 20);
  G.combo++; G.comboTimer = CONFIG.comboWindow;
  addScore(500);
  if (e.kind === 'boss') {
    hitEnemy(e, CONFIG.focus.iaiDamage, { x: x0 }, { crit: true });
    if (e.hp > 0) { e.state = 'stun'; e.t = 0; e.vx = 0; if (e.fly) { e.fly = false; } }
  } else {
    e.hp = 0; e.doomed = 0.5; e.state = 'stun'; e.vx = 0;
  }
}
function damageHero(dmg, src, opts = {}) {
  const h = G.hero;
  const melee = opts.melee !== false;
  if (h.inv > 0 || h.dead) return false;
  const fromFront = Math.sign(src.x - h.x) === h.face || Math.abs(src.x - h.x) < 6;
  if (h.blocking && fromFront && !opts.unblockable) {
    if (melee && h.blockT < CONFIG.parryWindow) {
      Sound.clang(); G.freeze = 0.14; G.shake = 6;
      sparks(h.x + h.face * 26, h.y - 80, h.face, 16, '#ffffff');
      floater(h.x, h.y - 140, 'PARRY!', '#ffe08a', 28);
      h.focus = Math.min(CONFIG.focus.max, h.focus + 30);
      if (src.kind === 'minion' || src.kind === 'boss') { src.state = 'stun'; src.t = 0; src.tell = false; src.vx = -src.face * 200; if (src.fly) src.fly = false; }
      addScore(150);
      return 'parry';
    }
    Sound.clang(); sparks(h.x + h.face * 24, h.y - 80, h.face, 8); h.vx = -h.face * 220;
    if (!melee) return 'blocked';
    dmg *= 0.2; h.inv = 0.3;
    h.hp -= dmg;
    if (h.hp <= 0) { h.hp = 0; heroDie(h); }
    return 'blocked';
  }
  h.hp -= dmg; h.inv = CONFIG.invuln; h.hurtT = 0.3;
  h.vx = (h.x < src.x ? -1 : 1) * 330; h.vy = -280; h.onGround = false; h.atk = null;
  endFocus(h);
  G.shake = Math.max(G.shake, 10); G.combo = 0; G.hurtFlash = 0.35;
  Sound.hurt();
  sparks(h.x, h.y - 70, -Math.sign(src.x - h.x) || 1, 10, '#ff6b5a');
  if (h.hp <= 0) { h.hp = 0; heroDie(h); }
  return true;
}
function heroDie(h) {
  h.dead = true; h.deadT = 0; h.atk = null; endFocus(h);
  G.lives--;
  Sound.death();
  G.shake = 14;
}
function respawnHero(h) {
  h.dead = false; h.deadT = 0; h.hp = CONFIG.hero.hp; h.inv = 2.2; h.focus = CONFIG.focus.max;
  h.y = GROUND - 200; h.vy = 0; h.hurtT = 0;
  h.x = clamp(h.x, G.minX + 60, G.maxX - 60);
  smoke(h.x, GROUND - 60, 10, 'rgba(255,255,255,0.4)');
}

// ============================================================
// 10. GAME LOGIC — enemies, cages, projectiles
// ============================================================
function hitEnemy(e, dmg, src, opts = {}) {
  const mult = (e.state === 'stun' || e.state === 'recover') ? 1.5 : 1;
  e.hp -= dmg * mult; e.flash = 0.12;
  const dir = Math.sign(e.x - src.x) || 1;
  if (e.kind === 'minion' && e.type !== 'heavy') e.vx = dir * 240;
  if (e.kind === 'boss') e.vx += dir * 60;
  G.combo++; G.comboTimer = CONFIG.comboWindow;
  G.hero.focus = Math.min(CONFIG.focus.max, G.hero.focus + 5);
  sparks(e.x - dir * e.w * 0.3, e.y - e.h * 0.55 - (e.hover || 0), dir, opts.crit ? 30 : 10);
  Sound.hit(e.kind === 'boss');
  G.shake = Math.max(G.shake, opts.crit ? 16 : 4);
  if (!opts.crit) G.freeze = Math.max(G.freeze, 0.045);
  addScore(10 * dmg);
  if (e.hp <= 0) {
    if (e.kind === 'boss') bossDown(e);
    else if (opts.crit) e.doomed = 0.5;
    else breakApart(e);
  } else if (e.kind === 'boss' && e.phase === 1 && e.hp <= e.maxHp / 2) enrage(e);
}
function breakApart(e) {
  if (e.dead) return;
  e.dead = true;
  const M = MINIONS[e.type];
  const cy = e.y - e.h / 2 - (e.hover || 0);
  const cols = ['#2c2f3a', '#4a5064', '#1a1c24', '#6d7488'];
  for (let i = 0; i < 9; i++) {
    const s = rand(8, 18);
    spawnP({ type: 'piece', x: e.x + rand(-15, 15), y: cy + rand(-30, 30), vx: rand(-380, 380), vy: rand(-700, -200), g: 1600, life: rand(1, 1.8),
      size: s, color: pick(cols), rot: rand(0, 6), vr: rand(-14, 14), bounce: true, pts: [rand(-1, -0.4), rand(-1, -0.3), rand(0.4, 1), rand(-0.6, 0.2), rand(-0.3, 0.5), rand(0.5, 1)] });
  }
  sparks(e.x, cy, 1, 14); sparks(e.x, cy, -1, 14);
  ring(e.x, cy, '#ffd66b', 90);
  Sound.crash();
  const v = addScore(M.score);
  floater(e.x, cy - 40, '+' + v, PAL.cream, 22);
}
function fireBolt(e) {
  const h = G.hero;
  const sx = e.x + e.face * 26, sy = e.y - e.hover - 26;
  const a = Math.atan2((h.y - 62) - sy, h.x - sx);
  const sp = 520 + G.stageIdx * 30;
  G.projectiles.push({ id: G.nextId++, kind: 'bolt', x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 7, dmg: MINIONS.gunner.dmg, owner: 'enemy', reflectable: true, color: '#ff5a3a', life: 3, t: 0, g: 0 });
  Sound.bolt();
}
function updateMinion(e, dt) {
  e.anim += dt; e.flash -= dt;
  if (e.doomed > 0) { e.doomed -= dt; if (e.doomed <= 0) breakApart(e); return; }
  const h = G.hero, dx = h.x - e.x, dist = Math.abs(dx), M = MINIONS[e.type];
  e.t += dt;
  switch (e.state) {
    case 'idle': {
      e.face = Math.sign(dx) || e.face;
      let want = 0;
      if (e.type === 'gunner') { if (dist < M.keep - 40) want = -e.face; else if (dist > M.keep + 60) want = e.face; }
      else if (dist > M.range * 0.8) want = e.face;
      if (!e.entered) want = Math.sign((G.lockX !== null ? G.lockX : G.camX) + W / 2 - e.x);
      e.vx = lerp(e.vx, want * M.speed, Math.min(1, dt * 6));
      e.cd -= dt;
      const onScreen = e.x > G.camX + 10 && e.x < G.camX + W - 10;
      const inRange = e.type === 'gunner' ? dist < 720 && onScreen : dist < M.range;
      if (e.cd <= 0 && inRange && !h.dead) { e.state = 'windup'; e.t = 0; e.tell = true; Sound.glint(); }
      break;
    }
    case 'windup':
      e.vx *= 0.85;
      if (e.t >= e.windup) {
        e.state = 'attack'; e.t = 0; e.tell = false; e.hitDone = false;
        if (e.type === 'drone') { e.vx = e.face * 520; Sound.swish(1.3); }
        else if (e.type === 'heavy') { e.vx = e.face * 160; Sound.swish(0.6); }
        else fireBolt(e);
      }
      break;
    case 'attack': {
      if (e.type === 'gunner') { e.state = 'recover'; e.t = 0; break; }
      e.vx *= 0.9;
      const act = e.type === 'drone' ? [0, 0.2] : [0.08, 0.26];
      if (!e.hitDone && e.t >= act[0] && e.t <= act[1]) {
        const rr = { x: e.face > 0 ? e.x : e.x - M.reach, y: e.y - e.h, w: M.reach, h: e.h };
        if (overlap(rr, heroRect(h))) { e.hitDone = true; damageHero(M.dmg, e); }
      }
      if (e.type === 'heavy' && e.t > 0.2 && !e.slammed) { e.slammed = true; G.shake = Math.max(G.shake, 6); }
      if (e.t > 0.32) { e.state = 'recover'; e.t = 0; e.slammed = false; }
      break;
    }
    case 'recover': e.vx *= 0.85; if (e.t > M.recover) { e.state = 'idle'; e.cd = rand(0.6, 1.6); } break;
    case 'stun': e.vx *= 0.9; if (e.t > 1.3) { e.state = 'idle'; e.cd = rand(0.3, 0.8); } break;
  }
  for (const o of G.enemies) {
    if (o === e || o.dead) continue;
    const d = e.x - o.x;
    if (Math.abs(d) < 44 && e.type === o.type) e.x += (d >= 0 ? 1 : -1) * 70 * dt;
  }
  e.x += e.vx * dt;
  // once inside the locked screen, enemies may not wander back out of reach
  const lo = (G.lockX !== null ? G.lockX : G.camX) + 24, hi = (G.lockX !== null ? G.lockX : G.camX) + W - 24;
  if (e.x > lo && e.x < hi) e.entered = true;
  if (e.entered) e.x = clamp(e.x, lo, hi);
}
function hitCage(c) {
  c.hp--; c.shake = 0.25;
  chips(c.x, c.y - 60, 6, '#a07a40');
  Sound.crack();
  if (c.hp <= 0) {
    c.broken = true;
    chips(c.x, c.y - 60, 16, '#8a6a3a');
    G.freed++;
    G.villagers.push({ x: c.x, y: GROUND, t: 0, robe: c.robe, face: Math.sign(G.hero.x - c.x) || -1 });
    G.hero.hp = Math.min(CONFIG.hero.hp, G.hero.hp + 15);
    const v = addScore(500);
    floater(c.x, c.y - 140, 'FREED! +' + v, '#ffe08a', 26);
    floater(c.x, c.y - 112, '+15 HP', '#9bff8a', 18);
    Sound.freed();
  }
}
function updateProjectiles(dt) {
  const h = G.hero;
  for (const p of G.projectiles) {
    p.t += dt;
    if (p.kind === 'shock') {
      p.x += p.vx * dt;
      if (!h.dead && h.y > GROUND - 34 && Math.abs(h.x - p.x) < 28) {
        if (damageHero(p.dmg, p, { melee: false, unblockable: true })) p.dead = true;
      }
      if (p.t > p.life) p.dead = true;
      if (Math.random() < 0.6) spawnP({ type: 'smoke', x: p.x, y: GROUND - 6, vx: 0, vy: -40, life: 0.4, size: 10, color: hexA(STAGES[G.stageIdx].groundTop, 0.6) });
      continue;
    }
    p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 'ember' && Math.random() < 0.5) spawnP({ type: 'ember', x: p.x, y: p.y, vx: 0, vy: -20, life: 0.3, size: 3, color: '#ffb347' });
    if (p.owner === 'enemy') {
      if (!h.dead && overlap({ x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 }, heroRect(h))) {
        const r = damageHero(p.dmg, { x: p.x - p.vx * 0.05 }, { melee: false });
        if (r) { p.dead = true; if (r === 'blocked') sparks(p.x, p.y, -Math.sign(p.vx), 6, p.color); }
      }
    } else {
      const targets = G.enemies.filter(e => !e.dead && !e.doomed);
      if (G.boss && G.boss.state !== 'dying' && G.boss.state !== 'intro') targets.push(G.boss);
      for (const e of targets) {
        if (overlap({ x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 }, bodyRect(e))) { hitEnemy(e, 2, p); p.dead = true; break; }
      }
    }
    if (p.y >= GROUND) {
      p.dead = true;
      if (p.kind === 'acid') { chips(p.x, GROUND - 4, 6, '#b6e34a'); }
    }
    if (p.t > p.life || p.x < G.camX - 250 || p.x > G.camX + W + 250) p.dead = true;
  }
  G.projectiles = G.projectiles.filter(p => !p.dead);
}
function shockwaves(x, dmg) {
  for (const d of [-1, 1]) G.projectiles.push({ id: G.nextId++, kind: 'shock', x: x + d * 50, y: GROUND, vx: d * 620, vy: 0, r: 20, dmg, owner: 'enemy', life: 1.3, t: 0 });
  ring(x, GROUND - 10, '#ffffff', 140);
}

// ============================================================
// 11. GAME LOGIC — bosses
// ============================================================
function enrage(b) {
  b.phase = 2;
  Sound.gong(); G.shake = 16;
  floater(b.x, b.y - b.h - 50, 'ENRAGED', '#ff4d2e', 34);
  smoke(b.x, b.y - b.h / 2, 18, 'rgba(255,90,50,0.35)');
}
function bossDown(b) {
  b.hp = 0; b.state = 'dying'; b.doomed = 1.1; b.tell = false; b.vx = 0;
  if (b.fly) { b.fly = false; }
  G.phase = 'bossDead';
  G.freeze = 0.6; G.flash = 0.8; G.shake = 20;
  G.projectiles = [];
  Sound.crit(); Sound.setMode('none'); Sound.wind(0.6);
  const v = addScore(5000);
  floater(b.x, b.y - b.h - 40, '+' + v, '#ffe08a', 34);
}
function chooseBossAttack(b) {
  const list = b.def.attacks;
  const total = list.reduce((s, a) => s + a.w, 0);
  let r = Math.random() * total, a = list[0];
  for (const x of list) { r -= x.w; if (r <= 0) { a = x; break; } }
  b.atk = Object.assign({}, a, { n: 0, hit: false, sub: null });
  b.state = 'windup'; b.t = 0; b.tell = true; b.vx = 0;
  b.windDur = a.windup * (b.phase === 2 ? 0.75 : 1);
  Sound.glint();
}
function bossEndAttack(b) { b.state = 'recover'; b.t = 0; b.tell = false; b.fly = false; }
function fireBossShots(b, a) {
  const h = G.hero;
  if (a.shot === 'acid') {
    const sx = b.x + b.face * 70, sy = b.y - 160;
    for (let i = 0; i < a.count; i++) {
      const tx = h.x + (i - 1) * 110 + rand(-20, 20);
      const vy = -760, g = 1500;
      const T = (-vy + Math.sqrt(vy * vy + 2 * g * (GROUND - sy))) / g;
      G.projectiles.push({ id: G.nextId++, kind: 'acid', x: sx, y: sy, vx: (tx - sx) / T, vy, g, r: 11, dmg: a.dmg, owner: 'enemy', reflectable: false, color: '#b6e34a', life: 4, t: 0 });
    }
    Sound.whoosh();
    return;
  }
  const sx = b.x + b.face * 40, sy = b.y - (a.shot === 'ember' ? 120 : 96);
  const base = Math.atan2((h.y - 60) - sy, h.x - sx);
  for (let i = 0; i < a.count; i++) {
    const ang = base + (i - (a.count - 1) / 2) * a.spread;
    const sp = a.speed * (b.phase === 2 ? 1.15 : 1);
    G.projectiles.push({ id: G.nextId++, kind: a.shot, x: sx, y: sy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: a.shot === 'ember' ? 10 : 7, dmg: a.dmg, owner: 'enemy', reflectable: true, color: a.shot === 'ember' ? '#ff7a2a' : '#ffb13b', life: 4, t: 0, g: 0 });
  }
  Sound.bolt();
}
function startBossAttack(b) {
  const a = b.atk, h = G.hero;
  switch (a.type) {
    case 'melee': b.vx = b.face * (a.lunge || 0); Sound.swish(0.7); break;
    case 'whip': Sound.whip(); break;
    case 'dash': b.vx = b.face * a.speed * (b.phase === 2 ? 1.12 : 1); Sound.swish(0.5); break;
    case 'projectile': fireBossShots(b, a); break;
    case 'slam': b.vy = -a.jump; b.onGround = false; b.vx = clamp((h.x - b.x) * 1.1, -520, 520); Sound.jump(); break;
    case 'dive': a.sub = 'rise'; b.fly = true; Sound.whoosh(); break;
    case 'teleport': a.sub = 'vanish'; smoke(b.x, b.y - 80, 14); Sound.whoosh(); break;
  }
}
function runBossAttack(b) {
  const a = b.atk, h = G.hero, t = b.t;
  switch (a.type) {
    case 'melee': case 'whip': {
      b.vx *= 0.88;
      const act = a.type === 'whip' ? [0.06, 0.22] : [0.03, 0.18];
      if (!a.hit && t >= act[0] && t <= act[1]) {
        const r = { x: b.face > 0 ? b.x : b.x - a.reach, y: b.y - b.h, w: a.reach, h: b.h };
        if (overlap(r, heroRect(h))) { a.hit = true; damageHero(a.dmg, b); }
      }
      if (b.state !== 'attack') break; // parried
      if (t > 0.34) {
        a.n++;
        if (a.n < (a.count || 1)) { b.state = 'windup'; b.t = 0; b.tell = true; b.windDur = 0.3; a.hit = false; Sound.glint(); }
        else bossEndAttack(b);
      }
      break;
    }
    case 'dash': {
      if (!a.hit && overlap(bodyRect(b), heroRect(h))) { a.hit = true; damageHero(a.dmg, b); }
      if (b.state !== 'attack') break;
      const atWall = (b.x <= G.arenaX + 44 && b.vx < 0) || (b.x >= G.arenaX + W - 44 && b.vx > 0);
      if (t > a.dur || atWall) { if (atWall) { G.shake = 8; Sound.shock(); } b.vx *= 0.2; bossEndAttack(b); }
      if (Math.random() < 0.5) smoke(b.x - b.face * 30, b.y - 10, 1, hexA(STAGES[G.stageIdx].groundTop, 0.5));
      break;
    }
    case 'projectile': if (t > 0.4) bossEndAttack(b); break;
    case 'slam': {
      if (!a.hit && overlap(bodyRect(b), heroRect(h)) && b.vy > 0) { a.hit = true; damageHero(a.dmg, b); }
      if (b.state !== 'attack') break;
      if (b.onGround && t > 0.15) { shockwaves(b.x, a.dmg); G.shake = 14; Sound.shock(); bossEndAttack(b); }
      break;
    }
    case 'dive': {
      if (a.sub === 'rise') {
        b.vy = (GROUND - 400 - b.y) * 5; b.vx = clamp((h.x - b.x) * 3, -700, 700);
        if (t > 0.75) { a.sub = 'aim'; b.t = 0; b.tell = true; b.vx = 0; b.vy = 0; Sound.glint(); }
      } else if (a.sub === 'aim') {
        b.vx = 0; b.vy = 0;
        if (t > 0.34) { a.sub = 'fall'; b.t = 0; b.tell = false; b.vy = 1700; Sound.swish(0.5); }
      } else {
        if (!a.hit && overlap(bodyRect(b), heroRect(h))) { a.hit = true; damageHero(a.dmg, b); }
        if (b.y >= GROUND) { b.y = GROUND; b.vy = 0; shockwaves(b.x, Math.round(a.dmg * 0.6)); G.shake = 12; Sound.shock(); bossEndAttack(b); }
      }
      break;
    }
    case 'teleport': {
      b.alpha = Math.max(0, 1 - t / 0.3);
      if (t > 0.35) {
        b.x = clamp(h.x - h.face * 120, G.arenaX + 40, G.arenaX + W - 40);
        b.face = Math.sign(h.x - b.x) || 1; b.alpha = 1;
        smoke(b.x, b.y - 80, 14); Sound.whoosh();
        b.atk = { type: 'melee', reach: 160, lunge: 260, dmg: a.dmg, count: 1, recover: a.recover, n: 0, hit: false };
        b.state = 'windup'; b.t = 0; b.tell = true; b.windDur = b.phase === 2 ? 0.3 : 0.4; Sound.glint();
      }
      break;
    }
  }
}
function updateBoss(b, dt) {
  b.anim += dt; b.flash -= dt;
  if (b.def.float && Math.random() < dt * 18) spawnP({ type: 'ember', x: b.x + rand(-30, 30), y: b.y - rand(0, 40), vx: rand(-20, 20), vy: rand(-90, -40), life: rand(0.6, 1.2), size: rand(2, 4), color: pick(['#ff7a2a', '#ffb347', '#ff4d2e']) });
  if (b.state === 'dying') {
    b.doomed -= dt; b.vx *= 0.9;
    if (Math.random() < dt * 30) sparks(b.x + rand(-30, 30), b.y - rand(30, b.h), pick([-1, 1]), 2);
    if (b.doomed <= 0) startCinematic(b);
    return;
  }
  const h = G.hero, dx = h.x - b.x, dist = Math.abs(dx);
  const P2 = b.phase === 2, spd = b.def.speed * (P2 ? 1.3 : 1);
  b.t += dt;
  switch (b.state) {
    case 'intro': break;
    case 'idle': {
      b.face = Math.sign(dx) || b.face;
      const want = b.def.prefDist;
      let mv = 0;
      if (dist > want + 40) mv = b.face; else if (dist < want - 80) mv = -b.face;
      b.vx = lerp(b.vx, mv * spd, Math.min(1, dt * 5));
      b.cd -= dt;
      if (b.cd <= 0 && !h.dead) chooseBossAttack(b);
      break;
    }
    case 'windup':
      b.vx *= 0.85;
      if (b.atk.type !== 'dash') b.face = Math.sign(dx) || b.face;
      if (b.t >= b.windDur) { b.state = 'attack'; b.t = 0; b.tell = false; startBossAttack(b); }
      break;
    case 'attack': runBossAttack(b, dt); break;
    case 'recover':
      b.vx *= 0.88;
      if (b.t >= b.atk.recover * (P2 ? 0.65 : 1)) { b.state = 'idle'; b.cd = rand(0.3, 0.9) * (P2 ? 0.6 : 1); }
      break;
    case 'stun':
      b.vx *= 0.9; b.tell = false; b.alpha = 1;
      if (b.t > 1.4) { b.state = 'idle'; b.cd = 0.3; }
      break;
  }
  if (b.fly) { b.x += b.vx * dt; b.y += b.vy * dt; }
  else physics(b, dt);
  if (G.phase === 'boss') b.x = clamp(b.x, G.arenaX + 40, G.arenaX + W - 40);
}
function startBossIntro() {
  G.phase = 'bossIntro'; G.introT = 0; G.introFired = {};
  G.lockX = G.arenaX;
  const def = BOSSES[STAGES[G.stageIdx].boss];
  G.boss = makeBoss(def, G.arenaX + W + 120);
  Sound.setMode('none'); Sound.wind(1);
}
function updateBossIntro(dt) {
  G.introT += dt;
  const b = G.boss, tx = G.arenaX + W * 0.74;
  if (b.x > tx) { b.vx = -b.def.speed * 0.55; b.face = -1; } else b.vx = 0;
  if (G.introT > 1.8 && !G.introFired.gong) {
    G.introFired.gong = true; Sound.gong();
    G.banner = { title: b.def.name, sub: b.def.title, t: 0, dur: 2.6, boss: true };
  }
  if (G.introT > 4.2) {
    G.phase = 'boss'; b.state = 'idle'; b.cd = 0.7;
    Sound.setMode('duel'); Sound.wind(0.15);
  }
}

// ============================================================
// 12. GAME LOGIC — main update
// ============================================================
function updateCamera(dt) {
  const h = G.hero;
  if (G.lockX !== null) G.camX = lerp(G.camX, G.lockX, Math.min(1, dt * 6));
  else {
    const target = clamp(h.x - W * 0.38, 0, G.arenaX);
    if (target > G.camX) G.camX = lerp(G.camX, target, Math.min(1, dt * 8));
  }
  if (G.lockX !== null) { G.minX = G.lockX + 30; G.maxX = G.lockX + W - 30; }
  else { G.minX = G.camX + 30; G.maxX = G.stageLen - 30; }
}
function updateWaves(dt) {
  // queued spawns
  for (const s of G.spawnQ) {
    s.delay -= dt;
    if (s.delay <= 0) {
      const base = G.lockX !== null ? G.lockX : G.camX;
      const x = s.side > 0 ? base + W + 60 : base - 60;
      const m = makeMinion(s.type, x); m.face = -s.side;
      G.enemies.push(m); s.done = true;
    }
  }
  G.spawnQ = G.spawnQ.filter(s => !s.done);
  if (G.phase === 'wave') {
    if (G.enemies.length === 0 && G.spawnQ.length === 0) { G.phase = 'walk'; G.lockX = null; G.goT = 2.6; }
    return;
  }
  if (G.phase !== 'walk') return;
  const w = G.waves[G.waveIdx];
  if (w && G.camX >= w.camX - 6) {
    G.phase = 'wave'; G.lockX = w.camX; G.waveIdx++;
    G.spawnQ = w.spawns.map(s => Object.assign({}, s));
  } else if (!w && G.camX >= G.arenaX - 6) startBossIntro();
}
function updatePlay(dt) {
  const h = G.hero;
  G.timeScale = lerp(G.timeScale, h.focusing ? CONFIG.focus.slow : 1, Math.min(1, dt * 10));
  G.focusAmt = lerp(G.focusAmt, h.focusing ? 1 : 0, Math.min(1, dt * 8));
  G.shake = Math.max(0, G.shake - dt * 40);
  G.flash = Math.max(0, G.flash - dt * 2.2);
  G.hurtFlash = Math.max(0, G.hurtFlash - dt * 2);
  for (const f of G.slashFx) f.t += dt;
  G.slashFx = G.slashFx.filter(f => f.t < f.life);
  if (G.freeze > 0) { G.freeze -= dt; updateParticles(dt * 0.1); return; }
  const wdt = dt * G.timeScale;
  if (G.comboTimer > 0) { G.comboTimer -= dt; if (G.comboTimer <= 0) G.combo = 0; }
  if (G.banner) { G.banner.t += dt; if (G.banner.t > G.banner.dur) G.banner = null; }
  G.goT = Math.max(0, G.goT - dt);
  const locked = G.phase === 'bossIntro' || G.phase === 'bossDead';
  updateHero(h, dt, locked);
  if (G.state !== 'play') return;
  updateCamera(dt);
  updateWaves(wdt);
  for (const e of G.enemies) updateMinion(e, wdt);
  G.enemies = G.enemies.filter(e => !e.dead);
  if (G.boss) updateBoss(G.boss, wdt);
  if (G.state !== 'play') return;
  if (G.phase === 'bossIntro') updateBossIntro(dt);
  updateProjectiles(wdt);
  for (const c of G.cages) c.shake = Math.max(0, c.shake - dt);
  for (const v of G.villagers) {
    v.t += wdt;
    if (v.t > 1.1) { v.face = -1; v.x -= 230 * wdt; }
  }
  G.villagers = G.villagers.filter(v => v.x > G.camX - 100);
  updateParticles(wdt);
  updateAmbient(wdt);
  for (const f of G.floaters) { f.t += dt; f.y -= 40 * dt; }
  G.floaters = G.floaters.filter(f => f.t < f.life);
}
function updateParticles(dt) {
  for (const p of G.particles) {
    p.t += dt;
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.bounce && p.y > GROUND) { p.y = GROUND; p.vy *= -0.35; p.vx *= 0.6; p.vr *= 0.6; }
  }
  G.particles = G.particles.filter(p => p.t < p.life);
}

// ---------- ambient weather ----------
function newAmb(anywhere) {
  const type = STAGES[G.stageIdx].ambient;
  const a = { type, x: rand(0, W + 200), y: anywhere ? rand(BAR, H - BAR) : BAR - 10, rot: rand(0, 6), vr: rand(-3, 3), s: 3, vx: 0, vy: 0, c: '#fff' };
  switch (type) {
    case 'leaves': a.vx = rand(-150, -60); a.vy = rand(30, 80); a.s = rand(4, 7); a.c = pick(['#e8743c', '#c8323c', '#f2b84a', '#8aa65a']); break;
    case 'dust': a.vx = rand(-260, -120); a.vy = rand(-10, 15); a.s = rand(1.5, 3); a.c = 'rgba(255,236,200,0.55)'; if (!anywhere) { a.x = W + 20; a.y = rand(BAR, H - BAR); } break;
    case 'rain': a.vx = -140; a.vy = rand(900, 1200); a.s = rand(14, 24); a.c = 'rgba(190,220,255,0.38)'; break;
    case 'mist': a.vx = rand(-30, -10); a.vy = rand(-6, 6); a.s = rand(60, 150); a.c = 'rgba(240,255,250,0.07)'; if (!anywhere) { a.x = W + 150; a.y = rand(GROUND - 200, GROUND + 20); } break;
    case 'snow':
      if (Math.random() < 0.22) { a.ember = true; a.vx = rand(-30, 10); a.vy = rand(-70, -30); a.s = rand(1.5, 3); a.c = '#ff8a3a'; if (!anywhere) a.y = H - BAR + 5; }
      else { a.vx = rand(-60, -25); a.vy = rand(40, 90); a.s = rand(2, 4); a.c = 'rgba(255,255,255,0.85)'; }
      break;
  }
  return a;
}
function initAmbient() { G.amb = []; for (let i = 0; i < 80; i++) G.amb.push(newAmb(true)); }
function updateAmbient(dt) {
  const dc = G.camX - G.lastCamX; G.lastCamX = G.camX;
  for (let i = 0; i < G.amb.length; i++) {
    const a = G.amb[i];
    a.x += a.vx * dt - dc * 0.8; a.y += a.vy * dt; a.rot += a.vr * dt;
    if (a.type === 'leaves') a.x += Math.sin(G.time * 2 + i) * 20 * dt;
    if (a.x < -200 || a.y > H - BAR + 20 || a.y < BAR - 30 || a.x > W + 260) G.amb[i] = newAmb(false);
  }
}

// ============================================================
// 13. RENDERER — backgrounds
// ============================================================
const SCENES = {};
function makeBands(stops, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(t));
    out.push(mix(stops[k], stops[k + 1], t - k));
  }
  return out;
}
function ridge(r, period, minH, maxH, step) {
  const pts = []; let h = (minH + maxH) / 2;
  for (let x = 0; x <= period; x += step) { h = clamp(h + (r() - 0.5) * 110, minH, maxH); pts.push([x, h]); }
  pts[pts.length - 1][1] = pts[0][1];
  return pts;
}
function drawRidge(pts, period, off, baseY, color) {
  const o = ((off % period) + period) % period;
  ctx.fillStyle = color;
  for (let k = 0; k < 2; k++) {
    const base = -o + k * period;
    if (base > W || base + period < 0) continue;
    ctx.beginPath(); ctx.moveTo(base, baseY + 400);
    for (const p of pts) ctx.lineTo(base + p[0], baseY - p[1]);
    ctx.lineTo(base + period, baseY + 400); ctx.closePath(); ctx.fill();
  }
}
function tiled(items, period, off, fn) {
  const o = ((off % period) + period) % period;
  for (const it of items) {
    let sx = it.x - o;
    if (sx < -400) sx += period;
    if (sx > W + 400) continue;
    fn(it, sx);
  }
}
const PERIOD = 2400;
function buildScene(i) {
  const S = STAGES[i], r = seeded(4242 + i * 97);
  const sc = { bands: makeBands(S.sky, 9), far1: ridge(r, 2600, 120, 290, 70), far2: ridge(r, 2600, 50, 170, 55), mid: [], near: [], fg: [], stones: [] };
  for (let k = 0; k < 40; k++) sc.stones.push({ x: r() * PERIOD, w: 6 + r() * 26, y: GROUND + 14 + r() * 50 });
  for (let k = 0; k < 70; k++) sc.fg.push({ x: r() * PERIOD, h: 20 + r() * 50, w: 8 + r() * 20, lean: (r() - 0.5) * 30 });
  switch (S.scenery) {
    case 'bamboo':
      for (let k = 0; k < 46; k++) sc.mid.push({ x: r() * PERIOD, w: 7 + r() * 8, lean: (r() - 0.5) * 50, seg: 60 + r() * 30, leaf: r() });
      for (let k = 0; k < 13; k++) sc.near.push({ x: r() * PERIOD, w: 18 + r() * 14, lean: (r() - 0.5) * 70, seg: 80 + r() * 40, leaf: r() });
      break;
    case 'mesa':
      for (let k = 0; k < 7; k++) sc.mid.push({ x: k * (PERIOD / 7) + r() * 120, w: 260 + r() * 260, h: 150 + r() * 140 });
      for (let k = 0; k < 5; k++) sc.near.push({ x: k * (PERIOD / 5) + r() * 200, s: 0.8 + r() * 0.6, rock: r() });
      break;
    case 'city':
      sc.far = [];
      for (let k = 0; k < 40; k++) sc.far.push({ x: k * 65 + r() * 30, w: 40 + r() * 50, h: 120 + r() * 220 });
      for (let k = 0; k < 18; k++) {
        const b = { x: k * (PERIOD / 18) + r() * 40, w: 70 + r() * 80, h: 200 + r() * 230, win: [] };
        for (let wy = 0; wy < 14; wy++) for (let wx = 0; wx < 5; wx++) if (r() < 0.38) b.win.push([wx, wy, Math.floor(r() * 4)]);
        sc.mid.push(b);
      }
      for (let k = 0; k < 7; k++) sc.near.push({ x: k * (PERIOD / 7) + r() * 100, w: 90 + r() * 60, h: 320 + r() * 160, sign: Math.floor(r() * 4), sh: 80 + r() * 120 });
      break;
    case 'marsh':
      for (let k = 0; k < 9; k++) sc.mid.push({ x: k * (PERIOD / 9) + r() * 100, h: 180 + r() * 160, br: [r(), r(), r(), r()] });
      for (let k = 0; k < 30; k++) sc.near.push({ x: r() * PERIOD, h: 60 + r() * 110, n: 3 + Math.floor(r() * 4) });
      break;
    case 'temple':
      for (let k = 0; k < 5; k++) sc.mid.push({ x: k * (PERIOD / 5) + r() * 200, tiers: 3 + Math.floor(r() * 3), w: 110 + r() * 50, pine: r() < 0.5 });
      for (let k = 0; k < 6; k++) sc.near.push({ x: k * (PERIOD / 6) + r() * 150, torii: r() < 0.45, h: 160 + r() * 140 });
      break;
  }
  return sc;
}
const getScene = i => SCENES[i] || (SCENES[i] = buildScene(i));

const SCENERY = {
  bamboo: {
    mid(sc, off, S) {
      tiled(sc.mid, PERIOD, off, (b, sx) => {
        poly([sx, GROUND, sx + b.w, GROUND, sx + b.w + b.lean, 0, sx + b.lean, 0], S.mid);
        for (let y = GROUND - b.seg; y > 0; y -= b.seg) {
          const lx = sx + b.lean * (1 - y / GROUND);
          rectF(lx - 1, y, b.w + 2, 3, S.mid2);
          if (b.leaf > 0.4 && (y | 0) % 3 === 0) {
            poly([lx + b.w, y, lx + b.w + 46, y - 14, lx + b.w + 44, y - 8], S.mid2);
            poly([lx, y, lx - 40, y - 18, lx - 38, y - 10], S.mid2);
          }
        }
      });
    },
    near(sc, off, S) {
      tiled(sc.near, PERIOD, off, (b, sx) => {
        poly([sx, GROUND + 4, sx + b.w, GROUND + 4, sx + b.w + b.lean, 0, sx + b.lean, 0], S.near);
        for (let y = GROUND - b.seg; y > 0; y -= b.seg) {
          const lx = sx + b.lean * (1 - y / GROUND);
          rectF(lx - 2, y, b.w + 4, 5, '#22381f');
          if (b.leaf > 0.3) poly([lx + b.w, y + 2, lx + b.w + 70, y - 10, lx + b.w + 66, y - 2], S.near);
        }
      });
    },
    fg(sc, off, S) { grassFg(sc, off, S.fg); },
  },
  mesa: {
    mid(sc, off, S) {
      tiled(sc.mid, PERIOD, off, (m, sx) => {
        poly([sx, GROUND, sx + 30, GROUND - m.h, sx + m.w - 30, GROUND - m.h, sx + m.w, GROUND], S.mid);
        rectF(sx + 22, GROUND - m.h * 0.66, m.w - 44, 10, S.mid2);
        rectF(sx + 12, GROUND - m.h * 0.36, m.w - 24, 14, S.mid2);
        poly([sx + 30, GROUND - m.h, sx + m.w - 30, GROUND - m.h, sx + m.w - 34, GROUND - m.h + 10, sx + 34, GROUND - m.h + 10], mix(S.mid, '#ffffff', 0.15));
      });
    },
    near(sc, off, S) {
      tiled(sc.near, PERIOD, off, (b, sx) => {
        ctx.save(); ctx.translate(sx, GROUND + 10); ctx.scale(b.s, b.s);
        ctx.strokeStyle = S.near; ctx.lineCap = 'round';
        for (let i = 0; i < 5; i++) {
          ctx.lineWidth = 14 - i * 1.5;
          ctx.beginPath(); ctx.moveTo(i * 46, 0);
          ctx.quadraticCurveTo(i * 46 - 70, -170 + i * 16, i * 46 + 30, -230 + i * 26); ctx.stroke();
        }
        ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(-10, -240); ctx.quadraticCurveTo(100, -260, 230, -150); ctx.stroke();
        ctx.restore();
        poly([sx + 220, GROUND + 6, sx + 250, GROUND - 40 - b.rock * 40, sx + 300, GROUND - 30, sx + 330, GROUND + 6], S.nearDark);
      });
    },
    fg(sc, off, S) { grassFg(sc, off, S.fg); },
  },
  city: {
    far(sc, off, S) {
      tiled(sc.far, PERIOD, off, (b, sx) => { rectF(sx, GROUND - 40 - b.h, b.w, b.h + 40, S.far1); });
    },
    mid(sc, off, S) {
      tiled(sc.mid, PERIOD, off, (b, sx) => {
        rectF(sx, GROUND - b.h, b.w, b.h, S.mid);
        rectF(sx + b.w * 0.4, GROUND - b.h - 30, 4, 30, S.mid);
        const cw = (b.w - 12) / 5;
        for (const [wx, wy, c] of b.win) {
          const flick = (Math.sin(G.time * 3 + wx * 7 + wy) > 0.97) ? 0.2 : 0.85;
          ctx.globalAlpha = flick;
          rectF(sx + 6 + wx * cw + 2, GROUND - b.h + 14 + wy * 14, cw - 5, 6, S.neon[c]);
          ctx.globalAlpha = 1;
        }
      });
    },
    near(sc, off, S) {
      tiled(sc.near, PERIOD, off, (b, sx) => {
        rectF(sx, GROUND - b.h, b.w, b.h + 6, S.near);
        const c = S.neon[b.sign];
        ctx.globalAlpha = 0.25 + 0.1 * Math.sin(G.time * 5 + b.x);
        rectF(sx + b.w - 34, GROUND - b.h + 36, 30, b.sh + 12, c);
        ctx.globalAlpha = 1;
        rectF(sx + b.w - 28, GROUND - b.h + 42, 18, b.sh, c);
        for (let k = 0; k < 4; k++) rectF(sx + b.w - 26, GROUND - b.h + 50 + k * (b.sh / 4), 14, 4, S.near);
      });
    },
    fg(sc, off, S) {
      tiled(sc.fg.slice(0, 12), PERIOD, off, (f, sx) => {
        rectF(sx, GROUND - 110, 6, 160, S.fg);
        poly([sx - 30, GROUND - 112, sx + 6, GROUND - 116, sx + 6, GROUND - 106, sx - 24, GROUND - 104], S.fg);
        ell(sx - 26, GROUND - 102, 10, 4, '#ffd35a');
      });
    },
  },
  marsh: {
    mid(sc, off, S) {
      tiled(sc.mid, PERIOD, off, (t, sx) => {
        poly([sx - 10, GROUND, sx + 12, GROUND, sx + 6, GROUND - t.h, sx - 2, GROUND - t.h], S.mid);
        ctx.strokeStyle = S.mid; ctx.lineCap = 'round';
        t.br.forEach((v, k) => {
          const y = GROUND - t.h * (0.45 + k * 0.14), d = k % 2 ? 1 : -1;
          ctx.lineWidth = 7 - k;
          ctx.beginPath(); ctx.moveTo(sx + 2, y); ctx.lineTo(sx + d * (50 + v * 60), y - 30 - v * 40); ctx.stroke();
          for (let m = 0; m < 3; m++) rectF(sx + d * (20 + m * 18 + v * 20), y - 18 - m * 8, 2, 30 + v * 30, S.mid2);
        });
      });
      rectF(0, GROUND - 90, W, 34, 'rgba(230,250,240,0.12)');
    },
    near(sc, off, S) {
      tiled(sc.near, PERIOD, off, (r, sx) => {
        for (let k = 0; k < r.n; k++) {
          const x = sx + k * 9, top = GROUND - r.h + k * 12 + Math.sin(G.time * 1.5 + r.x + k) * 4;
          line(x, GROUND + 6, x + 4, top, S.near, 3);
          if (k % 2 === 0) ell(x + 4, top + 10, 4, 12, '#3b2a1e');
        }
      });
    },
    fg(sc, off, S) { grassFg(sc, off, S.fg); },
  },
  temple: {
    mid(sc, off, S) {
      tiled(sc.mid, PERIOD, off, (p, sx) => {
        let y = GROUND, w = p.w;
        for (let k = 0; k < p.tiers; k++) {
          const th = 54 - k * 4;
          rectF(sx - w * 0.32, y - th, w * 0.64, th, S.mid);
          poly([sx - w * 0.62, y - th + 6, sx - w * 0.5, y - th - 4, sx + w * 0.5, y - th - 4, sx + w * 0.62, y - th + 6, sx + w * 0.46, y - th - 22, sx - w * 0.46, y - th - 22], S.mid2);
          poly([sx - w * 0.6, y - th + 2, sx + w * 0.6, y - th + 2, sx + w * 0.44, y - th - 20, sx - w * 0.44, y - th - 20], '#ffffff');
          y -= th + 18; w *= 0.84;
        }
        rectF(sx - 3, y - 40, 6, 44, S.mid2);
        if (p.pine) pine(sx + 160, GROUND, 1.1, S.mid2);
      });
    },
    near(sc, off, S) {
      tiled(sc.near, PERIOD, off, (n, sx) => {
        if (n.torii) {
          const c = S.torii, h = n.h;
          rectF(sx - 70, GROUND - h, 14, h + 6, c); rectF(sx + 56, GROUND - h, 14, h + 6, c);
          rectF(sx - 84, GROUND - h + 30, 168, 12, c);
          poly([sx - 110, GROUND - h - 6, sx + 110, GROUND - h - 6, sx + 96, GROUND - h + 10, sx - 96, GROUND - h + 10], '#2a1416');
          poly([sx - 112, GROUND - h - 4, sx + 112, GROUND - h - 4, sx + 104, GROUND - h - 14, sx - 104, GROUND - h - 14], '#ffffff');
        } else pine(sx, GROUND + 6, 1.6, S.near);
      });
    },
    fg(sc, off, S) { grassFg(sc, off, S.fg); },
  },
};
function pine(x, y, s, c) {
  rectF(x - 4 * s, y - 40 * s, 8 * s, 40 * s, c);
  for (let k = 0; k < 4; k++) {
    const yy = y - 30 * s - k * 34 * s, w = (70 - k * 14) * s;
    poly([x - w, yy, x + w, yy, x, yy - 50 * s], c);
    if (STAGES[G.stageIdx] && STAGES[G.stageIdx].scenery === 'temple') poly([x - w * 0.5, yy - 25 * s, x + w * 0.5, yy - 25 * s, x, yy - 50 * s], '#eef2f8');
  }
}
function grassFg(sc, off, color) {
  tiled(sc.fg, PERIOD, off, (g, sx) => {
    const sway = Math.sin(G.time * 2 + g.x) * 6;
    poly([sx, H - BAR + 4, sx + g.w, H - BAR + 4, sx + g.w * 0.6 + g.lean + sway, H - BAR - g.h], color);
    poly([sx + g.w * 0.3, H - BAR + 4, sx + g.w * 1.2, H - BAR + 4, sx + g.w + g.lean * 1.4 + sway, H - BAR - g.h * 0.7], color);
  });
}
function drawBackground(si, camX) {
  const S = STAGES[si], sc = getScene(si);
  const n = sc.bands.length, bh = GROUND / n;
  for (let i = 0; i < n; i++) rectF(0, i * bh, W, bh + 1, sc.bands[i]);
  const sx = W * S.sun.x - camX * 0.02, sy = H * S.sun.y;
  ell(sx, sy, S.sun.r * 1.9, S.sun.r * 1.9, hexA(S.sun.c, 0.12));
  ell(sx, sy, S.sun.r * 1.4, S.sun.r * 1.4, hexA(S.sun.c, 0.2));
  ell(sx, sy, S.sun.r, S.sun.r, S.sun.c);
  const SC = SCENERY[S.scenery];
  if (S.scenery === 'temple') drawRidge(sc.far1, 2600, camX * 0.05, GROUND - 40, '#ffffff');
  drawRidge(sc.far1, 2600, camX * 0.05, GROUND - (S.scenery === 'temple' ? 16 : 40), S.far1);
  if (SC.far) SC.far(sc, camX * 0.12, S);
  else drawRidge(sc.far2, 2600, camX * 0.12, GROUND - 10, S.far2);
  SC.mid(sc, camX * 0.35, S);
  SC.near(sc, camX * 0.65, S);
  // ground
  rectF(0, GROUND, W, H - GROUND, S.ground);
  if (S.water) { rectF(0, GROUND + 26, W, 40, S.water); for (let k = 0; k < 6; k++) rectF(((k * 260 - camX * 0.9) % 1560 + 1560) % 1560 - 140, GROUND + 36 + (k % 3) * 9, 120, 2, 'rgba(255,255,255,0.35)'); }
  if (S.scenery === 'city') for (let k = 0; k < 8; k++) rectF(((k * 220 - camX) % 1760 + 1760) % 1760 - 200, GROUND + 40, 110, 5, '#3b2f66');
  rectF(0, GROUND, W, 6, S.groundTop);
  tiled(sc.stones, PERIOD, camX, (s, x) => rectF(x, s.y, s.w, 4, S.stone));
}
function drawForeground(si, camX) {
  const S = STAGES[si];
  SCENERY[S.scenery].fg(getScene(si), camX * 1.3, S);
}
function drawAmbient() {
  for (const a of G.amb) {
    switch (a.type) {
      case 'leaves': ell(a.x, a.y, a.s, a.s * 0.45, a.c, a.rot); break;
      case 'dust': rectF(a.x, a.y, a.s * 3, a.s * 0.6, a.c); break;
      case 'rain': line(a.x, a.y, a.x - a.s * 0.15, a.y - a.s, a.c, 1.5); break;
      case 'mist': ell(a.x, a.y, a.s, a.s * 0.35, a.c); break;
      case 'snow': ell(a.x, a.y, a.s, a.s, a.c); break;
    }
  }
}

// ============================================================
// 14. RENDERER — characters
// ============================================================
function drawTails(x, y, len, color) {
  ctx.strokeStyle = color; ctx.lineCap = 'round';
  for (let r = 0; r < 2; r++) {
    ctx.lineWidth = r ? 3 : 4;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let i = 1; i <= 8; i++) {
      const u = i / 8;
      ctx.lineTo(x - u * len, y + u * (6 + r * 6) + Math.sin(u * 6 - G.time * 12 + r) * 4 * u);
    }
    ctx.stroke();
  }
}
function heroPose(h) {
  if (h.dead) return { hx: 10, hy: -60, ang: 2.2 };
  if (h.focusing) return { hx: 24, hy: -58, ang: 0, sheathed: true };
  if (h.iaiT > 0) return { hx: 30, hy: -66, ang: 0.12 };
  if (h.atk) {
    const A = CONFIG.attack;
    const k = ease.out(clamp((h.atk.t - 0.01) / (A.active[1] - 0.01), 0, 1));
    const arcs = [[-2.3, 0.9], [1.0, -1.7], [-2.8, 1.3]];
    const [a0, a1] = arcs[h.atk.step];
    return { hx: 16 + 12 * k, hy: -76 + (h.atk.step === 1 ? -8 * k : 8 * k), ang: lerp(a0, a1, k), arc: [a0, a1], k, p: h.atk.t / A.dur };
  }
  if (h.blocking) return { hx: 18, hy: -82, ang: -1.38 };
  if (h.hurtT > 0) return { hx: 6, hy: -66, ang: 2.2 };
  if (!h.onGround) return { hx: 14, hy: -80, ang: -0.35 };
  if (Math.abs(h.vx) > 40) return { hx: 6, hy: -64, ang: 2.75 };
  return { hx: 16, hy: -68, ang: -0.85 + Math.sin(G.time * 2) * 0.04 };
}
function drawKatana(hx, hy, ang, len, P) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  line(hx - dx * 20, hy - dy * 20, hx + dx * 4, hy + dy * 4, P.handle, 5);
  ell(hx + dx * 5, hy + dy * 5, 3, 7, P.tsuba, ang);
  ctx.lineCap = 'butt';
  ctx.strokeStyle = col(P.blade); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(hx + dx * 7, hy + dy * 7);
  ctx.quadraticCurveTo(hx + dx * len * 0.6 - dy * 3, hy + dy * len * 0.6 + dx * 3, hx + dx * len, hy + dy * len); ctx.stroke();
  ctx.strokeStyle = col(P.bladeEdge); ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(hx + dx * 9 + dy * 1.5, hy + dy * 9 - dx * 1.5); ctx.lineTo(hx + dx * len, hy + dy * len); ctx.stroke();
}
function drawHero(h, opts = {}) {
  const P = PAL.hero;
  ctx.save();
  ctx.translate(opts.sx !== undefined ? opts.sx : h.x - G.camX, opts.sy !== undefined ? opts.sy : h.y);
  if (opts.scale) ctx.scale(opts.scale, opts.scale);
  ctx.scale(h.face, 1);
  if (h.dead) {
    ctx.rotate(-Math.min(1, h.deadT * 2.2) * 1.35);
    ctx.globalAlpha = h.deadT > 1.6 ? Math.max(0, 1 - (h.deadT - 1.6)) : 1;
  } else if (h.inv > 0 && h.hurtT <= 0 && Math.floor(G.time * 18) % 2) ctx.globalAlpha = 0.5;
  PAINT = opts.sil || null;
  const pose = heroPose(h);
  const crouch = h.focusing ? 9 : (h.blocking ? 4 : 0);
  const run = Math.abs(h.vx) > 40 && h.onGround && !h.dead;
  const s = run ? Math.sin(h.runPhase) : 0;
  const air = !h.onGround && !h.dead;
  // legs (hakama)
  const hip = -54 + crouch;
  const lx = run ? s * 17 : (h.focusing ? -16 : -6);
  const rx = run ? -s * 17 : (h.focusing ? 18 : 9);
  const ly = air ? -20 : 0, ry = air ? -26 : 0;
  poly([-10, hip, 5, hip, lx + 7, ly - 2, lx - 13, ly - 2], P.hakamaDark);
  rectF(lx - 11, ly - 5, 19, 5, P.sandal);
  ctx.save(); ctx.translate(0, crouch);
  // headband tails (stay red in silhouette)
  const savedPaint = PAINT; PAINT = null;
  drawTails(-10, -114, 36, opts.sil ? '#c8323c' : P.band);
  PAINT = savedPaint;
  // back arm
  line(-4, -88, pose.hx - 3, pose.hy - crouch + 2, P.giDark, 9);
  ctx.restore();
  poly([-5, hip, 13, hip, rx + 13, ry - 2, rx - 7, ry - 2], P.hakama);
  rectF(rx - 7, ry - 5, 19, 5, P.sandal);
  ctx.save(); ctx.translate(0, crouch);
  // torso
  poly([-14, -50, 14, -50, 17, -92, -13, -94], P.gi);
  poly([-1, -93, 9, -93, 4, -79], P.under);
  rectF(-15, -57, 30, 8, P.sash);
  poly([-14, -53, -24, -38, -18, -36, -10, -50], P.sash);
  // head
  rectF(-3, -101, 8, 9, P.skin);
  poly([-8, -98, 8, -98, 11, -104, 11, -114, 4, -120, -7, -119, -10, -108], P.skin);
  poly([11, -108, 13.5, -104, 10, -104], P.skinShadow);
  poly([-11, -104, -11, -117, -3, -123, 7, -122, 12, -115, 4, -117, -4, -114, -6, -104], P.hair);
  ell(-1, -127, 5, 5, P.hair);
  rectF(-3, -123, 5, 3, P.under);
  poly([-11, -117, 12, -118, 12, -114, -11, -113], P.band);
  rectF(4, -109.5, 4.5, 1.8, '#1a1414');
  rectF(3, -112.5, 7, 1.3, P.hair);
  ctx.restore();
  // arms + sword (in crouched space)
  ctx.save(); ctx.translate(0, crouch);
  const hx = pose.hx, hy = pose.hy - crouch;
  if (pose.sheathed) {
    line(12, -54, -62, -30, '#2a1a16', 7);
    rectF(-66, -33, 6, 6, '#c9a050');
    line(12, -54, 30, -60, P.handle, 5);
    ell(12, -54, 3, 7, P.tsuba, -0.3);
    line(4, -88, 26, -60, P.gi, 10);
    ell(26, -60, 5, 5, P.skin);
  } else {
    const len = h.atk && h.atk.step === 2 ? 90 : 78;
    if (pose.arc && pose.k > 0.02 && pose.p < 0.85 && !opts.sil) {
      const [a0] = pose.arc, cw = pose.arc[1] > a0;
      ctx.save(); ctx.globalAlpha = 0.65 * (1 - pose.p);
      ctx.fillStyle = '#ffffff'; ctx.beginPath();
      ctx.arc(hx, hy, len + 12, a0, pose.ang, !cw);
      ctx.arc(hx, hy, 26, pose.ang, a0, cw);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    drawKatana(hx, hy, pose.ang, len, P);
    line(4, -88, hx, hy, P.gi, 10);
    ell(hx, hy, 5, 5, P.skin);
  }
  ctx.restore();
  PAINT = null;
  ctx.restore();
}

function weaponAngle(b, idle = 0.55) {
  if (b.state === 'windup') return -2.3 + Math.sin(b.anim * 40) * 0.04;
  if (b.state === 'attack' && b.atk) {
    const a = b.atk;
    if (a.type === 'melee' || a.type === 'whip') return lerp(-2.3, 0.75, ease.out(clamp(b.t / 0.16, 0, 1)));
    if (a.type === 'dash') return 0.05;
    if (a.type === 'dive') return 1.3;
    return -0.6;
  }
  if (b.state === 'recover') return 0.95;
  if (b.state === 'stun' || b.state === 'dying') return 1.7;
  return idle + Math.sin(b.anim * 2) * 0.05;
}
function smear(hx, hy, b, len) {
  if (!(b.state === 'attack' && b.atk && b.atk.type === 'melee' && b.t < 0.22)) return;
  const cur = weaponAngle(b);
  ctx.save(); ctx.globalAlpha = 0.55 * (1 - b.t / 0.22);
  ctx.fillStyle = '#ffffff'; ctx.beginPath();
  ctx.arc(hx, hy, len + 10, -2.3, cur, false); ctx.arc(hx, hy, 30, cur, -2.3, true);
  ctx.closePath(); ctx.fill(); ctx.restore();
}

// ---------- minions ----------
function drawMinion(e) {
  ctx.save();
  ctx.translate(e.x - G.camX, e.y);
  ctx.scale(e.face, 1);
  FLASH = e.flash > 0;
  if (e.doomed > 0) ctx.translate(Math.sin(G.time * 80) * 2, 0);
  const t = e.anim, walk = Math.abs(e.vx) > 20 ? Math.sin(t * 12) : 0;
  const eye = e.tell ? '#ffffff' : '#ff3b3b';
  if (e.type === 'drone') {
    const body = '#2c2f3a', plate = '#4a5064', dark = '#1a1c24';
    poly([-8, -50, 2, -50, -4 + walk * 10, 0, -14 + walk * 10, 0], dark);
    poly([-1, -50, 9, -50, 12 - walk * 10, 0, 2 - walk * 10, 0], body);
    poly([-20, -94, 21, -94, 9, -50, -9, -50], body);
    poly([-15, -90, 16, -90, 6, -62, -6, -62], plate);
    poly([-10, -114, 13, -114, 15, -98, -10, -96], body);
    rectF(1, -109, 14, 4, eye);
    line(-6, -114, -10, -126, dark, 2);
    const aa = e.state === 'windup' ? -2.2 : e.state === 'attack' ? 0.3 : e.state === 'stun' ? 1.8 : 0.9;
    const hx = 6 + Math.cos(aa) * 24, hy = -86 + Math.sin(aa) * 24;
    line(6, -86, hx, hy, plate, 7);
    line(hx, hy, hx + Math.cos(aa + 0.5) * 50, hy + Math.sin(aa + 0.5) * 50, '#c9d2dc', 4);
  } else if (e.type === 'gunner') {
    const bob = Math.sin(t * 4) * 5, y0 = -e.hover - 28 + bob;
    ctx.globalAlpha = 0.5 + Math.random() * 0.3;
    poly([-10, y0 + 20, 10, y0 + 20, 0, y0 + 46 + Math.random() * 10], '#6ad8ff');
    ctx.globalAlpha = 1;
    ell(0, y0, 26, 18, '#3a3f4f');
    ell(0, y0 - 12, 16, 10, '#4f5668');
    ell(10, y0 - 2, 6, 6, eye);
    rectF(10, y0 + 6, 26, 6, '#252833');
    rectF(-30, y0 - 3, 14, 4, '#252833'); rectF(16, y0 - 3, 0, 0, '#000');
  } else {
    const body = '#4a4f5e', dark = '#2c303b', plate = '#6b7286';
    poly([-26, -60, -6, -60, -10 + walk * 8, 0, -32 + walk * 8, 0], dark);
    poly([4, -60, 26, -60, 30 - walk * 8, 0, 8 - walk * 8, 0], body);
    poly([-36, -126, 38, -126, 30, -58, -30, -58], body);
    poly([-26, -118, 28, -118, 22, -76, -22, -76], plate);
    poly([-12, -140, 16, -140, 18, -124, -12, -124], dark);
    rectF(2, -135, 14, 5, eye);
    poly([-50, -130, -24, -134, -26, -106, -48, -108], dark);
    const aa = e.state === 'windup' ? -2.0 : e.state === 'attack' ? lerp(-2.0, 0.9, ease.out(clamp(e.t / 0.2, 0, 1))) : 1.2;
    const hx = 28 + Math.cos(aa) * 34, hy = -112 + Math.sin(aa) * 34;
    line(28, -112, hx, hy, dark, 13);
    const mx = hx + Math.cos(aa) * 40, my = hy + Math.sin(aa) * 40;
    line(hx, hy, mx, my, '#3a3530', 6);
    ctx.save(); ctx.translate(mx, my); ctx.rotate(aa); rectF(-6, -20, 26, 40, '#5a5248'); ctx.restore();
  }
  FLASH = false;
  ctx.restore();
  if (e.tell) {
    const M = MINIONS[e.type];
    G.glints.push({ x: e.x + e.face * M.glint[0], y: e.y + M.glint[1] });
  }
}

// ---------- bosses ----------
function drawRonin(b) {
  const t = b.anim, walk = Math.abs(b.vx) > 20 ? Math.sin(t * 10) : 0;
  const A = '#5d6b7c', D = '#2f3742', L = '#8796a8', R = '#8e2b2b', G1 = '#d9a93a';
  poly([-18, -128, 6, -128, -42 + Math.sin(t * 3) * 6, -22, -66 + Math.sin(t * 3 + 1) * 10, -12], R);
  poly([-16, -64, -2, -64, -6 + walk * 12, 0, -22 + walk * 12, 0], D);
  poly([2, -64, 16, -64, 20 - walk * 12, 0, 4 - walk * 12, 0], A);
  poly([-28, -74, 28, -74, 34, -40, -32, -40], D);
  for (let i = 0; i < 3; i++) rectF(-30 + i * 2, -66 + i * 9, 60 - i * 4, 3, L);
  poly([-24, -124, 27, -124, 23, -72, -22, -72], A);
  poly([-16, -118, 19, -118, 15, -90, -13, -90], L);
  poly([-36, -128, -14, -128, -16, -98, -40, -102], D);
  poly([-13, -152, 15, -152, 17, -128, -13, -126], D);
  poly([-3, -152, -20, -176, 0, -160, 18, -178, 5, -152], G1);
  rectF(-1, -143, 18, 5, b.tell ? '#ffffff' : '#ff3030');
  const ang = weaponAngle(b);
  const hx = 12 + Math.cos(ang) * 30, hy = -112 + Math.sin(ang) * 30;
  smear(hx, hy, b, 120);
  line(12, -114, hx, hy, D, 11);
  const dx = Math.cos(ang), dy = Math.sin(ang);
  line(hx - dx * 22, hy - dy * 22, hx, hy, '#1b1b22', 6);
  line(hx, hy, hx + dx * 126, hy + dy * 126, '#d5dde6', 5);
  ell(hx, hy, 4, 9, G1, ang);
}
function drawKessa(b) {
  const t = b.anim, walk = Math.abs(b.vx) > 20 ? Math.sin(t * 11) : 0;
  const coat = '#2f6f73', coatD = '#1e4a4e', skin = '#c98a6a', hair = '#3a2240', gog = '#f2b636', boot = '#2a1d1a';
  const flying = b.fly;
  rectF(-30, -118, 16, 42, '#5b5f66'); rectF(-28, -78, 12, 6, '#3a3d42');
  if (flying || (b.state === 'attack' && b.atk && b.atk.type === 'dive')) {
    ctx.globalAlpha = 0.85;
    poly([-28, -72, -16, -72, -22, -40 - Math.random() * 30], '#ffb347');
    ctx.globalAlpha = 1;
  }
  poly([-24, -126, -8, -130, -44 + Math.sin(t * 6) * 6, -96, -40, -90], hair);
  poly([-10, -66, 2, -66, -2 + walk * 12, 0, -14 + walk * 12, 0], boot);
  poly([0, -66, 12, -66, 14 - walk * 12, 0, 2 - walk * 12, 0], boot);
  const fl = Math.sin(t * 5) * 6;
  poly([-16, -116, 18, -116, 26, -26, 4, -32, -6, -24 + fl, -30 - fl, -28], coat);
  poly([-6, -114, 10, -114, 6, -60, -4, -60], coatD);
  rectF(-14, -72, 30, 6, '#6b3a1f');
  rectF(-3, -124, 7, 9, skin);
  poly([-9, -124, 9, -124, 12, -132, 10, -142, 2, -146, -9, -144, -11, -134], skin);
  poly([-12, -132, -12, -146, -2, -151, 9, -148, 12, -140, 2, -142, -6, -138, -8, -128], hair);
  ell(-2, -144, 6, 5, gog); ell(8, -144, 6, 5, gog);
  rectF(5, -136, 4, 2, '#1a0f1e');
  const ang = weaponAngle(b, 0.9);
  const hx = 8 + Math.cos(ang) * 26, hy = -108 + Math.sin(ang) * 26;
  line(6, -110, hx, hy, coat, 9);
  ell(hx, hy, 4, 4, skin);
  line(hx - 6, hy, hx + 8, hy, '#4a2a14', 4);
  ctx.strokeStyle = col('#8a4a24'); ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (b.state === 'windup' && b.atk && b.atk.type === 'whip') {
    ctx.beginPath(); ctx.arc(hx, hy - 36, 28, b.anim * 14, b.anim * 14 + 4.8); ctx.stroke();
  } else if (b.state === 'attack' && b.atk && b.atk.type === 'whip') {
    const k = ease.out(clamp(b.t / 0.12, 0, 1)) * (b.t > 0.26 ? Math.max(0, 1 - (b.t - 0.26) * 8) : 1);
    ctx.beginPath(); ctx.moveTo(hx, hy);
    for (let i = 1; i <= 16; i++) { const u = i / 16; ctx.lineTo(hx + u * b.atk.reach * k, hy + 20 * u + Math.sin(u * 10 - b.t * 40) * 8 * u); }
    ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx - 10, hy + 40, hx - 24, hy + 60); ctx.stroke();
  }
}
function drawGrimtusk(b) {
  const t = b.anim, walk = Math.abs(b.vx) > 20 ? Math.sin(t * 9) : 0;
  const fur = '#6b4630', furD = '#4e3222', snout = '#9a6b4a', tusk = '#f1e6c8', arm = '#8a2a1f', armD = '#5e1c15';
  if (b.state === 'attack' && b.atk && b.atk.type === 'dash') ctx.rotate(0.18);
  poly([-30, -62, -6, -62, -10 + walk * 10, 0, -36 + walk * 10, 0], furD);
  poly([6, -62, 30, -62, 34 - walk * 10, 0, 10 - walk * 10, 0], fur);
  rectF(-38, -6, 30, 6, '#2a1a12'); rectF(6, -6, 30, 6, '#2a1a12');
  poly([-46, -130, 44, -130, 40, -56, -42, -56], fur);
  poly([-40, -120, 38, -120, 34, -66, -36, -66], armD);
  for (let i = 0; i < 4; i++) rectF(-36, -112 + i * 12, 70, 8, arm);
  poly([-52, -140, -20, -146, -18, -112, -54, -114], armD);
  for (let i = 0; i < 6; i++) poly([-30 + i * 10, -140, -26 + i * 10, -160 - (i % 2) * 8, -20 + i * 10, -140], furD);
  poly([-10, -158, 26, -154, 50, -134, 48, -118, 20, -112, -6, -120], fur);
  poly([30, -140, 58, -136, 60, -118, 34, -116], snout);
  ell(54, -128, 2.5, 3, '#2a1a12');
  poly([36, -118, 44, -116, 40, -146, 34, -138], tusk);
  poly([-6, -158, 4, -170, 8, -154], furD);
  ell(18, -142, 4, 3, b.tell ? '#ffffff' : '#ffd24a');
  rectF(10, -149, 16, 3, '#2a1a12');
  const ang = weaponAngle(b, 0.9);
  const hx = 30 + Math.cos(ang) * 36, hy = -118 + Math.sin(ang) * 36;
  smear(hx, hy, b, 110);
  line(30, -118, hx, hy, fur, 16);
  const dx = Math.cos(ang), dy = Math.sin(ang);
  line(hx - dx * 10, hy - dy * 10, hx + dx * 50, hy + dy * 50, '#3a2a20', 7);
  ctx.save(); ctx.translate(hx + dx * 70, hy + dy * 70); ctx.rotate(ang);
  poly([-24, -16, 40, -24, 44, 24, -24, 16], '#3a2a20');
  for (let i = 0; i < 4; i++) poly([-12 + i * 16, -18, -6 + i * 16, -30, 0 + i * 16, -19], '#bfb6a8');
  ctx.restore();
}
function drawHydra(b) {
  const t = b.anim;
  const body = '#3f7d5c', belly = '#a8d08d', dark = '#2c5a41';
  for (const side of [-1, 1]) {
    const sw = Math.sin(t * 1.6 + side) * 14;
    ctx.save(); ctx.globalAlpha = 0.9;
    for (let i = 0; i < 8; i++) {
      const u = i / 7;
      ell(-30 * side - 30 + side * 40 * u + sw * u, -u * 150, 18 - u * 6, 18 - u * 6, dark);
    }
    ell(-30 * side - 30 + side * 40 + sw + 12, -156, 20, 12, dark);
    ctx.restore();
  }
  ell(-20, -10, 70, 22, dark); ell(10, -18, 54, 20, body);
  let hx = 46 + Math.sin(t * 2) * 10, hy = -166 + Math.cos(t * 1.7) * 8;
  let jaw = 0.1;
  if (b.state === 'windup') { hx -= 30; hy -= 14; jaw = 0.5; }
  if (b.state === 'attack' && b.atk && b.atk.type === 'whip') {
    const k = ease.out(clamp(b.t / 0.12, 0, 1)) * (b.t > 0.24 ? Math.max(0, 1 - (b.t - 0.24) * 7) : 1);
    hx += (b.atk.reach - 60) * k; hy += 110 * k; jaw = 0.8;
  }
  if (b.state === 'attack' && b.atk && b.atk.type === 'projectile') jaw = 0.9;
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    const x = lerp(0, hx, u) + Math.sin(u * 3.2 + t * 2) * 26 * (1 - u) * (1 - Math.abs(u - 0.5));
    const y = lerp(-20, hy, u);
    ell(x, y, 26 - u * 10, 26 - u * 10, body);
    ell(x + 6, y + 4, 14 - u * 6, 12 - u * 5, belly);
  }
  ctx.save(); ctx.translate(hx, hy);
  poly([-18, -16, 30, -14, 62, -2, 60, 6, 12, 10, -18, 10], body);
  ctx.save(); ctx.rotate(jaw * 0.5);
  poly([-12, 6, 56, 4, 50, 18, -10, 20], dark);
  ctx.restore();
  poly([-16, -16, -34, -32, -6, -18], dark); poly([2, -16, -10, -36, 14, -16], dark);
  ell(16, -6, 7, 5, b.tell ? '#ffffff' : '#e6d35a'); ell(17, -6, 1.5, 4.5, '#141400');
  ctx.restore();
}
function drawShogun(b) {
  const t = b.anim, bob = -18 + Math.sin(t * 2) * 6;
  ctx.translate(0, bob);
  const robe = '#4d4545', robeD = '#332d2d', ember = '#ff7a2a', armor = '#2a2424', mask = '#ddd3c4';
  const pts = [-34, -110, 36, -110, 46, -6];
  for (let i = 0; i <= 8; i++) pts.push(46 - i * 11.5, (i % 2 ? -18 : 0) + Math.sin(t * 6 + i) * 4);
  pts.push(-46, -6);
  poly(pts, robe);
  for (let i = 0; i < 8; i++) poly([46 - i * 11.5, (i % 2 ? -18 : 0) + Math.sin(t * 6 + i) * 4, 46 - (i + 1) * 11.5, ((i + 1) % 2 ? -18 : 0) + Math.sin(t * 6 + i + 1) * 4, 40 - i * 11.5, -12], ember);
  poly([-10, -110, 12, -110, 6, -10, -6, -10], robeD);
  poly([-50, -132, -10, -138, -12, -100, -56, -96], armor);
  poly([14, -138, 52, -132, 56, -96, 12, -100], armor);
  rectF(-48, -110, 38, 4, ember); rectF(14, -110, 38, 4, ember);
  poly([-12, -142, 14, -142, 16, -120, 2, -112, -12, -120], mask);
  rectF(-7, -134, 8, 3, b.tell ? '#ffffff' : ember); rectF(5, -134, 8, 3, b.tell ? '#ffffff' : ember);
  poly([-4, -126, 6, -126, 1, -118], '#a03020');
  poly([-12, -142, 14, -142, 10, -188, -6, -184], '#121014');
  rectF(-12, -146, 26, 5, '#121014');
  const ang = weaponAngle(b, 0.7);
  const hx = 14 + Math.cos(ang) * 30, hy = -114 + Math.sin(ang) * 30;
  smear(hx, hy, b, 120);
  line(14, -116, hx, hy, robe, 12);
  const dx = Math.cos(ang), dy = Math.sin(ang);
  line(hx - dx * 20, hy - dy * 20, hx, hy, '#121014', 6);
  line(hx, hy, hx + dx * 120, hy + dy * 120, '#3a3030', 6);
  line(hx + dx * 10 + dy * 3, hy + dy * 10 - dx * 3, hx + dx * 120, hy + dy * 120, ember, 2);
}
function drawBoss(b) {
  if (b.alpha <= 0.02) return;
  ctx.save();
  ctx.translate(b.x - G.camX, b.y);
  ctx.globalAlpha = b.alpha;
  if (b.state === 'dying') { ctx.translate(Math.sin(G.time * 90) * 3, 0); FLASH = Math.floor(G.time * 14) % 2 === 0; }
  else FLASH = b.flash > 0;
  if (b.state === 'stun') ctx.rotate(Math.sin(G.time * 10) * 0.03);
  ctx.scale(b.face, 1);
  b.def.draw(b);
  FLASH = false;
  ctx.restore();
  if (b.state === 'stun') {
    for (let i = 0; i < 3; i++) {
      const a = G.time * 5 + i * 2.1;
      star(b.x - G.camX + Math.cos(a) * 30, b.y - b.h - 20 + Math.sin(a) * 8, 7, '#ffe08a', a);
    }
  }
  if (b.tell) {
    const gy = b.def.glint[1] + (b.def.float ? -18 : 0);
    G.glints.push({ x: b.x + b.face * b.def.glint[0], y: b.y + gy, big: true });
  }
}

// ---------- cages & villagers ----------
function drawVillager(x, y, robe, cheer, face) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  poly([-10, -34, 10, -34, 13, 0, -13, 0], robe);
  rectF(-3, -40, 7, 7, '#e8c19a');
  if (cheer) { line(-8, -30, -16, -50, robe, 5); line(8, -30, 16, -50, robe, 5); }
  else { line(6, -30, 12, -16, robe, 5); }
  poly([-22, -38, 22, -38, 0, -54], '#d9b56a');
  ctx.restore();
}
function drawCage(c) {
  if (c.broken) return;
  const x = c.x - G.camX + Math.sin(G.time * 60) * c.shake * 10, y = c.y;
  rectF(x - 40, y - 100, 80, 100, 'rgba(20,14,10,0.35)');
  drawVillager(x, y - 6, c.robe, false, -1);
  for (let i = 0; i < 7; i++) rectF(x - 38 + i * 12.5, y - 98, 5, 96, '#9a7a42');
  rectF(x - 44, y - 104, 88, 9, '#6b4f2a'); rectF(x - 44, y - 8, 88, 9, '#6b4f2a');
  rectF(x - 8, y - 70, 16, 5, '#c9a35a');
  if (Math.sin(G.time * 4 + c.x) > 0.6) text('!', x, y - 122, 26, '#ffe08a', 'center', FT);
}

// ---------- projectiles, particles, fx ----------
function drawProjectiles() {
  for (const p of G.projectiles) {
    const x = p.x - G.camX;
    if (p.kind === 'shock') {
      const d = Math.sign(p.vx);
      poly([x - d * 30, GROUND + 2, x + d * 16, GROUND + 2, x, GROUND - 26], hexA('#ffffff', 0.8));
      poly([x - d * 40, GROUND + 2, x - d * 4, GROUND + 2, x - d * 12, GROUND - 16], hexA(STAGES[G.stageIdx].groundTop, 0.9));
      continue;
    }
    const c = p.owner === 'hero' ? '#9fe8ff' : p.color;
    const a = Math.atan2(p.vy, p.vx);
    ell(x, p.y, p.r * 2.4, p.r * 1.3, hexA(c, 0.35), a);
    ell(x, p.y, p.r * 1.6, p.r * 0.8, c, a);
    ell(x, p.y, p.r * 0.7, p.r * 0.45, '#ffffff', a);
  }
}
function drawParticles() {
  for (const p of G.particles) {
    const x = p.x - G.camX, k = 1 - p.t / p.life;
    switch (p.type) {
      case 'spark': line(x, p.y, x - p.vx * 0.025, p.y - p.vy * 0.025, p.color, 2); break;
      case 'chip': ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, p.y); ctx.rotate(p.rot); rectF(-p.size / 2, -p.size / 4, p.size, p.size / 2, p.color); ctx.restore(); break;
      case 'piece': {
        ctx.save(); ctx.globalAlpha = Math.min(1, k * 2.5); ctx.translate(x, p.y); ctx.rotate(p.rot);
        const s = p.size, q = p.pts;
        poly([q[0] * s, q[1] * s, q[2] * s, q[3] * s, q[4] * s, q[5] * s], p.color);
        ctx.restore(); break;
      }
      case 'smoke': ctx.save(); ctx.globalAlpha = k; ell(x, p.y, p.size * (1.6 - k), p.size * (1.6 - k), p.color); ctx.restore(); break;
      case 'ember': ctx.save(); ctx.globalAlpha = k; ell(x, p.y, p.size, p.size, p.color); ctx.restore(); break;
      case 'ring':
        ctx.save(); ctx.globalAlpha = k * 0.8; ctx.strokeStyle = p.color; ctx.lineWidth = 3 * k + 1;
        ctx.beginPath(); ctx.arc(x, p.y, p.size * (1 - k * 0.8), 0, Math.PI * 2); ctx.stroke(); ctx.restore(); break;
    }
  }
}
function drawSlashFx() {
  for (const f of G.slashFx) {
    const k = f.t / f.life, x1 = f.x1 - G.camX, x2 = f.x2 - G.camX;
    const a = 1 - k, wdt = 10 * (1 - k) + 1;
    ctx.save(); ctx.globalAlpha = a;
    poly([x1, f.y, x2, f.y - wdt, x2 + Math.sign(x2 - x1) * 40, f.y, x2, f.y + wdt], '#ffffff');
    ctx.globalAlpha = a * 0.4;
    poly([x1, f.y, x2, f.y - wdt * 3, x2, f.y + wdt * 3], '#ff4040');
    ctx.restore();
  }
}
function drawGlints() {
  for (const g of G.glints) {
    const x = g.x - G.camX, p = 0.75 + Math.sin(G.time * 30) * 0.25, r = (g.big ? 26 : 18) * p;
    ell(x, g.y, r * 1.2, r * 1.2, 'rgba(255,40,40,0.35)');
    star(x, g.y, r * 1.5, '#ff2e2e', G.time * 2);
    star(x, g.y, r, '#ffffff', -G.time * 2 + 0.4);
  }
}
function drawFloaters() {
  for (const f of G.floaters) {
    const a = 1 - Math.max(0, (f.t - f.life * 0.6) / (f.life * 0.4));
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = `${f.size}px ${FT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,8,12,0.85)'; ctx.strokeText(f.str, f.x - G.camX, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.str, f.x - G.camX, f.y);
    ctx.restore();
  }
}

// ---------- film grain, vignette ----------
const grainCanvas = document.createElement('canvas');
grainCanvas.width = grainCanvas.height = 256;
(() => {
  const g = grainCanvas.getContext('2d'), img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = Math.random() < 0.5 ? 255 : 0;
  }
  g.putImageData(img, 0, 0);
})();
const grainPattern = ctx.createPattern(grainCanvas, 'repeat');
const vignette = document.createElement('canvas');
vignette.width = W; vignette.height = H;
(() => {
  const g = vignette.getContext('2d');
  const grd = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(10,5,15,0.55)');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
})();
function drawGrain(alpha = 0.06) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.translate(-Math.random() * 256, -Math.random() * 256);
  ctx.fillStyle = grainPattern; ctx.fillRect(0, 0, W + 256, H + 256);
  ctx.restore();
}
function desaturate(amount, tint = 'rgba(10,10,20,0.22)') {
  ctx.save();
  ctx.globalCompositeOperation = 'saturation';
  ctx.globalAlpha = amount; ctx.fillStyle = '#808080'; ctx.fillRect(-50, -50, W + 100, H + 100);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = tint; ctx.fillRect(-50, -50, W + 100, H + 100);
  ctx.restore();
}

// ============================================================
// 15. RENDERER — HUD, banners, letterbox
// ============================================================
function drawLetterbox() {
  rectF(0, 0, W, BAR, '#0b090d');
  rectF(0, H - BAR, W, BAR, '#0b090d');
}
function bar(x, y, w, h, frac, color, bg = '#2a2228') {
  rectF(x, y, w, h, bg);
  rectF(x, y, w * clamp(frac, 0, 1), h, color);
  rectF(x, y, w * clamp(frac, 0, 1), Math.max(1, h * 0.3), 'rgba(255,255,255,0.25)');
}
function drawHUD() {
  const h = G.hero, S = STAGES[G.stageIdx];
  text('LIFE', 22, 19, 14, PAL.cream);
  bar(64, 12, 250, 13, h.hp / CONFIG.hero.hp, h.hp < 30 && Math.floor(G.time * 6) % 2 ? '#ff6b5a' : PAL.red);
  text('FOCUS', 22, 39, 12, '#bfe9ff');
  const fReady = h.focus >= CONFIG.focus.min;
  bar(64, 34, 250, 8, h.focus / CONFIG.focus.max, h.focusing ? '#ffffff' : fReady ? '#8fdcff' : '#4b6a7a');
  for (let i = 0; i < Math.max(0, G.lives); i++) { ctx.save(); ctx.translate(340 + i * 24, 27); ctx.rotate(Math.PI / 4); rectF(-6, -6, 12, 12, PAL.red); ctx.restore(); }
  text(`${S.sub.toUpperCase()} · ${S.name}`, W / 2, 28, 18, PAL.cream, 'center', FT);
  text('SCORE ' + String(G.score).padStart(7, '0'), W - 22, 20, 22, PAL.cream, 'right');
  text('BEST ' + String(G.hi).padStart(7, '0'), W - 22, 42, 13, '#a8987c', 'right');
  if (Sound.muted) text('♪ OFF', W - 200, 42, 13, '#a8987c', 'right');
  const by = H - BAR;
  const b = G.boss;
  if (b && (G.phase === 'boss' || G.phase === 'bossDead' || (G.phase === 'bossIntro' && G.introT > 1.8))) {
    text(b.def.name, 22, by + 28, 18, b.phase === 2 ? '#ff6b4a' : PAL.cream, 'left', FT);
    const bx = 330, bw = 600;
    bar(bx, by + 21, bw, 14, b.hp / b.maxHp, b.phase === 2 ? '#ff4d2e' : '#d9a93a');
    rectF(bx + bw / 2 - 1, by + 17, 2, 22, PAL.cream);
  } else {
    text('J slash  ·  K block (tap = parry)  ·  hold SHIFT focus, then slash on the red glint  ·  SPACE jump', 22, by + 28, 14, '#8f8270');
  }
  if (G.combo >= 3) {
    const mult = 1 + Math.min(4, Math.floor(G.combo / 5)) * 0.5;
    text(`${G.combo} HITS`, W - 22, by + 22, 22, '#ffe08a', 'right', FT);
    text(`×${mult.toFixed(1)}`, W - 22, by + 44, 14, PAL.cream, 'right');
  } else {
    text(`FREED ${G.freed}/${G.cagesTotal}`, W - 22, by + 28, 16, '#ffe08a', 'right');
  }
  if (G.goT > 0 && Math.floor(G.time * 4) % 2 === 0) {
    text('GO ▶', W - 70, H / 2 - 40, 48, PAL.cream, 'right', FT);
  }
}
function drawBanner() {
  const bn = G.banner;
  if (!bn) return;
  const t = bn.t, a = Math.min(1, t / 0.3) * Math.min(1, (bn.dur - t) / 0.5);
  const grow = ease.out(clamp(t / 0.5, 0, 1));
  ctx.save(); ctx.globalAlpha = a;
  if (bn.boss) {
    const y = H * 0.3;
    brush(W * 0.32, y - 50, W * 0.64 * grow, 100, 'rgba(12,8,12,0.88)', 99);
    text(bn.title, W * 0.94, y - 6, 44, PAL.cream, 'right', FT, Math.min(1, t * 2));
    text(bn.sub, W * 0.94, y + 32, 18, '#ff6b5a', 'right', FB, Math.min(1, t * 2));
  } else {
    const y = H * 0.34;
    brush(-30, y - 54, W * 0.6 * grow, 108, 'rgba(12,8,12,0.85)', 7);
    text(bn.sub.toUpperCase(), 70, y - 26, 18, '#ff6b5a', 'left', FB, Math.min(1, t * 2));
    text(bn.title, 70, y + 12, 46, PAL.cream, 'left', FT, Math.min(1, t * 2));
  }
  ctx.restore();
}

// ============================================================
// 16. CINEMATIC — split-screen defeat
// ============================================================
function startCinematic(b) {
  G.state = 'cine';
  G.cine = { t: 0, def: b.def, fired: {} };
  G.boss = null;
  G.enemies = []; G.projectiles = [];
  Sound.wind(0.7);
}
function cineOnce(c, key, at, fn) { if (c.t >= at && !c.fired[key]) { c.fired[key] = true; fn(); } }
function updateCine(dt) {
  const c = G.cine;
  c.t = isNaN(DEBUG_T) ? c.t + dt : DEBUG_T;
  cineOnce(c, 'in', 0, () => Sound.swish(0.5));
  cineOnce(c, 'wipe', 0.55, () => Sound.wipe(1.8));
  cineOnce(c, 'puzzle', 0.9, () => Sound.puzzled());
  cineOnce(c, 'breath', 1.45, () => Sound.breath());
  cineOnce(c, 'ting', 2.42, () => Sound.ting());
  cineOnce(c, 'sheathe', 2.6, () => Sound.sheathe());
  cineOnce(c, 'crack', 2.95, () => Sound.crack());
  cineOnce(c, 'shatter', 3.35, () => Sound.shatter());
  cineOnce(c, 'sting', 3.9, () => Sound.sting());
  if (c.t > 6.6 || (c.t > 1.2 && confirmPressed())) endCinematic();
}
function endCinematic() {
  const c = G.cine;
  if (DEBUG_CINE) { G.cine = { t: 0, def: c.def, fired: {} }; return; }
  G.cine = null;
  if (G.stageIdx < STAGES.length - 1) {
    G.state = 'clear'; G.clearT = 0;
    G.clearBonus = G.freed * 1000 + Math.round(G.hero.hp) * 10;
    G.score += G.clearBonus; if (G.score > G.hi) G.hi = G.score;
    saveHi();
    Sound.setMode('calm'); Sound.wind(0.3);
  } else {
    G.state = 'victory'; G.overT = 0;
    G.score += G.freed * 1000 + 10000; if (G.score > G.hi) G.hi = G.score;
    saveHi();
    Sound.setMode('calm'); Sound.wind(0.4);
  }
}
// --- hero close-up: calm, wiping the blade, small exhale, quiet smile ---
function heroEye(cx, cy, o, lookX, lookY) {
  if (o < 0.06) {
    ctx.strokeStyle = '#1a1414'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 22, cy - 3); ctx.quadraticCurveTo(cx, cy + 8, cx + 22, cy - 5); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + 18, cy - 2); ctx.lineTo(cx + 26, cy + 2); ctx.stroke();
    return;
  }
  ctx.save();
  ctx.beginPath(); ctx.moveTo(cx - 22, cy);
  ctx.quadraticCurveTo(cx, cy - 26 * o, cx + 22, cy - 3);
  ctx.quadraticCurveTo(cx, cy + 10 * o, cx - 22, cy);
  ctx.fillStyle = '#f3ede2'; ctx.fill(); ctx.clip();
  ell(cx + lookX, cy + lookY, 9, 9, '#3a2418');
  ell(cx + lookX, cy + lookY, 4.5, 4.5, '#0d0808');
  ell(cx + lookX + 3, cy + lookY - 3, 2, 2, '#ffffff');
  ctx.restore();
  ctx.strokeStyle = '#1a1414'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 24, cy + 1); ctx.quadraticCurveTo(cx, cy - 26 * o - 2, cx + 24, cy - 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,70,50,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(cx - 18, cy - 12 * o - 8); ctx.quadraticCurveTo(cx, cy - 26 * o - 10, cx + 18, cy - 14 * o - 10); ctx.stroke();
}
function ribbon(x, y, len, t, phase, color, wdt) {
  const top = [], bot = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const px = x - u * len, py = y + u * 70 + Math.sin(u * 5 - t * 9 + phase) * 22 * u;
    const w = wdt * (1 - u * 0.45);
    top.push([px, py - w / 2]); bot.unshift([px, py + w / 2]);
  }
  polyP(top.concat(bot), color);
}
function drawHeroCloseup(t) {
  const P = PAL.hero, S = STAGES[G.stageIdx], sc = getScene(G.stageIdx);
  const n = sc.bands.length, bh = H / n;
  for (let i = 0; i < n; i++) rectF(0, i * bh, 760, bh + 1, sc.bands[i]);
  ell(340, 300, 250, 250, hexA(S.sun.c, 0.35));
  for (let i = 0; i < 16; i++) {
    const y = BAR + 18 + (i * 41) % (H - 2 * BAR - 30);
    const x = ((i * 173 - t * 900 * (0.6 + (i % 3) * 0.3)) % 1000 + 1000) % 1000 - 160;
    rectF(x, y, 120 + (i % 4) * 50, 2, 'rgba(255,255,255,0.3)');
  }
  // leaves drifting through the frame
  for (let i = 0; i < 6; i++) {
    const lx = ((i * 211 - t * 420) % 900 + 900) % 900 - 60, ly = 120 + i * 80 + Math.sin(t * 3 + i) * 20;
    ell(lx, ly, 8, 3.5, ['#e8743c', '#c8323c', '#f2b84a'][i % 3], t * 3 + i);
  }
  ctx.save();
  const push = 1 + t * 0.012;
  ctx.translate(330, 380); ctx.scale(push, push); ctx.translate(-330, -380);
  // headband tails behind
  ribbon(214, 212, 300, t, 0, '#9e2530', 14);
  ribbon(214, 210, 260, t, 1.4, P.band, 13);
  // shoulders & gi
  poly([40, H, 110, 560, 230, 506, 300, 500, 420, 506, 540, 556, 640, H], P.gi);
  poly([255, 506, 345, 506, 300, 610], P.under);
  poly([230, 506, 256, 506, 302, 616, 284, 626], P.giDark);
  poly([344, 506, 372, 506, 318, 626, 300, 616], P.giDark);
  // neck
  poly([262, 398, 338, 398, 346, 512, 254, 512], P.skin);
  poly([262, 398, 300, 420, 340, 408, 342, 450, 262, 444], P.skinShadow);
  // hair back / sideburn
  polyP([[212, 240], [222, 206], [228, 300], [216, 344], [200, 300]], P.hair);
  // face
  polyP([[222, 205], [385, 195], [394, 260], [390, 320], [376, 368], [344, 404], [304, 420], [266, 404], [236, 366], [222, 300]], P.skin);
  polyP([[222, 205], [252, 210], [248, 300], [258, 370], [290, 412], [266, 404], [236, 366], [222, 300]], P.skinShadow);
  polyP([[385, 195], [394, 260], [390, 320], [376, 368], [368, 366], [382, 318], [386, 262], [376, 200]], P.skinLight);
  polyP([[266, 404], [304, 420], [344, 404], [330, 413], [304, 415]], P.skinShadow);
  ell(222, 300, 13, 26, P.skinShadow);
  // hair top
  polyP([[214, 240], [206, 185], [230, 145], [285, 122], [350, 126], [396, 155], [408, 200], [396, 214], [385, 196], [222, 206], [220, 240]], P.hair);
  // topknot
  ell(298, 108, 24, 19, P.hair); rectF(286, 118, 24, 8, P.under);
  // headband
  polyP([[216, 200], [392, 186], [396, 207], [218, 223]], P.band);
  polyP([[204, 206], [224, 200], [228, 222], [206, 226]], '#9e2530');
  // loose strands in wind
  for (let k = 0; k < 3; k++) {
    const sw = Math.sin(t * 7 + k) * 10;
    polyP([[236 + k * 10, 222], [244 + k * 10, 224], [226 + k * 6 + sw, 290 + k * 14], [222 + k * 6 + sw, 286 + k * 14]], P.hair);
  }
  // brows (calm)
  polyP([[250, 238], [298, 232], [300, 240], [254, 246]], P.hair);
  polyP([[322, 229], [368, 224], [370, 231], [324, 236]], P.hair);
  // eyes
  const clothP = ease.inOut(prog(t, 0.55, 2.35));
  const clothX = 120 + clothP * 520;
  let o = 0.42;
  if (t > 2.55) o = lerp(0.42, 0, prog(t, 2.55, 2.8));
  const lookX = clamp((clothX - 330) / 60, -5, 6), lookY = t < 2.4 ? 4 : 2;
  heroEye(276, 264, o, lookX, lookY);
  heroEye(346, 258, o, lookX, lookY);
  // nose
  polyP([[328, 262], [342, 318], [326, 327], [335, 316]], P.skinShadow);
  ell(331, 322, 4, 2.5, '#9a6a4a');
  // mouth: firm → press → exhale → calm → quiet smile
  const mx = 318, my = 364, dark = '#5a2a26';
  ctx.strokeStyle = dark; ctx.lineCap = 'round';
  if (t < 1.25) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(mx - 22, my); ctx.lineTo(mx + 22, my - 3); ctx.stroke(); }
  else if (t < 1.45) {
    ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(mx - 17, my); ctx.lineTo(mx + 17, my - 2); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(mx - 20, my - 4); ctx.lineTo(mx - 20, my + 4); ctx.stroke();
  } else if (t < 2.05) {
    const op = Math.sin(prog(t, 1.45, 2.05) * Math.PI);
    ell(mx + 4, my, 5 + 3 * op, 1.5 + 5 * op, dark);
  } else if (t < 2.7) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(mx - 22, my); ctx.lineTo(mx + 22, my - 3); ctx.stroke(); }
  else {
    const k = ease.out(prog(t, 2.7, 3.1));
    ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(mx - 22, my + 1);
    ctx.quadraticCurveTo(mx - 2, my + 2 + 5 * k, mx + 24, my - 3 - 9 * k); ctx.stroke();
    ctx.strokeStyle = hexA(P.skinShadow, k); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(mx + 30, my - 18); ctx.quadraticCurveTo(mx + 34, my - 8, mx + 30, my + 2); ctx.stroke();
  }
  // breath puffs
  for (let k = 0; k < 6; k++) {
    const age = t - (1.5 + k * 0.08);
    if (age > 0 && age < 1.2) {
      ctx.save(); ctx.globalAlpha = 0.35 * (1 - age / 1.2);
      ell(mx + 14 + age * 110 + k * 4, my - age * 14 + Math.sin(k) * 4, 4 + age * 16, 3 + age * 10, '#ffffff');
      ctx.restore();
    }
  }
  ctx.restore();
  // --- katana across the frame ---
  const sheath = t < 2.6 ? 0 : -ease.in(prog(t, 2.6, 2.88)) * 900;
  const bx0 = 70 + sheath, bx1 = 680 + sheath;
  const by = x => 592 - Math.pow((x - bx0) / (bx1 - bx0), 2) * 22;
  if (bx1 > -50) {
    // handle with wrap
    rectF(bx0 - 120, 584, 120, 16, P.handle);
    for (let k = 0; k < 6; k++) poly([bx0 - 112 + k * 19, 586, bx0 - 104 + k * 19, 592, bx0 - 112 + k * 19, 598, bx0 - 120 + k * 19, 592], '#e9e2d0');
    ell(bx0, 592, 8, 22, P.tsuba);
    // blade
    const top = [], bot = [];
    for (let k = 0; k <= 20; k++) { const x = lerp(bx0 + 6, bx1, k / 20), y = by(x); top.push([x, y - 7 + (k === 20 ? 6 : 0)]); bot.unshift([x, y + 7 - (k === 20 ? 7 : 0)]); }
    polyP(top.concat(bot), '#c9d3df');
    const edge = [];
    for (let k = 0; k <= 20; k++) { const x = lerp(bx0 + 6, bx1 - 6, k / 20); edge.push([x, by(x) + 1 + Math.sin(k * 1.7) * 1.5]); }
    for (let k = 20; k >= 0; k--) { const x = lerp(bx0 + 6, bx1 - 6, k / 20); edge.push([x, by(x) + 6]); }
    polyP(edge, '#f4f8fc');
    // oil smears not yet wiped
    for (const sx0 of [180, 262, 350, 432, 520, 598]) {
      const x = sx0 + sheath;
      if (sx0 > clothX + 8) poly([x - 22, by(x) - 4, x + 26, by(x) - 6, x + 18, by(x) + 3, x - 26, by(x) + 4], 'rgba(40,40,50,0.75)');
    }
    // gleam that follows the cloth
    if (t > 0.6 && t < 2.5) {
      ctx.save(); ctx.globalAlpha = 0.85;
      const gx = clothX - 34;
      poly([gx - 30, by(gx) - 5, gx + 10, by(gx) - 6, gx + 6, by(gx) + 2, gx - 34, by(gx) + 3], '#ffffff');
      ctx.restore();
    }
    // gripping hand
    polyP([[bx0 - 92, 574], [bx0 - 34, 570], [bx0 - 26, 588], [bx0 - 30, 610], [bx0 - 96, 612], [bx0 - 100, 594]], P.skin);
    for (let k = 0; k < 3; k++) rectF(bx0 - 84 + k * 18, 596, 2, 14, P.skinShadow);
    polyP([[bx0 - 100, 594], [bx0 - 96, 612], [bx0 - 160, H], [bx0 - 230, H]], P.gi);
  }
  // tip glint after the wipe
  if (t > 2.38 && t < 2.7) {
    const k = Math.sin(prog(t, 2.38, 2.7) * Math.PI);
    star(bx1 - 16, by(bx1 - 16) - 2, 46 * k, '#ffffff', t * 2);
  }
  // wiping hand with cloth
  const drop = t < 2.38 ? 0 : ease.in(prog(t, 2.38, 2.62)) * 240;
  if (drop < 230) {
    const cx = clothX, cy = by(cx) + drop;
    polyP([[cx - 14, cy + 16], [cx + 20, cy + 14], [cx + 40, H + 10], [cx - 10, H + 10]], P.skin);
    polyP([[cx - 14, cy + 60], [cx + 34, cy + 56], [cx + 60, H + 10], [cx - 16, H + 10]], P.gi);
    polyP([[cx - 30, cy - 16], [cx + 18, cy - 24], [cx + 32, cy - 4], [cx + 22, cy + 22], [cx - 24, cy + 20], [cx - 36, cy + 2]], '#f4f1ea');
    polyP([[cx - 20, cy - 8], [cx + 10, cy - 14], [cx + 14, cy - 8], [cx - 16, cy - 2]], '#d9d3c6');
    polyP([[cx - 26, cy + 8], [cx + 20, cy + 6], [cx + 18, cy + 14], [cx - 22, cy + 16]], '#d9d3c6');
    if (t > 1.0) ell(cx + 6, cy + 2, 8, 3, 'rgba(60,60,70,0.35)');
    for (let k = 0; k < 4; k++) ell(cx - 18 + k * 12, cy - 18 + k * 1.5, 6, 9, P.skin, 0.2);
  }
}
// --- villain close-up: puzzled eyes ---
function drawVillainEye(F, ex, ey, wide, pupil, off, side, blink) {
  const ew = F.ew, eh = F.eh * wide * blink;
  ell(ex, ey + 4, ew + 16, F.eh * wide + 14, F.socket);
  ctx.save();
  ctx.translate(ex, ey); ctx.rotate(side * 0.07); ctx.translate(-ex, -ey);
  ctx.beginPath();
  if (F.shape === 'round') ctx.ellipse(ex, ey, ew, Math.max(1, eh), 0, 0, Math.PI * 2);
  else { ctx.moveTo(ex - ew, ey); ctx.quadraticCurveTo(ex, ey - eh * 2, ex + ew, ey); ctx.quadraticCurveTo(ex, ey + eh * 1.6, ex - ew, ey); }
  ctx.fillStyle = F.white; ctx.fill();
  ctx.save(); ctx.clip();
  const ix = ex + off[0], iy = ey + off[1], ir = F.ir;
  if (F.pupil === 'lens') {
    ell(ix, iy, ir, ir, '#2a0a08');
    ctx.strokeStyle = '#4a1410'; ctx.lineWidth = 3;
    for (let r = 1; r <= 3; r++) { ctx.beginPath(); ctx.arc(ix, iy, ir * r / 3.3, 0, Math.PI * 2); ctx.stroke(); }
    const ap = ir * 0.62 * pupil, pts = [];
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3; pts.push([ix + Math.cos(a) * ap, iy + Math.sin(a) * ap]); }
    polyP(pts, F.iris);
    ell(ix, iy, ap * 0.4, ap * 0.4, '#ffd0c8');
  } else {
    ell(ix, iy, ir, ir, F.iris);
    ell(ix, iy, ir * 0.72, ir * 0.72, mix(F.iris, '#000000', 0.25));
    if (F.pupil === 'slit') ell(ix, iy, ir * 0.16 * pupil + 1.5, ir * 0.9, '#0a0a04');
    else if (F.pupil === 'ember') { ell(ix, iy, ir * 0.7 * pupil, ir * 0.7 * pupil, '#ffd27a'); ell(ix, iy, ir * 0.35 * pupil, ir * 0.35 * pupil, '#ffffff'); }
    else ell(ix, iy, ir * 0.55 * pupil, ir * 0.55 * pupil, '#0a0606');
  }
  ell(ix + ir * 0.38, iy - ir * 0.38, ir * 0.2, ir * 0.15, 'rgba(255,255,255,0.9)');
  ctx.restore();
  ctx.strokeStyle = F.lid; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  if (F.shape === 'round') ctx.ellipse(ex, ey, ew, Math.max(1, eh), 0, Math.PI * 1.05, Math.PI * 1.95);
  else { ctx.moveTo(ex - ew - 4, ey + 2); ctx.quadraticCurveTo(ex, ey - eh * 2 - 2, ex + ew + 4, ey - 2); }
  ctx.stroke();
  ctx.restore();
}
function drawVillainFace(def, t, cx, cy) {
  const F = def.face;
  const jit = t > 0.4 && t < 2.95 ? Math.sin(t * 73) * 1.5 : 0;
  ctx.save(); ctx.translate(jit, jit * 0.5);
  rectF(cx - 520, -20, 1040, H + 40, F.skin);
  rectF(cx - 520, BAR - 20, 1040, 80, F.shade);
  rectF(cx - 520, H - BAR - 100, 1040, 140, F.shade);
  if (F.decor) F.decor(t, cx, cy);
  const wide = lerp(0.72, 1.18, ease.out(prog(t, 0.4, 0.75)));
  let pupil = lerp(1, 0.32, ease.out(prog(t, 0.45, 0.85)));
  const darts = [[0, 0], [-30, 4], [26, -2], [-18, 8], [32, 4], [-30, -4], [8, 10]];
  let off = [0, 0];
  if (t > 1.0 && t < 2.95) {
    const seg = (t - 1.0) / 0.27, i = Math.floor(seg), f = ease.out(Math.min(1, (seg - i) * 3));
    const a = darts[i % darts.length], b = darts[(i + 1) % darts.length];
    off = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
  } else if (t >= 2.95) {
    pupil = lerp(0.32, 0.18, prog(t, 2.95, 3.3));
    off = [Math.sin(t * 18) * 6, Math.cos(t * 18) * 6];
  }
  const blink = (t > 2.05 && t < 2.2) ? 0.06 : 1;
  for (const side of [-1, 1]) drawVillainEye(F, cx + side * F.gap, cy, wide, pupil, off, side, blink);
  // brows: one shoots up, the other knits down — pure confusion
  for (const side of [-1, 1]) {
    const bx = cx + side * F.gap, base = cy - F.eh * wide * 1.6 - 34;
    let rot, lift;
    if (side < 0) { lift = -lerp(0, 34, ease.out(prog(t, 0.4, 0.7))); rot = lerp(0, -0.22, prog(t, 0.4, 0.7)); }
    else { lift = lerp(0, 16, ease.out(prog(t, 0.6, 0.9))); rot = lerp(0, -0.28, prog(t, 0.6, 0.9)); }
    if (t > 1.2 && t < 2.9) rot += Math.sin(t * 38 + side) * 0.05;
    ctx.save(); ctx.translate(bx, base + lift); ctx.rotate(rot);
    poly([-F.ew - 10, F.browH * 0.3, F.ew + 10, -F.browH * 0.2, F.ew + 6, F.browH * 0.8, -F.ew - 6, F.browH * 1.2], F.brow);
    ctx.restore();
  }
  if (F.after) F.after(t, cx, cy);
  // sweat drop sliding down the temple
  if (t > 1.3) {
    const sp = ease.inOut(prog(t, 1.3, 2.8));
    const sx = cx + F.gap + F.ew + 30, sy = cy - 150 + sp * 170;
    ctx.save(); ctx.globalAlpha = 0.9;
    ctx.fillStyle = F.sweat; ctx.beginPath();
    ctx.moveTo(sx, sy - 26); ctx.quadraticCurveTo(sx + 16, sy, sx, sy + 12); ctx.quadraticCurveTo(sx - 16, sy, sx, sy - 26); ctx.fill();
    ell(sx - 4, sy, 3, 6, '#ffffff');
    ctx.restore();
  }
  ctx.restore();
}
const CRACK = [[-330, -40], [-250, 180], [-190, 230], [-120, 300], [-60, 340], [10, 410], [70, 470], [140, 560], [190, 760]];
function drawVillainCloseup(def, t) {
  const F = def.face, cx = 940, cy = 330;
  rectF(500, 0, 800, H, F.bg);
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2 + t * 0.12, a2 = a + 0.08;
    poly([cx, cy, cx + Math.cos(a) * 1200, cy + Math.sin(a) * 1200, cx + Math.cos(a2) * 1200, cy + Math.sin(a2) * 1200], F.bg2);
  }
  const pts = CRACK.map(([x, y]) => [cx + x, y]);
  const split = ease.out(prog(t, 3.35, 3.85));
  if (split <= 0) drawVillainFace(def, t, cx, cy);
  else {
    rectF(500, 0, 800, H, '#0a0606');
    const halves = [
      { poly: [[300, -60]].concat(pts, [[300, H + 60]]), dx: -0.79, dy: 0.61, rot: -0.05 },
      { poly: pts.concat([[1400, H + 60], [1400, -60]]), dx: 0.79, dy: -0.61, rot: 0.05 },
    ];
    for (const hf of halves) {
      ctx.save();
      ctx.translate(hf.dx * split * 70, hf.dy * split * 70);
      ctx.translate(cx, cy); ctx.rotate(hf.rot * split); ctx.translate(-cx, -cy);
      ctx.beginPath(); ctx.moveTo(hf.poly[0][0], hf.poly[0][1]);
      for (const p of hf.poly) ctx.lineTo(p[0], p[1]);
      ctx.closePath(); ctx.clip();
      drawVillainFace(def, t, cx, cy);
      ctx.restore();
    }
  }
  // the crack itself
  const cp = prog(t, 2.95, 3.2);
  if (cp > 0 && split < 0.4) {
    const n = Math.max(1, Math.floor(cp * (pts.length - 1)));
    for (const [w, c] of [[14, 'rgba(255,255,255,0.25)'], [4, '#ffffff']]) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineJoin = 'miter'; ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i <= n; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    }
  }
}
// boss-specific face details
function decorRonin(t, cx, cy) {
  rectF(cx - 520, cy - 190, 1040, 8, '#3a434f');
  rectF(cx - 520, cy + 140, 1040, 8, '#3a434f');
  poly([cx - 26, cy - 120, cx + 26, cy - 120, cx + 18, cy + 160, cx - 18, cy + 160], '#6c7a8b');
  for (const x of [-380, -250, 250, 380]) { ell(cx + x, cy - 175, 7, 7, '#8796a8'); ell(cx + x, cy + 160, 7, 7, '#8796a8'); }
  rectF(cx - 520, cy + 210, 1040, 30, '#2f3742');
  for (let i = 0; i < 14; i++) rectF(cx - 450 + i * 66, cy + 214, 40, 22, '#1d232b');
}
function decorKessa(t, cx, cy) {
  rectF(cx - 520, BAR - 10, 1040, 40, '#2a1d1a');
  for (const s of [-1, 1]) { ell(cx + s * 170, BAR + 6, 110, 70, '#5a4a20'); ell(cx + s * 170, BAR + 6, 92, 56, '#f2b636'); ell(cx + s * 150, BAR - 10, 30, 14, 'rgba(255,255,255,0.6)'); }
  for (let i = 0; i < 6; i++) poly([cx + 300 + i * 30, -10, cx + 340 + i * 30, -10, cx + 260 + i * 24, cy - 60 + i * 20], '#3a2240');
  ell(cx, cy + 240, 40, 20, '#a86c50');
}
function afterKessa(t, cx, cy) {
  for (const s of [-1, 1]) {
    const ex = cx + s * 165 + s * 92;
    poly([ex, cy - 2, ex + s * 40, cy - 30, ex + s * 6, cy + 6], '#1a0f1e');
  }
  ell(cx - 165, cy + 90, 26, 4, 'rgba(160,60,60,0.25)'); ell(cx + 165, cy + 90, 26, 4, 'rgba(160,60,60,0.25)');
}
function decorGrim(t, cx, cy) {
  const r = seeded(31);
  ctx.strokeStyle = '#553624'; ctx.lineWidth = 3;
  for (let i = 0; i < 90; i++) {
    const x = cx - 500 + r() * 1000, y = -20 + r() * 700;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8 + r() * 4, y + 18 + r() * 10); ctx.stroke();
  }
  ell(cx, H - BAR + 30, 260, 140, '#9a6b4a');
  ell(cx - 70, H - BAR - 30, 26, 36, '#3a2418'); ell(cx + 70, H - BAR - 30, 26, 36, '#3a2418');
}
function afterGrim(t, cx, cy) {
  ctx.strokeStyle = '#c87a6a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 230, cy - 110); ctx.lineTo(cx - 110, cy + 90); ctx.stroke();
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(cx - 205 + i * 28, cy - 80 + i * 44); ctx.lineTo(cx - 185 + i * 28, cy - 90 + i * 44); ctx.stroke(); }
}
function decorHydra(t, cx, cy) {
  ctx.strokeStyle = '#2f6248'; ctx.lineWidth = 3;
  for (let row = 0; row < 14; row++) for (let col = 0; col < 24; col++) {
    const x = cx - 520 + col * 46 + (row % 2) * 23, y = -10 + row * 46;
    ctx.beginPath(); ctx.arc(x, y, 22, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  poly([cx - 30, -20, cx + 30, -20, cx + 14, cy + 40, cx - 14, cy + 40], '#2c5a41');
  ell(cx - 50, H - BAR - 40, 12, 26, '#1b3a2b', 0.3); ell(cx + 50, H - BAR - 40, 12, 26, '#1b3a2b', -0.3);
}
function decorShogun(t, cx, cy) {
  ctx.strokeStyle = '#a99c8d'; ctx.lineWidth = 2;
  const r = seeded(77);
  for (let i = 0; i < 7; i++) {
    let x = cx - 400 + r() * 800, y = BAR + r() * 500;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += r() * 60 - 30; y += 20 + r() * 30; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  rectF(cx - 520, -20, 1040, BAR + 50, '#121014');
}
function afterShogun(t, cx, cy) {
  ctx.strokeStyle = '#b8262f'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(cx + s * 70, cy + 30); ctx.quadraticCurveTo(cx + s * 160, cy + 90, cx + s * 330, cy - 40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + s * 120, cy - 100); ctx.quadraticCurveTo(cx + s * 220, cy - 150, cx + s * 320, cy - 110); ctx.stroke();
  }
  for (let i = 0; i < 14; i++) {
    const age = (t * 0.6 + i * 0.13) % 1;
    ctx.save(); ctx.globalAlpha = 1 - age;
    ell(cx - 420 + i * 62, H - BAR - age * 420, 4, 4, '#ff8a3a');
    ctx.restore();
  }
}
function drawCine() {
  const c = G.cine, t = c.t;
  rectF(0, 0, W, H, PAL.cream);
  const slide = ease.out(prog(t, 0, 0.45));
  const mt = W * 0.555, mb = W * 0.445, gap = 7;
  ctx.save();
  ctx.translate(-(1 - slide) * W * 0.6, 0);
  ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(mt - gap, 0); ctx.lineTo(mb - gap, H); ctx.lineTo(-10, H); ctx.closePath(); ctx.clip();
  drawHeroCloseup(t);
  ctx.restore();
  ctx.save();
  ctx.translate((1 - slide) * W * 0.6, 0);
  ctx.beginPath(); ctx.moveTo(mt + gap, 0); ctx.lineTo(W + 10, 0); ctx.lineTo(W + 10, H); ctx.lineTo(mb + gap, H); ctx.closePath(); ctx.clip();
  drawVillainCloseup(c.def, t);
  ctx.restore();
  drawGrain(0.07);
  ctx.drawImage(vignette, 0, 0);
  drawLetterbox();
  // sheathe flash
  const fl = t > 2.88 ? Math.max(0, 1 - (t - 2.88) / 0.3) * 0.75 : 0;
  if (fl > 0) rectF(0, 0, W, H, `rgba(255,255,255,${fl})`);
  // title card
  if (t > 3.9) {
    const k = ease.out(prog(t, 3.9, 4.3));
    ctx.save(); ctx.globalAlpha = k;
    brush(W / 2 - 380, H - BAR - 168, 760 * k, 120, 'rgba(10,8,12,0.92)', 5);
    text('DEFEATED', W / 2, H - BAR - 122, 68, PAL.cream, 'center', FT);
    text(c.def.name, W / 2, H - BAR - 72, 20, '#ff6b5a', 'center', FB);
    seal(W / 2 + 330, H - BAR - 120, 54, '斬');
    ctx.restore();
  }
  if (t > 1.2 && !DEBUG_CINE) text('SPACE ▸ continue', W - 22, H - BAR / 2, 14, '#8f8270', 'right');
}

// ============================================================
// 17. SCREENS
// ============================================================
const titleHero = { face: -1, vx: 0, vy: 0, onGround: true, focusing: true, dead: false, inv: 0, hurtT: 0, atk: null, blocking: false, iaiT: 0, runPhase: 0, x: 0, y: 0 };
function drawTitle() {
  const t = G.titleT;
  drawBackground(0, t * 30);
  drawAmbient();
  // cliff and silhouette
  poly([W * 0.58, H, W * 0.64, GROUND - 40, W * 0.76, GROUND - 70, W * 0.9, GROUND - 50, W, GROUND - 30, W, H], '#1a1218');
  drawHero(titleHero, { sx: W * 0.78, sy: GROUND - 64, scale: 2.4, sil: '#1a1218' });
  drawForeground(0, t * 30);
  drawGrain(0.06);
  ctx.drawImage(vignette, 0, 0);
  drawLetterbox();
  brush(40, 120, 760, 150, 'rgba(12,8,12,0.88)', 3);
  text('THE WANDERING', 80, 170, 54, PAL.cream, 'left', FT);
  text('BLADE', 80, 232, 78, PAL.cream, 'left', FT);
  seal(640, 222, 64, '侍');
  ctx.save(); ctx.globalAlpha = 0.8; rectF(60, 292, 560, 30, '#0d0b10'); ctx.restore();
  text('one sword · a thousand machines · no way home but forward', 80, 307, 17, '#ffe08a', 'left', FB);
  const lines = [
    '←  →  /  A  D        walk',
    'SPACE  /  ↑  /  W     jump',
    'J  /  X               slash  (3-hit combo)',
    'K  /  C               block  ·  tap just before a hit to PARRY',
    'SHIFT  /  L           hold to FOCUS — time slows. Slash on the',
    '                        red glint for a one-strike IAI kill',
    'slash cages to free villagers  ·  slash bolts to reflect  ·  P pause  ·  M mute',
  ];
  ctx.save(); ctx.globalAlpha = 0.8; rectF(60, 340, 640, 214, '#0d0b10'); ctx.restore();
  lines.forEach((l, i) => text(l, 80, 362 + i * 28, 15, i === 6 ? '#bfa98a' : PAL.cream, 'left', "'Oswald', monospace"));
  if (Math.floor(t * 2) % 2 === 0) text('PRESS SPACE OR TAP TO BEGIN', W / 2, H - BAR - 26, 26, '#ffe08a', 'center', FT);
  text('BEST ' + String(G.hi).padStart(7, '0'), W - 22, 28, 16, PAL.cream, 'right');
  text('an original tribute to the wandering-samurai cartoons', 22, H - BAR / 2, 13, '#8f8270');
}
function drawOverlayPanel(title, sub, lines, prompt, color = PAL.cream) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,6,10,0.55)'; ctx.fillRect(0, 0, W, H);
  brush(W / 2 - 430, H * 0.24, 860, 130, 'rgba(10,8,12,0.92)', 11);
  text(sub, W / 2, H * 0.24 + 32, 18, '#ff6b5a', 'center');
  text(title, W / 2, H * 0.24 + 80, 52, color, 'center', FT);
  lines.forEach((l, i) => text(l, W / 2, H * 0.52 + i * 34, 22, PAL.cream, 'center'));
  if (prompt && Math.floor(G.time * 2) % 2 === 0) text(prompt, W / 2, H * 0.52 + lines.length * 34 + 40, 22, '#ffe08a', 'center', FT);
  ctx.restore();
}

// ============================================================
// 18. MAIN UPDATE / RENDER / LOOP
// ============================================================
function update(dt) {
  G.time += dt;
  switch (G.state) {
    case 'title':
      G.titleT += dt;
      if (G.amb.length === 0) initAmbient();
      updateAmbient(dt);
      if (confirmPressed()) { Sound.init(); startGame(START_STAGE); }
      break;
    case 'play':
      if (pressed.pause) { G.state = 'paused'; break; }
      updatePlay(dt);
      break;
    case 'paused':
      if (pressed.pause || confirmPressed()) G.state = 'play';
      break;
    case 'cine': updateCine(dt); break;
    case 'clear':
      G.clearT += dt; updateAmbient(dt); updateParticles(dt);
      if (G.clearT > 1 && confirmPressed()) nextStage();
      break;
    case 'gameover': case 'victory':
      G.overT += dt; updateAmbient(dt); updateParticles(dt);
      if (G.overT > 1.4 && confirmPressed()) { G.state = 'title'; G.titleT = 0; G.stageIdx = 0; initAmbient(); Sound.setMode('calm'); }
      break;
  }
}
function renderWorld() {
  ctx.save();
  if (G.shake > 0) ctx.translate(rand(-G.shake, G.shake), rand(-G.shake, G.shake));
  drawBackground(G.stageIdx, G.camX);
  for (const c of G.cages) drawCage(c);
  for (const v of G.villagers) drawVillager(v.x - G.camX, v.y - (v.t < 1.1 ? Math.abs(Math.sin(v.t * 9)) * 16 : 0), v.robe, v.t < 1.1, v.face);
  G.glints.length = 0;
  for (const e of G.enemies) drawMinion(e);
  if (G.boss) drawBoss(G.boss);
  if (G.hero) drawHero(G.hero);
  drawProjectiles();
  drawParticles();
  drawSlashFx();
  drawForeground(G.stageIdx, G.camX);
  drawAmbient();
  if (G.focusAmt > 0.02) desaturate(G.focusAmt, `rgba(10,10,24,${0.25 * G.focusAmt})`);
  drawGlints();
  drawFloaters();
  ctx.restore();
}
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  if (G.state === 'title') { drawTitle(); return; }
  if (G.state === 'cine') { drawCine(); return; }
  renderWorld();
  if (G.state === 'gameover') desaturate(1, 'rgba(20,0,0,0.2)');
  drawGrain();
  ctx.drawImage(vignette, 0, 0);
  if (G.hurtFlash > 0) rectF(0, 0, W, H, `rgba(200,30,40,${G.hurtFlash * 0.35})`);
  if (G.flash > 0) rectF(0, 0, W, H, `rgba(255,255,255,${Math.min(0.8, G.flash)})`);
  drawLetterbox();
  drawHUD();
  drawBanner();
  if (G.state === 'paused') drawOverlayPanel('PAUSED', 'the wind waits', ['P / SPACE to resume  ·  M to mute'], null);
  if (G.state === 'clear') {
    const S = STAGES[G.stageIdx];
    drawOverlayPanel(`${S.sub.toUpperCase()} COMPLETE`, S.name, [
      `Villagers freed: ${G.freed} / ${G.cagesTotal}`,
      `Bonus: +${G.clearBonus}`,
      `Score: ${G.score}`,
    ], G.clearT > 1 ? 'PRESS SPACE TO JOURNEY ON' : null);
  }
  if (G.state === 'gameover') drawOverlayPanel('THE PATH ENDS HERE', 'fallen, but not forgotten', [
    `Score: ${G.score}`, `Best: ${G.hi}`,
  ], G.overT > 1.4 ? 'PRESS SPACE TO RISE AGAIN' : null, '#ff8a7a');
  if (G.state === 'victory') drawOverlayPanel('THE ASH HAS SETTLED', 'the wanderer walks on', [
    `Final score: ${G.score}`, `Best: ${G.hi}`,
  ], G.overT > 1.4 ? 'PRESS SPACE' : null, '#ffe08a');
}
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  for (const k in pressed) pressed[k] = false;
  requestAnimationFrame(loop);
}

// ============================================================
// 19. INIT  (?stage=N to start at a chapter, ?debug=cinematic&boss=N to preview the defeat scene)
// ============================================================
const params = new URLSearchParams(location.search);
const START_STAGE = clamp(parseInt(params.get('stage') || '0', 10) || 0, 0, STAGES.length - 1);
const DEBUG_CINE = params.get('debug') === 'cinematic';
const DEBUG_T = parseFloat(params.get('t'));
if (DEBUG_CINE) {
  const bi = clamp(parseInt(params.get('boss') || '0', 10) || 0, 0, BOSSES.length - 1);
  buildStage(bi);
  G.hero = makeHero(200);
  G.state = 'cine';
  G.cine = { t: 0, def: BOSSES[bi], fired: {} };
}
requestAnimationFrame(loop);
