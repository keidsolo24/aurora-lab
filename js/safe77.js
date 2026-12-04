/* Aurora Lab · v2077 · everything that comes from outside is cleaned before it can reach the page
   - a shared card, plan or moment written by another member (Spolu)
   - the preview of an invitation
   - your own data on load, sync and backup restore (only the fields that are placed into the page as they are)
   Free text (names, notes, titles) is never changed here: it is escaped where it is shown. */
(function () {
  'use strict';
  const HEX = /^#[0-9a-f]{3,8}$/i, ID = /^[\w.:-]{1,80}$/, BADSRC = /["'()<>\\\s]/, BAD = /["'<>`\\]/;
  const FREE = { t: 1, name: 1, note: 1, title: 1, site: 1, url: 1, text: 1, sub: 1, desc: 1, lines: 1, line: 1, steps: 1, hook: 1, by2: 1 };
  const SRC = { bgImg: 1, img: 1, thumb: 1, image: 1 };
  const color = (c, d) => HEX.test(String(c == null ? '' : c)) ? String(c) : (d || '#6f8cf0');
  const src = v => typeof v === 'string' && v.length < 4e6 && !BADSRC.test(v) && !/^javascript:/i.test(v) ? v : null;
  const link = v => typeof v === 'string' && /^https?:\/\//i.test(v.trim()) ? v.trim() : '';

  /* your own things: only what is written into the page raw */
  function own(o) {
    if (!o || typeof o !== 'object') return o;
    if (typeof o.id === 'string' && BAD.test(o.id)) o.id = o.id.replace(/["'<>`\\\s]/g, '');
    for (const k of ['card', 'sh', 'ish']) if (typeof o[k] === 'string' && BAD.test(o[k])) o[k] = null;
    if ('color' in o && o.color != null) o.color = color(o.color);
    for (const k in SRC) if (o[k] != null && src(o[k]) == null) o[k] = null;
    for (const k of ['type', 'kind', 'time', 'date', 'deadline']) if (typeof o[k] === 'string' && BAD.test(o[k])) o[k] = k === 'type' ? 'project' : k === 'kind' ? 'note' : null;
    if (Array.isArray(o.ms)) o.ms = o.ms.filter(m => m && typeof m === 'object').map(m => { if (typeof m.id === 'string' && BAD.test(m.id)) m.id = m.id.replace(/["'<>`\\\s]/g, ''); return m; });
    return o;
  }
  /* somebody else's things: everything that is not free text must be plain */
  function walk(v, key, depth) {
    if (depth > 6) return null;
    if (typeof v === 'string') {
      if (key === 'color') return color(v);
      if (SRC[key]) return src(v);
      if (key === 'url') return link(v);
      if (FREE[key]) return v.length > 20000 ? v.slice(0, 20000) : v;
      return BAD.test(v) || v.length > 4000 ? '' : v;
    }
    if (Array.isArray(v)) return v.slice(0, 2000).map(x => walk(x, key, depth + 1));
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) { if (k === '__proto__' || k === 'constructor' || k === 'prototype' || BAD.test(k)) continue; o[k] = walk(v[k], k, depth + 1); } return o; }
    return v;
  }
  function remote(o, id, kind) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    const c = walk(o, '', 0); if (!c) return null;
    if (id != null) { if (kind === 'c') c.id = id; else if (c.id !== id) return null; if (!ID.test(String(c.id))) return null; }
    if (kind === 'c') { c.color = color(c.color); if (typeof c.type !== 'string' || !/^[a-z]{2,16}$/.test(c.type)) c.type = 'project'; c.name = String(c.name == null ? '' : c.name).slice(0, 80); }
    return c;
  }
  function state(s) {
    try { ['cards', 'items', 'moments'].forEach(a => { if (Array.isArray(s[a])) s[a] = s[a].filter(x => x && typeof x === 'object').map(own); });
      if (Array.isArray(s.orbCols)) s.orbCols = s.orbCols.slice(0, 3).map(c => color(c, '#7d62e6')); } catch (e) {}
    return s;
  }
  window.SAFE = { color, src, link, own, remote, state };

  /* Spolu: clean what another member wrote, before it is merged */
  if (typeof chApply === 'function') { const orig = chApply; chApply = function (ch, k, v) {
    if (v != null && typeof k === 'string') { let o; try { o = JSON.parse(v); } catch (e) { return false; }
      const t = k[0]; const c = remote(o, t === 'c' || t === 'i' || t === 'm' ? k.slice(2) : null, t); if (!c) return false;
      if (t === 'u') { c.name = String(c.name == null ? '' : c.name).slice(0, 40); if (c.login != null && !/^[a-z0-9][a-z0-9._]{2,19}$/.test(String(c.login))) delete c.login; }
      v = JSON.stringify(c); }
    return orig.call(this, ch, k, v); }; }
  /* the invitation preview is somebody else's data too */
  if (typeof peekInvite === 'function') { const orig = peekInvite; peekInvite = async function () { const pv = await orig.apply(this, arguments);
    try { if (pv && pv.card) pv.card = remote(pv.card, null, 'c') || { name: '?', type: 'project', color: color('') }; if (pv && pv.item) pv.item = remote(pv.item, null, 'i') || null;
      if (pv && Array.isArray(pv.people)) pv.people = pv.people.filter(p => p && typeof p === 'object').map(p => walk(p, '', 0)); } catch (e) {}
    return pv; }; }
  /* my own data arriving from my other devices */
  if (typeof applyEnt === 'function') { const orig = applyEnt; applyEnt = function (k, v) { const r = orig.apply(this, arguments);
    try { const t = k && k[0], id = k && k.slice(2); const arr = t === 'c' ? S.cards : t === 'i' ? S.items : t === 'm' ? S.moments : null; if (arr && v != null) { const o = arr.find(x => x.id === id); if (o) own(o); }
      if (k === 'p:look' && Array.isArray(S.orbCols)) S.orbCols = S.orbCols.slice(0, 3).map(c => color(c, '#7d62e6')); } catch (e) {}
    return r; }; }
})();
