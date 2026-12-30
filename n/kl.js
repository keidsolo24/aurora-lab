'use strict';
/* Kluk: postava složená z vrstev (výraz, čepice, vršek, kalhoty, boty). Do stránky se dává jako
   <img data-h="výraz"> = hlava, <img data-f="výraz" data-p="póza"> = celá postava (póza platí jen pro základní oblečení). */
const KL = (() => {
  const B = 'n/kl3/', IM = new Map(), OUT = new Map(), W = 620, H = 1755;
  const PC = {
    c: [['', 'Vlasy'], ['kulich', 'Kulich']],
    s: [['', 'Bez sluchátek'], ['drat', 'Sluchátka']],
    t: [['triko', 'Triko'], ['vecko', 'Véčko'], ['mikina', 'Mikina'], ['varsity', 'Bunda']],
    k: [['cerne', 'Kalhoty']],
    o: [['tenisky', 'Tenisky']]
  };
  const CO = ['#ffffff', '#26262b', '#ff3b30', '#ff8a3c', '#ffc72b', '#c9f22e', '#16a566', '#7fb6e8', '#1d4ee4', '#bfa3ff', '#ff8cc7', '#d8b27a'];
  const D = { c: '', cc: '#ff3b30', s: '', sc: '#ffffff', t: 'triko', tc: '#ffffff', k: 'cerne', kc: '#26262b', o: 'tenisky', oc: '#ffffff', v: 3 };
  const TINT = { c: o => !!o.c, s: o => !!o.s, t: () => true, k: () => true, o: () => true };
  /* obleceni ze starsich verzi */
  const OLD = { hoodie: 'mikina', perovka: 'varsity', bunda: 'varsity', kosile: 'vecko' };
  let O = { ...D };
  const clean = o => { const r = { ...D }; if (o && typeof o === 'object' && o.v !== 3) o = { ...o, t: OLD[o.t] || o.t, kc: o.k === 'volne' ? o.kc : D.kc }; if (o && typeof o === 'object') for (const p of 'cstko') { if (PC[p].some(x => x[0] === o[p])) r[p] = o[p]; if (CO.includes(o[p + 'c'])) r[p + 'c'] = o[p + 'c']; } return r; };
  const def = (o = O) => !o.c && !o.s && o.t === 'triko' && o.tc === '#ffffff' && o.kc === D.kc && o.oc === '#ffffff';
  const img = n => { if (!IM.has(n)) IM.set(n, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { IM.delete(n); no(new Error(n)); }; i.src = B + n + '.webp'; })); return IM.get(n); };
  const cv = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const tint = (i, col) => { const c = cv(), g = c.getContext('2d'); g.drawImage(i, 0, 0, W, H); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-in'; g.drawImage(i, 0, 0, W, H); return c; };
  const PT = o => o.kc === D.kc ? '#474845' : o.kc; /* cerna jako na obrazcich */
  /* co: které vrstvy (o boty, k kalhoty, t vršek, v hlava) */
  async function draw(face, o, co) {
    const hat = o.c, hc = o.cc, c = cv(), g = c.getContext('2d'), P = x => g.drawImage(x, 0, 0, W, H);
    if (co.includes('o')) P(tint(await img('o-' + o.o), o.oc));
    if (co.includes('k')) P(tint(await img('k-' + o.k), PT(o)));
    if (co.includes('t')) { P(await img('t-' + o.t)); if (!(o.t === 'triko' && o.tc === '#ffffff')) P(tint(await img('b-' + o.t), o.tc)); }
    if (co.includes('v')) {
      const v = await img('v-' + face);
      if (!hat) P(v);
      else { const [m, u, h] = await Promise.all(['m-', 'u-', 'c-'].map(p => img(p + hat))); P(u); const f = cv(), q = f.getContext('2d'); q.drawImage(v, 0, 0, W, H); q.globalCompositeOperation = 'destination-in'; q.drawImage(m, 0, 0, W, H); P(f); P(tint(h, hc)); }
      if (o.s) P(tint(await img('s-' + o.s), o.sc));
    }
    return c;
  }
  const CUT = { f: ['oktv', 0, 0, W, H], h: ['v', 0, 0, W, 715], c: ['v', 0, 20, 620, 620], s: ['tv', 0, 60, 620, 660], t: ['t', 8, 613, 603, 603], k: ['k', 63, 1093, 494, 494], o: ['o', 49, 1409, 521, 346] };
  const url = (face, part = 'f', o = O) => {
    const key = [face, part, ...Object.values(o)].join('|'); if (OUT.has(key)) return OUT.get(key);
    const p = (async () => { const [co, x, y, w, h] = CUT[part], c = await draw(face, o, co), hh = part === 'h' ? 643 : h, z = document.createElement('canvas'); z.width = w; z.height = hh; z.getContext('2d').drawImage(c, x, y, w, hh, 0, 0, w, hh);
      const b = await new Promise(r => z.toBlob(r, 'image/webp', .92)); return URL.createObjectURL(b); })();
    OUT.set(key, p); p.catch(() => OUT.delete(key));
    if (OUT.size > 90) { const k = OUT.keys().next().value, old = OUT.get(k); OUT.delete(k); setTimeout(() => old.then(u => { if (![...document.images].some(i => i.src === u)) URL.revokeObjectURL(u); }).catch(() => {}), 4000); }
    return p;
  };
  /* Pohyb: video složené ze čtyř polí (barva, průhlednost / triko a boty, kalhoty). Kreslí se přes WebGL,
     takže se barví živě. Než se rozjede, nebo když to nejde, je na místě první snímek ze stejného pole. */
  const MV = { zacatek: .78, spi: .79, swag: .75 }, PL = {}, STAT = matchMedia('(prefers-reduced-motion: reduce)');
  const can = p => !!MV[p] && !O.c && !O.s && O.t === 'triko';
  const src = (face, part, pose) => part === 'h' ? (def() ? B + 'hl-' + face + '.webp' : null) : (def() && pose && !MV[pose] ? 'n/kl-' + pose + '.webp' : null);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
  const mix = o => ({ tc: rgb(o.tc), oc: rgb(o.oc), kc: rgb(o.kc), kd: o.kc === D.kc ? 0 : 1 });
  const VS = 'attribute vec2 p;varying vec2 u;void main(){u=p;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}';
  const FS = 'precision mediump float;varying vec2 u;uniform sampler2D s;uniform vec3 tc,oc,kc;uniform float kd,sp;uniform vec2 px;vec3 g(vec2 o){return texture2D(s,clamp(u*.5,px,vec2(.5)-px)+o).rgb;}void main(){vec3 c=g(vec2(0.));float a=g(vec2(.5,0.)).g,t=g(vec2(0.,.5)).g,k=g(vec2(.5)).g;c=mix(c,c*(u.y<sp?tc:oc),t);float l=dot(c,vec3(.333));vec3 q=kc*min(.7*pow(l/.2,.8),1.);c=mix(c,q,k*kd);gl_FragColor=vec4(c*a,a);}';
  const glo = c => {
    const g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!g) return null;
    const P = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); g.attachShader(P, x); }
    g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return null; g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(P, 0, 'p'); g.vertexAttribPointer(g.getAttribLocation(P, 'p'), 2, g.FLOAT, false, 0, 0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
    const U = n => g.getUniformLocation(P, n);
    return (s, w, h, sp) => { const m = mix(O); if (c.width !== w) { c.width = w; c.height = h; } g.viewport(0, 0, w, h); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, s); g.uniform3fv(U('tc'), m.tc); g.uniform3fv(U('oc'), m.oc); g.uniform3fv(U('kc'), m.kc); g.uniform1f(U('kd'), m.kd); g.uniform1f(U('sp'), sp); g.uniform2f(U('px'), .5 / (w * 2), .5 / (h * 2)); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); };
  };
  let PG = null;
  const still = async p => { const i = await img('p-' + p), key = 'mv|' + p + '|' + O.tc + O.kc + O.oc; if (OUT.has(key)) return OUT.get(key); PG = PG || (() => { const c = document.createElement('canvas'); return { c, d: glo(c) }; })(); if (!PG.d) throw new Error('webgl'); PG.d(i, i.naturalWidth / 2, i.naturalHeight / 2, MV[p]); const u = PG.c.toDataURL('image/png'); OUT.set(key, u); return u; };
  function play(e, p) {
    if (STAT.matches) return; let L = PL[p];
    if (!L) {
      const v = document.createElement('video'), c = document.createElement('canvas'); v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = B + p + '.mp4'; v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1'; document.body.append(v);
      const d = glo(c); if (!d) { v.remove(); return; } c.className = 'kvc'; c.style.cssText = 'position:absolute;pointer-events:none;display:none;transform-origin:50% 100%'; L = PL[p] = { v, c, d, e: null, on: 0, t: -1 };
      L.tick = () => { const i = L.e; if (!i || !i.isConnected || i.dataset.p !== p || !can(p)) { stop(L); return; } requestAnimationFrame(L.tick);
        if (v.readyState < 2 || v.currentTime === 0 || !i.offsetWidth) return; if (v.currentTime !== L.t || L.q !== O) { L.t = v.currentTime; L.q = O; try { d(v, v.videoWidth / 2, v.videoHeight / 2, MV[p]); } catch (x) { stop(L); return; } }
        if (c.parentNode !== i.parentNode) i.after(c); const s = c.style; s.left = i.offsetLeft + 'px'; s.top = i.offsetTop + 'px'; s.width = i.offsetWidth + 'px'; s.height = i.offsetWidth * v.videoHeight / v.videoWidth + 'px'; s.transform = getComputedStyle(i).transform; s.display = 'block'; i.style.opacity = 0; };
    }
    if (L.e && L.e !== e && L.e.isConnected) L.e.style.opacity = ''; L.e = e; if (L.t >= 0 && L.on) return; L.on = 1; const r = L.v.play(); r && r.catch(() => {}); requestAnimationFrame(L.tick);
  }
  const stop = L => { L.on = 0; L.v.pause(); L.c.remove(); L.c.style.display = 'none'; if (L.e) L.e.style.opacity = ''; L.e = null; };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) for (const p in PL) if (PL[p].on) PL[p].v.play().catch(() => {}); });
  function fill(e) {
    const h = e.dataset.h, face = h || e.dataset.f, part = h ? 'h' : 'f', p = e.dataset.p, mv = !h && can(p), s = src(face, part, p), k = face + part + (p || ''); e._k = k; e.classList.toggle('mv', mv);
    if (mv) { still(p).then(u => { if (e._k === k && can(p)) e.src = u; }).catch(() => { if (e._k === k) e.src = 'n/kl-' + p + '.webp'; }); play(e, p); return; }
    e.style.opacity = '';
    if (s) { if (e.getAttribute('src') !== s) e.src = s; return; }
    url(face, part).then(u => { if (e._k === k) e.src = u; }).catch(() => { if (!e.src) e.src = part === 'h' ? B + 'hl-' + face + '.webp' : 'n/kl-base.webp'; });
  }
  const Q = 'img[data-h],img[data-f]', all = () => document.querySelectorAll(Q).forEach(fill);
  new MutationObserver(M => { for (const m of M) { if (m.type === 'attributes') { if (m.target.matches(Q)) fill(m.target); continue; } m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; if (n.matches(Q)) fill(n); n.querySelectorAll?.(Q).forEach(fill); }); } }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-h', 'data-f', 'data-p'] });
  /* samolepka k odeslání: bílý obrys kolem postavy */
  async function sticker(face) {
    const c = await draw(face, O, 'oktv'), p = 26, z = document.createElement('canvas'); z.width = W * 1.4 + p * 4; z.height = H * 1.4 + p * 4; const g = z.getContext('2d'), t = tint(c, '#ffffff'); g.imageSmoothingQuality = 'high';
    const w = cv(), q = w.getContext('2d'); q.drawImage(t, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, W, H);
    for (let a = 0; a < 32; a++) g.drawImage(w, p * 2 + Math.cos(a / 16 * Math.PI) * p, p * 2 + Math.sin(a / 16 * Math.PI) * p, W * 1.4, H * 1.4); g.drawImage(c, p * 2, p * 2, W * 1.4, H * 1.4);
    return new Promise(r => z.toBlob(r, 'image/png'));
  }
  return { PC, CO, TINT, clean, def, can: p => can(p) || (def() && !MV[p]), url, sticker, get o() { return O; }, set(o) { const n = clean(o); if (JSON.stringify(n) === JSON.stringify(O)) return false; O = n; all(); return true; }, src: (f, pose) => def() && pose ? Promise.resolve('n/kl-' + pose + '.webp') : url(f) };
})();
