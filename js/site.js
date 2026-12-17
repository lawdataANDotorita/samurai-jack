/* Walk On — site behaviour: shared bars, scenes, reveals, the road, wind, game frames. */
(() => {
  'use strict';
  const body = document.body;
  const root = body.dataset.root || '';
  const page = body.dataset.page || '';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- shared top bar (the upper letterbox) and footer ---------- */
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
      `<header class="topbar"><a class="brand" href="${root}index.html" aria-label="Walk On, home">` +
      `<span class="brand-mark" aria-hidden="true"></span><span class="brand-text">Walk On</span></a>` +
      `<nav aria-label="Stations on the road"><ol class="stations">` +
      STATIONS.map(([k, href, label]) =>
        `<li><a href="${root}${href}"${k === page ? ' aria-current="page"' : ''}>${label}</a></li>`).join('') +
      `</ol></nav></header>`;
  }
  const foot = document.querySelector('[data-footbar]');
  if (foot) {
    foot.outerHTML =
      `<footer class="footbar"><span class="walks">…and the Wanderer walks on.</span>` +
      `<nav aria-label="Footer">` + STATIONS.map(([, href, label]) => `<a href="${root}${href}">${label}</a>`).join('') +
      `</nav><span>An original world · made by Shai</span></footer>`;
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
    }, { threshold: .18, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.reveal, .cut').forEach(el => revealIO.observe(el));
  } else {
    document.querySelectorAll('.reveal, .cut').forEach(el => el.classList.add('in'));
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
})();
