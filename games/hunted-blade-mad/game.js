'use strict';
/* ============================================================
   THE HUNTED BLADE: MAD EDITION
   The hunters chase the Wanderer, and the rules keep changing.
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
      const bpm = mode === 'disco' ? 150 : mode === 'duel' ? 132 : mode === 'sad' ? 60 : 78;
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
    } else if (mode === 'disco') {
      const p = s % 16;
      if (p % 4 === 0) taiko(t, 0.6, 1.1);
      if (p % 4 === 2) rim(t, 0.12);
      if (p % 2 === 1) rim(t, 0.05);
      koto(t, note([0, 2, 4, 5, 7, 5, 4, 2][s % 8] + (Math.floor(s / 16) % 2) * 2), 0.3, 0.12);
      if (s % 16 === 0) koto(t, note(-5), 1.2, 0.18);
      if (s % 32 === 24) flute(t, note(10), 0.8, 0.08);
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
  S.tone = o => { if (ac) tone(now(), o); };
  S.noise = (d, o) => { if (ac) noise(now(), d, o); };
  return S;
})();


// ============================================================
// 4. STATE
// ============================================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

function loadHi() { try { return parseInt(localStorage.getItem('huntedBladeMadHi') || '0', 10) || 0; } catch (e) { return 0; } }
function saveHi() { try { localStorage.setItem('huntedBladeMadHi', String(G.hi)); } catch (e) { /* ignore */ } }

const G = {
  state: 'title', time: 0, titleT: 0, storyT: 0,
  stageIdx: 0, score: 0, hi: loadHi(), lives: 3,
  player: null, wan: null, enemies: [], projectiles: [], particles: [], hazards: [], clues: [], fleers: [],
  floaters: [], slashFx: [], glints: [], amb: [], netFx: null,
  camX: 0, lastCamX: 0, lockX: null, arenaX: 0, stageLen: 0, minX: 0, maxX: 0,
  waves: [], waveIdx: 0, spawnQ: [], phase: 'walk', introT: 0, introFired: {},
  shake: 0, flash: 0, hurtFlash: 0, freeze: 0,
  combo: 0, comboTimer: 0, banner: null, goT: 0, found: 0, cluesTotal: 0,
  cine: null, mad: freshMad(), clearT: 0, clearBonus: 0, overT: 0, nextId: 1,
};

// ============================================================
// 5. INPUT  (keyboard + touch)
// ============================================================
const keys = { left: false, right: false, jump: false, attack: false, shoot: false, special: false };
const pressed = {};
const NOKEYS = {};
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  KeyJ: 'attack', KeyX: 'attack', KeyK: 'shoot', KeyC: 'shoot',
  ShiftLeft: 'special', ShiftRight: 'special', KeyL: 'special',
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
const confirmPressed = () => pressed.confirm || pressed.jump || pressed.attack;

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
// 8. CHAPTERS — the villains you play, and the Wanderer you chase
// ============================================================
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const DRONE_DEF = {
  name: 'UNIT D-113',
  face: {
    skin: '#3a3e4a', shade: '#2c2f3a', bg: '#141821', bg2: '#1c2230', white: '#0e1015', iris: '#ff3b30', pupil: 'lens',
    shape: 'round', ew: 62, eh: 62, ir: 44, gap: 150, brow: '#2c2f3a', browH: 20, socket: '#22252e', lid: '#16181e',
    decor: decorRonin, sweat: '#9fd8ff',
  },
};
const CH = [
  {
    name: 'UNIT D-113', role: 'a common drone soldier', look: 'drone', def: DRONE_DEF, w: 40, h: 104, hp: 80, speed: 310, jump: 900, airJumps: 1,
    melee: { anim: 'melee', reach: 100, dmg: 1, dur: 0.26 },
    shot: { kind: 'bolt', speed: 640, dmg: 1, cd: 0.45, color: '#ff5a3a', r: 7 },
    special: { type: 'repair', cost: 55, label: 'SELF-REPAIR' },
    foes: ['militia', 'militia', 'archer'], hazards: ['spikes', 'log', 'swing'],
    story: [
      'Unit D-113 was built last, ranked last, and is always first to be sent into danger.',
      'Every drone that hunted the Wanderer came back in pieces. D-113 has a different plan:',
      'actually find him. Bring back his trail, and maybe they will finally give him a name.',
    ],
    after: 'D-113 came home with a red thread and a story no other drone believed. By morning, bounty posters glowed across the canyon…',
    hint: 'J blade · K blaster · SHIFT self-repair · SPACE jump (again in mid-air)',
  },
  {
    name: 'KESSA', role: 'the huntress', look: 'boss', def: BOSSES[1], w: 50, h: 136, hp: 90, speed: 330, jump: 900, hover: true,
    melee: { anim: 'whip', reach: 230, dmg: 1, dur: 0.34 },
    shot: { kind: 'bolt', speed: 760, dmg: 1, cd: 0.38, color: '#ffb13b', r: 7 },
    special: { type: 'net', cost: 65, label: 'BOLA NET' },
    foes: ['militia', 'archer', 'hawk'], hazards: ['spikes', 'log', 'swing', 'plank'],
    story: [
      'Kessa has caught smugglers, warlords and one very bad-tempered storm spirit.',
      'The bounty on the Wanderer would buy her a ship, a quiet moon, and an early retirement.',
      'The canyon villagers hide him well. Kessa is better at finding than they are at hiding.',
    ],
    after: 'The bounty went unpaid. Word of it reached the Neon Hive, where an old warlord was sharpening something very heavy…',
    hint: 'J whip · K blaster · SHIFT bola net (stuns everyone) · hold SPACE to hover',
  },
  {
    name: 'GRIMTUSK', role: 'warlord of the neon pits', look: 'boss', def: BOSSES[2], w: 92, h: 150, hp: 150, speed: 260, jump: 820,
    melee: { anim: 'melee', reach: 160, dmg: 2, dur: 0.36 },
    shot: { kind: 'rock', speed: 520, dmg: 2, cd: 0.8, color: '#8a7a6a', r: 13, arc: true },
    special: { type: 'charge', cost: 35, label: 'CHARGE' },
    foes: ['militia', 'monk', 'archer'], hazards: ['boulder', 'barricade', 'swing', 'spikes'],
    story: [
      'In one night the Wanderer freed every fighter from Grimtusk\'s arena.',
      'The pits are empty now. The crowds are gone. Grimtusk has not forgotten.',
      'Through the rain-soaked streets he charges, and walls do not slow him down.',
    ],
    after: 'Grimtusk smashed half the city and found only a straw sandal. The trail led south, into the mist…',
    hint: 'J club · K throw rock · SHIFT charge (smashes walls, breaks guards) · SPACE jump',
  },
  {
    name: 'MOTHER HYDRA', role: 'she who coils beneath', look: 'boss', def: BOSSES[3], w: 80, h: 170, hp: 120, speed: 250, jump: 800,
    melee: { anim: 'whip', reach: 270, dmg: 1.5, dur: 0.34 },
    shot: { kind: 'acid', speed: 560, dmg: 1.5, cd: 0.6, color: '#b6e34a', r: 11, arc: true },
    special: { type: 'burrow', cost: 40, label: 'BURROW' },
    foes: ['monk', 'archer', 'hawk', 'militia'], hazards: ['plank', 'log', 'spikes', 'swing'],
    story: [
      'Deep in the marsh, Mother Hydra guards a nest of a hundred shining eggs.',
      'The reeds whisper that a swordsman is walking toward the marsh.',
      'She will not wait to learn why. The reeds bow as she passes. The marsh monks do not.',
    ],
    after: 'The eggs were never in danger. The Wanderer was only passing through, as he always is. High above, a lord of ash was watching…',
    hint: 'J bite · K acid · SHIFT burrow (untouchable) · SPACE jump',
  },
  {
    name: 'THE ASH SHOGUN', role: 'lord of the burning sky', look: 'boss', def: BOSSES[4], w: 70, h: 165, hp: 120, speed: 300, jump: 880, float: true,
    melee: { anim: 'melee', reach: 150, dmg: 1.5, dur: 0.28 },
    shot: { kind: 'ember', speed: 520, dmg: 1, cd: 0.55, color: '#ff7a2a', r: 9, fan: 3 },
    special: { type: 'teleport', cost: 40, label: 'ASH STEP' },
    foes: ['monk', 'monk', 'archer', 'hawk', 'militia'], hazards: ['icicle', 'spikes', 'barricade', 'swing'],
    story: [
      'Every hunter has failed. Every trail has gone cold, except one.',
      'From his temple in the falling ash, the Shogun descends himself.',
      'Today, he says, the wandering ends.',
    ],
    after: '',
    hint: 'J sword · K ember fan · SHIFT ash-step behind a foe · SPACE jump (slow fall)',
  },
];
const WAN = {
  hp: [14, 18, 22, 26, 32],
  speed: [250, 270, 290, 310, 330],
  aggro: [1, 0.9, 0.82, 0.75, 0.68],
  subs: ['he only wanted directions', 'he does not look surprised', 'he is already waiting', 'he bows politely', 'he has been expecting you'],
};
const FOES = {
  militia: { hp: 3, speed: 140, w: 38, h: 100, range: 135, reach: 140, windup: 0.6, dmg: 10, recover: 0.75, score: 100, glint: [100, -60] },
  monk:    { hp: 5, speed: 125, w: 40, h: 100, range: 95, reach: 105, windup: 0.5, dmg: 12, recover: 0.6, score: 200, glint: [60, -78], guard: 0.4 },
  archer:  { hp: 2, speed: 110, w: 36, h: 96, keep: 420, windup: 0.95, dmg: 9, recover: 1.3, score: 150, glint: [26, -70] },
  hawk:    { hp: 1, speed: 170, w: 46, h: 34, hover: 190, windup: 0.6, dmg: 9, recover: 0.8, score: 120, glint: [20, -8] },
};
const CLUE_KINDS = [['thread', 'a torn red thread'], ['footprint', 'a sandal print'], ['sandal', 'a worn straw sandal'], ['thread', 'a red headband fibre']];

// ============================================================
// 9. GAME LOGIC — stage setup
// ============================================================
function makeWanderer(x) {
  const ci = G.stageIdx;
  return {
    kind: 'wanderer', id: G.nextId++, x, y: GROUND, vx: 0, vy: 0, face: -1, onGround: true,
    hp: WAN.hp[ci], maxHp: WAN.hp[ci], w: 36, h: 112, state: 'intro', t: 0, cd: 1, act: null, atk: null,
    iaiT: 0, focusing: false, blocking: false, hurtT: 0, inv: 0, dead: false, deadT: 0, runPhase: 0,
    tell: false, flash: 0, windDur: 0.5, recDur: 0.6, stunD: 1,
  };
}
function makeHazard(type, x) {
  const h = { id: G.nextId++, type, x, t: 0 };
  if (type === 'spikes') h.w = 110;
  if (type === 'plank') { h.w = 200; h.st = 'solid'; }
  if (type === 'log' || type === 'boulder') { h.n = type === 'log' ? 3 : 2; h.cd = 0; }
  if (type === 'swing') { h.len = GROUND - 72 - (BAR + 6); h.phase = rand(0, 6); h.speed = 1.5 + rand(0, 0.4); }
  if (type === 'icicle') { h.w = 760; h.cd = 0.8; }
  if (type === 'barricade') { h.hp = 6; h.broken = false; }
  return h;
}
function buildStage(i) {
  const S = STAGES[i], C = CH[i];
  G.stageIdx = i; G.stageLen = S.len; G.arenaX = S.len - W;
  G.enemies = []; G.projectiles = []; G.particles = []; G.hazards = []; G.clues = []; G.fleers = [];
  G.floaters = []; G.slashFx = []; G.spawnQ = []; G.netFx = null;
  G.camX = 0; G.lastCamX = 0; G.lockX = null; G.phase = 'walk'; G.introT = 0; G.introFired = {};
  G.waves = []; G.waveIdx = 0; G.found = 0; G.combo = 0; G.goT = 0;
  const nW = 3 + (i >= 2 ? 1 : 0) + (i >= 4 ? 1 : 0);
  const startX = 520, endX = G.arenaX - 380, spacing = (endX - startX) / nW;
  for (let w = 0; w < nW; w++) {
    const count = Math.min(7, 2 + Math.floor(w * 0.8) + i);
    const spawns = [];
    for (let k = 0; k < count; k++) {
      let type = pick(C.foes);
      if (w === 0 && k === 0) type = C.foes[0];
      spawns.push({ type, side: (w === 0 || k % 2 === 0) ? 1 : -1, delay: k * 0.75 });
    }
    G.waves.push({ camX: startX + w * spacing, spawns });
    for (let k = 0; k < 2; k++) {
      const x = startX + (w + 0.5) * spacing + W * 0.55 + k * 280;
      if (x < G.arenaX - 120) G.hazards.push(makeHazard(C.hazards[(w * 2 + k) % C.hazards.length], x));
    }
    const cx = startX + (w + 0.8) * spacing + W * 0.25;
    if (cx < G.arenaX - 60) { const [kind, label] = CLUE_KINDS[w % CLUE_KINDS.length]; G.clues.push({ x: cx, kind, label, taken: false }); }
  }
  G.cluesTotal = G.clues.length;
  G.wan = makeWanderer(G.arenaX + W * 0.74);
  G.minX = 30; G.maxX = G.stageLen - 30;
  initAmbient();
  madReset();
}
function startGame(stage = 0) {
  G.score = 0; G.lives = 3;
  buildStage(stage);
  G.player = makePlayer(stage, 220);
  G.state = 'story'; G.storyT = 0;
  Sound.setMode('calm'); Sound.wind(0.3);
}
function beginChapter() {
  const S = STAGES[G.stageIdx];
  G.player = makePlayer(G.stageIdx, 220);
  G.state = 'play';
  G.banner = { title: S.name, sub: 'CHAPTER ' + ROMAN[G.stageIdx], t: 0, dur: 3.2 };
  Sound.setMode('calm'); Sound.wind(0.25);
}
function nextChapter() { buildStage(G.stageIdx + 1); G.state = 'story'; G.storyT = 0; }
function gameOver() {
  G.state = 'gameover'; G.overT = 0;
  if (G.score > G.hi) G.hi = G.score;
  saveHi();
  Sound.setMode('sad'); Sound.wind(0.5);
}

// ============================================================
// 10. GAME LOGIC — the player (a villain)
// ============================================================
function physics(o, dt) {
  o.vy += CONFIG.gravity * madGrav() * dt;
  o.x += o.vx * dt; o.y += o.vy * dt;
  if (o.y >= GROUND) { o.y = GROUND; o.vy = 0; o.onGround = true; } else o.onGround = false;
}
function makePlayer(ci, x) {
  const C = CH[ci];
  return {
    kind: 'player', ci, x, y: GROUND, vx: 0, vy: 0, face: 1, onGround: true, hp: C.hp, maxHp: C.hp, w: C.w, h: C.h,
    inv: 0, hurtT: 0, atk: null, comboStep: 0, comboT: 0, queued: false, shotCd: 0, shootT: 0, sp: 60,
    airJumps: C.airJumps || 0, burrowT: 0, chargeT: 0, chargeHit: null, anim: 0, dead: false, deadT: 0,
    alpha: 1, flash: 0, hovering: false,
  };
}
const pRect = p => ({ x: p.x - p.w / 2, y: p.y - p.h, w: p.w, h: p.h });
const wRect = w => ({ x: w.x - 18, y: w.y - 112, w: 36, h: 112 });
const pInvuln = p => p.inv > 0 || p.burrowT > 0 || p.chargeT > 0 || p.dead;

