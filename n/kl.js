'use strict';
/* Kluk: postava složená z vrstev (výraz, čepice, vršek, kalhoty, boty). Do stránky se dává jako
   <img data-h="výraz"> = hlava, <img data-f="výraz" data-p="póza"> = celá postava (póza platí jen pro základní oblečení). */
const KL = (() => {
  const B = 'n/kl2/', IM = new Map(), OUT = new Map(), W = 620, H = 1755;
  const PC = {
    c: [['', 'Vlasy'], ['ksilt', 'Kšiltovka'], ['kulich', 'Kulich']],
    s: [['', 'Bez sluchátek'], ['velka', 'Sluchátka']],
    t: [['triko', 'Triko'], ['hoodie', 'Mikina'], ['perovka', 'Péřovka'], ['bunda', 'Bunda'], ['kosile', 'Košile']],
    k: [['cerne', 'Černé'], ['volne', 'Volné'], ['dziny', 'Džíny'], ['kapsace', 'Kapsáče'], ['pracovni', 'Pracovní'], ['kratasy', 'Kraťasy']],
    o: [['tenisky', 'Tenisky'], ['pracovni', 'Hnědé boty'], ['cerne', 'Černé boty']]
  };
  const CO = ['#ffffff', '#26262b', '#ff3b30', '#ff8a3c', '#ffc72b', '#c9f22e', '#16a566', '#7fb6e8', '#1d4ee4', '#bfa3ff', '#ff8cc7', '#d8b27a'];
  const D = { c: '', cc: '#ff3b30', s: '', sc: '#ffffff', t: 'triko', tc: '#ffffff', k: 'cerne', kc: '#1d4ee4', o: 'tenisky', oc: '#ffffff' };
  const TINT = { c: o => !!o.c, s: o => !!o.s, t: () => true, k: o => o.k === 'volne', o: o => o.o === 'tenisky' };
  let O = { ...D };
  const clean = o => { const r = { ...D }; if (o && typeof o === 'object') for (const p of 'cstko') { if (PC[p].some(x => x[0] === o[p])) r[p] = o[p]; if (CO.includes(o[p + 'c'])) r[p + 'c'] = o[p + 'c']; } return r; };
  const def = (o = O) => !o.c && !o.s && o.t === 'triko' && o.tc === '#ffffff' && o.k === 'cerne' && o.o === 'tenisky' && o.oc === '#ffffff';
  const img = n => { if (!IM.has(n)) IM.set(n, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { IM.delete(n); no(new Error(n)); }; i.src = B + n + '.webp'; })); return IM.get(n); };
  const cv = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const tint = (i, col) => { const c = cv(), g = c.getContext('2d'); g.drawImage(i, 0, 0, W, H); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-in'; g.drawImage(i, 0, 0, W, H); return c; };
  /* co: které vrstvy (o boty, k kalhoty, t vršek, v hlava) */
  async function draw(face, o, co) {
    const hat = o.c, hc = o.cc, c = cv(), g = c.getContext('2d'), P = x => g.drawImage(x, 0, 0, W, H);
    const sh = async () => { const i = await img('o-' + o.o); P(o.o === 'tenisky' && o.oc !== '#ffffff' ? tint(i, o.oc) : i); }, pa = async () => { const i = await img('k-' + o.k); P(o.k === 'volne' ? tint(i, o.kc) : i); };
    const L = [co.includes('o') && ['o', sh], co.includes('k') && ['k', pa]].filter(Boolean); if (o.k === 'kratasy') L.reverse(); for (const [, f] of L) await f();
    if (co.includes('t')) { P(await img('t-' + o.t)); if (!(o.t === 'triko' && o.tc === '#ffffff')) P(tint(await img('b-' + o.t), o.tc)); }
    if (co.includes('v')) {
      const v = await img('v-' + face); if (o.s) P(tint(await img('s-band'), o.sc));
      if (!hat) P(v);
      else { const [m, u, h] = await Promise.all(['m-', 'u-', 'c-'].map(p => img(p + hat))); P(u); const f = cv(), q = f.getContext('2d'); q.drawImage(v, 0, 0, W, H); q.globalCompositeOperation = 'destination-in'; q.drawImage(m, 0, 0, W, H); P(f); P(tint(h, hc)); }
      if (o.s) P(tint(await img('s-cups'), o.sc));
    }
    return c;
  }
  const CUT = { f: ['oktv', 0, 0, W, H], h: ['v', 0, 0, W, 715], c: ['v', 0, 20, 620, 620], s: ['v', 0, 0, 620, 620], t: ['t', 8, 613, 603, 603], k: ['k', 63, 1093, 494, 494], o: ['o', 49, 1409, 521, 346] };
  const url = (face, part = 'f', o = O) => {
    const key = [face, part, ...Object.values(o)].join('|'); if (OUT.has(key)) return OUT.get(key);
    const p = (async () => { const [co, x, y, w, h] = CUT[part], c = await draw(face, o, co), hh = part === 'h' ? 643 : h, z = document.createElement('canvas'); z.width = w; z.height = hh; z.getContext('2d').drawImage(c, x, y, w, hh, 0, 0, w, hh);
      const b = await new Promise(r => z.toBlob(r, 'image/webp', .92)); return URL.createObjectURL(b); })();
    OUT.set(key, p); p.catch(() => OUT.delete(key));
    if (OUT.size > 90) { const k = OUT.keys().next().value, old = OUT.get(k); OUT.delete(k); setTimeout(() => old.then(u => { if (![...document.images].some(i => i.src === u)) URL.revokeObjectURL(u); }).catch(() => {}), 4000); }
    return p;
  };
  const src = (face, part, pose) => part === 'h' ? (def() ? B + 'hl-' + face + '.webp' : null) : (def() && pose ? 'n/kl-' + pose + '.webp' : null);
  function fill(e) {
    const h = e.dataset.h, face = h || e.dataset.f, part = h ? 'h' : 'f', s = src(face, part, e.dataset.p), k = face + part; e._k = k;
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
  return { PC, CO, TINT, clean, def, url, sticker, get o() { return O; }, set(o) { const n = clean(o); if (JSON.stringify(n) === JSON.stringify(O)) return false; O = n; all(); return true; }, src: (f, pose) => def() && pose ? Promise.resolve('n/kl-' + pose + '.webp') : url(f) };
})();
