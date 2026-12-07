/* Aurora Lab · v2081 · Claude → Aurora (test, off by default)
   With the switch in Settings → "Claude · test", Aurora asks the small "aurora-connect" server for things Claude sent
   ("hoď to do Aurory"): a new card, steps into a card, a record on the Board. It adds them itself, marks them "from Claude"
   with a C (not the orb: the orb is Aurora's own AI), shows Undo, and tells the server it has them.
   It also sends the server only the names and types of the cards, so Claude knows where to put steps. Nothing else leaves. */
(function () {
  'use strict';
  if (window.C82) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const KEY = 'claude82', DONE = 'claude82done';
  const COLORS = ['#7d62e6', '#3fc483', '#e0843a', '#5fb2d4', '#f2577a', '#c9a227', '#6f8cf0'];
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const rer = () => { try { render(); } catch (e) {} try { if (typeof DESK !== 'undefined' && DESK.on && typeof deskRender === 'function') deskRender(); } catch (e) {} };
  const plural = (n, a, b, c5) => n === 1 ? a : n > 1 && n < 5 ? b : c5;
  let ST = { on: false, url: '', key: '' }, busy = false, last = 0, sentSig = '', sentAt = 0, err = '';
  function load() { try { ST = Object.assign({ on: false, url: '', key: '' }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {} }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} }
  const ready = () => ST.on && ST.url && ST.key;
  const base = () => String(ST.url || '').trim().replace(/\/+$/, '').replace(/\/mcp\/.*$/, '');
  function doneIds() { try { return JSON.parse(localStorage.getItem(DONE) || '[]'); } catch (e) { return []; } }
  function markDone(ids) { try { localStorage.setItem(DONE, JSON.stringify(doneIds().concat(ids).slice(-300))); } catch (e) {} }
  async function req(path, body) {
    const r = await fetch(base() + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'x-aurora-key': ST.key }, body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    if (r.status === 401) throw new Error('key'); if (!r.ok) throw new Error('http ' + r.status); return r.json();
  }
  const okDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : null;
  const okTime = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || '') ? t : '';
  const clip = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
  const okUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch (e) { return ''; } };

  function apply(items) {
    const madeC = [], madeI = [], madeM = []; const seen = new Set(doneIds());
    const step = (s, card) => { const t = clip(s && s.t, 120); if (!t) return; const it = { id: uid(), t, card: card.id, date: okDate(s.date), time: okTime(s.time), created: T(), src: 'claude' }; S.items.push(it); madeI.push(it); };
    items.forEach(x => {
      if (!x || seen.has(x.id)) return;
      if (x.kind === 'card') {
        const name = clip(x.name, 60); if (!name) return;
        const type = ['project', 'habit', 'month'].includes(x.type) ? x.type : 'project';
        const card = { id: uid(), name, type, color: COLORS[S.cards.length % COLORS.length], deadline: null, note: clip(x.note, 600), created: T(), ms: [], src: 'claude' };
        if (type === 'habit') card.goal = 3;
        S.cards.push(card); madeC.push(card);
        (x.ms || []).slice(0, 10).forEach(m => { const t = clip(m, 120); if (t) card.ms.push({ id: uid(), t, done: null }); });
        (x.steps || []).slice(0, 40).forEach(s => step(s, card));
      } else if (x.kind === 'steps') {
        let card = S.cards.find(c => norm(c.name) === norm(x.card));
        if (!card) { card = { id: uid(), name: clip(x.card, 60) || L('From Claude', 'Z Clauda'), type: 'project', color: COLORS[S.cards.length % COLORS.length], deadline: null, note: '', created: T(), ms: [], src: 'claude' }; S.cards.push(card); madeC.push(card); }
        (x.steps || []).slice(0, 40).forEach(s => step(s, card));
      } else if (x.kind === 'note') {
        const note = clip(x.text, 500); if (!note) return;
        const card = x.card ? S.cards.find(c => norm(c.name) === norm(x.card)) : null;
        const m = { id: uid(), kind: 'note', note, card: card ? card.id : null, d: T(), ts: Date.now(), src: 'claude' }; const u = okUrl(x.url); if (u) m.url = u;
        S.moments.push(m); madeM.push(m);
      }
    });
    markDone(items.map(x => x && x.id).filter(Boolean));
    if (!madeC.length && !madeI.length && !madeM.length) return 0;
    save(); try { haptic(); } catch (e) {} rer();
    const parts = [];
    if (madeC.length) parts.push(madeC.length === 1 ? L('card ', 'karta ') + '„' + madeC[0].name + '“' : madeC.length + ' ' + L('cards', plural(madeC.length, 'karta', 'karty', 'karet')));
    if (madeI.length) parts.push(lang() === 'cs' ? madeI.length + ' ' + plural(madeI.length, 'krok', 'kroky', 'kroků') : madeI.length + (madeI.length === 1 ? ' step' : ' steps'));
    if (madeM.length) parts.push(lang() === 'cs' ? madeM.length + ' ' + plural(madeM.length, 'záznam', 'záznamy', 'záznamů') : madeM.length + (madeM.length === 1 ? ' record' : ' records'));
    toast('<i class="c82b">C</i>' + esc(L('From Claude: ', 'Z Clauda: ') + parts.join(', ')), { label: L('Undo', 'Zpět'), fn: () => {
      S.cards = S.cards.filter(c => !madeC.includes(c)); S.items = S.items.filter(i => !madeI.includes(i)); S.moments = S.moments.filter(m => !madeM.includes(m)); save(); rer(); } });
    return madeC.length + madeI.length + madeM.length;
  }

  async function poll(force) {
    if (!ready() || busy || (document.hidden && !force) || typeof S === 'undefined' || !S || !S.cards) return;
    if (!force && Date.now() - last < 15000) return;
    busy = true; last = Date.now();
    try {
      const list = S.cards.filter(c => !c.archived && !c.sys).map(c => ({ n: c.name, t: c.type })), sig = JSON.stringify(list);
      if (sig !== sentSig || Date.now() - sentAt > 600000) { await req('/lab/cards', { cards: list }); sentSig = sig; sentAt = Date.now(); }
      const box = await req('/lab/inbox');
      const items = Array.isArray(box.items) ? box.items : [];
      let got = 0; if (items.length) { got = apply(items); await req('/lab/ack', { ids: items.map(x => x.id) }); }
      err = ''; busy = false; decorate(); return got;
    } catch (e) { err = e.message === 'key' ? 'key' : 'net'; }
    busy = false; decorate();
  }

  /* settings */
  const status = () => !ST.on ? '' : !ST.url || !ST.key ? L('Add the address and key', 'Doplň adresu a klíč') : err === 'key' ? L('Wrong key', 'Špatný klíč') : err ? L('Server not reachable', 'Server nejde') : L('Connected', 'Připojeno');
  const setBlock = h => '<div class="p7setg c82-set" data-h="' + esc(h) + '"><div class="k7aih"><i class="c82b big">C</i><span><b>' + esc(L('Claude · test', 'Claude · test')) + '</b><span class="a2-t2">' + esc(L('Say "put it in Aurora" in Claude and it lands here.', 'Napiš v Claudovi „hoď to do Aurory“ a přistane to tady.')) + '</span></span></div>'
    + '<button class="p7setr" data-a="c82Toggle" role="switch" aria-checked="' + ST.on + '"><span>' + esc(L('Connect Claude', 'Připojit Claude')) + '</span><span class="p7bd' + (ST.on ? ' px-on' : '') + '">' + esc(ST.on ? L('on', 'zapnuto') : L('off', 'vypnuto')) + '</span></button>'
    + (ST.on ? '<button class="p7setr" data-a="c82Edit"><span>' + esc(L('Server and key', 'Server a klíč')) + '</span><span class="a2-t2">' + esc(status()) + ' ›</span></button><button class="p7setr" data-a="c82Now"><span>' + esc(L('Check now', 'Zkontrolovat teď')) + '</span><span class="a2-t2">›</span></button>' : '') + '</div>';
  function decorate() {
    try {
      const st = document.getElementById('s-settings');
      if (st && V.settingsOpen && (V.settingsPage || 'main') === 'main') {
        const anchor = st.querySelector('.px-set') || st.querySelector('.p7setg:not(.c82-set)') || st.querySelector('.k7aig'), cur = st.querySelector('.c82-set'), h = [ST.on, !!ST.url, !!ST.key, err, lang()].join('|');
        if (anchor && (!cur || cur.dataset.h !== h || cur.previousElementSibling !== anchor)) { if (cur) cur.remove(); anchor.insertAdjacentHTML('afterend', setBlock(h)); }
      }
      /* the C mark on things from Claude */
      document.querySelectorAll('[data-a="openItem"][data-id]:not([data-c82]),[data-a="toggle"][data-id]:not([data-c82])').forEach(el => { el.dataset.c82 = '1';
        const i = S.items.find(x => x.id === el.dataset.id); if (!i || i.src !== 'claude') return; const want = norm(i.t); if (!want) return;
        let row = el; for (let k = 0; k < 5 && row && !norm(row.textContent).includes(want); k++) row = row.parentElement;
        if (!row || row.querySelector('.c82b')) return;
        const t = row.querySelector('.v-rt') || [row, ...row.querySelectorAll('*')].filter(x => x.tagName !== 'svg' && norm(x.textContent) === want).pop();
        if (t) t.insertAdjacentHTML('beforeend', '<i class="c82b" title="' + esc(L('from Claude', 'z Clauda')) + '">C</i>'); });
      document.querySelectorAll('[data-a="viewMoment"][data-id]:not([data-c82])').forEach(el => { el.dataset.c82 = '1'; const m = S.moments.find(x => x.id === el.dataset.id); if (m && m.src === 'claude') el.insertAdjacentHTML('beforeend', '<i class="c82b c82m" title="' + esc(L('from Claude', 'z Clauda')) + '">C</i>'); });
    } catch (e) { console.error(e); }
  }
  ACT.c82Toggle = () => { ST.on = !ST.on; keep(); try { haptic(); } catch (e) {} err = ''; decorate(); if (ST.on && (!ST.url || !ST.key)) ACT.c82Edit(); else if (ST.on) poll(true); };
  ACT.c82Now = () => { poll(true).then(got => { if (!got) toast(esc(err === 'key' ? L('Wrong key.', 'Špatný klíč.') : err ? L('The server is not reachable.', 'Server nejde.') : L('Up to date.', 'Všechno je tady.'))); }); };
  ACT.c82Edit = () => {
    openSheet({ title: L('Claude · test', 'Claude · test'), cls: 'r7sheet', right: L('Save', 'Uložit'),
      body: '<div class="p7s"><h2 class="k7q">' + esc(L('Server address and key', 'Adresa serveru a klíč')) + '</h2>'
        + '<input id="c82u" class="p8ta" style="min-height:0;height:46px" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://aurora-connect….workers.dev" value="' + esc(ST.url || '') + '">'
        + '<input id="c82k" class="p8ta" style="min-height:0;height:46px;margin-top:8px" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(L('Key', 'Klíč')) + '" value="' + esc(ST.key || '') + '">'
        + '<span class="p7note">' + esc(L('Only on this device. Aurora sends the server just the names of your cards.', 'Jen na tomhle zařízení. Aurora serveru posílá jen jména karet.')) + '</span></div>',
      onSave: () => { const u = (document.getElementById('c82u').value || '').trim(), k = (document.getElementById('c82k').value || '').trim();
        if (u && !/^https:\/\//i.test(u)) return toast(esc(L('The address starts with https://', 'Adresa začíná https://')));
        ST.url = u; ST.key = k; keep(); closeSheet(true); err = ''; sentSig = ''; decorate(); poll(true); } });
  };

  window.C82 = { poll, state: () => ({ on: ST.on, url: !!ST.url, key: !!ST.key, err }), reload: () => { load(); decorate(); }, apply };
  function start() {
    if (typeof S === 'undefined' || !S || !S.cards || typeof ACT === 'undefined') return setTimeout(start, 200);
    load(); decorate(); let t = 0;
    try { new MutationObserver(() => { if (t) return; t = setTimeout(() => { t = 0; decorate(); }, 120); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
    setInterval(() => poll(), 30000); setTimeout(() => poll(true), 1500);
  }
  start();
})();