function updatePlayer(p, dt, locked) {
  const C = CH[p.ci];
  p.anim += dt; p.flash -= dt;
  if (p.dead) {
    p.deadT += dt; p.vx *= 0.9; physics(p, dt);
    if (p.deadT > 1.6) playerDownResolve(p);
    return;
  }
  const K = locked ? NOKEYS : keys, P = locked ? NOKEYS : pressed;
  p.inv -= dt; p.hurtT -= dt; p.comboT -= dt; p.shotCd -= dt; p.shootT -= dt;
  p.sp = Math.min(100, p.sp + 7 * dt);
  if (p.burrowT > 0) {
    p.burrowT -= dt;
    if (Math.random() < dt * 30) chips(p.x, GROUND - 4, 1, STAGES[G.stageIdx].groundTop);
    if (p.burrowT <= 0) emergeBurrow(p);
  }
  if (p.chargeT > 0) {
    p.chargeT -= dt; p.vx = p.face * 820; chargeHits(p);
    if (Math.random() < dt * 40) smoke(p.x - p.face * 40, p.y - 10, 1, hexA(STAGES[G.stageIdx].groundTop, 0.5));
  }
  const busy = p.chargeT > 0 || p.hurtT > 0;
  if (P.special && !busy && p.burrowT <= 0 && p.sp >= C.special.cost) doSpecial(p);
  if (P.attack && !busy && p.burrowT <= 0) { if (!p.atk) startPAttack(p); else p.queued = true; }
  if (P.shoot && !busy && p.burrowT <= 0 && p.shotCd <= 0 && !p.atk) firePlayerShot(p);
  const dir = (K.right ? 1 : 0) - (K.left ? 1 : 0);
  if (p.chargeT <= 0 && p.hurtT <= 0) {
    const target = dir * C.speed * (p.atk ? 0.3 : 1) * (p.burrowT > 0 ? 1.35 : 1);
    if (dir && !p.atk) p.face = dir;
    p.vx = lerp(p.vx, target * madSpeedMul(p), Math.min(1, dt * (p.onGround ? 12 : 6) * madSlip()));
  }
  if (P.jump && p.hurtT <= 0 && p.burrowT <= 0 && p.chargeT <= 0) {
    if (p.onGround) { p.vy = -C.jump; p.onGround = false; Sound.jump(); }
    else if (p.airJumps > 0) { p.airJumps--; p.vy = -C.jump * 0.85; Sound.jump(); smoke(p.x, p.y, 4, 'rgba(255,170,90,0.5)'); }
  }
  p.hovering = false;
  if (!p.onGround && p.vy > 0) {
    if (C.hover && K.jump) { p.vy = Math.min(p.vy, 70); p.hovering = true; }
    if (C.float) p.vy = Math.min(p.vy, 380);
  }
  physics(p, dt);
  if (p.onGround) p.airJumps = (C.airJumps || 0) + (p.springT > 0 ? 2 : 0);
  madPlayerTick(p, dt);
  for (const hz of G.hazards) if (hz.type === 'barricade' && !hz.broken && p.x < hz.x) p.x = Math.min(p.x, hz.x - 22 - p.w / 2);
  p.x = clamp(p.x, G.minX, G.maxX);
  if (p.atk) {
    p.atk.t += dt;
    const d = C.melee.dur;
    if (p.atk.t >= d * 0.2 && p.atk.t <= d * 0.7) playerHitCheck(p);
    if (p.atk && p.atk.t >= d) { p.atk = null; p.comboT = 0.34; if (p.queued) { p.queued = false; startPAttack(p); } }
  }
}
function startPAttack(p) {
  const C = CH[p.ci];
  p.comboStep = p.comboT > 0 ? (p.comboStep + 1) % 3 : 0;
  p.atk = { t: 0, step: p.comboStep, hit: new Set() };
  p.comboT = 0; p.queued = false;
  if (C.melee.anim === 'whip') Sound.whip(); else Sound.swish(p.comboStep === 2 ? 0.75 : 1 + p.comboStep * 0.15);
  if (p.onGround) p.vx += p.face * (p.comboStep === 2 ? 220 : 110);
}
function pAtkRect(p) {
  const reach = CH[p.ci].melee.reach * (p.atk.step === 2 ? 1.2 : 1);
  return { x: p.face > 0 ? p.x : p.x - reach, y: p.y - p.h - 10, w: reach, h: p.h + 10 };
}
function playerHitCheck(p) {
  const C = CH[p.ci], r = pAtkRect(p), hit = p.atk.hit, dmg = C.melee.dmg * (p.atk.step === 2 ? 1.5 : 1);
  for (const e of G.enemies) if (!e.dead && !hit.has(e.id) && overlap(r, bodyRect(e))) { hit.add(e.id); hitFoe(e, dmg, p); }
  const w = G.wan;
  if (w && G.phase === 'duel' && w.state !== 'dying' && !w.hidden && !hit.has(w.id) && overlap(r, wRect(w))) { hit.add(w.id); hitWanderer(w, dmg, p, true); }
  if (!p.atk) return; // parried mid-swing
  for (const hz of G.hazards) {
    if (hz.type === 'barricade' && !hz.broken && !hit.has(hz.id) && overlap(r, { x: hz.x - 24, y: GROUND - 130, w: 48, h: 130 })) { hit.add(hz.id); hitBarricade(hz, 1); }
  }
  for (const q of G.projectiles) {
    if (hit.has(q.id) || q.dead) continue;
    if (!overlap(r, { x: q.x - q.r - 6, y: q.y - q.r - 6, w: q.r * 2 + 12, h: q.r * 2 + 12 })) continue;
    if (q.owner === 'enemy' && q.reflectable) {
      hit.add(q.id); q.owner = 'player'; q.vx = p.face * Math.hypot(q.vx, q.vy) * 1.3; q.vy = -20; q.g = 0;
      Sound.reflect(); floater(q.x, q.y - 20, 'REFLECT', '#9fe8ff', 20);
    } else if (q.kind === 'log') {
      hit.add(q.id); q.hp -= 1; Sound.crack(); chips(q.x, q.y, 5, '#8a6a3a');
      if (q.hp <= 0) { q.dead = true; chips(q.x, q.y, 12, '#6b4f2a'); addScore(50); }
    }
  }
}
function firePlayerShot(p) {
  const C = CH[p.ci], S = C.shot;
  p.shotCd = S.cd; p.shootT = 0.25;
  const sx = p.x + p.face * (p.w / 2 + 10), sy = p.y - p.h * 0.62;
  const n = S.fan || 1;
  for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * 0.16;
    const q = { id: G.nextId++, kind: S.kind, x: sx, y: sy, vx: Math.cos(a) * S.speed * p.face, vy: Math.sin(a) * S.speed, r: S.r, dmg: S.dmg, owner: 'player', reflectable: false, color: S.color, life: 3, t: 0, g: 0 };
    if (S.arc) { q.vy = -520; q.g = 1300; q.vx = p.face * S.speed * 0.8; }
    G.projectiles.push(q);
  }
  if (S.arc) Sound.whoosh(); else Sound.bolt();
}
function doSpecial(p) {
  const S = CH[p.ci].special;
  p.sp -= S.cost;
  switch (S.type) {
    case 'repair':
      p.hp = Math.min(p.maxHp, p.hp + 35);
      floater(p.x, p.y - p.h - 20, '+35 REPAIRED', '#9bff8a', 22);
      sparks(p.x, p.y - 60, 1, 10, '#9bff8a'); sparks(p.x, p.y - 60, -1, 10, '#9bff8a');
      Sound.freed();
      break;
    case 'net': {
      ring(p.x, p.y - 60, '#e8d3a8', 260); Sound.whip();
      G.netFx = { x: p.x, y: p.y - 60, t: 0 };
      for (const e of G.enemies) if (!e.dead && Math.abs(e.x - p.x) < W * 0.8) {
        e.stunT = 2.6; e.state = 'idle'; e.tell = false;
        floater(e.x, e.y - e.h - (e.hover || 0) - 20, 'NETTED', '#e8d3a8', 18);
      }
      const w = G.wan;
      if (w && G.phase === 'duel' && w.state !== 'dying' && !w.hidden && Math.abs(w.x - p.x) < 700) {
        if (w.state === 'guard') floater(w.x, w.y - 150, 'CUT FREE', '#ffffff', 20);
        else { stunWanderer(w, 1.2); floater(w.x, w.y - 150, 'NETTED', '#e8d3a8', 20); }
      }
      break;
    }
    case 'charge': p.chargeT = 0.7; p.chargeHit = new Set(); p.atk = null; Sound.whoosh(); Sound.swish(0.5); break;
    case 'burrow': p.burrowT = 1.3; p.atk = null; chips(p.x, GROUND - 4, 14, STAGES[G.stageIdx].groundTop); Sound.whoosh(); break;
    case 'teleport': {
      const list = G.enemies.filter(e => !e.dead && e.entered);
      if (G.wan && G.phase === 'duel' && G.wan.state !== 'dying' && !G.wan.hidden) list.push(G.wan);
      let tgt = null, bd = 1e9;
      for (const e of list) { const d = Math.abs(e.x - p.x); if (d < 700 && d < bd) { bd = d; tgt = e; } }
      smoke(p.x, p.y - 80, 12, 'rgba(70,60,60,0.6)');
      if (tgt) {
        const dir = Math.sign(tgt.x - p.x) || p.face;
        p.x = clamp(tgt.x + dir * ((tgt.w || 36) / 2 + 60), G.minX, G.maxX);
        p.face = -dir;
        G.slashFx.push({ x1: tgt.x - dir * 90, x2: tgt.x + dir * 90, y: p.y - 80, t: 0, life: 0.5 });
        if (tgt.kind === 'wanderer') hitWanderer(tgt, 3, p, false); else hitFoe(tgt, 3, p, true);
      } else p.x = clamp(p.x + p.face * 260, G.minX, G.maxX);
      p.inv = Math.max(p.inv, 0.4);
      smoke(p.x, p.y - 80, 12, 'rgba(70,60,60,0.6)');
      Sound.crit();
      break;
    }
  }
}
function chargeHits(p) {
  const r = { x: p.x - p.w / 2 - 20 + p.face * 20, y: p.y - p.h, w: p.w + 40, h: p.h };
  for (const e of G.enemies) {
    if (!e.dead && !p.chargeHit.has(e.id) && overlap(r, bodyRect(e))) { p.chargeHit.add(e.id); hitFoe(e, 2, { x: p.x - p.face * 100 }, true); e.vx = p.face * 500; }
  }
  const w = G.wan;
  if (w && G.phase === 'duel' && w.state !== 'dying' && !w.hidden && !p.chargeHit.has(w.id) && overlap(r, wRect(w))) { p.chargeHit.add(w.id); hitWanderer(w, 2, { x: p.x - p.face * 100 }, true); }
  for (const h of G.hazards) if (h.type === 'barricade' && !h.broken && Math.abs(h.x - p.x) < p.w / 2 + 40) hitBarricade(h, 99);
  for (const q of G.projectiles) {
    if ((q.kind === 'log' || q.kind === 'boulder') && !q.dead && Math.abs(q.x - p.x) < p.w / 2 + q.r) {
      q.dead = true; chips(q.x, q.y, 14, q.kind === 'log' ? '#6b4f2a' : '#7d7a76'); Sound.crash(); addScore(80);
    }
  }
}
function emergeBurrow(p) {
  chips(p.x, GROUND - 6, 20, STAGES[G.stageIdx].groundTop); ring(p.x, GROUND - 30, '#ffffff', 140);
  Sound.shock(); G.shake = 10;
  for (const e of G.enemies) if (!e.dead && Math.abs(e.x - p.x) < 140) hitFoe(e, 2, { x: p.x }, true);
  const w = G.wan;
  if (w && G.phase === 'duel' && w.state !== 'dying' && !w.hidden && Math.abs(w.x - p.x) < 140) hitWanderer(w, 2, { x: p.x }, false);
  p.vy = -560; p.onGround = false; p.inv = 0.35;
}
function damagePlayer(dmg, src, opts = {}) {
  const p = G.player;
  if (pInvuln(p)) return false;
  dmg *= madIncomingMul();
  if (Math.random() < 0.3) bubble(p, pick(TAUNTS[p.ci].hurt), 1.6);
  p.hp -= dmg; p.inv = 0.9; p.hurtT = 0.3; p.atk = null; p.flash = 0.1;
  p.vx = (p.x < src.x ? -1 : 1) * (opts.kb || 320); p.vy = opts.up ? -650 : -260; p.onGround = false;
  G.shake = Math.max(G.shake, 10); G.combo = 0; G.hurtFlash = 0.35;
  Sound.hurt();
  sparks(p.x, p.y - p.h * 0.6, -Math.sign(src.x - p.x) || 1, 10, '#ffe9b0');
  if (p.hp <= 0) { p.hp = 0; p.dead = true; p.deadT = 0; G.lives--; Sound.death(); G.shake = 14; }
  return true;
}
function playerDownResolve(p) {
  if (G.phase === 'duel') { startLoseCine(); return; }
  if (G.lives > 0) respawnPlayer(p); else gameOver();
}
function respawnPlayer(p) {
  p.dead = false; p.deadT = 0; p.hp = p.maxHp; p.inv = 2.2; p.sp = Math.max(p.sp, 50);
  p.y = GROUND - 200; p.vy = 0; p.hurtT = 0; p.atk = null; p.burrowT = 0; p.chargeT = 0;
  p.x = clamp(p.x, G.minX + 60, G.maxX - 60);
  smoke(p.x, GROUND - 60, 10, 'rgba(255,255,255,0.4)');
}

// ============================================================
// 11. GAME LOGIC — the Wanderer's defenders, hazards, projectiles
// ============================================================
function makeFoe(type, x) {
  const F = FOES[type], ci = G.stageIdx;
  return {
    id: G.nextId++, kind: 'foe', type, x, y: GROUND, vx: 0, vy: 0, face: -1,
    hp: F.hp + ((type === 'militia' || type === 'monk') ? Math.floor(ci / 2) : 0), w: F.w, h: F.h, hover: F.hover || 0,
    windup: F.windup * (1 - 0.05 * ci), state: 'idle', t: 0, cd: rand(0.9, 1.9), tell: false, flash: 0,
    anim: rand(0, 10), dead: false, hitDone: false, stunT: 0, entered: false, guardT: 0,
  };
}
function hitFoe(e, dmg, src, unguardable = false) {
  const F = FOES[e.type];
  if (e.medT > 0) { if (Math.random() < 0.3) bubble(e, '…om…', 1); return; }
  dmg *= madDmgMul(src);
  const fromFront = Math.sign(src.x - e.x) === e.face;
  if (!unguardable && e.type === 'monk' && fromFront && e.stunT <= 0 && (e.state === 'idle' || e.state === 'recover') && Math.random() < F.guard) {
    e.guardT = 0.35; Sound.clang();
    sparks(e.x + e.face * 20, e.y - 70, e.face, 6, '#ffffff');
    floater(e.x, e.y - e.h - 20, 'BLOCK', '#ffffff', 16);
    e.state = 'windup'; e.t = e.windup * 0.5; e.tell = true;
    return;
  }
  const mult = (e.state === 'recover' || e.stunT > 0) ? 1.5 : 1;
  e.hp -= dmg * mult; e.flash = 0.12;
  const dir = Math.sign(e.x - src.x) || 1;
  e.vx = dir * 240;
  if (e.state === 'windup' && e.type !== 'monk') { e.state = 'recover'; e.t = 0; e.tell = false; }
  G.combo++; G.comboTimer = CONFIG.comboWindow;
  if (G.player) G.player.sp = Math.min(100, G.player.sp + 4);
  sparks(e.x - dir * e.w * 0.3, e.y - e.h * 0.55 - (e.hover || 0), dir, 8, '#ffe9b0');
  Sound.hit(false);
  G.shake = Math.max(G.shake, 4); G.freeze = Math.max(G.freeze, 0.04);
  addScore(10 * dmg);
  madHitFx(e, dmg);
  if (e.hp <= 0) koFoe(e);
}
function koFoe(e) {
  if (e.dead) return;
  e.dead = true;
  const cy = e.y - e.h / 2 - (e.hover || 0);
  smoke(e.x, cy, 10, 'rgba(240,235,220,0.5)');
  if (e.type === 'hawk') {
    for (let i = 0; i < 7; i++) spawnP({ type: 'chip', x: e.x, y: cy, vx: rand(-150, 150), vy: rand(-300, -50), g: 300, life: 1.5, size: 7, color: '#7a5a3a', rot: rand(0, 6), vr: rand(-6, 6) });
  } else {
    const hatC = e.type === 'monk' ? '#c87a2a' : e.type === 'archer' ? '#4a6a3a' : '#d9b56a';
    spawnP({ type: 'chip', x: e.x, y: cy - 30, vx: rand(-200, 200), vy: -600, g: 1400, life: 1.4, size: 22, color: hatC, rot: 0, vr: rand(-10, 10), bounce: true });
  }
  madKO(e);
  Sound.hit(true); Sound.whoosh();
  const v = addScore(FOES[e.type].score);
  floater(e.x, cy - 30, 'K.O. +' + v, PAL.cream, 20);
}
function fireArrow(e) {
  const p = G.player;
  const sx = e.x + e.face * 22, sy = e.y - 70;
  const a = Math.atan2((p.y - p.h * 0.55) - sy, p.x - sx);
  const sp = 560 + G.stageIdx * 30;
  const plunger = Math.random() < 0.3;
  G.projectiles.push({ id: G.nextId++, kind: plunger ? 'plunger' : 'arrow', x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70, g: 200, r: 6, dmg: plunger ? 3 : FOES.archer.dmg, owner: 'enemy', reflectable: true, color: '#e8d3a8', life: 3, t: 0 });
  Sound.swish(1.6);
}
function updateFoe(e, dt) {
  const F = FOES[e.type], p = G.player;
  e.anim += dt; e.flash -= dt; e.guardT -= dt;
  const base = G.lockX !== null ? G.lockX : G.camX;
  if (e.stunT > 0) {
    e.stunT -= dt; e.vx *= 0.9; e.tell = false;
    if (e.type === 'hawk') e.hover = lerp(e.hover, 40, Math.min(1, dt * 3));
    e.x += e.vx * dt;
    return;
  }
  if (madFoeTick(e, dt)) return;
  const dx = p.x - e.x, dist = Math.abs(dx);
  e.t += dt;
  switch (e.state) {
    case 'idle': {
      e.face = Math.sign(dx) || e.face;
      let want = 0;
      if (e.type === 'archer') { if (dist < F.keep - 40) want = -e.face; else if (dist > F.keep + 60) want = e.face; }
      else if (e.type === 'hawk') {
        const tx = p.x - e.face * 140 + Math.sin(e.anim * 1.3) * 60;
        want = Math.abs(tx - e.x) > 20 ? Math.sign(tx - e.x) : 0;
        e.hover = lerp(e.hover, F.hover + Math.sin(e.anim * 3) * 14, Math.min(1, dt * 3));
      } else if (dist > F.range * 0.8) want = e.face;
      if (!e.entered) want = Math.sign(base + W / 2 - e.x);
      e.vx = lerp(e.vx, want * F.speed, Math.min(1, dt * 6 * madSlip()));
      e.cd -= dt;
      const onScreen = e.x > G.camX + 10 && e.x < G.camX + W - 10;
      const inRange = e.type === 'archer' ? dist < 760 && onScreen : e.type === 'hawk' ? dist < 280 && onScreen : dist < F.range;
      if (e.cd <= 0 && inRange && !p.dead && p.burrowT <= 0) { e.state = 'windup'; e.t = 0; e.tell = true; Sound.glint(); }
      break;
    }
    case 'windup':
      e.vx *= 0.85; e.face = Math.sign(dx) || e.face;
      if (e.t >= e.windup) {
        e.state = 'attack'; e.t = 0; e.tell = false; e.hitDone = false;
        if (e.type === 'militia') { e.vx = e.face * 260; Sound.swish(1.2); }
        else if (e.type === 'monk') { e.vx = e.face * 420; Sound.swish(1.0); }
        else if (e.type === 'archer') fireArrow(e);
        else { e.diveX = p.x; Sound.whoosh(); }
      }
      break;
    case 'attack': {
      if (e.type === 'archer') { e.state = 'recover'; e.t = 0; break; }
      if (e.type === 'hawk') {
        e.hover = lerp(F.hover, 10, ease.in(clamp(e.t / 0.4, 0, 1)));
        e.vx = (e.diveX - e.x) * 4;
        if (!e.hitDone && overlap(bodyRect(e), pRect(p))) { e.hitDone = true; if (damagePlayer(F.dmg, e)) madHawkSteal(e); }
        if (e.t > 0.45) { e.state = 'recover'; e.t = 0; }
        break;
      }
      e.vx *= 0.9;
      if (!e.hitDone && e.t <= 0.22) {
        const rr = { x: e.face > 0 ? e.x : e.x - F.reach, y: e.y - e.h, w: F.reach, h: e.h };
        if (overlap(rr, pRect(p))) { e.hitDone = true; damagePlayer(F.dmg, e); }
      }
      if (e.t > 0.32) { e.state = 'recover'; e.t = 0; }
      break;
    }
    case 'recover':
      e.vx *= 0.85;
      if (e.type === 'hawk') { e.hover = lerp(e.hover, F.hover, Math.min(1, dt * 2.5)); e.vx = -e.face * 120; }
      if (e.t > F.recover) { e.state = 'idle'; e.cd = rand(0.6, 1.6); }
      break;
  }
  for (const o of G.enemies) {
    if (o === e || o.dead) continue;
    const d = e.x - o.x;
    if (Math.abs(d) < 44 && e.type === o.type) e.x += (d >= 0 ? 1 : -1) * 70 * dt;
  }
  e.x += e.vx * dt;
  const lo = base + 24, hi = base + W - 24;
  if (e.x > lo && e.x < hi) e.entered = true;
  if (e.entered) e.x = clamp(e.x, lo, hi);
}
function hitBarricade(h, dmg) {
  h.hp -= dmg; chips(h.x, GROUND - 70, 6, '#8a6a3a'); Sound.crack(); G.shake = Math.max(G.shake, 4);
  if (h.hp <= 0) {
    h.broken = true; chips(h.x, GROUND - 70, 22, '#6b4f2a'); Sound.crash();
    addScore(100); floater(h.x, GROUND - 150, 'SMASHED', '#ffe08a', 22);
  }
}
function updateHazards(dt) {
  const p = G.player;
  for (const h of G.hazards) {
    h.t += dt;
    switch (h.type) {
      case 'spikes':
        if (p.onGround && !pInvuln(p) && Math.abs(p.x - h.x) < h.w / 2) damagePlayer(12, { x: h.x + (p.x < h.x ? 1 : -1) * 5 }, { up: true, kb: 140 });
        break;
      case 'plank':
        if (h.st === 'solid' && p.onGround && Math.abs(p.x - h.x) < h.w / 2) { h.st = 'crumble'; h.t = 0; Sound.crack(); }
        else if (h.st === 'crumble' && h.t > 0.55) { h.st = 'gone'; h.t = 0; chips(h.x, GROUND - 4, 16, '#8a6a3a'); Sound.crash(); }
        else if (h.st === 'gone') {
          if (p.onGround && !pInvuln(p) && Math.abs(p.x - h.x) < h.w / 2 - 10) damagePlayer(14, { x: h.x + (p.x < h.x ? 1 : -1) * 5 }, { up: true, kb: 140 });
          if (h.t > 5) h.st = 'solid';
        }
        break;
      case 'log': case 'boulder':
        if (h.n > 0 && h.x < G.camX + W + 300 && p.x < h.x) {
          h.cd -= dt;
          if (h.cd <= 0) {
            h.n--; h.cd = 2.4;
            const r = h.type === 'log' ? 24 : 40;
            G.projectiles.push({ id: G.nextId++, kind: h.type, x: G.camX + W + 60, y: GROUND - r, vx: -(h.type === 'log' ? 320 : 260) - G.stageIdx * 20, vy: 0, r, dmg: h.type === 'log' ? 12 : 18, owner: 'enemy', reflectable: false, hp: h.type === 'log' ? 2 : 99, life: 9, t: 0, g: 0, rot: 0 });
            Sound.shock();
          }
        }
        break;
      case 'swing': {
        const a = Math.sin(G.time * h.speed + h.phase) * 1.05;
        h.a = a; h.tx = h.x + Math.sin(a) * h.len; h.ty = BAR + 6 + Math.cos(a) * h.len;
        if (!pInvuln(p) && overlap({ x: h.tx - 34, y: h.ty - 34, w: 68, h: 68 }, pRect(p))) damagePlayer(14, { x: h.tx }, { kb: 420 });
        break;
      }
      case 'icicle':
        if (Math.abs(p.x - h.x) < h.w / 2) {
          h.cd -= dt;
          if (h.cd <= 0) {
            h.cd = rand(0.8, 1.3);
            G.projectiles.push({ id: G.nextId++, kind: 'icicle', x: p.x + p.vx * 0.6 + rand(-60, 60), y: BAR - 30, vx: 0, vy: 0, r: 12, dmg: 12, owner: 'enemy', reflectable: false, life: 4, t: 0, g: 0, wait: 0.7 });
          }
        }
        break;
    }
  }
}
function updateProjectiles(dt) {
  const p = G.player;
  for (const q of G.projectiles) {
    q.t += dt;
    if (q.kind === 'icicle') { if (q.t < q.wait) continue; q.g = 2600; }
    q.vy += (q.g || 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.kind === 'log' || q.kind === 'boulder') {
      q.rot += q.vx * dt / q.r; q.y = GROUND - q.r;
      if (!q.hitP && !pInvuln(p) && overlap({ x: q.x - q.r, y: q.y - q.r, w: q.r * 2, h: q.r * 2 }, pRect(p))) { q.hitP = true; damagePlayer(q.dmg, { x: q.x + 5 }, { up: true, kb: 200 }); }
      if (q.x < G.camX - 200 || q.t > q.life) q.dead = true;
      continue;
    }
    if (q.kind === 'ember' && Math.random() < 0.5) spawnP({ type: 'ember', x: q.x, y: q.y, vx: 0, vy: -20, life: 0.3, size: 3, color: '#ffb347' });
    const qr = { x: q.x - q.r, y: q.y - q.r, w: q.r * 2, h: q.r * 2 };
    if (q.owner === 'enemy') {
      if (!p.dead && overlap(qr, pRect(p))) { if (damagePlayer(q.dmg, { x: q.x - q.vx * 0.05 })) { q.dead = true; if (q.kind === 'plunger') madPlunger(p); } }
    } else {
      for (const e of G.enemies) if (!e.dead && overlap(qr, bodyRect(e))) { hitFoe(e, q.dmg, q); q.dead = true; break; }
      const w = G.wan;
      if (!q.dead && w && G.phase === 'duel' && w.state !== 'dying' && !w.hidden && overlap(qr, wRect(w))) hitWanderer(w, q.dmg, q, false, q);
      for (const h of G.hazards) {
        if (!q.dead && h.type === 'barricade' && !h.broken && overlap(qr, { x: h.x - 24, y: GROUND - 130, w: 48, h: 130 })) { hitBarricade(h, q.dmg); q.dead = true; }
      }
    }
    if (q.y >= GROUND) {
      q.dead = true;
      if (q.kind === 'acid') chips(q.x, GROUND - 4, 6, '#b6e34a');
      if (q.kind === 'rock') chips(q.x, GROUND - 4, 6, '#8a7a6a');
      if (q.kind === 'icicle') { chips(q.x, GROUND - 4, 10, '#dff3ff'); Sound.crack(); }
    }
    if (q.t > q.life || q.x < G.camX - 250 || q.x > G.camX + W + 250) q.dead = true;
  }
  G.projectiles = G.projectiles.filter(q => !q.dead);
}

