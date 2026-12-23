/* The Wanderer vs Aku — a Pong in the spirit of the 1972 original.
   One court, one net, two paddles, block digits, square beeps. The paddles are
   the Wanderer and a demon of my own drawing, cut out like stickers; the ball is
   a small flat universe. First to 3. */
(() => {
  'use strict';

  const W = 1280, H = 720, WIN = 3;
  const PW = 34, PH = 150, MARGIN = 58;
  const C = {
    court: '#0c0b10', ink: '#141414', white: '#ffffff', yellow: '#fbce51', blue: '#3d43f1',
    red: '#c8323c', pink: '#f491fd', orange: '#e58e31', purple: '#984bab', green: '#91c267',
    magenta: '#df20df', steel: '#4b80b6', skin: '#eec9a0', night: '#22164d', blade: '#e9eef4',
  };
  const params = new URLSearchParams(location.search);
  const AUTO = params.has('autostart');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const cv = document.getElementById('court');
  const ctx = cv.getContext('2d');
  let scale = 1, dpr = 1;
  function fit() {
    scale = Math.min(innerWidth / W, innerHeight / H);
    const cw = Math.floor(W * scale), ch = Math.floor(H * scale);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  }
  addEventListener('resize', fit);
  fit();

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- state ---------- */
  const jack = { x: MARGIN, y: H / 2 - PH / 2, score: 0, flash: 0, name: 'the wanderer' };
  const aku = { x: W - MARGIN - PW, y: H / 2 - PH / 2, score: 0, flash: 0, err: 0, name: 'aku' };
  const ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, r: 40, speed: 0, spin: 0 };
  let state = 'ready';          // ready | serve | play | over
  let paused = false;
  let serveAt = 0, serveDir = -1;
  let shake = 0, now = 0;
  const dust = [];
  const stars = Array.from({ length: 22 }, () => ({
    a: Math.random() * Math.PI * 2, d: Math.sqrt(Math.random()) * 0.92,
    s: Math.random() < 0.18 ? 3 : 1.6, c: Math.random() < 0.3 ? C.yellow : C.white,
  }));

  /* ---------- sound: square-wave blips, like the original cabinet ---------- */
  let actx = null, muted = false;
  function unlockAudio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return; } }
    if (actx.state === 'suspended') actx.resume();
  }
  function beep(kind) {
    if (muted || !actx || actx.state !== 'running') return;
    const [freq, len] = { paddle: [480, 0.045], wall: [240, 0.035], score: [490, 0.26], win: [660, 0.5] }[kind];
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.type = 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.08, t); g.gain.setValueAtTime(0.08, t + len - 0.01); g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + len + 0.02);
  }
  try { unlockAudio(); } catch (_) { /* needs a gesture; tried again on the first key or touch */ }

  /* ---------- input ---------- */
  const keys = {};
  let pointerY = null;
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', ' ', 'w', 's'].includes(k)) e.preventDefault();
    unlockAudio();
    if (k === 'p' || k === 'escape') { togglePause(); return; }
    if (k === 'm') { toggleMute(); return; }
    if ((k === ' ' || k === 'enter') && state === 'ready') { start(); return; }
    if ((k === ' ' || k === 'enter') && state === 'over') { start(); return; }
    keys[k] = true;
    pointerY = null;
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (state === 'play' || state === 'serve') setPaused(true); });
  const toY = clientY => { const r = cv.getBoundingClientRect(); return (clientY - r.top) / r.height * H; };
  document.addEventListener('pointermove', e => { if (e.target.closest && e.target.closest('button')) return; pointerY = toY(e.clientY); });
  cv.addEventListener('pointerdown', e => {
    unlockAudio();
    pointerY = toY(e.clientY);
    if (state === 'ready') start();
    else if (paused) setPaused(false);
  });

  const pauseBtn = document.getElementById('pauseBtn');
  const soundBtn = document.getElementById('soundBtn');
  function setPaused(v) {
    if (state === 'over' || state === 'ready') v = false;
    paused = v;
    pauseBtn.setAttribute('aria-pressed', String(v));
    pauseBtn.textContent = v ? 'Play' : 'Pause';
  }
  function togglePause() { setPaused(!paused); }
  function toggleMute() { muted = !muted; soundBtn.setAttribute('aria-pressed', String(!muted)); soundBtn.textContent = muted ? 'Sound off' : 'Sound on'; }
  pauseBtn.addEventListener('click', () => { unlockAudio(); togglePause(); cv.focus?.(); });
  soundBtn.addEventListener('click', () => { unlockAudio(); toggleMute(); });

  /* ---------- flow ---------- */
  const endBox = document.getElementById('end');
  function start() {
    jack.score = aku.score = 0;
    jack.y = aku.y = H / 2 - PH / 2;
    endBox.classList.add('hidden');
    dust.length = 0;
    resetBall(-1, 1100);
    setPaused(false);
  }
  function resetBall(dir, delay) {
    ball.x = W / 2; ball.y = H / 2; ball.vx = ball.vy = 0;
    serveDir = dir; serveAt = now + delay; state = 'serve';
  }
  function serve() {
    ball.speed = 520;
    const a = rand(-0.42, 0.42);
    ball.vx = serveDir * ball.speed * Math.cos(a);
    ball.vy = ball.speed * Math.sin(a);
    aku.err = rand(-60, 60);
    state = 'play';
  }
  function point(who) {
    who.score++;
    shake = reduce ? 0 : 14;
    if (who.score >= WIN) { finish(who); return; }
    beep('score');
    resetBall(who === jack ? 1 : -1, 1000);
  }
  function finish(winner) {
    state = 'over';
    beep(winner === jack ? 'win' : 'score');
    document.getElementById('endScore').textContent = `final · ${jack.score} – ${aku.score}`;
    const title = document.getElementById('endTitle'), line = document.getElementById('endLine');
    if (winner === jack) {
      title.textContent = 'the wanderer walks on.';
      line.textContent = 'Aku is not gone. He never is. But this round is yours.';
    } else {
      title.textContent = 'aku keeps the round.';
      line.textContent = 'As promised: the worst fate, straight from his hands. Get up. Walk on.';
    }
    endBox.classList.remove('hidden');
    setTimeout(() => document.getElementById('again').focus(), 60);
  }
  document.getElementById('again').addEventListener('click', () => { unlockAudio(); start(); });

  /* ---------- simulation ---------- */
  function predictY() {
    const tx = aku.x - ball.r;
    if (ball.vx <= 0) return H / 2;
    const t = (tx - ball.x) / ball.vx;
    const lo = ball.r, hi = H - ball.r, span = hi - lo;
    let m = (ball.y + ball.vy * t - lo) % (2 * span);
    if (m < 0) m += 2 * span;
    return m > span ? lo + 2 * span - m : lo + m;
  }
  function hits(p) {
    const cx = clamp(ball.x, p.x, p.x + PW), cy = clamp(ball.y, p.y, p.y + PH);
    const dx = ball.x - cx, dy = ball.y - cy;
    return dx * dx + dy * dy <= ball.r * ball.r;
  }
  function bounce(p, dir) {
    const rel = clamp((ball.y - (p.y + PH / 2)) / (PH / 2 + ball.r * 0.5), -1, 1);
    const ang = rel * Math.PI * 0.32;
    ball.speed = Math.min(ball.speed * 1.07 + 10, 1320);
    ball.vx = dir * ball.speed * Math.cos(ang);
    ball.vy = ball.speed * Math.sin(ang);
    ball.x = dir > 0 ? p.x + PW + ball.r + 0.5 : p.x - ball.r - 0.5;
    p.flash = 1;
    beep('paddle');
    if (p === jack) aku.err = rand(-1, 1) * (70 + 22 * (jack.score + aku.score) + ball.speed * 0.05);
    for (let i = 0; i < 14; i++) spawnDust(ball.x - dir * ball.r * 0.6, ball.y, 2.2);
  }
  function spawnDust(x, y, burst) {
    if (reduce) return;
    const palette = [C.yellow, C.pink, C.white, C.white, C.steel];
    dust.push({
      x: x + rand(-8, 8), y: y + rand(-ball.r * .7, ball.r * .7),
      vx: -ball.vx * 0.06 * rand(.5, 1.2) * burst + rand(-30, 30) * burst,
      vy: -ball.vy * 0.06 * rand(.5, 1.2) + rand(-30, 30) * burst,
      life: rand(.35, .7), age: 0, s: rand(3, 6), c: palette[(Math.random() * palette.length) | 0],
    });
  }

  function update(dt) {
    // the Wanderer: keys, or follow the finger / mouse
    let dir = 0;
    if (keys.w || keys.arrowup) dir -= 1;
    if (keys.s || keys.arrowdown) dir += 1;
    if (dir) jack.y += dir * 780 * dt;
    else if (pointerY != null) {
      const d = pointerY - PH / 2 - jack.y, max = 2000 * dt;
      jack.y += clamp(d, -max, max);
    }
    jack.y = clamp(jack.y, 0, H - PH);

    // Aku: reads the ball, never perfectly
    let target;
    if (state === 'play' && ball.vx > 0) target = predictY() + aku.err;
    else target = H / 2 + (ball.y - H / 2) * 0.3;
    const lazy = ball.vx > 0 && ball.x < W * 0.32 ? 0.45 : 1;
    const amax = (440 + 25 * jack.score) * lazy * dt;
    aku.y += clamp(target - (aku.y + PH / 2), -amax, amax);
    aku.y = clamp(aku.y, 0, H - PH);

    jack.flash = Math.max(0, jack.flash - dt * 4);
    aku.flash = Math.max(0, aku.flash - dt * 4);
    shake = Math.max(0, shake - dt * 40);
    ball.spin += dt * (0.6 + ball.speed / 900);

    if (state === 'serve' && now >= serveAt) serve();
    if (state === 'play') {
      const steps = Math.max(1, Math.ceil(Math.hypot(ball.vx, ball.vy) * dt / 8));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        ball.x += ball.vx * h; ball.y += ball.vy * h;
        if (ball.y < ball.r) { ball.y = ball.r; ball.vy = Math.abs(ball.vy); beep('wall'); }
        if (ball.y > H - ball.r) { ball.y = H - ball.r; ball.vy = -Math.abs(ball.vy); beep('wall'); }
        if (ball.vx < 0 && ball.x > jack.x && hits(jack)) bounce(jack, 1);
        if (ball.vx > 0 && ball.x < aku.x + PW && hits(aku)) bounce(aku, -1);
        if (ball.x < -ball.r * 2) { point(aku); break; }
        if (ball.x > W + ball.r * 2) { point(jack); break; }
      }
      if (Math.random() < 0.9) spawnDust(ball.x - Math.sign(ball.vx) * ball.r * 0.8, ball.y, 1);
    }
    for (let i = dust.length - 1; i >= 0; i--) {
      const p = dust[i];
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.age > p.life) dust.splice(i, 1);
    }
  }

  /* ---------- drawing helpers ---------- */
  // a sticker: every part gets a fat white keyline first, then its fill and an ink outline
  function sticker(parts, keyline = 7) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = C.white; ctx.lineWidth = keyline;
    for (const [path] of parts) { ctx.beginPath(); path(); ctx.stroke(); }
    for (const [path, fill, line = 2.2] of parts) {
      ctx.beginPath(); path();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (line) { ctx.strokeStyle = C.ink; ctx.lineWidth = line; ctx.stroke(); }
    }
  }
  const poly = pts => () => { ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); };
  const circ = (x, y, r) => () => ctx.arc(x, y, r, 0, Math.PI * 2);
  const rect = (x, y, w, h) => () => ctx.rect(x, y, w, h);

  // the Wanderer (my own: blue gi, red sash, topknot), sword held upright on the side facing the court
  function drawWanderer(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const k = 7 + p.flash * 6;
    sticker([
      [poly([31, 3, 35, 3, 35, 104, 31, 104]), C.blade, 1.8],                 // blade
      [rect(25, 104, 15, 5), C.yellow, 1.8],                                  // guard
      [rect(30, 109, 6, 24), C.ink, 1.6],                                     // grip
      [poly([3, 97, 29, 97, 33, 146, 19, 146, 16, 120, 13, 146, -1, 146]), C.steel], // hakama
      [poly([5, 37, 27, 37, 30, 99, 1, 99]), C.blue],                         // gi
      [rect(1, 70, 29, 8), C.red, 2],                                         // sash
      [poly([4, 78, 9, 78, 4, 93, -1, 90]), C.red, 2],                        // sash tail
      [() => { ctx.moveTo(22, 44); ctx.lineTo(31, 113); ctx.lineTo(26, 114); ctx.lineTo(17, 47); ctx.closePath(); }, C.blue, 2], // arm
      [circ(32, 116, 4.5), C.skin, 1.8],                                      // hand
      [circ(15, 24, 12), C.skin],                                             // head
      [() => { ctx.arc(15, 24, 12, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); }, C.ink, 1.6], // hair
      [circ(12, 9, 6), C.ink, 1.6],                                           // topknot
    ], k);
    // face and collar, no keyline
    ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(21, 25, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(18, 20.5); ctx.lineTo(24, 21.5); ctx.stroke();
    ctx.strokeStyle = C.white; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(9, 38); ctx.lineTo(16, 56); ctx.lineTo(23, 38); ctx.stroke();
    ctx.restore();
  }

  // the demon (my own: flame crown, violet mask, magenta horns, ragged black cloak), facing the court on the left
  function drawDemon(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const k = 7 + p.flash * 6;
    const t = now / 1000;
    const f = i => Math.sin(t * 7 + i) * 2.2;                               // flicker
    sticker([
      [poly([-4, 60, 38, 60, 42, 146, 36, 140, 30, 148, 24, 140, 17, 149, 10, 140, 3, 148, -3, 140, -8, 146]), C.ink], // cloak
      [poly([-1, 64, 5, 64, 2, 136, -4, 138]), C.red, 1.6],                   // cloak lining
      [poly([-2, 92, -10, 88, -14, 94, -10, 96, -15, 100, -9, 101, -12, 106, -2, 102]), C.purple, 1.8], // claw
      [poly([3, 30, -9 + f(1), 12, 5, 25]), C.magenta, 2],                    // horn
      [poly([31, 30, 43 + f(2), 12, 29, 25]), C.magenta, 2],                  // horn
      [poly([5, 30, 1 + f(3), 8, 9, 18, 12, -2 + f(4), 17, 15, 22, 0 + f(5), 25, 17, 32, 5 + f(6), 29, 30]), C.orange, 2], // flame crown
      [poly([9, 28, 8 + f(7) * .5, 16, 13, 22, 17, 10 + f(8) * .5, 21, 22, 25, 15, 25, 28]), C.yellow, 1.4],
      [poly([2, 24, 32, 24, 31, 50, 17, 62, 3, 50]), C.purple],               // mask
    ], k);
    // eyes look left, toward the Wanderer
    ctx.fillStyle = C.yellow; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
    for (const ex of [4, 17]) {
      ctx.beginPath(); ctx.moveTo(ex, 35); ctx.lineTo(ex + 10, 38); ctx.lineTo(ex + 2, 42); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(ex + 3, 38.6, 1.6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C.yellow;
    }
    // jagged grin
    ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(6, 47); ctx.lineTo(28, 47); ctx.lineTo(17, 56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.white; ctx.beginPath(); ctx.moveTo(7, 47);
    for (let x = 7; x <= 27; x += 4) { ctx.lineTo(x + 2, 51); ctx.lineTo(x + 4, 47); }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // the ball: a small flat universe — night disc, two spiral arms, a sun-yellow core, stars and a ringed planet
  function drawUniverse() {
    const { x, y, r } = ball;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(0, 0, r + 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.night; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.clip();
    // flat nebula clouds
    ctx.rotate(ball.spin * 0.25);
    ctx.fillStyle = C.purple; ctx.beginPath(); ctx.ellipse(-r * .35, r * .38, r * .7, r * .32, -.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.blue; ctx.beginPath(); ctx.ellipse(r * .42, -r * .42, r * .62, r * .28, -.5, 0, Math.PI * 2); ctx.fill();
    // galaxy arms
    ctx.rotate(ball.spin);
    for (let arm = 0; arm < 2; arm++) {
      ctx.save(); ctx.rotate(arm * Math.PI);
      for (const [col, wMax] of [[C.pink, 7], [C.white, 2.4]]) {
        ctx.strokeStyle = col; ctx.lineCap = 'round';
        for (let i = 0; i < 20; i++) {
          const t0 = i / 20, t1 = (i + 1) / 20;
          const a0 = t0 * 3.4, a1 = t1 * 3.4, d0 = r * (0.1 + t0 * 0.85), d1 = r * (0.1 + t1 * 0.85);
          ctx.lineWidth = Math.max(0.8, wMax * (1 - t0));
          ctx.beginPath(); ctx.moveTo(Math.cos(a0) * d0, Math.sin(a0) * d0); ctx.lineTo(Math.cos(a1) * d1, Math.sin(a1) * d1); ctx.stroke();
        }
      }
      ctx.restore();
    }
    ctx.fillStyle = C.yellow; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // stars drift the other way
    ctx.rotate(-ball.spin * 1.6);
    for (const s of stars) {
      ctx.fillStyle = s.c;
      const sx = Math.cos(s.a) * s.d * r, sy = Math.sin(s.a) * s.d * r;
      ctx.fillRect(sx - s.s / 2, sy - s.s / 2, s.s, s.s);
    }
    // ringed planet
    const px = r * .52, py = r * .1;
    ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(px, py, r * .14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = C.green; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px, py, r * .25, r * .07, -.4, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // block digits, 3 by 5, like the original scoreboard
  const FONT = {
    0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'],
    2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'],
    4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'],
  };
  function digit(n, cx, top, px) {
    const rows = FONT[n] || FONT[0];
    ctx.fillStyle = C.white;
    rows.forEach((row, ry) => [...row].forEach((b, rx) => { if (b === '1') ctx.fillRect(cx - 1.5 * px + rx * px, top + ry * px, px, px); }));
  }
  function tag(text, cx, y, color) {
    ctx.font = '700 15px "IBM Plex Mono", monospace';
    const w = ctx.measureText(text).width + 22;
    ctx.strokeStyle = color; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx - w / 2, y - 14, w, 28, 14) : ctx.rect(cx - w / 2, y - 14, w, 28); ctx.stroke();
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, y + 1);
  }
  function centerText(text, y, size = 18, color = C.white) {
    ctx.font = `700 ${size}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, y);
  }

  function draw() {
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    ctx.fillStyle = C.court; ctx.fillRect(0, 0, W, H);
    if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake));

    // net
    ctx.fillStyle = C.white;
    for (let y = 6; y < H; y += 42) ctx.fillRect(W / 2 - 4, y, 8, 24);

    // score
    digit(jack.score, W / 2 - 150, 34, 18);
    digit(aku.score, W / 2 + 150, 34, 18);
    tag('THE WANDERER', W / 2 - 150, 152, C.yellow);
    tag('AKU', W / 2 + 150, 152, C.orange);

    // stardust
    for (const p of dust) {
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    }
    ctx.globalAlpha = 1;

    drawWanderer(jack);
    drawDemon(aku);
    if (state === 'play' || state === 'serve') drawUniverse();

    if (state === 'ready') {
      centerText('FIRST TO 3', H / 2 - 30, 22, C.yellow);
      centerText('PRESS SPACE OR TAP TO BEGIN', H / 2 + 14, 18);
      centerText('W / S  OR  ↑ / ↓  ·  MOUSE  ·  DRAG ON A PHONE', H / 2 + 48, 14, '#9a9aa4');
    } else if (state === 'serve' && jack.score + aku.score === 0) {
      centerText('FIRST TO 3', H - 60, 16, C.yellow);
    }
    if (paused) {
      ctx.fillStyle = 'rgba(12,11,16,.7)'; ctx.fillRect(-20, -20, W + 40, H + 40);
      centerText('PAUSED', H / 2 - 12, 30, C.yellow);
      centerText('P OR TAP TO PLAY', H / 2 + 26, 15);
    }
  }

  /* ---------- loop ---------- */
  let last = performance.now();
  function frame(t) {
    const dt = Math.min(0.033, (t - last) / 1000);
    last = t;
    if (!paused) { now += dt * 1000; update(dt); }
    draw();
    requestAnimationFrame(frame);
  }
  if (params.has('debug')) window.__pong = { ball, jack, aku, get state() { return state; } };
  if (AUTO) start();
  requestAnimationFrame(frame);
})();
