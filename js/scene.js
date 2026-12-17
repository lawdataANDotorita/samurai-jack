/* Walk On — scene painter.
   Draws flat, layered SVG landscapes in the games' style: banded sky, sun disc,
   parallax silhouettes, ambient particles and the small Wanderer.
   Usage: <div class="scene" data-scene="bamboo" data-figure="walk"></div>  (site.js calls Scene.mount)  */
(() => {
  'use strict';
  const W = 1600, H = 900;

  const HERO = {
    gi: '#3a4aa8', giDark: '#28347e', hakama: '#232a5e', hakamaDark: '#191e46',
    sash: '#c8323c', under: '#ece4d2', skin: '#eec9a0', hair: '#18161f',
    sandal: '#6b4a2e', handle: '#1e2246', tsuba: '#2b2420', scabbard: '#18161f',
  };

  const STAGES = {
    bamboo: {
      sky: ['#f8e2a8', '#f2a868', '#d8644e'], sun: { x: .7, y: .3, r: 74, c: '#fff4d4' },
      far1: '#cf8a72', far2: '#a4606a', mid: '#6b8a52', mid2: '#56743f', near: '#2f4a30',
      ground: '#3a2c2a', groundTop: '#5e4636', G: 740, particles: 'leaves', figure: .9,
    },
    canyon: {
      sky: ['#fcedb4', '#f6b856', '#e07a3c'], sun: { x: .26, y: .26, r: 64, c: '#fff8de' },
      far1: '#eaa874', far2: '#cf814f', mid: '#b5562f', mid2: '#97452a', near: '#ead5aa', nearDark: '#6e2f1d',
      ground: '#6b3220', groundTop: '#8e4f2e', G: 740, particles: 'dust', figure: .9,
    },
    neon: {
      sky: ['#2a1a55', '#45277a', '#82357f'], sun: { x: .8, y: .22, r: 58, c: '#f4dcff' },
      far1: '#3f2d72', far2: '#2e215c', mid: '#22184a', mid2: '#1a123a', near: '#120c26',
      ground: '#160f28', groundTop: '#33275a', G: 740, particles: 'rain', figure: .9,
      neon: ['#ff3e8a', '#35e0ff', '#ffd35a', '#9bff6a'],
    },
    marsh: {
      sky: ['#dcebd2', '#a6cdb8', '#61998f'], sun: { x: .36, y: .3, r: 70, c: '#f6fbea' },
      far1: '#89b4a2', far2: '#668f82', mid: '#416b60', mid2: '#365a50', near: '#22413a',
      ground: '#2a3b33', groundTop: '#4f6d5c', water: '#7aa99f', G: 740, particles: 'mist', figure: .9,
    },
    ash: {
      sky: ['#f1f3f7', '#c9d1e2', '#8b98ba'], sun: { x: .62, y: .26, r: 66, c: '#ffffff' },
      far1: '#a7b2ca', far2: '#7d88a8', mid: '#4f5672', mid2: '#3e4460', near: '#2a2e44', torii: '#7a2a2e',
      ground: '#e3e9f2', groundTop: '#ffffff', G: 740, particles: 'ash', figure: .9,
    },
    dusk: {
      sky: ['#f6d58e', '#ee9a5a', '#c8323c'], sun: { x: .6, y: .6, r: 120, c: '#fff1cf' },
      far1: '#a8455a', far2: '#6e2f4a', mid: '#3b1f3a', mid2: '#2c1830', near: '#1c1222',
      ground: '#160e1a', groundTop: '#2a1a2c', G: 690, particles: 'birds', figure: .46,
    },
    silence: {
      sky: ['#f3e6c8', '#f1e3c3', '#ecdcb9'], sun: null,
      far1: '#e6d6b2', far2: '#ddcba3', mid: '#0d0b10', mid2: '#0d0b10', near: '#0d0b10',
      ground: '#efe1c0', groundTop: '#0d0b10', G: 700, particles: null, figure: .5,
    },
  };

  /* ---------- helpers ---------- */
  let uid = 0;
  const f = n => Math.round(n * 10) / 10;
  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = s => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  function mix(a, b, t) {
    const A = hex(a), B = hex(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }

  /* periodic ridge across one tile so copies join seamlessly */
  function ridge(r, base, amp, color, waves = [1, 2, 3, 5, 8]) {
    const comps = waves.map((k, i) => ({ k, a: amp / (i + 1.2), p: r() * Math.PI * 2 }));
    let d = `M0,${H}`;
    for (let x = 0; x <= W; x += 16) {
      let y = base;
      for (const c of comps) y += c.a * Math.sin((Math.PI * 2 * c.k * x) / W + c.p);
      d += ` L${x},${f(y)}`;
    }
    return `<path d="${d} L${W},${H} Z" fill="${color}"/>`;
  }
  /* sharp mountain line that starts and ends at base */
  function peaks(r, base, amp, count, color) {
    let d = `M0,${H} L0,${base}`;
    const step = W / count;
    for (let i = 0; i < count; i++) {
      const x0 = i * step;
      d += ` L${f(x0 + step * (0.3 + r() * 0.4))},${f(base - amp * (0.45 + r() * 0.55))}`;
      if (i < count - 1) d += ` L${f(x0 + step)},${f(base - amp * r() * 0.25)}`;
    }
    return `<path d="${d} L${W},${base} L${W},${H} Z" fill="${color}"/>`;
  }

  /* a layer drawn once per tile, repeated at -W and +W, then panned */
  function layer(content, dur, pan) {
    const id = `l${++uid}`;
    return `<g class="${pan ? 'pan' : ''}" style="animation-duration:${dur}s">` +
      `<g id="${id}">${content}</g><use href="#${id}" x="${W}"/><use href="#${id}" x="${-W}"/></g>`;
  }

  /* ---------- sky & sun ---------- */
  function sky(s) {
    const n = 9, top = s.G - 20;
    let out = '';
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const c = t < .5 ? mix(s.sky[0], s.sky[1], t * 2) : mix(s.sky[1], s.sky[2], (t - .5) * 2);
      const y = i === 0 ? 0 : top * Math.pow(i / n, 0.75);
      out += `<rect x="0" y="${f(y)}" width="${W}" height="${H}" fill="${c}"/>`;
    }
    return out;
  }
  function sun(s) {
    if (!s.sun) return '';
    const { x, y, r, c } = s.sun;
    const cx = W * x, cy = H * y;
    return `<g class="sun"><circle cx="${cx}" cy="${cy}" r="${r * 1.9}" fill="${c}" opacity=".1"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r * 1.4}" fill="${c}" opacity=".18"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/></g>`;
  }

  /* ---------- scenery ---------- */
  function bambooStalks(r, n, c1, c2, topMin, topMax, wMin, wMax, G, leaves) {
    let out = '';
    for (let i = 0; i < n; i++) {
      const x = r() * W, w = wMin + r() * (wMax - wMin);
      const top = topMin + r() * (topMax - topMin);
      const c = r() < .5 ? c1 : c2;
      out += `<rect x="${f(x)}" y="${f(top)}" width="${f(w)}" height="${f(G - top + 20)}" fill="${c}"/>`;
      const seg = 60 + r() * 30;
      for (let y = top + seg; y < G; y += seg) {
        out += `<rect x="${f(x - 1.5)}" y="${f(y)}" width="${f(w + 3)}" height="4" fill="${c2}"/>`;
        if (leaves && r() < .35) {
          const dir = r() < .5 ? -1 : 1, bx = dir < 0 ? x : x + w;
          for (let k = 0; k < 3; k++) {
            const rot = dir * (18 + k * 14);
            out += `<ellipse cx="${f(bx + dir * 24)}" cy="${f(y - 2 + k * 6)}" rx="26" ry="4.5" fill="${c}" transform="rotate(${rot} ${f(bx)} ${f(y)})"/>`;
          }
        }
      }
    }
    return out;
  }

  function mesa(x, w, top, base, color, band) {
    const pts = `${f(x)},${base} ${f(x + w * .1)},${f(top + 22)} ${f(x + w * .14)},${f(top)} ${f(x + w * .86)},${f(top)} ${f(x + w * .9)},${f(top + 22)} ${f(x + w)},${base}`;
    let out = `<polygon points="${pts}" fill="${color}"/>`;
    if (band) {
      for (let k = 1; k <= 3; k++) {
        const y1 = top + 22 + (base - top) * k * 0.2, y2 = y1 + 10 + k * 3;
        const lx = (y) => x + w * .1 * (base - y) / (base - top - 22);
        const rx = (y) => x + w - w * .1 * (base - y) / (base - top - 22);
        out += `<polygon points="${f(lx(y1))},${f(y1)} ${f(rx(y1))},${f(y1)} ${f(rx(y2))},${f(y2)} ${f(lx(y2))},${f(y2)}" fill="${band}"/>`;
      }
    }
    return out;
  }

  function ribcage(x0, G, color) {
    const sy = G - 250;
    let out = `<path d="M${x0},${G - 120} Q${x0 + 60},${sy - 20} ${x0 + 200},${sy} T${x0 + 520},${sy + 30}" stroke="${color}" stroke-width="20" fill="none" stroke-linecap="round"/>`;
    for (let j = 0; j < 7; j++) {
      const sx = x0 + 150 + j * 52, h = 1 - Math.abs(j - 3) * .08;
      out += `<path d="M${sx},${sy + 4} C${sx + 70},${sy + 40} ${sx + 70},${G - 60} ${sx + 14},${G - (j % 2 ? 6 : 26) * h}" stroke="${color}" stroke-width="12" fill="none" stroke-linecap="round"/>`;
    }
    out += `<ellipse cx="${x0 - 10}" cy="${G - 118}" rx="44" ry="30" fill="${color}"/>`;
    return out;
  }

  function towers(r, n, colors, hMin, hMax, wMin, wMax, G, neon, windows) {
    let out = '';
    for (let i = 0; i < n; i++) {
      const w = wMin + r() * (wMax - wMin), h = hMin + r() * (hMax - hMin), x = r() * W, y = G - h;
      const c = colors[i % colors.length];
      out += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h + 30)}" fill="${c}"/>`;
      if (r() < .4) out += `<rect x="${f(x + w * .45)}" y="${f(y - 40)}" width="4" height="40" fill="${c}"/>`;
      if (windows) {
        for (let wy = y + 18; wy < G - 20; wy += 26) {
          for (let wx = x + 10; wx < x + w - 16; wx += 18) {
            if (r() < .11) {
              const nc = neon[Math.floor(r() * neon.length)];
              out += `<rect class="${r() < .25 ? 'blink' : ''}" style="animation-delay:${f(-r() * 6)}s" x="${f(wx)}" y="${f(wy)}" width="8" height="12" fill="${nc}"/>`;
            }
          }
        }
        if (r() < .35) {
          const nc = neon[Math.floor(r() * neon.length)];
          out += `<rect class="flicker" x="${f(x - 14)}" y="${f(y + 40)}" width="10" height="${f(60 + r() * 60)}" fill="${nc}"/>`;
        }
      }
    }
    return out;
  }

  function deadTree(x, G, h, color) {
    let out = `<polygon points="${x - 9},${G} ${x - 3},${G - h} ${x + 3},${G - h} ${x + 9},${G}" fill="${color}"/>`;
    const br = [[.55, -1, 60, 40], [.7, 1, 70, 30], [.85, -1, 40, 30], [.4, 1, 46, 26]];
    for (const [t, d, len, rise] of br) {
      const y = G - h * t;
      out += `<path d="M${x},${f(y)} Q${f(x + d * len * .5)},${f(y - rise * .2)} ${f(x + d * len)},${f(y - rise)}" stroke="${color}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    }
    return out;
  }
  function reeds(r, x, G, n, hMax, color) {
    let out = '';
    for (let i = 0; i < n; i++) {
      const bx = x + (r() - .5) * 60, h = hMax * (.5 + r() * .5), lean = (r() - .5) * 30;
      out += `<polygon points="${f(bx - 2.5)},${G} ${f(bx + 2.5)},${G} ${f(bx + lean)},${f(G - h)}" fill="${color}"/>`;
      if (r() < .4) out += `<ellipse cx="${f(bx + lean * .8)}" cy="${f(G - h * .82)}" rx="3.5" ry="11" fill="${color}" transform="rotate(${f(lean * .8)} ${f(bx + lean * .8)} ${f(G - h * .82)})"/>`;
    }
    return out;
  }

  function pagoda(x, G, scale, color) {
    let out = '', y = G, w = 150 * scale;
    out += `<rect x="${f(x - w / 2 - 20 * scale)}" y="${f(G - 14 * scale)}" width="${f(w + 40 * scale)}" height="${f(14 * scale + 20)}" fill="${color}"/>`;
    y -= 14 * scale;
    for (let t = 0; t < 4; t++) {
      const bh = 34 * scale, rw = w + 70 * scale;
      out += `<rect x="${f(x - w * .36)}" y="${f(y - bh)}" width="${f(w * .72)}" height="${f(bh)}" fill="${color}"/>`;
      y -= bh;
      out += `<polygon points="${f(x - rw / 2 - 8 * scale)},${f(y - 6 * scale)} ${f(x - rw / 2 + 14 * scale)},${f(y + 4 * scale)} ${f(x + rw / 2 - 14 * scale)},${f(y + 4 * scale)} ${f(x + rw / 2 + 8 * scale)},${f(y - 6 * scale)} ${f(x + w * .3)},${f(y - 22 * scale)} ${f(x - w * .3)},${f(y - 22 * scale)}" fill="${color}"/>`;
      y -= 22 * scale;
      w *= .8;
    }
    out += `<rect x="${f(x - 2.5 * scale)}" y="${f(y - 60 * scale)}" width="${f(5 * scale)}" height="${f(60 * scale)}" fill="${color}"/>`;
    for (let k = 0; k < 4; k++) out += `<rect x="${f(x - 9 * scale)}" y="${f(y - 16 * scale - k * 11 * scale)}" width="${f(18 * scale)}" height="${f(3.5 * scale)}" fill="${color}"/>`;
    return out;
  }
  function torii(x, G, s, color) {
    return `<rect x="${f(x - 70 * s)}" y="${f(G - 170 * s)}" width="${f(14 * s)}" height="${f(170 * s)}" fill="${color}"/>` +
      `<rect x="${f(x + 56 * s)}" y="${f(G - 170 * s)}" width="${f(14 * s)}" height="${f(170 * s)}" fill="${color}"/>` +
      `<rect x="${f(x - 88 * s)}" y="${f(G - 138 * s)}" width="${f(176 * s)}" height="${f(11 * s)}" fill="${color}"/>` +
      `<polygon points="${f(x - 112 * s)},${f(G - 186 * s)} ${f(x + 112 * s)},${f(G - 186 * s)} ${f(x + 100 * s)},${f(G - 170 * s)} ${f(x - 100 * s)},${f(G - 170 * s)}" fill="${color}"/>` +
      `<rect x="${f(x - 6 * s)}" y="${f(G - 170 * s)}" width="${f(12 * s)}" height="${f(32 * s)}" fill="${color}"/>`;
  }
  function lantern(x, G, s, color, light) {
    return `<rect x="${f(x - 20 * s)}" y="${f(G - 12 * s)}" width="${f(40 * s)}" height="${f(14 * s)}" fill="${color}"/>` +
      `<rect x="${f(x - 7 * s)}" y="${f(G - 62 * s)}" width="${f(14 * s)}" height="${f(52 * s)}" fill="${color}"/>` +
      `<rect x="${f(x - 18 * s)}" y="${f(G - 98 * s)}" width="${f(36 * s)}" height="${f(36 * s)}" fill="${color}"/>` +
      `<rect class="glow" x="${f(x - 8 * s)}" y="${f(G - 90 * s)}" width="${f(16 * s)}" height="${f(18 * s)}" fill="${light}"/>` +
      `<polygon points="${f(x - 34 * s)},${f(G - 98 * s)} ${f(x + 34 * s)},${f(G - 98 * s)} ${f(x + 10 * s)},${f(G - 122 * s)} ${f(x - 10 * s)},${f(G - 122 * s)}" fill="${color}"/>` +
      `<circle cx="${x}" cy="${f(G - 126 * s)}" r="${f(6 * s)}" fill="${color}"/>`;
  }
  function grass(r, n, color, G) {
    let out = '';
    for (let i = 0; i < n; i++) {
      const x = r() * W, h = 40 + r() * 110, lean = (r() - .5) * 50;
      out += `<polygon points="${f(x - 4)},${H} ${f(x + 4)},${H} ${f(x + lean)},${f(H - h)}" fill="${color}"/>`;
    }
    return out;
  }

  function scenery(kind, s, r, pan) {
    const G = s.G;
    let far = '', far2 = '', mid = '', near = '';
    switch (kind) {
      case 'bamboo':
        far = ridge(r, 520, 40, s.far1);
        far2 = ridge(r, 600, 34, s.far2) + bambooStalks(r, 26, s.far2, mix(s.far2, s.mid, .3), 260, 380, 6, 10, G, false);
        mid = bambooStalks(r, 22, s.mid, s.mid2, 60, 260, 13, 22, G, true);
        near = bambooStalks(r, 3, s.near, s.near, -20, 0, 42, 62, H + 40, false);
        break;
      case 'canyon':
        far = ridge(r, 590, 18, s.far1) + mesa(80, 380, 430, 640, s.far1) + mesa(900, 300, 470, 640, s.far1) + mesa(1300, 260, 410, 640, s.far1);
        far2 = mesa(380, 420, 470, 700, s.far2, mix(s.far2, s.mid, .5)) + mesa(1080, 360, 500, 700, s.far2, mix(s.far2, s.mid, .5));
        mid = mesa(-40, 300, 360, G + 10, s.mid, s.mid2) + mesa(700, 340, 330, G + 10, s.mid, s.mid2) + ribcage(1180, G, s.near);
        near = `<path d="M0,${H} L0,${G + 60} Q200,${G + 30} 420,${G + 70} T900,${G + 60} T1600,${G + 60} L1600,${H} Z" fill="${s.nearDark}"/>`;
        break;
      case 'neon':
        far = towers(r, 20, [s.far1], 260, 460, 60, 120, G, s.neon, false);
        far2 = towers(r, 14, [s.far2], 200, 380, 70, 140, G, s.neon, true);
        mid = towers(r, 9, [s.mid, s.mid2], 280, 560, 90, 170, G, s.neon, true);
        near = towers(r, 4, [s.near], 80, 160, 160, 260, G + 60, s.neon, false) +
          `<path d="M0,${G - 300} Q400,${G - 220} 800,${G - 290} T1600,${G - 300}" stroke="${s.near}" stroke-width="3" fill="none"/>`;
        break;
      case 'marsh': {
        far = ridge(r, 560, 22, s.far1);
        far2 = ridge(r, 620, 14, s.far2) + `<rect x="0" y="650" width="${W}" height="${H}" fill="${s.water}"/>`;
        for (let i = 0; i < 9; i++) far2 += `<rect x="${f(r() * W)}" y="${f(660 + r() * 60)}" width="${f(60 + r() * 160)}" height="3" fill="${mix(s.water, '#ffffff', .4)}"/>`;
        let m = '';
        for (let i = 0; i < 4; i++) m += deadTree(f(r() * W), G - 10, 180 + r() * 160, i % 2 ? s.mid : s.mid2);
        for (let i = 0; i < 6; i++) m += reeds(r, r() * W, G, 9, 90, s.mid);
        mid = m;
        near = reeds(r, 200, H + 10, 14, 260, s.near) + reeds(r, 1150, H + 10, 18, 320, s.near);
        break;
      }
      case 'ash':
        far = peaks(r, 560, 300, 4, s.far1);
        far2 = peaks(r, 640, 170, 6, s.far2);
        mid = pagoda(420, G, 1.1, s.mid) + torii(980, G, 1.05, s.torii) + pagoda(1380, G, .75, s.mid2);
        near = lantern(160, G + 4, 1.1, s.near, '#f3e6c8') + lantern(1240, G + 4, 1.1, s.near, '#f3e6c8');
        break;
      case 'dusk':
        far = ridge(r, 520, 70, s.far1, [1, 2, 3, 4, 7]);
        far2 = ridge(r, 610, 46, s.far2, [1, 2, 3, 6]);
        mid = ridge(r, 668, 10, s.mid, [1, 3, 5]);
        near = grass(r, 70, s.near, G);
        break;
      case 'silence':
        far = '';
        mid = '';
        break;
    }
    const ground = kind === 'silence'
      ? `<rect x="0" y="${G}" width="${W}" height="${H - G}" fill="${s.ground}"/><rect x="0" y="${G}" width="${W}" height="1.5" fill="${s.groundTop}"/>`
      : `<rect x="0" y="${G}" width="${W}" height="${H - G}" fill="${s.ground}"/><rect x="0" y="${G}" width="${W}" height="8" fill="${s.groundTop}"/>`;
    const groundBits = kind === 'silence' || kind === 'dusk' ? '' :
      Array.from({ length: 14 }, () => `<rect x="${f(r() * W)}" y="${f(G + 16 + r() * 120)}" width="${f(20 + r() * 70)}" height="5" fill="${s.groundTop}"/>`).join('');

    return {
      back: layer(far, 320, pan) + layer(far2, 200, pan) + layer(mid, 110, pan),
      ground: ground + layer(groundBits, 40, pan),
      front: layer(near, 46, pan),
    };
  }

  /* ---------- the Wanderer (feet at 0,0, facing right, ~100 units tall) ---------- */
  function wanderer(opts) {
    const c = HERO, still = opts.mode !== 'walk';
    const leg = (cls, color) =>
      `<g transform="translate(0,-46)"><g class="${cls}">` +
      `<polygon points="-8,0 8,0 10,42 -7,42" fill="${color}"/>` +
      `<rect x="-6" y="41" width="15" height="5" fill="${c.sandal}"/></g></g>`;
    const arm = (cls, color) =>
      `<g transform="translate(1,-76)"><g class="${cls}">` +
      `<polygon points="-5,0 5,0 4,24 -4,24" fill="${color}"/><circle cx="0" cy="27" r="3.6" fill="${c.skin}"/></g></g>`;
    const sword = opts.sword === false ? '' :
      `<polygon points="-30,-36 -28,-40 6,-50 7,-46" fill="${c.scabbard}"/>` +
      `<rect x="4" y="-53" width="4" height="9" fill="${c.tsuba}" transform="rotate(-20 6 -48)"/>` +
      `<polygon points="7,-52 22,-62 24,-59 9,-48" fill="${c.handle}"/>`;
    const head = `<g class="head" transform="translate(2,-88)${opts.bow ? ' rotate(14)' : ''}">` +
      `<circle cx="0" cy="0" r="9.5" fill="${c.skin}"/>` +
      `<path d="M-10,2 Q-11,-10 -1,-11 Q8,-11 9,-4 L2,-5 L-4,-2 L-6,4 Z" fill="${c.hair}"/>` +
      `<circle cx="-5" cy="-12" r="4.6" fill="${c.hair}"/>` +
      `<polygon points="-10,-5 9.4,-6.5 9.6,-3.4 -10,-1.6" fill="${c.sash}"/>` +
      `<g transform="translate(-10,-3)"><g class="tie"><polygon points="0,0 -13,-2 -12,2 0,2.5" fill="${c.sash}"/><polygon points="0,1 -10,6 -8,8 0,3" fill="${c.sash}"/></g></g>` +
      `<rect x="5" y="-1" width="2" height="2" fill="${c.hair}"/></g>`;
    return `<g class="wanderer${still ? ' still' : ''}" transform="translate(${opts.x},${opts.y}) scale(${opts.scale})">` +
      `<ellipse cx="0" cy="1" rx="18" ry="3" fill="#000" opacity=".18"/>` +
      `<g class="bob">` +
      leg('leg leg-b', c.hakamaDark) + arm('arm arm-b', c.giDark) +
      `<g transform="translate(-10,-50)"><g class="tail"><polygon points="0,0 -16,8 -14,12 0,5" fill="${c.sash}"/></g></g>` +
      sword +
      leg('leg leg-a', c.hakama) +
      `<polygon points="-11,-80 11,-80 10,-44 -10,-44" fill="${c.gi}"/>` +
      `<polygon points="-3,-80 4,-80 0,-70" fill="${c.under}"/>` +
      `<rect x="-11" y="-52" width="22" height="7" fill="${c.sash}"/>` +
      arm('arm arm-a', c.gi) + head +
      `</g></g>`;
  }

  /* ---------- particles ---------- */
  function particles(type, r, s) {
    if (!type) return '';
    let out = '';
    const P = (x, y, inner, vars) =>
      `<g transform="translate(${f(x)},${f(y)})"><g class="pt" style="${vars}">${inner}</g></g>`;
    const t = (a, b) => f(a + r() * (b - a));
    if (type === 'leaves') {
      for (let i = 0; i < 16; i++) out += P(r() * (W + 600), -40 - r() * 300,
        `<ellipse cx="0" cy="0" rx="7" ry="2.6" fill="${[s.sky[2], '#f2a868', s.far1][i % 3]}"/>`,
        `--dx:${t(-900, -500)}px;--dy:${t(800, 1100)}px;--rot:${t(300, 900)}deg;animation-duration:${t(10, 18)}s;animation-delay:-${t(0, 18)}s`);
    } else if (type === 'dust') {
      for (let i = 0; i < 26; i++) out += P(W + r() * 300, 300 + r() * 500,
        `<circle r="${t(1.5, 3.5)}" fill="#fff4d6"/>`,
        `--o:.6;--dx:${t(-1900, -1700)}px;--dy:${t(-120, 40)}px;animation-duration:${t(9, 16)}s;animation-delay:-${t(0, 16)}s`);
    } else if (type === 'rain') {
      for (let i = 0; i < 60; i++) out += P(r() * (W + 300), -60 - r() * 200,
        `<rect x="0" y="0" width="2" height="${t(18, 34)}" fill="#b9a8ff" transform="rotate(12)"/>`,
        `--o:.55;--dx:-220px;--dy:1000px;animation-duration:${t(.7, 1.1)}s;animation-delay:-${t(0, 1.1)}s`);
    } else if (type === 'mist') {
      for (let i = 0; i < 7; i++) out += P(r() * W + 400, 560 + r() * 220,
        `<ellipse rx="${t(180, 300)}" ry="${t(16, 30)}" fill="#ffffff"/>`,
        `--o:.28;--dx:-900px;--dy:0px;animation-duration:${t(30, 50)}s;animation-delay:-${t(0, 50)}s`);
    } else if (type === 'ash') {
      for (let i = 0; i < 46; i++) out += P(r() * (W + 300), -30 - r() * 200,
        `<circle r="${t(1.8, 4)}" fill="${i % 3 ? '#ffffff' : '#9aa4bf'}"/>`,
        `--o:.9;--dx:${t(-260, -60)}px;--dy:${t(950, 1050)}px;animation-duration:${t(9, 16)}s;animation-delay:-${t(0, 16)}s`);
    } else if (type === 'birds') {
      for (let i = 0; i < 5; i++) out += P(W + 100 + r() * 900, 200 + r() * 220,
        `<g class="flap"><path d="M-9,0 Q-5,-5 0,0 Q5,-5 9,0" stroke="#3b1f3a" stroke-width="2.2" fill="none"/></g>`,
        `--o:.85;--dx:-2300px;--dy:${t(-80, 40)}px;animation-duration:${t(60, 90)}s;animation-delay:-${t(0, 90)}s`);
    }
    return `<g class="particles">${out}</g>`;
  }

  /* ---------- assemble ---------- */
  function render(kind, opts = {}) {
    const s = STAGES[kind] || STAGES.dusk;
    const r = rng(hash(kind + (opts.seed || '')));
    const pan = opts.pan !== false && kind !== 'silence';
    const L = scenery(kind, s, r, pan);
    const mode = opts.figure || (kind === 'silence' ? 'stand' : 'walk');
    const fx = opts.figureX != null ? opts.figureX : .4;
    const fig = mode === 'none' ? '' : wanderer({
      x: f(W * fx), y: s.G + (kind === 'dusk' || kind === 'silence' ? 0 : 4),
      scale: opts.figureScale || s.figure, mode,
      sword: kind !== 'silence', bow: kind === 'silence',
    });
    const label = opts.label || '';
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" ` +
      `${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} focusable="false">` +
      sky(s) + sun(s) + L.back + L.ground + fig + L.front +
      (opts.particles === false ? '' : particles(s.particles, r, s)) + `</svg>`;
  }

  /* The road: all five landscapes, cross-fading while the Wanderer keeps walking */
  const ROAD = ['bamboo', 'canyon', 'neon', 'marsh', 'ash'];

  function mount(el) {
    const kind = el.dataset.scene;
    const opts = {
      figure: el.dataset.figure,
      figureX: el.dataset.figureX ? parseFloat(el.dataset.figureX) : undefined,
      figureScale: el.dataset.figureScale ? parseFloat(el.dataset.figureScale) : undefined,
      particles: el.dataset.particles !== 'off',
      pan: el.dataset.pan !== 'off',
      label: el.dataset.label,
      seed: el.dataset.seed,
    };
    if (kind === 'road') {
      el.classList.add('road');
      el.innerHTML = ROAD.map((k, i) => `<div class="road-layer" style="animation-delay:-${(40 - i * 8) % 40}s">${render(k, { ...opts, label: '' })}</div>`).join('');
      if (opts.label) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', opts.label); }
    } else {
      el.innerHTML = render(kind, opts);
    }
    el.classList.add('is-ready');
  }

  window.Scene = { render, mount, STAGES };
})();