// ============================================================
// 12. GAME LOGIC — the Wanderer (final duel of every chapter)
// ============================================================
function stunWanderer(w, d) {
  w.state = 'stun'; w.t = 0; w.stunD = d; w.tell = false; w.focusing = false; w.blocking = false; w.atk = null; w.hurtT = 0.2;
}
function wanCounter(w) {
  w.state = 'attack'; w.t = 0; w.act = { type: 'combo', n: 0 }; w.atk = { t: 0, step: 0, hit: false };
  w.blocking = false; w.vx = w.face * 200; Sound.swish(1);
}
function hitWanderer(w, dmg, src, melee, proj) {
  if (w.hidden) return;
  const front = Math.sign(src.x - w.x) === w.face;
  const charging = G.player.chargeT > 0;
  if (w.state === 'guard' && front && !charging) {
    if (proj) {
      proj.owner = 'enemy'; proj.vx = -proj.vx; proj.vy = -30; proj.g = 0; proj.reflectable = true; proj.color = '#9fe8ff';
      Sound.reflect(); floater(w.x, w.y - 140, 'REFLECTED', '#9fe8ff', 18);
      return;
    }
    if (melee) {
      const p = G.player;
      Sound.clang(); G.freeze = 0.12;
      sparks(w.x + w.face * 20, w.y - 80, w.face, 14, '#ffffff');
      floater(w.x, w.y - 150, 'PARRIED!', '#ffe08a', 24);
      p.hurtT = 0.5; p.vx = -Math.sign(w.x - p.x) * 380; p.atk = null;
      wanCounter(w);
      return;
    }
  }
  if (proj) proj.dead = true;
  const was = w.state;
  dmg *= madDmgMul(src);
  if (was === 'tea') dmg *= 2;
  w.hp -= dmg; w.flash = 0.12; w.vx += Math.sign(w.x - src.x) * 80;
  G.combo++; G.comboTimer = CONFIG.comboWindow;
  G.player.sp = Math.min(100, G.player.sp + 5);
  sparks(w.x, w.y - 60, Math.sign(w.x - src.x) || 1, 10, '#ffe9b0');
  Sound.hit(true);
  G.shake = Math.max(G.shake, 5); G.freeze = Math.max(G.freeze, 0.05);
  addScore(25 * dmg);
  if (w.hp <= 0) { wanderDown(w); return; }
  if (was === 'windup') { stunWanderer(w, 0.9); floater(w.x, w.y - 150, 'INTERRUPTED!', '#ff6b5a', 22); }
  else if (was === 'guard') { stunWanderer(w, 1.0); floater(w.x, w.y - 150, 'GUARD BROKEN', '#ff6b5a', 22); }
  if (was === 'tea') madTeaHit(w);
}
function wanderDown(w) {
  w.hp = 0; w.state = 'dying'; w.t = 0; w.tell = false; w.focusing = false; w.blocking = false; w.atk = null;
  G.phase = 'duelEnd'; G.freeze = 0.5; G.flash = 0.7; G.projectiles = [];
  Sound.crit(); Sound.setMode('none'); Sound.wind(0.6);
  const v = addScore(5000);
  floater(w.x, w.y - 160, '+' + v, '#ffe08a', 34);
}
function updateWanderer(w, dt) {
  w.flash -= dt; w.iaiT -= dt; w.hurtT -= dt; w.t += dt;
  const p = G.player, ci = G.stageIdx, ag = WAN.aggro[ci], dx = p.x - w.x, dist = Math.abs(dx);
  if (w.state === 'dying') { w.hurtT = 1; w.vx *= 0.9; physics(w, dt); if (w.t > 1.1) startWinCine(); return; }
  switch (w.state) {
    case 'intro': break;
    case 'idle': {
      w.face = Math.sign(dx) || w.face; w.blocking = false; w.focusing = false;
      let mv = 0;
      if (dist > 170) mv = w.face; else if (dist < 90) mv = -w.face;
      w.vx = lerp(w.vx, mv * WAN.speed[ci], Math.min(1, dt * 6 * madSlip()));
      w.cd -= dt;
      if (w.cd <= 0 && !p.dead) {
        const pAttacking = p.atk || p.shootT > 0;
        const opts = [['combo', dist < 240 ? 4 : 1], ['iai', dist > 160 ? 3 : 1], ['guard', pAttacking ? 4 : 1.2], ['leap', dist > 220 ? 1.5 : 0.5], ['tea', 0.9], ['broom', G.projectiles.some(q => q.owner === 'player') ? 2.5 : 0.6], ['decoy', 0.8]];
        const tot = opts.reduce((s, o) => s + o[1], 0);
        let r = Math.random() * tot, ch = 'combo';
        for (const o of opts) { r -= o[1]; if (r <= 0) { ch = o[0]; break; } }
        w.act = { type: ch, n: 0 }; w.t = 0; w.vx = 0;
        if (ch === 'guard') { w.state = 'guard'; w.blocking = true; }
        else if (ch === 'tea' || ch === 'broom' || ch === 'decoy') madWanStart(w, ch);
        else {
          w.state = 'windup'; w.tell = true; Sound.glint();
          w.windDur = (ch === 'iai' ? 0.85 : ch === 'leap' ? 0.35 : 0.42) * ag;
          if (ch === 'iai') w.focusing = true;
        }
      }
      break;
    }
    case 'windup':
      w.vx *= 0.8; w.face = Math.sign(dx) || w.face;
      if (w.t >= w.windDur) { w.tell = false; w.focusing = false; wanStart(w); }
      break;
    case 'attack': wanAttack(w, dt); break;
    case 'guard':
      w.vx *= 0.8; w.face = Math.sign(dx) || w.face;
      if (w.t > 1.3) { w.blocking = false; w.state = 'idle'; w.cd = 0.25 * ag; }
      break;
    case 'recover':
      w.vx *= 0.85;
      if (w.t > w.recDur) { w.state = 'idle'; w.cd = rand(0.35, 0.9) * ag; }
      break;
    case 'tea': case 'broom': case 'decoy': madWanUpdate(w, dt); break;
    case 'stun':
      w.vx *= 0.88; w.hurtT = Math.max(w.hurtT, 0.05);
      if (w.t > w.stunD) { w.state = 'idle'; w.cd = 0.35 * ag; }
      break;
  }
  madWanTick(w);
  physics(w, dt);
  if (G.phase === 'duel') w.x = clamp(w.x, G.arenaX + 40, G.arenaX + W - 40);
  if (Math.abs(w.vx) > 30 && w.onGround) w.runPhase += dt * Math.abs(w.vx) * 0.045;
}
function wanStart(w) {
  const p = G.player, a = w.act;
  if (a.type === 'combo') { w.state = 'attack'; w.t = 0; w.atk = { t: 0, step: 0, hit: false }; w.vx = w.face * 220; Sound.swish(1); }
  else if (a.type === 'leap') {
    w.state = 'attack'; w.t = 0; w.vy = -820; w.onGround = false;
    w.vx = clamp((p.x - w.x) * 1.2, -520, 520); w.atk = { t: 0, step: 2, hit: false }; Sound.jump();
  } else if (a.type === 'iai') {
    const x0 = w.x, tx = clamp(p.x + w.face * 130, G.arenaX + 40, G.arenaX + W - 40);
    const lo = Math.min(x0, tx), hi = Math.max(x0, tx);
    if (p.x > lo - 20 && p.x < hi + 20 && p.y > GROUND - 110) damagePlayer(20 + G.stageIdx * 2, { x: x0 }, { kb: 420 });
    w.x = tx; w.iaiT = 0.5;
    G.slashFx.push({ x1: x0, x2: tx, y: w.y - 72, t: 0, life: 0.6 });
    Sound.crit(); G.shake = 10;
    w.state = 'recover'; w.t = 0; w.recDur = 0.9;
  }
}
function wanAttack(w, dt) {
  const p = G.player, a = w.act;
  if (a.type === 'combo') {
    w.atk.t += dt; w.vx *= 0.9;
    if (!w.atk.hit && w.atk.t >= 0.05 && w.atk.t <= 0.17) {
      const reach = w.atk.step === 2 ? 150 : 120;
      const r = { x: w.face > 0 ? w.x : w.x - reach, y: w.y - 130, w: reach, h: 130 };
      if (overlap(r, pRect(p))) { w.atk.hit = true; damagePlayer(w.atk.step === 2 ? 12 : 8, w); }
    }
    if (w.atk.t >= 0.26) {
      a.n++;
      if (a.n < 3) { w.face = Math.sign(p.x - w.x) || w.face; w.atk = { t: 0, step: a.n, hit: false }; w.vx = w.face * 180; Sound.swish(1 + a.n * 0.15); }
      else { w.atk = null; w.state = 'recover'; w.t = 0; w.recDur = 0.55; }
    }
  } else if (a.type === 'leap') {
    w.atk.t = Math.min(w.atk.t + dt, 0.08);
    if (w.onGround && w.t > 0.12) {
      if (overlap({ x: w.x - 120, y: w.y - 120, w: 240, h: 120 }, pRect(p))) damagePlayer(12, w);
      ring(w.x, GROUND - 10, '#ffffff', 120); Sound.shock(); G.shake = 8;
      w.atk = null; w.state = 'recover'; w.t = 0; w.recDur = 0.7;
    }
  }
}
function startDuelIntro() {
  G.phase = 'duelIntro'; G.introT = 0; G.introFired = {};
  G.lockX = G.arenaX;
  Sound.setMode('none'); Sound.wind(1);
}
function updateDuelIntro(dt) {
  G.introT += dt;
  const w = G.wan;
  w.face = Math.sign(G.player.x - w.x) || -1;
  if (G.introT > 1.2 && !G.introFired.g) {
    G.introFired.g = true; Sound.gong();
    G.banner = { title: 'THE WANDERER', sub: WAN.subs[G.stageIdx], t: 0, dur: 2.6, boss: true };
  }
  if (G.introT > 3.8) { G.phase = 'duel'; w.state = 'idle'; w.cd = 0.8; Sound.setMode('duel'); Sound.wind(0.15); G.mad.wheelT = 0.6; bubble(w, pick(WAN_LINES.intro), 2.6); }
}

