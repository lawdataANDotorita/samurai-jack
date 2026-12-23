/* Walk On — site behaviour: shared bars, scenes, reveals, story stage, pause, wind, game frames. */
(() => {
  'use strict';
  const body = document.body;
  const root = body.dataset.root || '';
  const page = body.dataset.page || '';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- shared top bar and footer, with hand-drawn stickers ---------- */
  const S = 'fill="none" stroke="#141414" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const ICONS = {
    home: `<svg class="sticker" viewBox="0 0 24 24" aria-hidden="true"><circle cx="15.5" cy="9" r="4.6" fill="#fbce51" ${S.replace('fill="none" ', '')}/><path d="M2.5 19.5c3.2-4.4 6-6.1 9.1-5.6 2.7.4 5.2 2.6 9.9 5.4z" fill="#91c267" ${S.replace('fill="none" ', '')}/></svg>`,
    way: `<svg class="sticker" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 21.5c-.3-3.6 2.9-5 5.6-6.4 2.6-1.4 2.9-3.6.7-5.2-2-1.4-2.2-3.4.6-5.4" ${S} stroke-width="5.2"/><path d="M6.5 21.5c-.3-3.6 2.9-5 5.6-6.4 2.6-1.4 2.9-3.6.7-5.2-2-1.4-2.2-3.4.6-5.4" fill="none" stroke="#e58e31" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    dojo: `<svg class="sticker" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.2 19.1 18.6 4.6l.9 1.1L6.4 20.2z" fill="#ffffff" ${S.replace('fill="none" ', '')}/><path d="M4.1 15.6l4.6 4.3M2.9 21.4l3-2.9" ${S} stroke-width="2.6"/><circle cx="6.6" cy="17.6" r="1.1" fill="#c8323c" stroke="none"/></svg>`,
    about: `<svg class="sticker" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 21.4c.1-4.6 2-7.1 5-7.1s5 2.6 5.1 7.1z" fill="#3d43f1" ${S.replace('fill="none" ', '')}/><path d="M7.6 16.7c2.8 1 5.9 1 8.8-.1" stroke="#c8323c" stroke-width="2.2" fill="none"/><circle cx="12" cy="8.4" r="3.9" fill="#eec9a0" ${S.replace('fill="none" ', '')}/></svg>`,
  };
  const MARK = `<svg class="brand-mark sticker" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3.2c7.3-.2 12.9 5.5 12.8 12.6-.1 7.2-5.7 12.9-12.9 12.9S3.1 23.2 3.2 15.9C3.3 8.9 8.8 3.4 16 3.2z" fill="#c8323c" stroke="#141414" stroke-width="2.4"/><path d="M4.6 20.6c3.8-.5 7.7-.4 11.5-.2 3.9.2 7.6.1 11.3-.4" fill="none" stroke="#141414" stroke-width="2.2" stroke-linecap="round"/><path d="M5.4 20.8c1.6 4 5.6 7 10.6 7s9-3 10.6-7.2z" fill="#141414"/></svg>`;
  const STATIONS = [
    ['home', 'index.html', 'Home'],
    ['way', 'the-way.html', 'The Way'],
    ['dojo', 'dojo.html', 'The Dojo'],
    ['about', 'about.html', 'About'],
  ];
  const top = document.querySelector('[data-topbar]');
  if (top) {
    top.outerHTML =
      `<a class="skip" href="#main">Skip to content</a>` +
      `<header class="topbar"><div class="topbar-in wrap"><a class="brand" href="${root}index.html" aria-label="Walk On, home">` +
      `${MARK}<span class="brand-text">Walk On</span></a>` +
      `<nav aria-label="Stations on the road"><ol class="stations">` +
      STATIONS.map(([k, href, label]) =>
        `<li><a href="${root}${href}"${k === page ? ' aria-current="page"' : ''}>${ICONS[k]}<span>${label}</span></a></li>`).join('') +
      `</ol></nav></div></header>`;
  }
  const foot = document.querySelector('[data-footbar]');
  if (foot) {
    const walker = MARK.replace('brand-mark ', '');
    foot.outerHTML =
      `<footer class="footbar"><div class="footbar-in wrap"><p class="walks">${walker}<span>…and the Wanderer walks on.</span></p>` +
      `<div><h2>Stations</h2><nav aria-label="Footer">` + STATIONS.map(([, href, label]) => `<a href="${root}${href}">${label}</a>`).join('') +
      `</nav></div><p class="credit">An original world · made by Shai</p></div></footer>`;
  }

  /* ---------- scenes ---------- */
  const scenes = [...document.querySelectorAll('[data-scene]')];
  scenes.forEach(el => window.Scene && window.Scene.mount(el));

  if ('IntersectionObserver' in window) {
    // pause scenes that are off screen
    const sceneIO = new IntersectionObserver(entries => {
      entries.forEach(e => e.target.classList.toggle('paused', !e.isIntersecting));
    }, { rootMargin: '80px' });
    scenes.forEach(el => sceneIO.observe(el));

    // slow reveals and the one sudden cut
    const revealIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); }
      });
    }, { threshold: .12, rootMargin: '0px 0px -4% 0px' });
    document.querySelectorAll('.reveal, .cut').forEach(el => revealIO.observe(el));
  } else {
    document.querySelectorAll('.reveal, .cut').forEach(el => el.classList.add('in'));
  }

  /* ---------- pause buttons for moving pictures ---------- */
  document.querySelectorAll('[data-pause]').forEach(btn => {
    const box = btn.parentElement;
    const label = btn.querySelector('.label');
    btn.addEventListener('click', () => {
      const held = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(held));
      if (label) label.textContent = held ? 'Play' : 'Pause';
      box.querySelectorAll('.scene').forEach(sc => sc.classList.toggle('held', held));
    });
  });

  /* ---------- story stage: the picture changes as each part of the text reaches the middle ---------- */
  const stageField = document.querySelector('.stage-field');
  const steps = [...document.querySelectorAll('[data-step]')];
  if (stageField && steps.length && 'IntersectionObserver' in window) {
    const stepName = document.querySelector('.step-name');
    const stepIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        stageField.dataset.step = e.target.dataset.step;
        if (stepName) stepName.textContent = e.target.dataset.stepName || '';
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    steps.forEach(el => stepIO.observe(el));
  }

  /* ---------- The Way: the road of panels ---------- */
  const strip = document.querySelector('.road-strip');
  if (strip) {
    const panels = [...strip.querySelectorAll('.panel')];
    const line = document.querySelector('.road-line');
    const progress = line && line.querySelector('.progress');
    const dots = line ? panels.map((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.dataset.num || String(i + 1);
      b.setAttribute('aria-label', `Go to chapter ${p.dataset.num || i + 1}: ${p.querySelector('h3').textContent}`);
      b.addEventListener('click', () => go(i));
      line.appendChild(b);
      return b;
    }) : [];

    const center = p => p.offsetLeft + p.offsetWidth / 2 - strip.clientWidth / 2;
    const current = () => {
      let best = 0, bd = Infinity;
      panels.forEach((p, i) => { const d = Math.abs(center(p) - strip.scrollLeft); if (d < bd) { bd = d; best = i; } });
      return best;
    };
    const go = i => {
      i = Math.max(0, Math.min(panels.length - 1, i));
      strip.scrollTo({ left: center(panels[i]), behavior: reduce ? 'auto' : 'smooth' });
    };
    const update = () => {
      const i = current();
      dots.forEach((d, k) => d.classList.toggle('on', k <= i));
      if (progress) {
        const max = strip.scrollWidth - strip.clientWidth;
        progress.style.width = (max > 0 ? strip.scrollLeft / max * 100 : 0) + '%';
      }
    };
    strip.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    update();

    document.querySelector('[data-road="prev"]')?.addEventListener('click', () => go(current() - 1));
    document.querySelector('[data-road="next"]')?.addEventListener('click', () => go(current() + 1));
    strip.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); panels[Math.min(panels.length - 1, current() + 1)].focus({ preventScroll: true }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); panels[Math.max(0, current() - 1)].focus({ preventScroll: true }); }
    });
    // vertical wheel walks the road sideways
    strip.addEventListener('wheel', e => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = strip.scrollWidth - strip.clientWidth;
      if ((e.deltaY > 0 && strip.scrollLeft >= max - 2) || (e.deltaY < 0 && strip.scrollLeft <= 2)) return;
      e.preventDefault();
      strip.scrollLeft += e.deltaY;
    }, { passive: false });

    // drag with mouse
    let down = null, moved = false;
    strip.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = { x: e.clientX, left: strip.scrollLeft }; moved = false;
    });
    window.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - down.x;
      if (!moved && Math.abs(dx) > 6) { moved = true; strip.classList.add('dragging'); }
      if (moved) strip.scrollLeft = down.left - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!down) return;
      down = null;
      if (moved) { strip.classList.remove('dragging'); go(current()); }
    });
  }

  /* ---------- wind (Web Audio, off by default) ---------- */
  const windBtn = document.querySelector('[data-wind]');
  if (windBtn) {
    let ctx = null, master = null;
    const build = () => {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      const layer = (type, freq, q, vol, lfoRate, lfoDepth) => {
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        src.playbackRate.value = 0.8 + Math.random() * 0.4;
        const filt = ctx.createBiquadFilter(); filt.type = type; filt.frequency.value = freq; filt.Q.value = q;
        const g = ctx.createGain(); g.gain.value = vol;
        const lfo = ctx.createOscillator(); lfo.frequency.value = lfoRate;
        const lg = ctx.createGain(); lg.gain.value = lfoDepth;
        lfo.connect(lg); lg.connect(g.gain);
        const lf2 = ctx.createGain(); lf2.gain.value = freq * 0.35; lfo.connect(lf2); lf2.connect(filt.frequency);
        src.connect(filt); filt.connect(g); g.connect(master);
        src.start(); lfo.start();
      };
      layer('lowpass', 380, 0.4, 0.55, 0.07, 0.25);
      layer('bandpass', 900, 1.6, 0.18, 0.11, 0.14);
      layer('bandpass', 1900, 4, 0.05, 0.05, 0.045);
    };
    windBtn.addEventListener('click', () => {
      const on = windBtn.getAttribute('aria-pressed') !== 'true';
      if (on && !ctx) build();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(on ? 0.5 : 0, t + (on ? 2.5 : 1));
      windBtn.setAttribute('aria-pressed', String(on));
      windBtn.querySelector('.label').textContent = on ? 'Wind on' : 'Wind off';
    });
  }

  /* ---------- game frame ---------- */
  const stage = document.querySelector('.stage');
  if (stage) {
    const frame = stage.querySelector('iframe');
    frame.addEventListener('load', () => {
      stage.classList.add('loaded');
      try { frame.contentWindow.focus(); } catch (_) { /* cross-origin: ignore */ }
    });
    stage.addEventListener('pointerdown', () => { try { frame.contentWindow.focus(); } catch (_) {} });
    const fs = document.querySelector('[data-fullscreen]');
    if (fs) {
      if (!document.fullscreenEnabled) fs.hidden = true;
      fs.addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else stage.requestFullscreen().then(() => { try { frame.contentWindow.focus(); } catch (_) {} });
      });
    }
  }

  /* ---------- the hidden die: once per visit a die is rolled; on a 6, Aku has a question ----------
     Force a roll for testing with ?die=6 (or ?die=1 for any other face). */
  (() => {
    const forced = new URLSearchParams(location.search).get('die');
    let face;
    if (forced && /^[1-6]$/.test(forced)) face = Number(forced);
    else {
      try { if (sessionStorage.getItem('walkon-die')) return; } catch (_) { /* storage off: roll anyway */ }
      const r = new Uint32Array(1);
      (window.crypto || {}).getRandomValues ? crypto.getRandomValues(r) : (r[0] = Math.random() * 4294967296);
      face = 1 + (r[0] % 6);
      try { sessionStorage.setItem('walkon-die', String(face)); } catch (_) {}
    }
    if (face !== 6) return;

    const DIE = `<svg class="secret-die sticker" viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="5" width="38" height="38" rx="8" fill="#fff" stroke="#141414" stroke-width="2.6"/>` +
      [[16, 15], [16, 24], [16, 33], [32, 15], [32, 24], [32, 33]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#c8323c" stroke="#141414" stroke-width="1.4"/>`).join('') + `</svg>`;
    const box = document.createElement('div');
    box.className = 'secret field-yellow';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'secret-title');
    box.innerHTML =
      `<div class="secret-card" data-phase="ask">${DIE}` +
      `<p class="eyebrow">one question</p>` +
      `<h2 id="secret-title" class="display">do you have something to say to me?</h2>` +
      `<form class="secret-form"><label class="sr-only" for="secret-answer">Your answer</label>` +
      `<input id="secret-answer" type="text" autocomplete="off" maxlength="200" placeholder="Say it…">` +
      `<button class="btn" type="submit">Say it <span class="arrow" aria-hidden="true">→</span></button></form></div>`;
    document.body.appendChild(box);
    document.documentElement.classList.add('secret-open');
    const card = box.querySelector('.secret-card');
    const input = box.querySelector('#secret-answer');
    setTimeout(() => input.focus(), 60);

    let timer = null;
    const close = () => {
      clearInterval(timer);
      box.remove();
      document.documentElement.classList.remove('secret-open');
    };
    box.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

    // whatever the answer, the verdict is the same
    box.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      card.dataset.phase = 'verdict';
      card.innerHTML = `${DIE}<p class="eyebrow">aku has heard you</p>` +
        `<h2 id="secret-title" class="display">in that case, you deserve the worst fate, straight from aku's hands.</h2>` +
        `<p class="secret-count label" aria-live="polite">the match begins in <b>5</b></p>`;
      const b = card.querySelector('b');
      let n = 5;
      timer = setInterval(() => {
        n -= 1;
        if (n > 0) { b.textContent = String(n); return; }
        clearInterval(timer);
        play();
      }, 1000);
    });

    function play() {
      box.classList.add('playing');
      box.innerHTML =
        `<div class="secret-top"><p class="eyebrow">the wanderer vs aku · first to 3</p>` +
        `<button class="btn ghost" type="button" data-secret-close>Leave <span aria-hidden="true">×</span></button></div>` +
        `<div class="secret-stage"><iframe src="${root}games/void-pong/index.html?autostart" title="Pong: the Wanderer against Aku, first to 3" allow="autoplay; fullscreen"></iframe></div>` +
        `<p class="secret-help label">W / S or ↑ / ↓ · mouse · drag on a phone · P to pause</p>` +
        `<p class="secret-turn label">turn your phone sideways for a bigger court</p>`;
      box.querySelector('[data-secret-close]').addEventListener('click', close);
      const frame = box.querySelector('iframe');
      frame.addEventListener('load', () => { try { frame.contentWindow.focus(); } catch (_) {} });
      box.querySelector('.secret-stage').addEventListener('pointerdown', () => { try { frame.contentWindow.focus(); } catch (_) {} });
    }
  })();
})();
