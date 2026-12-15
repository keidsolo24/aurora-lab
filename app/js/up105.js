/* Aurora Lab · v2105 · the look and the introduction.
   Moods colour the heads, the accent and Astro's glow across the app; one of them is read from your own photo.
   A photo in the background is never darkened on its own: a slider does that, clear glass keeps the text readable,
   and the light or dark mode can follow the photo. The introduction is one full-screen video with the cards as a fallback. */
(function () {
  'use strict';
  if (window.U105) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const q = (s, r) => (r || document).querySelector(s), qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const desk = () => typeof DESK !== 'undefined' && DESK.on;
  const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches || (typeof S !== 'undefined' && S && S.a2motion === 'off'); } catch (e) { return false; } };

  /* ---------- moods: head from, head to, accent, glow ---------- */
  const MOODS = { aurora: ['#5a3bb5', '#2a1e5c', '#3fe6c5', '#9f8cff'], sunset: ['#b3446f', '#6e2a4e', '#ffb067', '#ff8a65'], forest: ['#2b7354', '#173d2e', '#b8e986', '#3fcf8e'],
    ice: ['#3b6f8a', '#1e3a4d', '#9fd8ff', '#7ec8ff'], sym: ['#3a3f47', '#15171b', '#f4ecdc', '#cfd3d8'], fire: ['#b43d27', '#5a1d14', '#ffd166', '#ff6b4a'] };
  const NAMES = () => ({ aurora: 'Aurora', sunset: L('Sunset', 'Západ'), forest: L('Forest', 'Les'), ice: L('Ice', 'Led'), sym: L('Symbiote', 'Symbiont'), fire: L('Fire', 'Oheň'), photo: L('From the photo', 'Z fotky') });
  const hasPhoto = () => !!(S && S.wall === 'photo' && S.wallKey);
  const photoCols = () => (hasPhoto() && S.moodPhoto && S.moodPhoto.k === S.wallKey && Array.isArray(S.moodPhoto.c)) ? S.moodPhoto.c : null;
  function current() {
    let k = S && MOODS[S.mood] ? S.mood : (S && S.mood === 'photo' && photoCols() ? 'photo' : 'aurora');
    if (S && S.moodDay && k !== 'photo') { const h = new Date().getHours(); k = h < 10 ? 'ice' : h >= 18 ? 'sunset' : k; }
    return k;
  }
  function paint() {
    if (typeof S === 'undefined' || !S) return;
    const k = current(), c = k === 'photo' ? photoCols() : MOODS[k], R = document.documentElement.style;
    R.setProperty('--md1', c[0]); R.setProperty('--md2', c[1]); R.setProperty('--mda', c[2]); R.setProperty('--mdg', c[3]);
    R.setProperty('--o1', c[3]); R.setProperty('--o2', c[0]); R.setProperty('--o3', c[2]);
    document.body.dataset.mood = k;
  }
  ACT.u105Mood = el => { const k = el.dataset.k; if (k === 'photo' && !photoCols()) return; S.mood = k; save(); try { haptic(); } catch (e) {} paint(); dress(true); };
  ACT.u105Day = () => { S.moodDay = !S.moodDay; save(); try { haptic(); } catch (e) {} paint(); dress(true); };

  /* ---------- the photo: its colours and how bright it is ---------- */
  const hsl = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12, v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(255 * v).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  function readPhoto(img) {
    try {
      const cv = document.createElement('canvas'); cv.width = cv.height = 28; const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0, 28, 28);
      const d = c.getImageData(0, 0, 28, 28).data, bins = new Array(12).fill(0), sat = new Array(12).fill(0); let lum = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dl = mx - mn;
        lum += .2126 * r + .7152 * g + .0722 * b; n++; if (dl < .08) continue; const s = dl / (1 - Math.abs(2 * l - 1) || 1);
        let h = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4; h = (h * 60 + 360) % 360; const k = Math.floor(h / 30) % 12; bins[k] += s; sat[k] += 1; }
      lum /= n || 1; let best = 0; bins.forEach((v, k) => { if (v > bins[best]) best = k; });
      const grey = bins[best] < n * .03, h = best * 30 + 15;
      /* white text sits on the head: keep it dark enough whatever the hue (a yellow needs to go much darker than a blue) */
      const rl = x => { const f = i => { const v = parseInt(x.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(1) + .7152 * f(3) + .0722 * f(5); };
      let l1 = .42; while (l1 > .16 && rl(hsl(h, .46, l1)) > .16) l1 -= .02;
      const cols = grey ? MOODS.sym.slice() : [hsl(h, .46, l1), hsl(h, .5, Math.min(.2, l1 * .5)), hsl((h + 28) % 360, .9, .8), hsl(h, .82, .68)];
      let seen = false; for (let i = 3; i < d.length; i += 4) if (d[i]) { seen = true; break; }
      return { c: cols, lum: +lum.toFixed(3), seen };
    } catch (e) { return null; }
  }
  function photoSeen() {
    if (!hasPhoto()) return; const img = q('#wallImg'); if (!img || !img.complete || !img.naturalWidth) return;
    try { if (typeof mediaNow === 'function' && img.src !== mediaNow(S.wallKey)) return; } catch (e) {}
    if (S.moodPhoto && S.moodPhoto.k === S.wallKey) return;
    const r = readPhoto(img); if (!r || !r.seen) return;
    S.moodPhoto = { k: S.wallKey, c: r.c, lum: r.lum };
    if (S.modeAuto !== false) S.mode = r.lum > .58 ? 'light' : 'dark';   /* a bright photo wants dark text, a dark one light text */
    save(); try { applyLook(); } catch (e) {} paint(); redraw();
  }
  /* the Look page shows the mode that is really on */
  const redraw = () => { try { if (V.settingsOpen || q('#s-settings.on')) renderSettings(); } catch (e) {} try { if (desk()) deskRender(); } catch (e) {} dress(true); };
  ACT.u105Auto = () => { S.modeAuto = S.modeAuto === false; if (S.modeAuto && S.moodPhoto && S.moodPhoto.k === S.wallKey) S.mode = S.moodPhoto.lum > .58 ? 'light' : 'dark'; save(); try { haptic(); } catch (e) {} try { applyLook(); } catch (e) {} redraw(); };

  /* ---------- the Look page: moods instead of the orb block, darkening and mode-by-photo under the background ---------- */
  const tg = on => '<span class="a3tg' + (on ? ' on' : '') + '"><i></i></span>';
  function moodsHtml() {
    const N = NAMES(), cur = S.mood === 'photo' && photoCols() ? 'photo' : (MOODS[S.mood] ? S.mood : 'aurora'), pc = photoCols();
    const sw = (k, c, dis) => '<button class="u105mo' + (k === cur ? ' on' : '') + '" data-a="u105Mood" data-k="' + k + '" aria-pressed="' + (k === cur) + '"' + (dis ? ' disabled aria-disabled="true"' : '') + ' style="--a:' + c[0] + ';--b:' + c[1] + ';--c:' + c[2] + '"><i></i><span>' + esc(N[k]) + '</span></button>';
    return '<div class="a2-well a3lw u105md"><div class="u105mh"><b>' + esc(L('Mood', 'Nálada')) + '</b><small>' + esc(L('colours the heads, the accent and Astro\'s glow', 'barví hlavy, akcent a Astrovu záři')) + '</small></div>'
      + '<div class="u105mos">' + Object.keys(MOODS).map(k => sw(k, MOODS[k])).join('') + sw('photo', pc || ['#4a4f57', '#26292e', '#8d939b'], !pc) + '</div>'
      + (pc ? '' : '<small class="u105hint">' + esc(L('“From the photo” opens once you set your own photo as the background.', '„Z fotky“ se odemkne, když dáš na pozadí vlastní fotku.')) + '</small>')
      + '<button class="u105row" data-a="u105Day" aria-pressed="' + !!S.moodDay + '"><span><b>' + esc(L('By the time of day', 'Podle denní doby')) + '</b><small>' + esc(L('Ice in the morning, yours by day, Sunset in the evening', 'ráno Led, přes den tvoje, večer Západ')) + '</small></span>' + tg(!!S.moodDay) + '</button></div>';
  }
  function bgHtml() {
    const v = Math.max(0, Math.min(60, S.dim ?? 0)), auto = S.modeAuto !== false;
    return '<div class="a2-well a3lw u105bg"><label class="u105sl"><b>' + esc(L('Darken the photo', 'Ztmavení fotky')) + '</b><input type="range" class="a3rng" id="u105dim" min="0" max="60" step="2" value="' + v + '" aria-label="' + esc(L('Darken the photo', 'Ztmavení fotky')) + '"><output>' + v + ' %</output></label>'
      + '<button class="u105row" data-a="u105Auto" aria-pressed="' + auto + '"><span><b>' + esc(L('Mode by the photo', 'Režim podle fotky')) + '</b><small>' + esc(L('a bright photo gets dark text, a dark one light text', 'světlá fotka dá tmavý text, tmavá světlý')) + '</small></span>' + tg(auto) + '</button></div>';
  }
  function dress(force) {
    if (typeof S === 'undefined' || !S) return;
    qa('.a3orbp').forEach(o => {
      const host = o.parentElement; if (!host) return;
      qa('.u105md,.u105bg', host).forEach(x => x.remove());
      o.insertAdjacentHTML('beforebegin', moodsHtml()); o.classList.add('u105gone');
      if (hasPhoto()) { const mot = qa('.a3lw', host).find(w => q('.a3mseg', w)); (mot || o).insertAdjacentHTML('beforebegin', bgHtml());
        const r = q('#u105dim', host); if (r) { r.addEventListener('input', () => { S.dim = +r.value; S.dim105 = 1; const d = q('#wallDim'); if (d) d.style.background = 'rgba(0,0,0,' + (S.dim / 100) + ')'; r.parentElement.querySelector('output').textContent = S.dim + ' %'; }); r.addEventListener('change', () => save()); }
        const auto = S.modeAuto !== false; qa('[data-a="setMode"]', host).forEach(b => b.classList.toggle('u105dis', auto)); }
    });
  }
  let dq = 0;
  const watch = () => { try { new MutationObserver(() => { if (dq) return; dq = requestAnimationFrame(() => { dq = 0; try { if (q('.a3orbp:not(.u105gone)')) dress(); } catch (e) {} }); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {} };

  /* ---------- the introduction: one video across the whole screen ---------- */
  const BEATS = [0, 4, 11, 16, 21, 25, 31], LEN = 35;
  /* the video is 9:16 and most phones are taller: the strip above and below takes the colour of the part that is playing */
  const EDGE = [['#bbf051', '#a2d241'], ['#fea5d7', '#e08dbc'], ['#fea5d7', '#e08dbc'], ['#fe7e4c', '#df6b3c'], ['#04050a', '#07080f'], ['#63c9fe', '#50aede'], ['#121212', '#090909']];
  function video(done, fallback) {
    if (q('#u105v')) return;
    const cardsNow = () => { if (fallback) fallback(); else if (window.U104 && U104.cards) U104.cards(); };
    if (RM()) return cardsNow();
    let tm = 0; const fb = () => { close(false); cardsNow(); };
    const lg = lang() === 'cs' ? 'cz' : 'en', el = document.createElement('div'); el.id = 'u105v'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', L('How Aurora works', 'Jak Aurora funguje'));
    el.innerHTML = '<div class="u105vb"><i class="u105ve t" style="background:' + EDGE[0][0] + '"></i><i class="u105ve b" style="background:' + EDGE[0][1] + '"></i><video playsinline webkit-playsinline muted autoplay preload="auto" poster="img/intro/parta-' + lg + '.webp" src="img/intro/parta-' + lg + '.mp4"></video>'
      + '<div class="u105vp" aria-hidden="true">' + BEATS.map(() => '<i><b></b></i>').join('') + '</div>'
      + '<button class="u105vz l" data-k="-1" aria-label="' + esc(L('Previous part', 'Předchozí část')) + '"></button><button class="u105vz r" data-k="1" aria-label="' + esc(L('Next part', 'Další část')) + '"></button>'
      + '<button class="u105vs" data-k="x">' + esc(L('Skip', 'Přeskočit')) + '</button></div>';
    document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
    const v = q('video', el), bars = qa('.u105vp b', el), et = q('.u105ve.t', el), eb = q('.u105ve.b', el); let ended = false, started = false, raf = 0, part = 0;
    function close(fin) { if (ended) return; ended = true; cancelAnimationFrame(raf); clearTimeout(tm); document.removeEventListener('keydown', key); try { v.pause(); } catch (e) {} el.classList.remove('on'); setTimeout(() => el.remove(), 240); if (fin && done) done(); }
    const tick = () => { const t = v.currentTime || 0; bars.forEach((b, i) => { const a = BEATS[i], z = BEATS[i + 1] || LEN; b.style.transform = 'scaleX(' + Math.max(0, Math.min(1, (t - a) / (z - a))) + ')'; });
      let n = 0; BEATS.forEach((a, i) => { if (t >= a - .15) n = i; }); if (n !== part) { part = n; et.style.background = EDGE[n][0]; eb.style.background = EDGE[n][1]; }
      raf = requestAnimationFrame(tick); };
    const can = x => { try { for (let i = 0; i < v.seekable.length; i++) if (x >= v.seekable.start(i) && x <= v.seekable.end(i)) return true; } catch (e) {} return false; };
    const jump = k => { const t = v.currentTime || 0; let i = BEATS.findIndex((a, n) => t < (BEATS[n + 1] || LEN)); if (i < 0) i = BEATS.length - 1; if (k > 0) { if (i >= BEATS.length - 1) return close(true); if (!can(BEATS[i + 1])) return; v.currentTime = BEATS[i + 1]; } else { const to = BEATS[Math.max(0, t - BEATS[i] < 1.2 ? i - 1 : i)]; if (!can(to)) return; v.currentTime = to; } try { haptic(); } catch (e) {} };
    const key = e => { if (e.key === 'Escape') close(true); else if (e.key === 'ArrowRight') jump(1); else if (e.key === 'ArrowLeft') jump(-1); };
    document.addEventListener('keydown', key);
    el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 'x') close(true); else jump(+b.dataset.k); });
    v.addEventListener('playing', () => { started = true; clearTimeout(tm); });
    v.addEventListener('ended', () => close(true));
    v.addEventListener('error', () => { if (!started) fb(); else close(true); });
    tm = setTimeout(() => { if (!started) fb(); }, 7000);   /* never stuck on loading */
    const p = v.play(); if (p && p.catch) p.catch(() => {});
    tick();
  }
  /* a brand new person sees it once, right after the welcome */
  try { const w0 = ACT.wEmpty; if (w0) ACT.wEmpty = function () { const r = w0.apply(this, arguments); setTimeout(() => { try { if (!S.u104intro) video(() => { S.u104intro = T(); save(); try { render(); } catch (e) {} }); } catch (e) {} }, 500); return r; }; } catch (e) {}

  /* ---------- start ---------- */
  function boot() {
    if (typeof S === 'undefined' || !S) return setTimeout(boot, 200);
    if (!S.dim105) { S.dim = 0; S.dim105 = 1; try { save(); } catch (e) {} }   /* the old fixed veil over a photo is gone */
    /* the old 59-second tutorial on the Board is replaced by the new introduction */
    try { if (typeof seedTutorial === 'function') seedTutorial = function () { return false; }; } catch (e) {}
    try { if (!S.u105tut) { S.u105tut = 1; if (Array.isArray(S.moments)) S.moments = S.moments.filter(m => m.sys !== 'tutorial'); S.tips = S.tips || {}; if (!S.tips.tutBoard) S.tips.tutBoard = Date.now(); save(); } } catch (e) {}
    try { ACT.tutorial = () => { try { if (V.settingsOpen) ACT.closeSettings(); } catch (e) {} video(() => { if (!S.u104intro) { S.u104intro = T(); save(); } }); }; } catch (e) {}
    try { const a0 = applyLook; applyLook = function () { const r = a0.apply(this, arguments); try { paint(); photoSeen(); } catch (e) {} return r; }; } catch (e) {}
    try { const m0 = ACT.setMode; ACT.setMode = function () { if (hasPhoto() && S.modeAuto !== false) S.modeAuto = false; return m0.apply(this, arguments); }; } catch (e) {}
    try { const img = q('#wallImg'); if (img) img.addEventListener('load', () => setTimeout(photoSeen, 30)); } catch (e) {}
    try { applyLook(); } catch (e) { paint(); }
    watch(); dress();
    setInterval(() => { try { if (S.moodDay) paint(); } catch (e) {} }, 600000);
  }
  const start = () => setTimeout(boot, 180);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.U105 = { video, paint, moods: MOODS, current };
})();