// ---------- main play update ----------
function updateCamera(dt) {
  const p = G.player;
  if (G.lockX !== null) G.camX = lerp(G.camX, G.lockX, Math.min(1, dt * 6));
  else {
    const target = clamp(p.x - W * 0.38, 0, G.arenaX);
    if (target > G.camX) G.camX = lerp(G.camX, target, Math.min(1, dt * 8));
  }
  if (G.lockX !== null) { G.minX = G.lockX + 30; G.maxX = G.lockX + W - 30; }
  else { G.minX = G.camX + 30; G.maxX = G.stageLen - 30; }
}
function updateWaves(dt) {
  for (const s of G.spawnQ) {
    s.delay -= dt;
    if (s.delay <= 0) {
      const base = G.lockX !== null ? G.lockX : G.camX;
      const f = makeFoe(s.type, s.side > 0 ? base + W + 60 : base - 60);
      f.face = -s.side; G.enemies.push(f); s.done = true;
      if (Math.random() < 0.35) bubble(f, pick(FOE_LINES[f.type].spawn), 2.2);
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
  } else if (!w && G.camX >= G.arenaX - 6) startDuelIntro();
}
function updateParticles(dt) {
  for (const p of G.particles) {
    p.t += dt;
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.bounce && p.y > GROUND) { p.y = GROUND; p.vy *= -0.35; p.vx *= 0.6; p.vr *= 0.6; }
  }
  G.particles = G.particles.filter(p => p.t < p.life);
}
function updatePlay(dt) {
  const p = G.player;
  G.shake = Math.max(0, G.shake - dt * 40);
  G.flash = Math.max(0, G.flash - dt * 2.2);
  G.hurtFlash = Math.max(0, G.hurtFlash - dt * 2);
  for (const f of G.slashFx) f.t += dt;
  G.slashFx = G.slashFx.filter(f => f.t < f.life);
  if (G.netFx) { G.netFx.t += dt; if (G.netFx.t > 0.7) G.netFx = null; }
  if (G.freeze > 0) { G.freeze -= dt; updateParticles(dt * 0.1); return; }
  if (G.comboTimer > 0) { G.comboTimer -= dt; if (G.comboTimer <= 0) G.combo = 0; }
  if (G.banner) { G.banner.t += dt; if (G.banner.t > G.banner.dur) G.banner = null; }
  G.goT = Math.max(0, G.goT - dt);
  const locked = G.phase === 'duelIntro' || G.phase === 'duelEnd';
  updatePlayer(p, dt, locked);
  if (G.state !== 'play') return;
  updateCamera(dt);
  updateWaves(dt);
  for (const e of G.enemies) updateFoe(e, dt);
  G.enemies = G.enemies.filter(e => !e.dead);
  updateHazards(dt);
  if (G.phase === 'duelIntro') updateDuelIntro(dt);
  if (G.wan && (G.phase === 'duel' || G.phase === 'duelEnd')) updateWanderer(G.wan, dt);
  if (G.state !== 'play') return;
  updateProjectiles(dt);
  updateMad(dt);
  for (const c of G.clues) {
    if (!c.taken && Math.abs(p.x - c.x) < p.w / 2 + 24 && p.y > GROUND - 200 && !p.dead) {
      c.taken = true; G.found++;
      p.hp = Math.min(p.maxHp, p.hp + 12); p.sp = Math.min(100, p.sp + 20);
      const v = addScore(400);
      floater(c.x, GROUND - 130, 'CLUE! +' + v, '#ffe08a', 24);
      floater(c.x, GROUND - 102, c.label, PAL.cream, 16);
      Sound.freed();
    }
  }
  for (const f of G.fleers) { f.t += dt; f.x += 260 * dt; }
  G.fleers = G.fleers.filter(f => f.x < G.camX + W + 100 && f.t < 6);
  updateParticles(dt);
  updateAmbient(dt);
  for (const f of G.floaters) { f.t += dt; f.y -= 40 * dt; }
  G.floaters = G.floaters.filter(f => f.t < f.life);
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
// 15. RENDERER — player, foes, hazards, clues, HUD
// ============================================================
function drawPlayer(p) {
  const C = CH[p.ci];
  if (p.burrowT > 0) {
    const x = p.x - G.camX, gt = STAGES[G.stageIdx].groundTop;
    ell(x, GROUND + 2, 50, 16, gt);
    ell(x + Math.sin(G.time * 30) * 4, GROUND - 6, 34, 12, mix(gt, '#000000', 0.2));
    return;
  }
  let alpha = p.alpha;
  if (p.inv > 0 && p.hurtT <= 0 && !p.dead && Math.floor(G.time * 18) % 2) alpha *= 0.5;
  if (p.dead) alpha *= Math.max(0, 1 - p.deadT / 1.4);
  let state = 'idle', atk = null, t = 0;
  if (p.dead) state = 'dying';
  else if (p.chargeT > 0) { state = 'attack'; atk = { type: 'dash' }; }
  else if (p.atk) { state = 'attack'; atk = { type: C.melee.anim, reach: C.melee.reach }; t = p.atk.t * (C.melee.anim === 'whip' ? 1 : 0.7); }
  else if (p.shootT > 0) { state = 'attack'; atk = { type: 'projectile' }; t = 0.2; }
  else if (p.hurtT > 0) state = 'recover';
  if (C.look === 'drone') {
    ctx.save(); ctx.globalAlpha = alpha;
    drawMinion({ x: p.x, y: p.y, face: p.face, type: 'drone', vx: p.vx, anim: p.anim, state: state === 'attack' ? 'attack' : state === 'recover' ? 'stun' : 'idle', t, tell: false, flash: p.flash, doomed: 0, hover: 0 });
    if (!p.onGround && p.vy < 0) {
      ctx.globalAlpha = alpha * (0.6 + Math.random() * 0.3);
      poly([p.x - G.camX - 8, p.y - 2, p.x - G.camX + 8, p.y - 2, p.x - G.camX, p.y + 26 + Math.random() * 12], '#ffb347');
    }
    ctx.restore();
  } else {
    drawBoss({ x: p.x, y: p.y, face: p.face, def: C.def, anim: p.anim, vx: p.vx, state, atk, t, tell: false, fly: p.hovering, phase: 1, alpha, flash: p.flash, h: p.h });
  }
}
function drawPlayerFigure(ci, sx, sy, scale, sil) {
  const fake = makePlayer(ci, sx + G.camX);
  fake.y = sy; fake.anim = G.time; fake.face = -1;
  ctx.save();
  ctx.translate(sx, sy); ctx.scale(scale, scale); ctx.translate(-sx, -sy);
  PAINT = sil || null;
  drawPlayer(fake);
  PAINT = null;
  ctx.restore();
}
function drawFoe(e) {
  const F = FOES[e.type];
  ctx.save();
  ctx.translate(e.x - G.camX, e.y);
  ctx.scale(e.face, 1);
  FLASH = e.flash > 0;
  const t = e.anim, walk = Math.abs(e.vx) > 20 ? Math.sin(t * 11) : 0;
  if (e.type === 'hawk') {
    const flap = Math.sin(t * (e.state === 'attack' ? 30 : 12));
    ctx.translate(0, -e.hover - 17);
    if (e.state === 'attack') ctx.rotate(0.6);
    poly([-20, -2, -40, -10, -38, 8], '#5a4028');
    poly([-6, -4, 8, -4, -10, -6 - 30 * flap], '#5a4028');
    ell(0, 0, 22, 10, '#7a5a3a');
    ell(-2, 4, 14, 5, '#c9a878');
    ell(16, -4, 9, 8, '#5a4028');
    poly([23, -6, 34, -1, 23, 1], '#e8b84a');
    ell(18, -6, 2, 2, '#111111');
    poly([-4, 0, 10, 0, -8, 4 + 24 * flap], '#6b4b30');
  } else {
    const robe = e.type === 'monk' ? '#c87a2a' : e.type === 'archer' ? '#5a7a4a' : '#7a6a52';
    const robeD = mix(robe, '#000000', 0.3), skin = '#e8c19a';
    poly([-9, -48, 4, -48, -2 + walk * 10, -2, -16 + walk * 10, -2], robeD);
    poly([-3, -48, 11, -48, 14 - walk * 10, -2, 0 - walk * 10, -2], robe);
    rectF(-16 + walk * 10, -5, 16, 5, '#4a3626'); rectF(-2 - walk * 10, -5, 16, 5, '#4a3626');
    poly([-14, -46, 14, -46, 15, -86, -13, -88], robe);
    rectF(-14, -52, 28, 6, robeD);
    rectF(-3, -94, 7, 8, skin);
    poly([-7, -92, 8, -92, 10, -98, 9, -108, 2, -112, -7, -110, -9, -100], skin);
    rectF(4, -102, 3.5, 1.8, '#1a1414');
    if (e.type === 'militia') poly([-30, -104, 32, -104, 1, -124], '#d9b56a');
    else if (e.type === 'archer') { poly([-9, -104, -9, -112, 0, -116, 9, -112, 10, -106], '#1a1414'); rectF(-9, -108, 19, 3, '#4a6a3a'); }
    else { for (let k = 0; k < 6; k++) ell(-10 + k * 4, -82 + k * 4, 2.5, 2.5, '#5a3a20'); }
    let ang = 0.15;
    if (e.state === 'windup') ang = -0.35; else if (e.state === 'attack') ang = 0;
    if (e.stunT > 0) ang = 1.2;
    if (e.type === 'militia') {
      const push = e.state === 'attack' ? 40 * Math.sin(clamp(e.t / 0.22, 0, 1) * Math.PI) : e.state === 'windup' ? -24 : 0;
      ctx.save(); ctx.translate(push, -66); ctx.rotate(ang);
      line(-60, 0, 110, 0, '#6b4f2a', 4);
      poly([110, -6, 136, 0, 110, 6], '#cfd8e0');
      ctx.restore();
      line(-2, -82, 10 + push * 0.6, -66, robe, 8);
    } else if (e.type === 'monk') {
      const guard = e.guardT > 0;
      ctx.save();
      if (guard) { ctx.translate(18, -84); ctx.rotate(-1.45); }
      else { const push = e.state === 'attack' ? 50 * Math.sin(clamp(e.t / 0.22, 0, 1) * Math.PI) : 0; ctx.translate(push + 4, -70); ctx.rotate(e.state === 'windup' ? -0.9 : e.state === 'attack' ? 0 : 1.25); }
      line(-70, 0, 70, 0, '#6b4f2a', 6);
      ctx.restore();
      line(-2, -82, 16, -70, robe, 8);
    } else {
      ctx.strokeStyle = col('#5a3f22'); ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(14, -70, 34, -1.15, 1.15); ctx.stroke();
      const pull = e.state === 'windup' ? clamp(e.t / e.windup, 0, 1) * 22 : 0;
      line(14 + 34 * Math.cos(-1.15), -70 + 34 * Math.sin(-1.15), 14 - pull, -70, '#e8e2d0', 1.5);
      line(14 - pull, -70, 14 + 34 * Math.cos(1.15), -70 + 34 * Math.sin(1.15), '#e8e2d0', 1.5);
      if (e.state === 'windup') { line(14 - pull, -70, 60 - pull, -70, '#6b4f2a', 2.5); poly([60 - pull, -74, 70 - pull, -70, 60 - pull, -66], '#cfd8e0'); }
      line(-2, -82, 30, -70, robe, 8);
    }
  }
  FLASH = false;
  ctx.restore();
  if (e.stunT > 0) {
    const cx = e.x - G.camX, cy = e.y - e.h / 2 - (e.hover || 0);
    ctx.save(); ctx.globalAlpha = 0.8; ctx.strokeStyle = '#e8d3a8'; ctx.lineWidth = 2;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath(); ctx.moveTo(cx + k * 14 - 30, cy - 50); ctx.lineTo(cx + k * 14 + 30, cy + 50); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + k * 14 + 30, cy - 50); ctx.lineTo(cx + k * 14 - 30, cy + 50); ctx.stroke();
    }
    ctx.restore();
  }
  if (e.tell) G.glints.push({ x: e.x + e.face * F.glint[0], y: e.y + F.glint[1] - (e.type === 'hawk' ? e.hover + 17 : 0) });
}
function drawWanderer(w) {
  if (!w || w.hidden) return;
  if (w.x < G.camX - 200 || w.x > G.camX + W + 200) return;
  FLASH = w.flash > 0;
  drawHero(w);
  FLASH = false;
  if (w.state === 'stun' || w.state === 'dying') {
    for (let i = 0; i < 3; i++) {
      const a = G.time * 5 + i * 2.1;
      star(w.x - G.camX + Math.cos(a) * 26, w.y - 135 + Math.sin(a) * 7, 7, '#ffe08a', a);
    }
  }
  if (w.state === 'guard') {
    ctx.save(); ctx.globalAlpha = 0.25 + 0.15 * Math.sin(G.time * 12);
    ell(w.x - G.camX + w.face * 30, w.y - 70, 26, 70, '#bfe9ff');
    ctx.restore();
  }
  drawWanMadProps(w);
  if (w.tell) G.glints.push({ x: w.x + w.face * (w.focusing ? 30 : 40), y: w.y - (w.focusing ? 60 : 110), big: true });
}
function drawHazards() {
  const S = STAGES[G.stageIdx];
  for (const h of G.hazards) {
    const x = h.x - G.camX;
    if (x < -500 || x > W + 500) continue;
    switch (h.type) {
      case 'spikes': spikePit(x, h.w); break;
      case 'plank':
        if (h.st === 'gone') spikePit(x, h.w);
        else {
          spikePit(x, h.w);
          const sh = h.st === 'crumble' ? Math.sin(G.time * 60) * 3 : 0;
          for (let k = 0; k < 5; k++) rectF(x - h.w / 2 + k * (h.w / 5) + 1 + sh, GROUND - 4, h.w / 5 - 3, 10, k % 2 ? '#9a7a42' : '#8a6a3a');
          if (h.st === 'crumble') line(x - 30, GROUND, x + 20, GROUND + 6, '#2a1a10', 2);
        }
        break;
      case 'swing': {
        if (h.tx === undefined) break;
        const tx = h.tx - G.camX;
        line(x, BAR + 6, tx, h.ty, '#3a2a1a', 3);
        ctx.save(); ctx.translate(tx, h.ty); ctx.rotate(-h.a);
        for (let k = -3; k <= 3; k++) {
          rectF(k * 9 - 4, -40, 8, 80, k % 2 ? '#6b8a52' : '#86a866');
          poly([k * 9 - 4, 40, k * 9 + 4, 40, k * 9, 52], '#c9b07a');
        }
        rectF(-34, -24, 68, 6, '#5a3f22'); rectF(-34, 18, 68, 6, '#5a3f22');
        ctx.restore();
        ell(x, BAR + 6, 6, 6, '#3a2a1a');
        break;
      }
      case 'icicle':
        for (let k = 0; k < 14; k++) {
          const ix = x - h.w / 2 + k * (h.w / 14) + 20;
          poly([ix - 8, BAR, ix + 8, BAR, ix, BAR + 26 + (k % 3) * 10], '#dff3ff');
        }
        break;
      case 'barricade': {
        if (h.broken) {
          for (let k = 0; k < 4; k++) { ctx.save(); ctx.translate(x - 30 + k * 20, GROUND - 4); ctx.rotate(1.2 + k * 0.4); rectF(-30, -4, 60, 8, '#6b4f2a'); ctx.restore(); }
          break;
        }
        const sh = h.hp < 6 ? Math.sin(G.time * 50) * (6 - h.hp) * 0.3 : 0;
        for (let k = 0; k < 5; k++) {
          const px = x - 24 + k * 12 + sh, top = GROUND - 120 - (k % 2) * 14;
          rectF(px - 5, top, 10, GROUND - top, k % 2 ? '#8a6a3a' : '#7a5a32');
          poly([px - 5, top, px + 5, top, px, top - 14], '#c9a35a');
        }
        rectF(x - 34 + sh, GROUND - 92, 68, 9, '#5a3f22'); rectF(x - 34 + sh, GROUND - 42, 68, 9, '#5a3f22');
        if (h.hp <= 4) line(x - 20, GROUND - 100, x + 6, GROUND - 60, '#2a1a10', 2);
        if (h.hp <= 2) line(x + 10, GROUND - 80, x - 8, GROUND - 30, '#2a1a10', 2);
        break;
      }
    }
  }
  void S;
}
function spikePit(x, w) {
  rectF(x - w / 2, GROUND, w, 22, '#140e0c');
  for (let k = 0; k < Math.floor(w / 16); k++) {
    const sx = x - w / 2 + 8 + k * 16;
    poly([sx - 6, GROUND + 8, sx + 6, GROUND + 8, sx, GROUND - 24], '#b89a64');
    poly([sx - 2, GROUND - 14, sx + 2, GROUND - 14, sx, GROUND - 24], '#e8d3a8');
  }
}
function drawClue(c) {
  if (c.taken) return;
  const x = c.x - G.camX;
  if (x < -60 || x > W + 60) return;
  const y = GROUND - 46 + Math.sin(G.time * 3 + c.x) * 6;
  ell(x, y, 34, 34, 'rgba(255,224,138,0.15)'); ell(x, y, 22, 22, 'rgba(255,224,138,0.25)');
  if (c.kind === 'thread') {
    ctx.strokeStyle = '#c8323c'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 16, y);
    for (let k = 1; k <= 8; k++) ctx.lineTo(x - 16 + k * 4, y + Math.sin(k * 1.3 + G.time * 4) * 5);
    ctx.stroke();
  } else if (c.kind === 'sandal') {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.3);
    ell(0, 0, 18, 8, '#c9a35a'); line(-4, -2, 8, -6, '#c8323c', 3); line(8, -6, 12, 2, '#c8323c', 3);
    ctx.restore();
  } else {
    ell(x - 8, y + 4, 7, 12, 'rgba(40,26,18,0.85)', -0.2); ell(x + 9, y - 6, 7, 12, 'rgba(40,26,18,0.85)', -0.2);
  }
  if (Math.sin(G.time * 4 + c.x) > 0.5) text('?', x, y - 44, 24, '#ffe08a', 'center', FT);
}
function drawProjectilesR() {
  for (const q of G.projectiles) {
    const x = q.x - G.camX;
    if (q.kind === 'log') {
      ctx.save(); ctx.translate(x, q.y); ctx.rotate(q.rot);
      ell(0, 0, q.r, q.r, '#7a5a32'); ell(0, 0, q.r * 0.7, q.r * 0.7, '#9a7a48'); ell(0, 0, q.r * 0.35, q.r * 0.35, '#7a5a32');
      rectF(-q.r, -2, q.r * 2, 4, '#5a3f22');
      ctx.restore(); continue;
    }
    if (q.kind === 'boulder') {
      ctx.save(); ctx.translate(x, q.y); ctx.rotate(q.rot);
      const r = q.r;
      poly([-r, -r * 0.3, -r * 0.5, -r, r * 0.4, -r * 0.95, r, -r * 0.2, r * 0.8, r * 0.7, -r * 0.2, r, -r * 0.9, r * 0.5], '#7d7a76');
      poly([-r * 0.5, -r, r * 0.4, -r * 0.95, r * 0.2, -r * 0.5, -r * 0.4, -r * 0.6], '#a3a09b');
      ctx.restore(); continue;
    }
    if (q.kind === 'icicle') {
      if (q.t < q.wait) {
        ctx.save(); ctx.globalAlpha = 0.25 + 0.5 * (q.t / q.wait);
        ell(x, GROUND + 4, 26 * (q.t / q.wait) + 6, 6, '#1a2030');
        ctx.restore();
      } else poly([x - 10, q.y - 30, x + 10, q.y - 30, x, q.y + 12], '#dff3ff');
      continue;
    }
    if (q.kind === 'plunger') {
      const a = Math.atan2(q.vy, q.vx);
      ctx.save(); ctx.translate(x, q.y); ctx.rotate(a);
      line(-30, 0, 4, 0, '#8a5a2a', 4); ell(10, 0, 7, 11, '#c8323c');
      ctx.restore(); continue;
    }
    if (q.kind === 'arrow') {
      const a = Math.atan2(q.vy, q.vx);
      ctx.save(); ctx.translate(x, q.y); ctx.rotate(a);
      line(-30, 0, 6, 0, q.owner === 'player' ? '#9fe8ff' : '#6b4f2a', 3);
      poly([6, -5, 16, 0, 6, 5], '#cfd8e0');
      poly([-30, 0, -36, -6, -24, 0], '#e8e2d0'); poly([-30, 0, -36, 6, -24, 0], '#e8e2d0');
      ctx.restore(); continue;
    }
    if (q.kind === 'rock') { ell(x, q.y, q.r, q.r * 0.85, '#8a7a6a', q.t * 8); ell(x - 3, q.y - 3, q.r * 0.4, q.r * 0.3, '#b0a090'); continue; }
    const c = q.color;
    const a = Math.atan2(q.vy, q.vx);
    ell(x, q.y, q.r * 2.4, q.r * 1.3, hexA(c, 0.35), a);
    ell(x, q.y, q.r * 1.6, q.r * 0.8, c, a);
    ell(x, q.y, q.r * 0.7, q.r * 0.45, '#ffffff', a);
  }
}
function drawNetFx() {
  const n = G.netFx;
  if (!n) return;
  const k = n.t / 0.7, r = 60 + k * 600;
  ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#e8d3a8'; ctx.lineWidth = 2;
  const x = n.x - G.camX;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x, n.y); ctx.lineTo(x + Math.cos(a) * r, n.y + Math.sin(a) * r * 0.5); ctx.stroke(); }
  for (const f of [0.4, 0.7, 1]) { ctx.beginPath(); ctx.ellipse(x, n.y, r * f, r * f * 0.5, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}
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
  const p = G.player, C = CH[p.ci], S = STAGES[G.stageIdx];
  text('LIFE', 22, 19, 14, PAL.cream);
  bar(64, 12, 250, 13, p.hp / p.maxHp, p.hp < p.maxHp * 0.3 && Math.floor(G.time * 6) % 2 ? '#ff6b5a' : PAL.red);
  const ready = p.sp >= C.special.cost;
  text('SPECIAL', 22, 39, 11, '#ffc78a');
  bar(76, 34, 238, 8, p.sp / 100, ready ? (Math.floor(G.time * 4) % 2 ? '#ffb347' : '#ffd08a') : '#7a5a3a');
  rectF(76 + 238 * C.special.cost / 100 - 1, 32, 2, 12, PAL.cream);
  for (let i = 0; i < Math.max(0, G.lives); i++) { ctx.save(); ctx.translate(340 + i * 24, 27); ctx.rotate(Math.PI / 4); rectF(-6, -6, 12, 12, PAL.red); ctx.restore(); }
  text(`${C.name} · CHAPTER ${ROMAN[G.stageIdx]}`, W / 2, 20, 17, PAL.cream, 'center', FT);
  text(S.name, W / 2, 41, 13, '#a8987c', 'center');
  text('SCORE ' + String(G.score).padStart(7, '0'), W - 22, 20, 22, PAL.cream, 'right');
  text('BEST ' + String(G.hi).padStart(7, '0'), W - 22, 42, 13, '#a8987c', 'right');
  if (Sound.muted) text('♪ OFF', W - 200, 42, 13, '#a8987c', 'right');
  const by = H - BAR, w = G.wan;
  if (w && (G.phase === 'duel' || G.phase === 'duelEnd' || (G.phase === 'duelIntro' && G.introT > 1.2))) {
    text('THE WANDERER', 22, by + 28, 18, PAL.cream, 'left', FT);
    bar(300, by + 21, 640, 14, w.hp / w.maxHp, '#3a4aa8');
    text('hit him while he winds up · wait out his guard · jump his dash', 960, by + 28, 12, '#8f8270');
  } else {
    text(C.hint, 22, by + 28, 14, '#8f8270');
  }
  if (G.combo >= 3 && !(w && G.phase === 'duel')) {
    const mult = 1 + Math.min(4, Math.floor(G.combo / 5)) * 0.5;
    text(`${G.combo} HITS`, W - 22, by + 22, 22, '#ffe08a', 'right', FT);
    text(`×${mult.toFixed(1)}`, W - 22, by + 44, 14, PAL.cream, 'right');
  } else if (!(w && G.phase === 'duel')) {
    text(`CLUES ${G.found}/${G.cluesTotal}`, W - 22, by + 28, 16, '#ffe08a', 'right');
  }
  if (G.goT > 0 && Math.floor(G.time * 4) % 2 === 0) text('GO ▶', W - 70, H / 2 - 40, 48, PAL.cream, 'right', FT);
}
function drawBanner() {
  const bn = G.banner;
  if (!bn) return;
  const t = bn.t, a = Math.min(1, t / 0.3) * Math.min(1, (bn.dur - t) / 0.5);
  const grow = ease.out(clamp(t / 0.5, 0, 1));
  ctx.save(); ctx.globalAlpha = Math.max(0, a);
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
function wrapText(str, maxW, size, font = FB) {
  ctx.save(); ctx.font = `${size}px ${font}`;
  const words = str.split(' '), lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  ctx.restore();
  return lines;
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
// 16½. MADNESS — the chaos layer (wheel, mutators, bubbles, slapstick)
// ============================================================
const MAD_FORCE = new URLSearchParams(location.search).get('mut');
const MUTS = {
  moon:    { label: 'MOON GRAVITY', sub: 'what goes up… takes a while', color: '#bfe9ff' },
  mirror:  { label: 'MIRROR WORLD', sub: 'left is right. right is wrong.', color: '#ff9be0' },
  disco:   { label: 'DISCO INFERNO', sub: 'everybody dance. yes, you too.', color: '#ffe08a' },
  slip:    { label: 'SLIPPERY SLOPE', sub: 'who waxed the ground?', color: '#9fe8ff' },
  turbo:   { label: 'TURBO', sub: 'everything, but faster', color: '#ff6b5a' },
  chicken: { label: 'CHICKEN STORM', sub: 'catch them. trust us.', color: '#fff3c4' },
  bounce:  { label: 'BOUNCE HOUSE', sub: 'boing. boing. boing.', color: '#b6e34a' },
  chain:   { label: 'CHAIN REACTION', sub: 'every K.O. goes KABOOM', color: '#ffb347' },
  tiny:    { label: 'TINY TROUBLE', sub: 'you are small. they are confused.', color: '#d6c2ff' },
  giant:   { label: 'GIANT MODE', sub: 'you are HUGE. double damage.', color: '#ffd08a' },
};
const MUT_KEYS = Object.keys(MUTS);
const MUT_REACT = ['WHAT.', 'Why is this happening?!', 'I did not sign up for this', 'Oh no. Oh YES.', 'Is it me or is it weird?'];
const HIT_WORDS = ['BONK!', 'WHAM!', 'POW!', 'THWACK!', 'KAPOW!', 'BOING!', 'SPLAT!', 'ZONK!'];
const FOE_LINES = {
  militia: {
    spawn: ['For the village!', 'Is he paying us for this?', 'Wait, which one is the bad guy?', 'I brought snacks!', 'My mom thinks I\'m at work'],
    hit: ['Ow!', 'Not the face!', 'Rude!'],
    ko: ['MY HAT!', 'Tell my goat I loved her', 'I\'m fine! I\'m fine!', 'Worth it.', 'I quit!'],
    argue: [['That\'s MY spot!', 'No, MY spot!'], ['You poke first.', 'No, YOU poke first.'], ['Nice spear.', '…thanks? Yours too?']],
  },
  monk: {
    spawn: ['Inner peace… outer punching', 'I trained 40 years for this', 'Om… nom… nom'],
    hit: ['I sense… a bruise', 'Ouch, in a spiritual way'],
    ko: ['Enlightenment… is… far', 'I see the light. It is the sky.', 'Namaste… away'],
    med: ['Brb, meditating', 'One sec. Finding my center.', 'Ommmmmm'],
  },
  archer: {
    spawn: ['I never miss!', 'I mostly never miss', 'Plunger time!', 'Hold still please'],
    hit: ['Hey! I was aiming!', 'Arrows hurt less than this'],
    ko: ['I MISSED!', 'Archery was a phase', 'Tell the plungers I tried'],
  },
  hawk: {
    spawn: ['SKREE!', 'Shiny meter… mine!', 'CAW. That is all.'],
    hit: ['SQUAWK!'],
    ko: ['SQUAWK?!', 'Feathers everywhere!'],
    steal: ['Shiny! Mine!', 'Thanks for the energy!', 'CAW-CAW-CAWNFISCATED'],
  },
};
const TAUNTS = [
  { idle: ['UNIT D-113 IS DOING GREAT', 'Promotion incoming!', 'Error 404: fear not found', 'Beep boop. Mostly boop.'], kill: ['Logged!', 'Achievement unlocked!', 'Was that allowed?'], hurt: ['OW. I can\'t feel pain. OW anyway.', 'Requesting backup. Any backup.'], mad: ['OVERCLOCKING!!!', 'SYSTEM: SPICY'] },
  { idle: ['That\'s 50 gold… 100 gold…', 'Nothing personal, it\'s business', 'Cha-ching!'], kill: ['Add it to the tab', 'Easy money', 'Next!'], hurt: ['That\'s coming out of your bounty!', 'I\'ll invoice you for that'], mad: ['DOUBLE BOUNTY TIME!', 'Somebody stop me. Nobody? Good.'] },
  { idle: ['Grimtusk is having a wonderful day', 'Grimtusk requires snacks', 'GRIMTUSK SMASH POLITELY'], kill: ['Grimtusk is pleased', 'Smashed. Grimtusk apologises. Not really.'], hurt: ['Grimtusk felt that. Grimtusk is upset.', 'Hey! Grimtusk was posing!'], mad: ['GRIMTUSK IS VERY BIG NOW', 'GRIMTUSK GO BRRR'] },
  { idle: ['Do NOT touch my eggs', 'Hissss-terical', 'Mother is VERY disappointed'], kill: ['Ssssorry, not sorry', 'Go to your room!'], hurt: ['How DARE you, I\'m a mother!', 'That\'s it, no dessert'], mad: ['MOTHER IS ANGRY NOW', 'Hisssss! HISSSSSS!'] },
  { idle: ['MWAHAHA— *cough*', 'Bow before the ash!', 'I rehearsed this laugh'], kill: ['Too easy. Again!', 'Kneel. Or don\'t. Whatever.'], hurt: ['My robe! It\'s dry-clean only!', 'Ow! My dignity!'], mad: ['MWAHAHAHAHAHAHA', 'ASH! EVERYWHERE!'] },
];
const WAN_LINES = {
  intro: ['Excuse me.', 'Have we met?', 'I\'m just passing through.', 'Is this about the parking?', 'Oh. You again. Hello.'],
  tea: ['Tea time.', 'One moment, please.', 'Would you like some? No? Fine.'],
  rude: ['Rude.', 'I was DRINKING that.', 'Do you mind?'],
  broom: ['Let me tidy up.', 'So messy.', 'Shoo.'],
  decoy: ['Which one is me?', 'Guess.', 'Leaves are my thing now.'],
  found: ['Found me.', 'Lucky guess.', 'Hm. Well played.'],
  fake: ['NOPE!', 'Wrong pile!', 'Just leaves!', 'Confetti!'],
};
const CINE_LINES = [
  '…he left a polite thank-you note.',
  '…he also took your snacks.',
  '…he slipped away. On a banana peel.',
  '…he waved. Politely. Then vanished.',
  '…a chicken was seen leaving with him.',
];
const CRATE_KINDS = ['banana', 'pepper', 'spring', 'tea', 'mystery'];
const RAINBOW = ['#ff6b5a', '#ffb347', '#ffe08a', '#b6e34a', '#6ad8ff', '#9b8cff', '#ff9be0'];

// ---------- extra sounds built on the Sound engine ----------
const Sfx = {
  boing: () => Sound.tone({ freq: 180, f2: 620, dur: 0.25, vol: 0.12 }),
  bawk: () => { Sound.tone({ freq: 620, f2: 900, type: 'square', dur: 0.09, vol: 0.05 }); setTimeout(() => Sound.tone({ freq: 700, f2: 420, type: 'square', dur: 0.14, vol: 0.05 }), 90); },
  pop: () => Sound.tone({ freq: 900, f2: 300, type: 'triangle', dur: 0.12, vol: 0.1 }),
  tick: () => Sound.tone({ freq: 1800, type: 'square', dur: 0.03, vol: 0.035 }),
  boom: () => { Sound.shock(); Sound.noise(0.5, { type: 'lowpass', freq: 1200, f2: 100, vol: 0.4 }); },
  slurp: () => Sound.noise(0.5, { freq: 600, f2: 1600, q: 3, vol: 0.12, attack: 0.1 }),
  twinkle: () => { Sound.tone({ freq: 2093, dur: 0.3, vol: 0.05 }); setTimeout(() => Sound.tone({ freq: 3136, dur: 0.4, vol: 0.04 }), 80); },
  mad: () => [0, 4, 7, 12].forEach((n, i) => setTimeout(() => Sound.tone({ freq: 440 * Math.pow(2, n / 12), type: 'sawtooth', dur: 0.18, vol: 0.07 }), i * 70)),
};

// ---------- state & modifiers ----------
function freshMad() {
  return {
    mut: null, mutT: 0, lastMut: null, wheelT: 12, spin: 0, spinRes: null, spinAng: 0, spinFrom: 0, spinTo: 0, spinSeg: 0,
    madT: 0, madCd: 0, trail: [], trailT: 0, crates: [], chickens: [], peels: [], yeets: [], twinkles: [], bubbles: [],
    decoys: null, crateT: 18, chickT: 0, tauntT: 9,
  };
}
function madReset() { G.mad = freshMad(); if (MAD_FORCE) G.mad.wheelT = 1.5; }
const isMut = k => !!G.mad && G.mad.mut === k && G.mad.mutT > 0;
const madGrav = () => isMut('moon') ? 0.35 : 1;
const madTimeMul = () => isMut('turbo') ? 1.6 : 1;
const madSlip = () => isMut('slip') ? 0.08 : 1;
const madSpeedMul = p => (G.mad.madT > 0 ? 1.3 : 1) * (isMut('slip') ? 1.25 : 1) * (p.plungerT > 0 ? 0.5 : 1);
function madDmgMul(src) {
  if (!src || !G.mad) return 1;
  const mine = src === G.player || src.owner === 'player';
  return mine ? (G.mad.madT > 0 ? 2 : 1) * (isMut('giant') ? 2 : 1) : 1;
}
const madIncomingMul = () => isMut('tiny') ? 0.5 : 1;
const playerScale = () => (isMut('tiny') ? 0.55 : isMut('giant') ? 1.6 : 1) * (G.mad && G.mad.madT > 0 ? 1.3 : 1);

// ---------- speech bubbles ----------
function bubble(ent, str, life = 1.8, delay = 0) {
  const M = G.mad;
  if (!M || !ent || !str) return;
  if (M.bubbles.length > 5) M.bubbles.shift();
  M.bubbles.push({ ent, text: str, t: -delay, life: life + delay, x: ent.x, y: ent.y - (ent.h || 100) - (ent.hover || 0) - 24 });
}
function roundRectPath(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawBubbles() {
  const M = G.mad;
  if (!M) return;
  ctx.save(); ctx.font = `15px ${FB}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  for (const b of M.bubbles) {
    if (b.t < 0) continue;
    let x = b.x - G.camX;
    if (isMut('mirror')) x = W - x;
    const w = ctx.measureText(b.text).width + 22, h = 28;
    const bx = clamp(x - w / 2, 8, W - w - 8), by = clamp(b.y - h, BAR + 6, H - BAR - 40);
    const tip = clamp(x, bx + 14, bx + w - 14);
    const pop = Math.min(1, b.t * 8), fade = Math.min(1, (b.life - b.t) * 3);
    ctx.save(); ctx.globalAlpha = fade;
    ctx.translate(tip, by + h); ctx.scale(pop, pop); ctx.translate(-tip, -(by + h));
    roundRectPath(bx, by, w, h, 10);
    ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.strokeStyle = '#1a1418'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tip - 7, by + h - 1); ctx.lineTo(tip + 7, by + h - 1); ctx.lineTo(tip, by + h + 10); ctx.closePath();
    ctx.fill(); ctx.stroke();
    rectF(tip - 6, by + h - 3, 12, 3, '#fffaf0');
    ctx.fillStyle = '#1a1418'; ctx.fillText(b.text, bx + w / 2, by + h / 2 + 1);
    ctx.restore();
  }
  ctx.restore();
}
function drawFloatersM() {
  for (const f of G.floaters) {
    const a = 1 - Math.max(0, (f.t - f.life * 0.6) / (f.life * 0.4));
    let x = f.x - G.camX;
    if (isMut('mirror')) x = W - x;
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = `${f.size}px ${FT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,8,12,0.85)'; ctx.strokeText(f.str, x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.str, x, f.y);
    ctx.restore();
  }
}

// ---------- the Madness Wheel ----------
function spinWheel() {
  const M = G.mad, n = MUT_KEYS.length;
  M.spinRes = MAD_FORCE && MUTS[MAD_FORCE] ? MAD_FORCE : pick(MUT_KEYS.filter(k => k !== M.lastMut));
  const idx = MUT_KEYS.indexOf(M.spinRes);
  let target = -Math.PI / 2 - (idx + 0.5) / n * Math.PI * 2;
  while (target < M.spinAng + Math.PI * 8) target += Math.PI * 2;
  M.spinFrom = M.spinAng; M.spinTo = target; M.spin = 1.6;
  Sound.glint();
}
function applyMut(k) {
  const M = G.mad, p = G.player;
  M.mut = k; M.mutT = 12; M.lastMut = k;
  G.banner = { title: MUTS[k].label, sub: MUTS[k].sub, t: 0, dur: 2.4, boss: true };
  Sound.sting(); G.flash = 0.25;
  if (k === 'chicken') M.chickT = 0;
  if (k === 'disco') for (const e of G.enemies) if (e.type !== 'hawk') e.danceT = rand(0.8, 1.6);
  if (p && !p.dead) bubble(p, pick(MUT_REACT), 2, 0.4);
}

// ---------- crates & pickups ----------
function dropCrate(x, y) { G.mad.crates.push({ x: clamp(x, G.minX + 20, G.maxX - 20), y, vy: 0, landed: false, t: 0, kind: pick(CRATE_KINDS) }); }
function confetti(x, y, n = 30) {
  for (let i = 0; i < n; i++) spawnP({ type: 'chip', x, y, vx: rand(-320, 320), vy: rand(-620, -150), g: 700, life: rand(0.9, 1.6), size: rand(5, 9), color: pick(RAINBOW), rot: rand(0, 6), vr: rand(-14, 14) });
}
function openCrate(c) {
  const p = G.player, M = G.mad;
  chips(c.x, c.y - 20, 12, '#a07a40'); Sfx.pop();
  switch (c.kind) {
    case 'banana':
      for (let k = 1; k <= 3; k++) M.peels.push({ x: clamp(p.x + p.face * 110 * k, G.minX, G.maxX) });
      floater(c.x, c.y - 80, 'BANANAS!', '#f2d03a', 26); bubble(p, 'Peel-fect.', 1.6); break;
    case 'pepper': p.pepperT = 5; floater(c.x, c.y - 80, 'HOT PEPPER!', '#ff4d2e', 26); bubble(p, 'SPICY!!!', 1.4); break;
    case 'spring': p.springT = 12; floater(c.x, c.y - 80, 'SPRING SHOES!', '#b6e34a', 26); bubble(p, 'Boing?', 1.4); break;
    case 'tea': p.hp = p.maxHp; floater(c.x, c.y - 80, 'TEA — FULL HEALTH', '#9bff8a', 24); bubble(p, 'Ahh.', 1.6); Sfx.slurp(); break;
    default:
      floater(c.x, c.y - 80, '? ? ?', '#ff9be0', 30);
      M.mut = null; M.mutT = 0;
      if (M.spin <= 0) spinWheel();
  }
}

// ---------- main madness tick (called from updatePlay) ----------
function updateMad(dt) {
  const M = G.mad, p = G.player;
  const active = G.phase === 'walk' || G.phase === 'wave' || G.phase === 'duel';
  const n = MUT_KEYS.length;
  if (M.mutT > 0 && M.mut) {
    M.mutT -= dt;
    if (M.mutT <= 0) { M.mut = null; M.wheelT = rand(14, 20); }
  } else if (M.spin > 0) {
    M.spin -= dt;
    M.spinAng = lerp(M.spinFrom, M.spinTo, ease.out(clamp(1 - M.spin / 1.6, 0, 1)));
    const seg = Math.floor(M.spinAng / (Math.PI * 2 / n));
    if (seg !== M.spinSeg) { M.spinSeg = seg; Sfx.tick(); }
    if (M.spin <= 0) applyMut(M.spinRes);
  } else if (active) {
    M.wheelT -= dt;
    if (M.wheelT <= 0) spinWheel();
  }
  // Mad Mode
  if (M.madCd > 0) M.madCd -= dt;
  if (M.madT > 0) {
    M.madT -= dt; M.trailT -= dt;
    if (M.trailT <= 0) { M.trailT = 0.05; M.trail.push({ x: p.x, y: p.y, face: p.face, anim: p.anim, hue: (G.time * 400) % 360, t: 0 }); }
    if (M.madT <= 0) floater(p.x, p.y - p.h - 30, '…calm again', '#ffffff', 18);
  } else if (G.combo >= 15 && M.madCd <= 0 && !p.dead) {
    M.madT = 8; M.madCd = 14;
    G.banner = { title: 'YOU WENT MAD!', sub: 'double damage · rainbow mode · 8 seconds', t: 0, dur: 2, boss: true };
    Sfx.mad(); G.flash = 0.4;
    bubble(p, pick(TAUNTS[p.ci].mad), 2);
  }
  for (const tr of M.trail) tr.t += dt;
  M.trail = M.trail.filter(tr => tr.t < 0.35);
  p.w = CH[p.ci].w * playerScale(); p.h = CH[p.ci].h * playerScale();
  if (G.phase !== 'duelIntro' && G.phase !== 'duelEnd') Sound.setMode((isMut('disco') || M.madT > 0) ? 'disco' : (G.phase === 'duel' ? 'duel' : 'calm'));
  // chicken storm
  if (isMut('chicken')) {
    M.chickT -= dt;
    if (M.chickT <= 0) { M.chickT = rand(0.15, 0.4); M.chickens.push({ x: G.camX + rand(40, W - 40), y: BAR - 20, vy: rand(0, 200), vx: rand(-60, 60), t: 0, landed: false, face: pick([-1, 1]) }); }
  }
  for (const c of M.chickens) {
    c.t += dt;
    if (!c.landed) {
      c.vy += 900 * madGrav() * dt; c.y += c.vy * dt; c.x += c.vx * dt;
      for (const e of G.enemies) {
        if (!e.dead && overlap({ x: c.x - 14, y: c.y - 24, w: 28, h: 24 }, bodyRect(e))) { c.dead = true; floater(c.x, c.y - 30, 'BAWK!', '#fff3c4', 20); Sfx.bawk(); hitFoe(e, 3, { x: c.x }, true); break; }
      }
      if (c.y >= GROUND) { c.y = GROUND; c.landed = true; c.vx = c.face * rand(80, 160); }
    } else { c.x += c.vx * dt; if (Math.random() < dt) c.vx = -c.vx; if (c.t > 7) c.dead = true; }
    if (!c.dead && !p.dead && overlap({ x: c.x - 16, y: c.y - 26, w: 32, h: 26 }, pRect(p))) {
      c.dead = true; const v = addScore(150);
      floater(c.x, c.y - 30, '+' + v + ' BAWK', '#fff3c4', 18); Sfx.bawk();
      p.sp = Math.min(100, p.sp + 6);
    }
  }
  M.chickens = M.chickens.filter(c => !c.dead && c.x > G.camX - 100 && c.x < G.camX + W + 100);
  // crates from the sky
  if (active && G.phase !== 'duel') { M.crateT -= dt; if (M.crateT <= 0) { M.crateT = rand(16, 24); dropCrate(G.camX + rand(220, W - 120), BAR); } }
  for (const c of M.crates) {
    c.t += dt;
    if (!c.landed) { c.vy += 1400 * madGrav() * dt; c.y += c.vy * dt; if (c.y >= GROUND) { c.y = GROUND; c.landed = true; Sfx.pop(); } }
    if (!p.dead && overlap({ x: c.x - 22, y: c.y - 40, w: 44, h: 40 }, pRect(p))) { c.dead = true; openCrate(c); }
  }
  M.crates = M.crates.filter(c => !c.dead && c.t < 25);
  // banana peels
  const w = G.wan;
  for (const pe of M.peels) {
    for (const e of G.enemies) {
      if (!pe.dead && !e.dead && e.type !== 'hawk' && Math.abs(e.x - pe.x) < 26) {
        pe.dead = true; e.stunT = 1.6; e.vx = pick([-1, 1]) * 420; e.tell = false; e.state = 'idle';
        bubble(e, 'WHOOPS!', 1.4); Sfx.boing(); floater(e.x, e.y - e.h - 20, 'SLIP!', '#ffe08a', 22);
      }
    }
    if (!pe.dead && w && G.phase === 'duel' && !w.hidden && w.state !== 'dying' && w.onGround && Math.abs(w.x - pe.x) < 26) {
      pe.dead = true; stunWanderer(w, 1.4); bubble(w, '…really?', 1.6); Sfx.boing(); floater(w.x, w.y - 150, 'SLIP!', '#ffe08a', 24);
    }
  }
  M.peels = M.peels.filter(pe => !pe.dead);
  // slapstick K.O. flights
  for (const y of M.yeets) {
    y.t += dt; y.vy += 1300 * madGrav() * dt; y.x += y.vx * dt; y.y += y.vy * dt; y.rot += y.vr * dt;
    if (y.t > 1.0) { y.dead = true; M.twinkles.push({ x: y.x, y: Math.max(BAR + 30, y.y), t: 0 }); Sfx.twinkle(); }
  }
  M.yeets = M.yeets.filter(y => !y.dead);
  for (const tw of M.twinkles) tw.t += dt;
  M.twinkles = M.twinkles.filter(tw => tw.t < 0.6);
  if (M.decoys) checkDecoys();
  for (const b of M.bubbles) {
    b.t += dt;
    if (b.ent && !b.ent.dead) { b.x = b.ent.x; b.y = b.ent.y - (b.ent.h || 100) - (b.ent.hover || 0) - (b.ent.kind === 'wanderer' ? 30 : 24); }
  }
  M.bubbles = M.bubbles.filter(b => b.t < b.life);
  M.tauntT -= dt;
  if (M.tauntT <= 0) { M.tauntT = rand(10, 16); if (!p.dead) bubble(p, pick(TAUNTS[p.ci].idle), 2.4); }
}

// ---------- player extras ----------
function madPlayerTick(p, dt) {
  if (p.pepperT > 0) {
    p.pepperT -= dt; p.fireT = (p.fireT || 0) - dt;
    if (p.fireT <= 0 && !p.dead && p.burrowT <= 0) {
      p.fireT = 0.07;
      G.projectiles.push({ id: G.nextId++, kind: 'ember', x: p.x + p.face * (p.w / 2 + 8), y: p.y - p.h * 0.7, vx: p.face * rand(480, 620), vy: rand(-80, 40), r: 10, dmg: 0.4, owner: 'player', reflectable: false, color: pick(['#ff7a2a', '#ffb347', '#ff4d2e']), life: 0.45, t: 0, g: 0 });
    }
  }
  if (p.springT > 0) p.springT -= dt;
  if (p.plungerT > 0) p.plungerT -= dt;
  if (isMut('bounce') && p.onGround && !p.dead && p.burrowT <= 0) { p.vy = -620; p.onGround = false; if (Math.random() < 0.3) Sfx.boing(); }
}
function madPlunger(p) {
  p.plungerT = 3.5; Sfx.boing();
  floater(p.x, p.y - p.h - 20, '*THWOOP*', '#ff6b5a', 24);
  bubble(p, pick(['Get it OFF!', 'Is this a plunger?!', 'Undignified.']), 1.6);
}

// ---------- foe quirks ----------
function madFoeTick(e, dt) {
  if (e.medT > 0) {
    e.medT -= dt; e.hover = lerp(e.hover, 110, Math.min(1, dt * 3)); e.tell = false; e.vx *= 0.9; e.x += e.vx * dt;
    if (e.medT <= 0) bubble(e, '…and I\'m back.', 1.4);
    return true;
  }
  if (e.type === 'monk' && e.hover > 0.5) e.hover = lerp(e.hover, 0, Math.min(1, dt * 4));
  if (e.danceT > 0) { e.danceT -= dt; e.vx *= 0.85; e.tell = false; e.x += e.vx * dt; e.dancing = true; return true; }
  e.dancing = false;
  if (e.state === 'idle' && e.entered) {
    if (e.type === 'monk' && Math.random() < dt * 0.07) { e.medT = 2.6; bubble(e, pick(FOE_LINES.monk.med), 1.8); return true; }
    if (isMut('disco') && e.type !== 'hawk' && Math.random() < dt * 0.6) {
      e.danceT = rand(1.2, 2.2);
      if (Math.random() < 0.4) bubble(e, pick(['Is this my song?!', 'DANCE BREAK!', 'I can\'t stop!']), 1.6);
      return true;
    }
    if (e.type === 'militia' && Math.random() < dt * 0.05) {
      const o = G.enemies.find(f => f !== e && !f.dead && f.type === 'militia' && Math.abs(f.x - e.x) < 130);
      if (o) {
        const pair = pick(FOE_LINES.militia.argue);
        bubble(e, pair[0], 1.8); bubble(o, pair[1], 1.8, 0.7);
        e.danceT = 2.2; o.danceT = 2.2;
        e.face = Math.sign(o.x - e.x) || 1; o.face = -e.face;
        return true;
      }
    }
  }
  return false;
}
function madHitFx(e, dmg) {
  if (dmg >= 1.5 || Math.random() < 0.18) {
    floater(e.x + rand(-20, 20), e.y - e.h - (e.hover || 0) - 10, pick(HIT_WORDS), pick(RAINBOW), 30);
    G.freeze = Math.max(G.freeze, 0.06);
  }
  if (Math.random() < 0.12 && e.hp > 0) bubble(e, pick(FOE_LINES[e.type].hit), 1.2);
}
function madKO(e) {
  const M = G.mad, p = G.player, dir = Math.sign(e.x - p.x) || 1;
  M.yeets.push({ type: e.type, x: e.x, y: e.y - (e.hover || 0), vx: dir * rand(500, 900), vy: -rand(900, 1200), rot: 0, vr: dir * rand(10, 18), t: 0, anim: e.anim });
  if (Math.random() < 0.6) bubble({ x: e.x, y: e.y, h: e.h, hover: e.hover, dead: true }, pick(FOE_LINES[e.type].ko), 1.6);
  if (Math.random() < 0.25) bubble(p, pick(TAUNTS[p.ci].kill), 1.8);
  if (Math.random() < 0.12 && G.phase !== 'duel') dropCrate(e.x, e.y - 60);
  if (isMut('chain')) boom(e.x, e.y - e.h / 2);
}
function boom(x, y) {
  ring(x, y, '#ffb347', 190); ring(x, y, '#ffffff', 120);
  smoke(x, y, 14, 'rgba(255,140,60,0.5)');
  sparks(x, y, 1, 12, '#ffb347'); sparks(x, y, -1, 12, '#ffb347');
  Sfx.boom(); G.shake = Math.max(G.shake, 12);
  floater(x, y - 40, 'KABOOM!', '#ffb347', 34);
  for (const o of G.enemies) if (!o.dead && Math.abs(o.x - x) < 180) hitFoe(o, 3, { x }, true);
}
function madHawkSteal(e) {
  const p = G.player;
  p.sp = Math.max(0, p.sp - 25);
  floater(p.x, p.y - p.h - 20, '-25 SPECIAL', '#ffb347', 18);
  bubble(e, pick(FOE_LINES.hawk.steal), 1.4);
  e.state = 'recover'; e.t = 0;
}

// ---------- the Wanderer's new tricks ----------
function madWanStart(w, ch) {
  w.t = 0; w.vx = 0; w.tell = false;
  if (ch === 'tea') { w.state = 'tea'; w.focusing = true; w.teaHits = 0; bubble(w, pick(WAN_LINES.tea), 2); Sfx.slurp(); }
  else if (ch === 'broom') { w.state = 'broom'; w.swept = false; bubble(w, pick(WAN_LINES.broom), 1.6); }
  else {
    w.state = 'decoy'; w.hidden = true;
    smoke(w.x, w.y - 60, 14, 'rgba(120,160,80,0.5)'); Sound.whoosh();
    const n = 3, xs = [];
    for (let i = 0; i < n; i++) xs.push(G.arenaX + 160 + i * ((W - 320) / (n - 1)) + rand(-40, 40));
    const real = Math.floor(Math.random() * n);
    G.mad.decoys = { piles: xs.map((x, i) => ({ x, real: i === real, dead: false })), t: 0 };
    w.x = xs[real];
    bubble({ x: G.arenaX + W / 2, y: GROUND - 40, h: 60, dead: true }, pick(WAN_LINES.decoy), 2);
  }
}
function madWanUpdate(w, dt) {
  const p = G.player;
  if (w.state === 'tea') {
    w.vx *= 0.8;
    if (w.t > 2.4) { w.focusing = false; w.state = 'idle'; w.cd = 0.4; bubble(w, 'Refreshing.', 1.2); }
  } else if (w.state === 'broom') {
    w.vx *= 0.8; w.face = Math.sign(p.x - w.x) || w.face;
    if (w.t > 0.35 && !w.swept) {
      w.swept = true; Sound.whoosh();
      for (const q of G.projectiles) smoke(q.x, q.y, 2, 'rgba(220,200,160,0.5)');
      G.projectiles = [];
      if (Math.abs(p.x - w.x) < 420 && !pInvuln(p)) {
        p.vx = w.face * 950; p.vy = -300; p.onGround = false; p.hurtT = 0.45; p.atk = null;
        floater(p.x, p.y - p.h - 20, 'SWEPT!', '#ffe08a', 26);
      }
      for (let i = 0; i < 14; i++) spawnP({ type: 'chip', x: w.x + w.face * 60, y: GROUND - 10, vx: w.face * rand(200, 700), vy: rand(-300, -60), g: 900, life: 0.8, size: 6, color: '#c9b07a', rot: 0, vr: rand(-8, 8) });
    }
    if (w.t > 0.9) { w.state = 'recover'; w.t = 0; w.recDur = 0.4; }
  } else if (w.state === 'decoy') {
    const D = G.mad.decoys;
    if (!D) { w.hidden = false; w.state = 'idle'; w.cd = 0.4; return; }
    D.t += dt;
    if (D.t > 4) popOut(w, false);
  }
}
function popOut(w, found) {
  G.mad.decoys = null; w.hidden = false;
  smoke(w.x, w.y - 50, 16, 'rgba(120,160,80,0.5)');
  if (found) { stunWanderer(w, 1.3); bubble(w, pick(WAN_LINES.found), 1.6); floater(w.x, w.y - 150, 'FOUND HIM!', '#ffe08a', 26); }
  else {
    w.state = 'attack'; w.t = 0; w.act = { type: 'leap', n: 0 }; w.vy = -820; w.onGround = false;
    w.vx = clamp((G.player.x - w.x) * 1.2, -520, 520); w.atk = { t: 0, step: 2, hit: false };
    bubble(w, 'Peekaboo.', 1.4);
  }
}
function checkDecoys() {
  const D = G.mad.decoys, p = G.player, w = G.wan;
  if (!w || G.phase !== 'duel') { G.mad.decoys = null; if (w) w.hidden = false; return; }
  const r = p.atk && p.atk.t >= CH[p.ci].melee.dur * 0.2 ? pAtkRect(p) : null;
  for (const pile of D.piles) {
    if (pile.dead) continue;
    const pr = { x: pile.x - 40, y: GROUND - 46, w: 80, h: 46 };
    let hit = (r && overlap(r, pr)) || (p.chargeT > 0 && overlap(pRect(p), pr)) || (p.burrowT > 0 && Math.abs(p.x - pile.x) < 40);
    if (!hit) for (const q of G.projectiles) if (q.owner === 'player' && !q.dead && overlap({ x: q.x - q.r, y: q.y - q.r, w: q.r * 2, h: q.r * 2 }, pr)) { q.dead = true; hit = true; break; }
    if (!hit) continue;
    if (pile.real) { w.x = pile.x; popOut(w, true); return; }
    pile.dead = true; confetti(pile.x, GROUND - 30); Sfx.pop();
    floater(pile.x, GROUND - 90, pick(WAN_LINES.fake), '#ff9be0', 22);
  }
}
function madTeaHit(w) {
  w.teaHits = (w.teaHits || 0) + 1;
  bubble(w, pick(WAN_LINES.rude), 1.4);
  if (w.state === 'tea' && w.teaHits >= 3) {
    w.state = 'windup'; w.t = 0; w.act = { type: 'iai', n: 0 }; w.tell = true; w.focusing = true; w.windDur = 0.3;
    Sound.glint(); bubble(w, 'That was my GOOD tea.', 1.6);
  }
}
function madWanTick(w) {
  if (isMut('bounce') && w.onGround && (w.state === 'idle' || w.state === 'guard')) w.vy = -520;
}

// ---------- drawing ----------
function madDrawFoe(e) {
  const hop = isMut('bounce') ? Math.abs(Math.sin(G.time * 9 + e.id)) * 38 : 0;
  const dance = e.dancing ? Math.abs(Math.sin(G.time * 12 + e.id)) * 14 : 0;
  if (!hop && !dance) { drawFoe(e); return; }
  const sx = e.x - G.camX;
  ctx.save(); ctx.translate(sx, e.y - hop - dance);
  if (e.dancing) ctx.rotate(Math.sin(G.time * 10 + e.id) * 0.18);
  ctx.translate(-sx, -e.y);
  drawFoe(e);
  ctx.restore();
}
function drawScaled(p, s, paint) {
  const sx = p.x - G.camX;
  ctx.save(); ctx.translate(sx, p.y); ctx.scale(s, s); ctx.translate(-sx, -p.y);
  PAINT = paint; drawPlayer(p); PAINT = null;
  ctx.restore();
}
function madDrawPlayer(p) {
  const M = G.mad, s = playerScale();
  for (const tr of M.trail) {
    const ghost = Object.assign({}, p, { x: tr.x, y: tr.y, face: tr.face, anim: tr.anim, alpha: 0.35 * (1 - tr.t / 0.35), atk: null, inv: 0, hurtT: 0, flash: 0, shootT: 0, chargeT: 0 });
    drawScaled(ghost, s, `hsl(${tr.hue},90%,60%)`);
  }
  if (M.madT > 0) ell(p.x - G.camX, p.y, 60 * s, 14 * s, `hsla(${(G.time * 400) % 360},90%,60%,0.5)`);
  drawScaled(p, s, null);
  if (p.plungerT > 0 && !p.dead && p.burrowT <= 0) {
    const x = p.x - G.camX, y = p.y - p.h;
    line(x, y, x, y - 30, '#8a5a2a', 4); ell(x, y - 34, 14, 9, '#c8323c');
  }
  if (p.pepperT > 0 && Math.random() < 0.4) spawnP({ type: 'smoke', x: p.x + rand(-10, 10), y: p.y - p.h, vx: 0, vy: -80, life: 0.5, size: 8, color: 'rgba(255,90,40,0.4)' });
}
function drawChicken(x, y, face, flap, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const step = Math.sin(t * 20) * 4;
  line(-4, -8, -4 + step, 0, '#e8a03a', 2.5); line(4, -8, 4 - step, 0, '#e8a03a', 2.5);
  ell(0, -16, 14, 10, '#fbf6ea'); ell(-12, -20, 6, 7, '#efe8d8');
  ell(10, -26, 7, 7, '#fbf6ea');
  poly([16, -27, 23, -24, 16, -22], '#e8a03a');
  ell(11, -28, 1.5, 1.5, '#111111');
  poly([7, -33, 10, -38, 13, -33], '#d8323c'); ell(15, -20, 2, 3, '#d8323c');
  const wf = flap ? Math.sin(t * 30) * 10 : 0;
  poly([-4, -18, 6, -18, 0, -10 - wf], '#efe8d8');
  ctx.restore();
}
function drawPeel(x, y) {
  poly([x - 16, y, x - 5, y - 8, x, y], '#f2d03a');
  poly([x, y, x + 5, y - 10, x + 14, y], '#e8c42a');
  ell(x, y - 4, 7, 4, '#f6e070'); ell(x, y - 8, 2, 2, '#5a3f22');
}
function drawCrate(c) {
  const x = c.x - G.camX, y = c.y;
  if (c.landed) { ctx.save(); ctx.globalAlpha = 0.25 + 0.15 * Math.sin(G.time * 6); ell(x, y - 20, 36, 30, '#ffe08a'); ctx.restore(); }
  rectF(x - 22, y - 40, 44, 40, '#a07a40');
  rectF(x - 22, y - 40, 44, 5, '#7a5a32'); rectF(x - 22, y - 5, 44, 5, '#7a5a32');
  ell(x, y - 21, 13, 13, '#f6efe0');
  switch (c.kind) {
    case 'banana': ell(x, y - 21, 9, 5, '#f2d03a', -0.5); break;
    case 'pepper': ell(x, y - 19, 5, 9, '#d8323c', 0.3); rectF(x - 1, y - 32, 3, 5, '#4a8a3a'); break;
    case 'spring': for (let k = 0; k < 4; k++) rectF(x - 7, y - 30 + k * 5, 14, 2, '#7d7a76'); break;
    case 'tea': ell(x, y - 18, 7, 6, '#c9b07a'); rectF(x - 7, y - 24, 14, 3, '#9a7a48'); break;
    default: text('?', x, y - 20, 20, '#c8323c', 'center', FT);
  }
}
function drawLeafPile(x, y, seed) {
  const r = seeded(Math.floor(seed));
  const jig = Math.sin(G.time * 8 + seed) * 2;
  for (let i = 0; i < 16; i++) ell(x - 36 + r() * 72, y - 6 - r() * 30 + jig * (i % 2), 14, 6, ['#7a9a4c', '#e8743c', '#c8323c', '#f2b84a', '#56743f'][i % 5], r() * 3);
}
function madDrawWorld() {
  const M = G.mad;
  if (!M) return;
  for (const pe of M.peels) drawPeel(pe.x - G.camX, GROUND);
  if (M.decoys) for (const pile of M.decoys.piles) if (!pile.dead) drawLeafPile(pile.x - G.camX, GROUND, pile.x);
  for (const c of M.crates) drawCrate(c);
  for (const c of M.chickens) drawChicken(c.x - G.camX, c.y, c.landed ? (c.vx > 0 ? 1 : -1) : c.face, !c.landed, c.t);
  for (const y of M.yeets) {
    const sx = y.x - G.camX, F = FOES[y.type];
    ctx.save(); ctx.translate(sx, y.y); ctx.rotate(y.rot); ctx.translate(-sx, -y.y);
    drawFoe({ id: 0, type: y.type, x: y.x, y: y.y, face: 1, vx: 0, anim: y.anim, state: 'idle', t: 0, tell: false, flash: 0, hover: 0, stunT: 0, guardT: 0, windup: 1, h: F.h, w: F.w });
    ctx.restore();
  }
  for (const tw of M.twinkles) {
    const k = Math.sin(tw.t / 0.6 * Math.PI);
    star(tw.x - G.camX, tw.y, 22 * k, '#ffffff', tw.t * 6);
    star(tw.x - G.camX, tw.y, 10 * k, '#ffe08a', -tw.t * 6);
  }
}
function drawWanMadProps(w) {
  const x = w.x - G.camX, f = w.face;
  if (w.state === 'tea') {
    const cx = x + f * 22, cy = w.y - 76;
    ell(cx, cy, 9, 7, '#f6efe0'); rectF(cx - 9, cy - 7, 18, 4, '#d8cbb0'); ell(cx, cy - 7, 8, 2.5, '#6b8a3a');
    for (let k = 0; k < 3; k++) {
      const a = (G.time * 0.8 + k / 3) % 1;
      ctx.save(); ctx.globalAlpha = 0.5 * (1 - a);
      ell(cx + Math.sin(a * 6 + k) * 5, cy - 14 - a * 30, 3 + a * 4, 3 + a * 4, '#ffffff');
      ctx.restore();
    }
  }
  if (w.state === 'broom') {
    const a = lerp(-0.9, 1.2, ease.out(clamp(w.t / 0.35, 0, 1)));
    ctx.save(); ctx.translate(x, w.y - 70); ctx.scale(f, 1); ctx.rotate(a);
    line(0, 0, 0, 90, '#8a6a3a', 4);
    poly([-14, 90, 14, 90, 22, 120, -22, 120], '#c9b07a');
    ctx.restore();
  }
}
function madDisco(alpha) {
  ctx.save();
  ctx.globalCompositeOperation = 'hue'; ctx.globalAlpha = alpha;
  ctx.fillStyle = `hsl(${(G.time * 140) % 360},90%,55%)`;
  ctx.fillRect(-50, -50, W + 100, H + 100);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.12;
  for (let i = 0; i < 3; i++) {
    const a = Math.sin(G.time * (1.3 + i * 0.4) + i * 2) * 0.5, x0 = W * (0.2 + i * 0.3);
    ctx.fillStyle = `hsl(${(G.time * 200 + i * 120) % 360},90%,60%)`;
    ctx.beginPath(); ctx.moveTo(x0, BAR); ctx.lineTo(x0 + Math.sin(a) * 900 - 120, H); ctx.lineTo(x0 + Math.sin(a) * 900 + 120, H); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawMadHUD() {
  const M = G.mad, p = G.player;
  if (!M || !p) return;
  const cx = W - 74, cy = BAR + 74, r = 46, n = MUT_KEYS.length;
  if (M.spin > 0 || (M.mutT > 0 && M.mut)) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(M.spinAng);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = MUTS[MUT_KEYS[i]].color;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, i / n * Math.PI * 2, (i + 1) / n * Math.PI * 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#1a1418'; ctx.lineWidth = 2; ctx.stroke();
    }
    ell(0, 0, 10, 10, '#1a1418');
    ctx.restore();
    poly([cx - 9, cy - r - 12, cx + 9, cy - r - 12, cx, cy - r + 8], '#ffffff');
    if (M.mutT > 0 && M.mut) {
      text(MUTS[M.mut].label, cx, cy + r + 16, 14, '#ffe08a', 'center', FT);
      bar(cx - 50, cy + r + 28, 100, 6, M.mutT / 12, MUTS[M.mut].color);
    } else text('SPINNING…', cx, cy + r + 16, 13, PAL.cream, 'center');
  } else if (G.state === 'play' && G.phase !== 'duelIntro' && G.phase !== 'duelEnd') {
    text('MADNESS IN ' + Math.max(0, Math.ceil(M.wheelT)), W - 22, BAR + 16, 13, '#bfa98a', 'right');
  }
  if (M.madT > 0) text('MAD! ' + M.madT.toFixed(1), W / 2, BAR + 20, 24, `hsl(${(G.time * 400) % 360},90%,65%)`, 'center', FT);
  else if (M.madCd <= 0 && G.combo > 0) {
    text('MAD METER', W / 2 - 70, BAR + 16, 12, '#ff9be0', 'right');
    bar(W / 2 - 60, BAR + 11, 140, 9, Math.min(1, G.combo / 15), '#ff9be0');
  }
  let ty = BAR + 16;
  if (p.pepperT > 0) { text('HOT PEPPER ' + p.pepperT.toFixed(1), 22, ty, 14, '#ff6b5a'); ty += 20; }
  if (p.springT > 0) { text('SPRING SHOES ' + p.springT.toFixed(1), 22, ty, 14, '#b6e34a'); ty += 20; }
  if (p.plungerT > 0) text('PLUNGED!', 22, ty, 14, '#ff9be0');
}
// ---------- cinematic & title extras ----------
function madDanceWrap(t, fn) {
  if (t < 2.9) { fn(); return; }
  ctx.save();
  ctx.translate(330, 620); ctx.rotate(Math.sin(t * 10) * 0.05); ctx.translate(0, -Math.abs(Math.sin(t * 10)) * 12); ctx.translate(-330, -620);
  fn();
  ctx.restore();
}
function madConfetti(t) {
  if (t < 2.9) return;
  const k = t - 2.9;
  for (let i = 0; i < 70; i++) {
    const x = (i * 97) % 720, y = ((k * 260 * (0.6 + (i % 5) * 0.15)) + i * 37) % H;
    ctx.save(); ctx.translate(x + Math.sin(k * 3 + i) * 10, y); ctx.rotate(k * 4 + i);
    rectF(-5, -3, 10, 6, RAINBOW[i % RAINBOW.length]);
    ctx.restore();
  }
}
function madPuzzleExtras(t) {
  if (t > 0.8 && t < 3.4) {
    for (let i = 0; i < 5; i++) {
      const a = t * 2 + i * 1.26;
      ctx.save(); ctx.globalAlpha = Math.min(1, (t - 0.8) * 3) * Math.min(1, (3.4 - t) * 3);
      text('?', 940 + Math.cos(a) * 270, 340 + Math.sin(a) * 175, 40 + (i % 2) * 18, RAINBOW[i], 'center', FT);
      ctx.restore();
    }
  }
  if (t > 1.0 && t < 4.4) {
    const x = 560 + (t - 1.0) * 260;
    ctx.save(); ctx.translate(x, H - BAR - 4); ctx.scale(2.2, 2.2);
    drawChicken(0, 0, 1, false, t);
    ctx.restore();
  }
}
function madTitleChickens(t) {
  for (let i = 0; i < 3; i++) {
    const x = ((t * 180 + i * 520) % (W + 200)) - 100;
    drawChicken(x, GROUND + 34, 1, false, t + i);
  }
}

// ============================================================
// 17. REVERSED CINEMATIC — smug villain | puzzled Wanderer
// ============================================================
const WAN_DEF = {
  name: 'THE WANDERER',
  face: {
    skin: '#eec9a0', shade: '#d9b088', bg: '#2a1830', bg2: '#36203e', white: '#f6f0e6', iris: '#3a2418', pupil: 'round',
    shape: 'almond', ew: 84, eh: 32, ir: 22, gap: 160, brow: '#18161f', browH: 16, socket: '#dcae86', lid: '#1a1414',
    decor: decorWanderer, sweat: '#bfe6ff',
  },
};
function decorWanderer(t, cx, cy) {
  rectF(cx - 520, -20, 1040, BAR + 46, '#18161f');
  polyP([[cx - 520, BAR + 22], [cx + 520, BAR + 6], [cx + 520, BAR + 46], [cx - 520, BAR + 62]], '#c8323c');
  for (let k = 0; k < 6; k++) polyP([[cx - 380 + k * 150, BAR + 50], [cx - 352 + k * 150, BAR + 48], [cx - 370 + k * 150, BAR + 130], [cx - 382 + k * 150, BAR + 122]], '#18161f');
  polyP([[cx - 24, cy - 30], [cx + 12, cy - 30], [cx + 34, cy + 210], [cx - 8, cy + 210]], '#dcae86');
}
function startWinCine() {
  madReset(); G.state = 'cineWin'; G.cine = { t: 0, ci: G.stageIdx, fired: {}, line: pick(CINE_LINES) };
  G.enemies = []; G.projectiles = [];
  Sound.wind(0.7);
}
function startLoseCine() {
  madReset(); G.state = 'cineLose'; G.cine = { t: 0, def: CH[G.stageIdx].def, fired: {} };
  Sound.setMode('none'); Sound.wind(0.7);
}
const SMUG_SFX = [
  { act: () => Sound.wipe(1.8), ex: () => Sound.whoosh(), click: () => Sound.sheathe() },
  { act: () => {}, ex: () => Sound.breath(), click: () => Sound.sheathe() },
  { act: () => {}, ex: () => Sound.breath(), click: () => Sound.shock() },
  { act: () => Sound.breath(), ex: () => Sound.breath(), click: () => Sound.crack() },
  { act: () => Sound.whoosh(), ex: () => Sound.whoosh(), click: () => Sound.sheathe() },
];
function updateCineWin(dt) {
  const c = G.cine;
  c.t = isNaN(DEBUG_T) ? c.t + dt : DEBUG_T;
  const S = SMUG_SFX[c.ci];
  cineOnce(c, 'in', 0, () => Sound.swish(0.5));
  cineOnce(c, 'act', 0.55, S.act);
  cineOnce(c, 'puz', 0.9, () => Sound.puzzled());
  cineOnce(c, 'ex', 1.45, S.ex);
  cineOnce(c, 'ting', 2.42, () => Sound.ting());
  cineOnce(c, 'click', 2.6, S.click);
  cineOnce(c, 'leaves', 2.95, () => Sound.whoosh());
  cineOnce(c, 'sting', 3.9, () => Sound.sting());
  if (c.t > 6.6 || (c.t > 1.2 && confirmPressed())) endCineWin();
}
function endCineWin() {
  if (DEBUG_CINE) { G.cine = { t: 0, ci: G.cine.ci, fired: {} }; return; }
  G.cine = null; G.wan = null;
  if (G.stageIdx < CH.length - 1) {
    G.state = 'clear'; G.clearT = 0;
    G.clearBonus = G.found * 800 + Math.round(G.player.hp) * 10;
    G.score += G.clearBonus; if (G.score > G.hi) G.hi = G.score;
    saveHi();
    Sound.setMode('calm'); Sound.wind(0.3);
  } else {
    G.state = 'victory'; G.overT = 0;
    G.score += G.found * 800 + 10000; if (G.score > G.hi) G.hi = G.score;
    saveHi();
    Sound.setMode('sad'); Sound.wind(0.5);
  }
}
function updateCineLose(dt) {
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
  if (c.t > 5.4 || (c.t > 1.2 && confirmPressed())) endCineLose();
}
function endCineLose() {
  if (DEBUG_CINE) { G.cine = { t: 0, def: G.cine.def, fired: {} }; return; }
  G.cine = null;
  if (G.lives <= 0) { gameOver(); return; }
  G.state = 'play';
  const p = G.player, w = G.wan;
  respawnPlayer(p); p.x = G.arenaX + 200; p.y = GROUND; p.face = 1;
  w.hp = Math.max(w.hp, Math.ceil(w.maxHp * 0.6));
  Object.assign(w, { state: 'idle', cd: 1.2, x: G.arenaX + W * 0.74, atk: null, focusing: false, blocking: false, tell: false, hurtT: 0, vx: 0 });
  G.projectiles = [];
  Sound.setMode('duel'); Sound.wind(0.15);
  floater(w.x, w.y - 150, 'AGAIN?', PAL.cream, 26);
}
// ---------- shared pieces for the smug close-ups ----------
const clothX = t => 120 + ease.inOut(prog(t, 0.55, 2.35)) * 520;
function smugBg(t) {
  const S = STAGES[G.stageIdx], sc = getScene(G.stageIdx);
  const n = sc.bands.length, bh = H / n;
  for (let i = 0; i < n; i++) rectF(0, i * bh, 760, bh + 1, sc.bands[i]);
  ell(340, 300, 250, 250, hexA(S.sun.c, 0.35));
  for (let i = 0; i < 16; i++) {
    const y = BAR + 18 + (i * 41) % (H - 2 * BAR - 30);
    const x = ((i * 173 - t * 900 * (0.6 + (i % 3) * 0.3)) % 1000 + 1000) % 1000 - 160;
    rectF(x, y, 120 + (i % 4) * 50, 2, 'rgba(255,255,255,0.3)');
  }
}
function pushIn(t) { const k = 1 + t * 0.012; ctx.translate(330, 380); ctx.scale(k, k); ctx.translate(-330, -380); }
function puffs(x, y, t, start, dx, dy, color = '#ffffff', n = 6) {
  for (let k = 0; k < n; k++) {
    const age = t - (start + k * 0.07);
    if (age > 0 && age < 1.2) {
      ctx.save(); ctx.globalAlpha = 0.4 * (1 - age / 1.2);
      ell(x + age * dx + k * 3, y + age * dy + Math.sin(k) * 4, 5 + age * 18, 4 + age * 12, color);
      ctx.restore();
    }
  }
}
function eyeG(cx, cy, o, lx, ly, iris, lid = '#1a1414') {
  if (o < 0.06) {
    ctx.strokeStyle = lid; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 22, cy - 3); ctx.quadraticCurveTo(cx, cy + 8, cx + 22, cy - 5); ctx.stroke();
    return;
  }
  ctx.save();
  ctx.beginPath(); ctx.moveTo(cx - 22, cy);
  ctx.quadraticCurveTo(cx, cy - 26 * o, cx + 22, cy - 3);
  ctx.quadraticCurveTo(cx, cy + 10 * o, cx - 22, cy);
  ctx.fillStyle = '#f3ede2'; ctx.fill(); ctx.clip();
  ell(cx + lx, cy + ly, 9, 9, iris); ell(cx + lx, cy + ly, 4.5, 4.5, '#0d0808'); ell(cx + lx + 3, cy + ly - 3, 2, 2, '#ffffff');
  ctx.restore();
  ctx.strokeStyle = lid; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 24, cy + 1); ctx.quadraticCurveTo(cx, cy - 26 * o - 2, cx + 24, cy - 5); ctx.stroke();
}
// --- I. Unit D-113: polishes his blade arm, visor turns to happy ^ ^ ---
function drawSmugDrone(t) {
  smugBg(t);
  ctx.save(); pushIn(t);
  const body = '#2c2f3a', plate = '#4a5064', dark = '#1a1c24', lite = '#6d7488';
  poly([20, H, 90, 560, 200, 520, 440, 520, 560, 560, 640, H], body);
  poly([90, 560, 200, 520, 230, 560, 120, 600], plate); poly([440, 520, 560, 560, 520, 600, 410, 560], plate);
  rectF(270, 430, 24, 100, dark); rectF(330, 430, 24, 100, dark);
  polyP([[200, 190], [440, 170], [478, 250], [468, 380], [420, 430], [260, 438], [214, 392], [196, 280]], body);
  polyP([[226, 330], [452, 318], [440, 400], [404, 420], [268, 424], [236, 392]], plate);
  polyP([[440, 170], [478, 250], [468, 380], [456, 382], [464, 252], [430, 178]], lite);
  line(250, 190, 232, 120, dark, 5); ell(232, 116, 8, 8, Math.sin(t * 6) > 0 ? '#ff3b3b' : '#7a1a1a');
  polyP([[214, 240], [468, 226], [472, 300], [216, 312]], '#101116');
  if (t < 2.75) {
    const blink = (t > 2.0 && t < 2.12) ? 0.15 : 1;
    const ex = 250 + clamp((clothX(t) - 120) / 520, 0, 1) * 180;
    ctx.save(); ctx.globalAlpha = 0.35; ell(ex, 270, 70, 22 * blink, '#ff3b3b'); ctx.restore();
    rectF(ex - 46, 266 - 6 * blink, 92, 12 * blink, '#ff3b3b'); rectF(ex - 30, 268 - 2 * blink, 60, 4 * blink, '#ffd0c8');
  } else {
    ctx.save(); ctx.globalAlpha = 0.3; ell(350, 268, 120, 30, '#ff3b3b'); ctx.restore();
    ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const ex of [300, 400]) { ctx.beginPath(); ctx.moveTo(ex - 28, 284); ctx.quadraticCurveTo(ex, 246, ex + 28, 282); ctx.stroke(); }
  }
  for (let k = 0; k < 4; k++) { const w = t > 2.75 ? 70 + Math.sin(t * 14 + k) * 12 : 70; rectF(330 - w / 2, 350 + k * 12, w, 5, dark); }
  rectF(200, 300, 18, 50, dark);
  puffs(196, 318, t, 1.45, -130, -70);
  ctx.restore();
  // blade arm with a rag
  const sheath = t < 2.6 ? 0 : -ease.in(prog(t, 2.6, 2.88)) * 900;
  const bx0 = 70 + sheath, bx1 = 680 + sheath;
  const by = x => 592 - Math.pow((x - bx0) / (bx1 - bx0), 2) * 22;
  const cX = clothX(t);
  if (bx1 > -50) {
    const top = [], bot = [];
    for (let k = 0; k <= 20; k++) { const x = lerp(bx0 + 6, bx1, k / 20), y = by(x); top.push([x, y - 8 + (k === 20 ? 7 : 0)]); bot.unshift([x, y + 8 - (k === 20 ? 8 : 0)]); }
    polyP(top.concat(bot), '#c9d3df');
    const edge = [];
    for (let k = 0; k <= 20; k++) { const x = lerp(bx0 + 6, bx1 - 6, k / 20); edge.push([x, by(x) + 2]); }
    for (let k = 20; k >= 0; k--) { const x = lerp(bx0 + 6, bx1 - 6, k / 20); edge.push([x, by(x) + 7]); }
    polyP(edge, '#f4f8fc');
    for (const s0 of [180, 262, 350, 432, 520, 598]) {
      const x = s0 + sheath;
      if (s0 > cX + 8) poly([x - 22, by(x) - 4, x + 26, by(x) - 6, x + 18, by(x) + 3, x - 26, by(x) + 4], 'rgba(110,84,50,0.7)');
    }
    if (t > 0.6 && t < 2.5) { const gx = cX - 34; ctx.save(); ctx.globalAlpha = 0.85; poly([gx - 30, by(gx) - 5, gx + 10, by(gx) - 6, gx + 6, by(gx) + 2, gx - 34, by(gx) + 3], '#ffffff'); ctx.restore(); }
    polyP([[bx0 - 20, 568], [bx0 + 10, 578], [bx0 + 10, 606], [bx0 - 20, 616], [bx0 - 170, H + 10], [bx0 - 260, H + 10]], body);
    rectF(bx0 - 64, 574, 50, 40, plate);
  }
  if (t > 2.38 && t < 2.7) { const k = Math.sin(prog(t, 2.38, 2.7) * Math.PI); star(bx1 - 16, by(bx1 - 16) - 2, 46 * k, '#ffffff', t * 2); }
  const drop = t < 2.38 ? 0 : ease.in(prog(t, 2.38, 2.62)) * 240;
  if (drop < 230) {
    const cx = cX, cy = by(cx) + drop;
    polyP([[cx - 14, cy + 16], [cx + 20, cy + 14], [cx + 40, H + 10], [cx - 10, H + 10]], plate);
    polyP([[cx - 30, cy - 16], [cx + 18, cy - 24], [cx + 32, cy - 4], [cx + 22, cy + 22], [cx - 24, cy + 20], [cx - 36, cy + 2]], '#d8c9a6');
    polyP([[cx - 20, cy - 8], [cx + 10, cy - 14], [cx + 14, cy - 8], [cx - 16, cy - 2]], '#b8a985');
    for (let k = 0; k < 3; k++) poly([cx - 16 + k * 14, cy - 26, cx - 8 + k * 14, cy - 26, cx - 6 + k * 14, cy - 8, cx - 18 + k * 14, cy - 8], dark);
  }
}
// --- II. Kessa: blows the smoke off her blaster, spins it away, winks ---
function drawSmugKessa(t) {
  smugBg(t);
  ctx.save(); pushIn(t);
  const skin = '#c98a6a', sh = '#a86c50', li = '#e0a888', hair = '#3a2240', coat = '#2f6f73', coatD = '#1e4a4e';
  ribbon(220, 232, 330, t, 0.5, hair, 34);
  ribbon(220, 252, 270, t, 1.9, '#4a2a52', 24);
  poly([40, H, 110, 560, 230, 500, 300, 496, 420, 500, 540, 556, 640, H], coat);
  poly([230, 500, 262, 466, 302, 520, 282, 566], coatD); poly([420, 500, 382, 466, 340, 520, 360, 566], coatD);
  poly([266, 398, 334, 398, 342, 505, 258, 505], skin);
  poly([266, 398, 300, 416, 336, 404, 338, 446, 266, 440], sh);
  polyP([[228, 200], [380, 192], [390, 262], [384, 318], [366, 362], [332, 398], [300, 410], [268, 398], [240, 360], [228, 300]], skin);
  polyP([[228, 200], [256, 206], [252, 300], [262, 366], [290, 404], [268, 398], [240, 360], [228, 300]], sh);
  polyP([[380, 192], [390, 262], [384, 318], [366, 362], [358, 360], [376, 316], [382, 262], [372, 198]], li);
  polyP([[214, 260], [206, 180], [232, 138], [290, 116], [352, 122], [398, 158], [404, 214], [374, 196], [334, 168], [262, 204], [228, 280]], hair);
  polyP([[334, 168], [404, 214], [398, 268], [372, 214]], hair);
  rectF(214, 172, 192, 12, '#2a1d1a');
  for (const gx of [272, 348]) { ell(gx, 170, 34, 26, '#5a4a20'); ell(gx, 170, 27, 20, '#f2b636'); ell(gx - 9, 163, 9, 5, 'rgba(255,255,255,0.7)'); }
  const raise = ease.out(prog(t, 0.6, 1.0)) * 12;
  polyP([[252, 234], [296, 228], [298, 234], [254, 240]], hair);
  polyP([[322, 224 - raise], [364, 212 - raise], [366, 218 - raise], [324, 230 - raise]], hair);
  const wink = t > 2.75;
  eyeG(276, 262, wink ? 0 : 0.32, 4, 2, '#22b3a6');
  eyeG(344, 256, 0.32, 4, 2, '#22b3a6');
  for (const [ex, ey] of [[276, 262], [344, 256]]) line(ex + 22, ey - 4, ex + 34, ey - 13, '#1a0f1e', 3);
  polyP([[326, 262], [338, 312], [324, 320], [332, 310]], sh);
  const blowing = t > 1.45 && t < 2.05;
  if (blowing) { ell(330, 356, 7, 8, '#9a4a40'); ell(330, 356, 3, 4, '#3a1414'); }
  else {
    polyP([[296, 358], [316, 352], [340, 346], [318, 362]], '#9a4a40');
    polyP([[298, 360], [318, 362], [338, 350], [318, 370]], '#b05a4a');
    if (t > 2.6) line(338, 348, 346, 340, sh, 2);
  }
  ctx.restore();
  // the blaster
  const spin = t < 2.6 ? 0 : prog(t, 2.6, 2.95);
  const ang = -0.1 + spin * Math.PI * 3, drop = ease.in(spin) * 420;
  const gx = 486, gy = 470 + drop;
  if (drop < 400) {
    polyP([[gx + 30, gy + 10], [gx + 80, H + 20], [gx - 40, H + 20], [gx - 20, gy + 20]], coat);
    ctx.save(); ctx.translate(gx, gy); ctx.rotate(ang);
    rectF(-12, -118, 24, 108, '#5b5f66'); rectF(-20, -64, 40, 54, '#3a3d42'); rectF(-9, -132, 18, 16, '#2a2c30');
    rectF(-12, -90, 24, 5, '#f2b636'); rectF(-8, -10, 16, 40, '#3a3d42');
    ctx.restore();
    ell(gx, gy + 6, 22, 18, skin);
    for (let k = 0; k < 3; k++) rectF(gx - 16 + k * 10, gy + 4, 2, 14, sh);
    if (t < 2.6) {
      const mx = gx + Math.sin(ang) * 132, my = gy - Math.cos(ang) * 132;
      const blown = prog(t, 1.45, 2.0);
      for (let k = 0; k < 6; k++) {
        const ph = (t * 0.7 + k / 6) % 1;
        const sx = mx + Math.sin(ph * 6 + k) * 10 * ph + blown * (90 + k * 20), sy = my - ph * 140 - blown * 20;
        ctx.save(); ctx.globalAlpha = 0.45 * (1 - ph) * (1 - blown);
        ell(sx, sy, 8 + ph * 16, 6 + ph * 10, '#e8e2d0');
        ctx.restore();
      }
    }
  }
}
// --- III. Grimtusk: grins, snorts steam, tusk glints, thumps his club ---
function drawSmugGrim(t) {
  smugBg(t);
  ctx.save(); pushIn(t);
  const fur = '#6b4630', furD = '#4e3222', snout = '#9a6b4a', tusk = '#f1e6c8', armD = '#5e1c15', arm = '#8a2a1f';
  const jolt = t > 2.6 && t < 2.9 ? Math.sin(prog(t, 2.6, 2.9) * Math.PI) : 0;
  ctx.save(); ctx.translate(120, 590 - jolt * 26); ctx.rotate(-0.95 - jolt * 0.15);
  rectF(0, -14, 260, 28, '#3a2a20');
  polyP([[240, -42], [430, -58], [440, 58], [240, 42]], '#3a2a20');
  for (let i = 0; i < 5; i++) poly([260 + i * 34, -46 - i * 2, 272 + i * 34, -72 - i * 2, 284 + i * 34, -48 - i * 2], '#bfb6a8');
  ctx.restore();
  poly([20, H, 80, 540, 220, 480, 450, 480, 580, 540, 640, H], armD);
  for (let i = 0; i < 4; i++) rectF(70 + i * 10, 560 + i * 26, 520 - i * 20, 12, arm);
  polyP([[150, 300], [170, 200], [230, 140], [330, 120], [420, 150], [470, 220], [480, 300], [460, 380], [400, 430], [260, 440], [180, 400]], fur);
  for (let i = 0; i < 7; i++) poly([170 + i * 40, 170 - i * 4, 186 + i * 40, 110 - (i % 2) * 20 - i * 4, 204 + i * 40, 160 - i * 4], furD);
  polyP([[200, 180], [166, 90], [256, 152]], furD); polyP([[204, 168], [184, 110], [240, 156]], '#a8705a');
  polyP([[396, 146], [446, 66], [452, 172]], furD);
  polyP([[380, 280], [560, 268], [584, 330], [574, 392], [400, 404]], snout);
  ell(566, 330, 22, 42, '#b0805c');
  const snort = t > 1.45 && t < 1.7 ? 1.3 : 1;
  ell(562, 312, 6 * snort, 9 * snort, '#2a1a12'); ell(562, 350, 6 * snort, 9 * snort, '#2a1a12');
  puffs(590, 314, t, 1.45, 160, -30, '#ffffff', 4); puffs(590, 352, t, 1.47, 160, 10, '#ffffff', 4);
  const g = ease.out(prog(t, 0.6, 1.3));
  ctx.fillStyle = '#2a1410'; ctx.beginPath();
  ctx.moveTo(330, 410); ctx.quadraticCurveTo(450, 420 + g * 16, 566, 396 - g * 6);
  ctx.quadraticCurveTo(450, 410, 330, 404); ctx.fill();
  for (let k = 0; k < 7; k++) rectF(360 + k * 26, 408 + g * 6 - k * 1.5, 14, 6 + g * 4, '#f6efe0');
  polyP([[468, 402], [500, 398], [494, 316], [476, 336]], tusk);
  polyP([[420, 404], [440, 402], [436, 352], [424, 364]], '#d8cbb0');
  if (t > 2.38 && t < 2.7) star(494, 318, 40 * Math.sin(prog(t, 2.38, 2.7) * Math.PI), '#ffffff', t * 3);
  const o = t < 2.75 ? lerp(0.8, 0.35, prog(t, 0.6, 1.0)) : 0;
  if (o > 0.05) {
    ctx.save(); ctx.beginPath(); ctx.ellipse(366, 252, 20, 14 * o, -0.1, 0, Math.PI * 2); ctx.fillStyle = '#f2d17a'; ctx.fill(); ctx.clip();
    ell(370, 254, 7, 7, '#7a1d12'); ell(371, 254, 3, 3, '#0a0606'); ctx.restore();
  } else {
    ctx.strokeStyle = '#25150c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(346, 256); ctx.quadraticCurveTo(366, 240, 388, 254); ctx.stroke();
  }
  polyP([[326, 226 + g * 6], [404, 220], [408, 238], [328, 244 + g * 6]], furD);
  ctx.restore();
}
// --- IV. Mother Hydra: tongue flicks, hiss, half-lidded smug eye, jaw snaps shut ---
function drawSmugHydra(t) {
  smugBg(t);
  ctx.save(); pushIn(t);
  const body = '#3f7d5c', belly = '#a8d08d', dark = '#2c5a41';
  ell(140, 640, 260, 90, dark); ell(440, 670, 240, 80, body);
  for (let i = 0; i <= 14; i++) {
    const u = i / 14, x = lerp(120, 300, u) + Math.sin(u * 3 + t * 1.5) * 20 * (1 - u), y = lerp(H + 40, 330, u);
    ell(x, y, 90 - u * 30, 90 - u * 30, body); ell(x + 30, y + 10, 50 - u * 18, 40 - u * 14, belly);
  }
  polyP([[230, 250], [150, 168], [262, 228]], dark); polyP([[280, 222], [232, 128], [322, 206]], dark); polyP([[332, 208], [314, 116], [372, 206]], dark);
  let jaw = 0.12;
  if (t > 1.45 && t < 2.1) jaw = 0.45;
  if (t > 2.6) jaw = Math.max(0, 0.45 - prog(t, 2.6, 2.68) * 0.45);
  ctx.save(); ctx.translate(300, 318); ctx.rotate(jaw * 0.45);
  polyP([[-70, 0], [290, 0], [262, 34], [0, 52], [-60, 32]], dark);
  polyP([[-40, 10], [250, 6], [230, 30], [0, 42]], belly);
  ctx.restore();
  polyP([[220, 262], [330, 200], [470, 226], [604, 286], [604, 316], [300, 322], [228, 322]], body);
  ctx.strokeStyle = '#2f6248'; ctx.lineWidth = 2;
  for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(260 + k * 40, 296, 14, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  ell(584, 292, 6, 4, '#1b3a2b');
  const lidY = t < 2.75 ? lerp(232, 254, prog(t, 0.6, 1.2)) : lerp(254, 272, prog(t, 2.75, 3.0));
  ctx.save(); ctx.beginPath(); ctx.ellipse(410, 264, 42, 26, -0.08, 0, Math.PI * 2); ctx.fillStyle = '#dce45e'; ctx.fill(); ctx.clip();
  ell(414, 264, 6, 22, '#0a0a04');
  rectF(360, 220, 110, lidY - 220, body);
  rectF(360, lidY - 3, 110, 5, dark);
  ctx.restore();
  polyP([[358, 236], [460, 224], [462, 238], [360, 248]], dark);
  for (const [a, b] of [[0.7, 0.95], [1.6, 1.85], [2.15, 2.4], [3.0, 3.25]]) {
    if (t > a && t < b) {
      const k = Math.sin(prog(t, a, b) * Math.PI), tx = 604 + 90 * k, ty = 318 + Math.sin(t * 40) * 6;
      line(600, 316, tx, ty, '#d0405a', 6); line(tx, ty, tx + 16, ty - 10, '#d0405a', 4); line(tx, ty, tx + 16, ty + 10, '#d0405a', 4);
    }
  }
  puffs(610, 320, t, 1.5, 150, -40, '#e8fff0', 6);
  ctx.restore();
}
// --- V. The Ash Shogun: slow ember laugh behind the mask, fan snaps shut ---
function drawSmugShogun(t) {
  smugBg(t);
  ctx.save(); pushIn(t);
  for (let i = 0; i < 16; i++) {
    const age = (t * 0.5 + i * 0.07) % 1;
    ctx.save(); ctx.globalAlpha = 1 - age;
    ell(60 + i * 40, H - BAR - age * 500, 4, 4, i % 2 ? '#ff8a3a' : '#ffb347');
    ctx.restore();
  }
  const laugh = t > 1.1 && t < 2.5 ? Math.abs(Math.sin(t * 16)) * 5 : 0;
  ctx.translate(0, -laugh);
  poly([20, H, 70, 540, 230, 470, 430, 470, 590, 540, 640, H], '#2a2424');
  rectF(80, 548, 150, 6, '#ff7a2a'); rectF(430, 548, 150, 6, '#ff7a2a');
  poly([230, 470, 430, 470, 380, 560, 280, 560], '#4d4545');
  polyP([[250, 176], [404, 164], [384, 44], [304, 18], [262, 62]], '#121014');
  rectF(250, 168, 156, 12, '#121014');
  polyP([[230, 182], [420, 172], [432, 280], [412, 360], [362, 420], [300, 432], [250, 402], [226, 320]], '#ddd3c4');
  polyP([[230, 182], [262, 186], [256, 330], [300, 432], [250, 402], [226, 320]], '#bfb3a2');
  ctx.strokeStyle = '#b8262f'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const cx = 328;
    ctx.beginPath(); ctx.moveTo(cx + s * 30, 316); ctx.quadraticCurveTo(cx + s * 70, 350, cx + s * 100, 296); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + s * 40, 226); ctx.quadraticCurveTo(cx + s * 70, 206, cx + s * 96, 222); ctx.stroke();
  }
  ctx.strokeStyle = '#a99c8d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(400, 196); ctx.lineTo(380, 236); ctx.lineTo(392, 262); ctx.stroke();
  const k = ease.out(prog(t, 0.4, 0.9));
  for (const ex of [284, 372]) {
    ctx.save(); ctx.globalAlpha = 0.35; ell(ex, 266, 40, 16, '#ff7a2a'); ctx.restore();
    ctx.strokeStyle = '#ff7a2a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ex - 32, 268 + k * 6); ctx.quadraticCurveTo(ex, 268 - k * 22, ex + 32, 266 + k * 6); ctx.stroke();
  }
  rectF(296, 380, 70, 7, '#1a1010');
  const glow = t > 1.1 && t < 2.5 ? 0.4 + 0.6 * Math.abs(Math.sin(t * 16)) : 0.3;
  ctx.save(); ctx.globalAlpha = glow; rectF(300, 382, 62, 3, '#ffb347'); ctx.restore();
  if (t > 1.45 && t < 2.6) {
    for (let i = 0; i < 14; i++) {
      const age = t - 1.45 - i * 0.04;
      if (age > 0) { ctx.save(); ctx.globalAlpha = Math.max(0, 1 - age); ell(330 + Math.cos(i) * age * 200, 384 + Math.sin(i * 1.7) * age * 120, 4, 4, '#ff8a3a'); ctx.restore(); }
    }
  }
  ctx.restore();
  // war fan
  const open = t < 0.6 ? prog(t, 0.2, 0.6) : t < 2.6 ? 1 : 1 - prog(t, 2.6, 2.7);
  const base = -1.25 + (open > 0.9 ? Math.sin(t * 5) * 0.15 : 0);
  const span = 0.15 + open * 1.5, px = 520, py = 540, R = 200;
  const pts = [];
  for (let i = 0; i <= 12; i++) { const a = base - span / 2 + i * span / 12; pts.push([px + Math.cos(a) * R, py + Math.sin(a) * R]); }
  for (let i = 12; i >= 0; i--) { const a = base - span / 2 + i * span / 12; pts.push([px + Math.cos(a) * 60, py + Math.sin(a) * 60]); }
  polyP(pts, '#7a1a1a');
  if (open > 0.6) { const a = base; ell(px + Math.cos(a) * 140, py + Math.sin(a) * 140, 26, 26, '#d9a93a'); }
  for (let i = 0; i <= 8; i++) { const a = base - span / 2 + i * span / 8; line(px, py, px + Math.cos(a) * R, py + Math.sin(a) * R, '#1a1414', 3); }
  ell(px, py, 22, 22, '#2a2424');
}
const SMUG_DRAW = [drawSmugDrone, drawSmugKessa, drawSmugGrim, drawSmugHydra, drawSmugShogun];
function drawWandererPuzzled(t) {
  const F = WAN_DEF.face, cx = 940, cy = 340;
  rectF(500, 0, 800, H, F.bg);
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2 + t * 0.12, a2 = a + 0.08;
    poly([cx, cy, cx + Math.cos(a) * 1200, cy + Math.sin(a) * 1200, cx + Math.cos(a2) * 1200, cy + Math.sin(a2) * 1200], F.bg2);
  }
  const fade = 1 - prog(t, 3.25, 3.75);
  if (fade > 0) { ctx.save(); ctx.globalAlpha = fade; drawVillainFace(WAN_DEF, t, cx, cy); ctx.restore(); }
  if (t > 2.9) {
    const k = t - 2.9;
    for (let i = 0; i < 70; i++) {
      const a = i * 2.399 + k * (2 + (i % 5) * 0.4);
      const r = (40 + ((i * 53) % 300)) * Math.min(1, k * 1.6) + k * 120;
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, k - 1.3));
      ell(cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 0.8 - k * 40, 13, 5, ['#7a9a4c', '#e8743c', '#c8323c', '#f2b84a', '#56743f'][i % 5], a * 2);
      ctx.restore();
    }
  }
  if (t > 3.4) {
    const k = t - 3.4;
    ctx.save(); ctx.translate(cx + Math.sin(k * 2) * 40, BAR + 40 + Math.min(k, 2.5) * 110); ctx.rotate(Math.sin(k * 3) * 0.4);
    ribbon(80, 0, 170, t, 0, '#c8323c', 11);
    ctx.restore();
  }
}
function drawCineWin() {
  const c = G.cine, t = c.t;
  rectF(0, 0, W, H, PAL.cream);
  const slide = ease.out(prog(t, 0, 0.45));
  const mt = W * 0.555, mb = W * 0.445, gap = 7;
  ctx.save();
  ctx.translate(-(1 - slide) * W * 0.6, 0);
  ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(mt - gap, 0); ctx.lineTo(mb - gap, H); ctx.lineTo(-10, H); ctx.closePath(); ctx.clip();
  madDanceWrap(t, () => SMUG_DRAW[c.ci](t));
  madConfetti(t);
  ctx.restore();
  ctx.save();
  ctx.translate((1 - slide) * W * 0.6, 0);
  ctx.beginPath(); ctx.moveTo(mt + gap, 0); ctx.lineTo(W + 10, 0); ctx.lineTo(W + 10, H); ctx.lineTo(mb + gap, H); ctx.closePath(); ctx.clip();
  drawWandererPuzzled(t);
  madPuzzleExtras(t);
  ctx.restore();
  drawGrain(0.07);
  ctx.drawImage(vignette, 0, 0);
  drawLetterbox();
  const fl = t > 2.88 ? Math.max(0, 1 - (t - 2.88) / 0.3) * 0.6 : 0;
  if (fl > 0) rectF(0, 0, W, H, `rgba(255,255,255,${fl})`);
  if (t > 3.9) {
    const k = ease.out(prog(t, 3.9, 4.3));
    ctx.save(); ctx.globalAlpha = k;
    brush(W / 2 - 400, H - BAR - 168, 800 * k, 120, 'rgba(10,8,12,0.92)', 5);
    text('DEFEATED?!?', W / 2, H - BAR - 122, 64, PAL.cream, 'center', FT);
    text(c.line || '…he slipped away.', W / 2, H - BAR - 72, 19, '#ff6b5a', 'center', FB);
    seal(W / 2 + 350, H - BAR - 120, 54, '追');
    ctx.restore();
  }
  if (t > 1.2 && !DEBUG_CINE) text('SPACE ▸ continue', W - 22, H - BAR / 2, 14, '#8f8270', 'right');
}

// ============================================================
// 18. SCREENS
// ============================================================
function drawTitle() {
  const t = G.titleT;
  G.stageIdx = 4;
  drawBackground(4, t * 25);
  drawAmbient();
  poly([W * 0.56, GROUND - 150, W * 0.6, GROUND - 190, W * 0.66, GROUND - 182, W * 0.7, GROUND - 150, W * 0.72, GROUND, W * 0.54, GROUND], '#7d88a8');
  drawHero({ face: 1, vx: 0, vy: 0, onGround: true, focusing: false, dead: false, inv: 0, hurtT: 0, atk: null, blocking: false, iaiT: 0, runPhase: 0, x: 0, y: 0 },
    { sx: W * 0.625, sy: GROUND - 186, scale: 0.8, sil: '#3e4460' });
  poly([W * 0.6, H, W * 0.64, GROUND - 30, W * 0.8, GROUND - 46, W * 0.94, GROUND - 20, W, GROUND - 10, W, H], '#1a1218');
  const xs = [W * 0.68, W * 0.745, W * 0.81, W * 0.87, W * 0.935];
  const order = [2, 0, 4, 1, 3];
  order.forEach((ci, i) => drawPlayerFigure(ci, xs[i], GROUND - 36, ci === 4 ? 1.35 : 1.2, '#1a1218'));
  madTitleChickens(t);
  drawForeground(4, t * 25);
  drawGrain(0.06);
  ctx.drawImage(vignette, 0, 0);
  drawLetterbox();
  brush(40, 110, 760, 150, 'rgba(12,8,12,0.9)', 3);
  ctx.save(); ctx.translate(300, 190); ctx.rotate(Math.sin(t * 2.3) * 0.035); ctx.translate(-300, -190);
  text('THE HUNTED', 80, 160, 54, PAL.cream, 'left', FT);
  text('BLADE', 80 + Math.sin(t * 7) * 3, 222, 78, `hsl(${(t * 90) % 360},85%,72%)`, 'left', FT);
  ctx.restore();
  seal(600, 212, 64, '狂');
  ctx.save(); ctx.translate(690, 128); ctx.rotate(0.14 + Math.sin(t * 4) * 0.05);
  rectF(-96, -20, 192, 40, '#b8262f'); text('MAD EDITION', 0, 1, 26, '#f6ead0', 'center', FT);
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 0.8; rectF(60, 282, 600, 30, '#0d0b10'); ctx.restore();
  text('five hunters · one wanderer · zero sanity', 80, 297, 17, '#ffe08a', 'left', FB);
  const lines = [
    '←  →  /  A  D        move',
    'SPACE  /  ↑  /  W     jump',
    'J  /  X               attack  (3-hit combo)',
    'K  /  C               ranged attack',
    'SHIFT  /  L           special power (each hunter has their own)',
    'collect clues · break barricades · dodge traps · P pause · M mute',
  ];
  ctx.save(); ctx.globalAlpha = 0.8; rectF(60, 330, 640, 186, '#0d0b10'); ctx.restore();
  lines.forEach((l, i) => text(l, 80, 352 + i * 28, 15, i === 5 ? '#bfa98a' : PAL.cream, 'left', "'Oswald', monospace"));
  if (Math.floor(t * 2) % 2 === 0) text('PRESS SPACE OR TAP TO BEGIN THE HUNT', W / 2, H - BAR - 22, 24, '#ffe08a', 'center', FT);
  text('BEST ' + String(G.hi).padStart(7, '0'), W - 22, 28, 16, PAL.cream, 'right');
  text('an original reverse tale · the hunters\' side of the story', 22, H - BAR / 2, 13, '#8f8270');
}
function drawStory() {
  const ci = G.stageIdx, C = CH[ci], t = G.storyT;
  drawBackground(ci, t * 20);
  drawAmbient();
  ctx.save(); ctx.globalAlpha = 0.35; rectF(0, 0, W, H, '#0b090d'); ctx.restore();
  drawPlayerFigure(ci, W * 0.8, GROUND - 6, ci === 0 ? 2.6 : ci === 2 ? 1.7 : 1.9);
  drawForeground(ci, t * 20);
  drawGrain(0.06);
  ctx.drawImage(vignette, 0, 0);
  drawLetterbox();
  const k = ease.out(clamp(t / 0.5, 0, 1));
  brush(30, 96, 760 * k, 140, 'rgba(12,8,12,0.92)', 20 + ci);
  text(`CHAPTER ${ROMAN[ci]} · ${STAGES[ci].name.toUpperCase()}`, 70, 124, 18, '#ff6b5a', 'left', FB, k);
  text(C.name, 70, 172, 54, PAL.cream, 'left', FT, k);
  text(C.role, 72, 214, 20, '#ffe08a', 'left', FB, k);
  ctx.save(); ctx.globalAlpha = 0.82 * k; rectF(50, 262, 720, 230, '#0d0b10'); ctx.restore();
  let y = 292;
  for (const para of C.story) for (const l of wrapText(para, 680, 19)) { text(l, 72, y, 19, PAL.cream, 'left', FB, prog(t, 0.3, 1.0)); y += 28; }
  text('YOUR TOOLS: ' + C.hint, 72, 470, 14, '#bfa98a', 'left', FB, prog(t, 0.6, 1.2));
  if (t > 0.6 && Math.floor(G.time * 2) % 2 === 0) text('PRESS SPACE TO BEGIN THE HUNT', W / 2, H - BAR - 22, 24, '#ffe08a', 'center', FT);
}
function drawOverlayPanel(title, sub, lines, prompt, color = PAL.cream) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,6,10,0.6)'; ctx.fillRect(0, 0, W, H);
  brush(W / 2 - 430, H * 0.2, 860, 130, 'rgba(10,8,12,0.92)', 11);
  text(sub, W / 2, H * 0.2 + 32, 18, '#ff6b5a', 'center');
  text(title, W / 2, H * 0.2 + 80, 50, color, 'center', FT);
  lines.forEach((l, i) => text(l, W / 2, H * 0.46 + i * 32, 21, l.startsWith('…') ? '#ffe08a' : PAL.cream, 'center'));
  if (prompt && Math.floor(G.time * 2) % 2 === 0) text(prompt, W / 2, H * 0.46 + lines.length * 32 + 34, 22, '#ffe08a', 'center', FT);
  ctx.restore();
}

// ============================================================
// 19. MAIN UPDATE / RENDER / LOOP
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
    case 'story':
      G.storyT += dt; updateAmbient(dt);
      if (G.storyT > 0.6 && confirmPressed()) beginChapter();
      break;
    case 'play':
      if (pressed.pause) { G.state = 'paused'; break; }
      updatePlay(dt * madTimeMul());
      break;
    case 'paused':
      if (pressed.pause || confirmPressed()) G.state = 'play';
      break;
    case 'cineWin': updateCineWin(dt); break;
    case 'cineLose': updateCineLose(dt); break;
    case 'clear':
      G.clearT += dt; updateAmbient(dt); updateParticles(dt);
      if (G.clearT > 1 && confirmPressed()) nextChapter();
      break;
    case 'gameover': case 'victory':
      G.overT += dt; updateAmbient(dt); updateParticles(dt);
      if (G.overT > 1.4 && confirmPressed()) { G.state = 'title'; G.titleT = 0; G.stageIdx = 4; initAmbient(); Sound.setMode('calm'); }
      break;
  }
}
function renderWorld() {
  ctx.save();
  if (G.shake > 0) ctx.translate(rand(-G.shake, G.shake), rand(-G.shake, G.shake));
  if (isMut('mirror')) { ctx.translate(W, 0); ctx.scale(-1, 1); }
  drawBackground(G.stageIdx, G.camX);
  drawHazards();
  for (const c of G.clues) drawClue(c);
  for (const f of G.fleers) drawVillager(f.x - G.camX, f.y - Math.abs(Math.sin(f.t * 12)) * 8, f.robe, true, 1);
  G.glints.length = 0;
  for (const e of G.enemies) madDrawFoe(e);
  madDrawWorld();
  drawWanderer(G.wan);
  if (G.player) madDrawPlayer(G.player);
  drawProjectilesR();
  drawParticles();
  drawSlashFx();
  drawNetFx();
  drawForeground(G.stageIdx, G.camX);
  drawAmbient();
  drawGlints();
  if (isMut('disco')) madDisco(0.55); else if (G.mad && G.mad.madT > 0) madDisco(0.22);
  ctx.restore();
  drawFloatersM();
  drawBubbles();
}
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  if (G.state === 'title') { drawTitle(); return; }
  if (G.state === 'story') { drawStory(); return; }
  if (G.state === 'cineWin') { drawCineWin(); return; }
  if (G.state === 'cineLose') { drawCine(); return; }
  renderWorld();
  if (G.state === 'gameover') desaturate(1, 'rgba(20,0,0,0.2)');
  drawGrain();
  ctx.drawImage(vignette, 0, 0);
  if (G.hurtFlash > 0) rectF(0, 0, W, H, `rgba(200,30,40,${G.hurtFlash * 0.35})`);
  if (G.flash > 0) rectF(0, 0, W, H, `rgba(255,255,255,${Math.min(0.8, G.flash)})`);
  drawLetterbox();
  if (G.player) drawHUD();
  if (G.player && G.state === 'play') drawMadHUD();
  drawBanner();
  if (G.state === 'paused') drawOverlayPanel('PAUSED', 'the trail can wait', ['P / SPACE to resume  ·  M to mute'], null);
  if (G.state === 'clear') {
    const C = CH[G.stageIdx];
    const story = wrapText(C.after, 760, 21);
    drawOverlayPanel(`CHAPTER ${ROMAN[G.stageIdx]} COMPLETE`, C.name, [
      `Clues found: ${G.found} / ${G.cluesTotal}   ·   Bonus: +${G.clearBonus}   ·   Score: ${G.score}`, '',
      ...story.map((l, i) => (i === 0 ? '…' : '') + l),
    ], G.clearT > 1 ? 'PRESS SPACE — THE TRAIL CONTINUES' : null);
  }
  if (G.state === 'gameover') drawOverlayPanel('THE HUNT IS OVER', 'the Wanderer walks on, sipping tea', [`Score: ${G.score}`, `Best: ${G.hi}`], G.overT > 1.4 ? 'PRESS SPACE TO TRY AGAIN' : null, '#ff8a7a');
  if (G.state === 'victory') drawOverlayPanel('THE TRAIL GOES COLD', 'the Ash Shogun holds the red thread aloft', [
    'Five hunters. Five victories. Zero captures.',
    'The Wanderer mailed everyone a polite thank-you card.',
    '…and somewhere, a wanderer walks on. A chicken follows him.', '',
    `Final score: ${G.score}   ·   Best: ${G.hi}`,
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
// 20. INIT  (?stage=N chapter · ?debug=cinematic&boss=N[&t=X] win scene · ?debug=lose&boss=N lose scene)
// ============================================================
const params = new URLSearchParams(location.search);
const START_STAGE = clamp(parseInt(params.get('stage') || '0', 10) || 0, 0, CH.length - 1);
const DEBUG_MODE = params.get('debug');
const DEBUG_CINE = DEBUG_MODE === 'cinematic' || DEBUG_MODE === 'lose';
const DEBUG_T = parseFloat(params.get('t'));
G.stageIdx = 4;
if (DEBUG_CINE) {
  const bi = clamp(parseInt(params.get('boss') || '0', 10) || 0, 0, CH.length - 1);
  buildStage(bi);
  G.player = makePlayer(bi, 200);
  if (DEBUG_MODE === 'lose') { G.state = 'cineLose'; G.cine = { t: 0, def: CH[bi].def, fired: {} }; }
  else { G.state = 'cineWin'; G.cine = { t: 0, ci: bi, fired: {}, line: pick(CINE_LINES) }; }
}
requestAnimationFrame(loop);
