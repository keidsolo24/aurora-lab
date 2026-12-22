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

  /* v2108 · today for the Claude widget: titles, times, card names, done; never notes, team cards or amounts */
  const own = i => !(typeof isTeam === 'function' && isTeam(i)) && !(i.card && (cardById(i.card) || {}).sys);
  function today() {
    const d = T(), cardOf = i => i.card ? cardById(i.card) : null;
    const items = itemsOn(d).filter(own).slice(0, 40).map(i => { const c = cardOf(i); return { id: i.id, t: clip(i.t, 80), time: okTime(i.time), card: c ? clip(c.name, 40) : '', color: c && /^#[0-9a-f]{6}$/i.test(c.color || '') ? c.color : '', done: isDone(i, d), repeat: !!i.repeat }; });
    const week = weekDays(d).map(x => { const l = itemsOn(x).filter(own); return { d: x, n: l.length, dn: l.filter(i => isDone(i, x)).length }; });
    const habits = S.cards.filter(c => c.type === 'habit' && !c.archived && !c.sys && !c.sh).slice(0, 6).map(c => ({ t: clip(c.name, 40), streak: streakOf(c.id) || 0, color: /^#[0-9a-f]{6}$/i.test(c.color || '') ? c.color : '', days: habitWeek(c.id) }));
    /* v2109 · the card he works on: open steps, nearest deadline first, then most steps today; numbers only */
    const steps = c => S.items.filter(i => i.card === c.id && !i.repeat), todayN = c => itemsOn(d).filter(i => i.card === c.id && !isDone(i, d)).length;
    const pick = S.cards.filter(c => (c.type === 'project' || c.type === 'month') && !c.archived && !c.sys && !c.sh && steps(c).some(i => !i.done))
      .sort((a, b) => { const da = a.deadline && a.deadline >= d ? a.deadline : '9999', db = b.deadline && b.deadline >= d ? b.deadline : '9999'; return da !== db ? da.localeCompare(db) : todayN(b) - todayN(a) || (b.created || '').localeCompare(a.created || ''); })[0];
    const focus = pick ? { t: clip(pick.name, 40), color: /^#[0-9a-f]{6}$/i.test(pick.color || '') ? pick.color : '', done: steps(pick).filter(i => i.done).length, total: steps(pick).length, due: okDate(pick.deadline) || '' } : null;
    const wk = Date.now() - 7 * 864e5, mo = S.moments || [];
    const board = { free: mo.filter(m => !m.card || !cardById(m.card)).length, week: mo.filter(m => (m.ts || 0) >= wk).length };
    return { date: d, items, week, habits, focus, board };
  }
  let daySig = '', dayAt = 0;
  function apply(items) {
    const madeC = [], madeI = [], madeM = [], ticked = []; const seen = new Set(doneIds());
    const step = (s, card) => { const t = clip(s && s.t, 120); if (!t) return; const it = { id: uid(), t, card: card.id, date: okDate(s.date), time: okTime(s.time), created: T(), src: 'claude' }; const mk = Number.isInteger(s.ms) && s.ms > 0 && card.ms && card.ms[s.ms - 1]; if (mk) it.ms = mk.id; S.items.push(it); madeI.push(it); };
    items.forEach(x => {
      if (!x || seen.has(x.id)) return;
      if (x.kind === 'card') {
        const name = clip(x.name, 60); if (!name) return;
        const type = ['project', 'habit', 'month'].includes(x.type) ? x.type : 'project';
        const card = { id: uid(), name, type, color: COLORS[S.cards.length % COLORS.length], deadline: null, note: clip(x.note, 600), created: T(), ms: [], from: 'claude' };
        if (type === 'habit') card.goal = 3;
        S.cards.push(card); madeC.push(card);
        (x.ms || []).slice(0, 10).forEach(m => { const t = clip(m, 120); if (t) card.ms.push({ id: uid(), t, done: null }); });
        (x.steps || []).slice(0, 40).forEach(s => step(s, card));
        /* v2112 · a whole card: its deadline and the moments behind the plan (decisions, links, what is on you) */
        const due = okDate(x.due); if (due && type === 'project') card.deadline = due;
        (x.moms || []).slice(0, 8).forEach((m, k) => {
          if (!m) return; const ts = Date.now() - k * 1000;
          if (m.kind === 'link') { const u = okUrl(m.url), t = clip(m.title, 200); if (!u) return; let site = ''; try { site = new URL(u).hostname.replace(/^www\./, ''); } catch (e) {}
            const mo = { id: uid(), kind: 'link', url: u, title: t || site, site, card: card.id, d: T(), ts, src: 'claude' }; S.moments.push(mo); madeM.push(mo); }
          else { const note = clip(m.text, 300); if (!note) return; const mo = { id: uid(), kind: 'note', note, card: card.id, d: T(), ts, src: 'claude' }; S.moments.push(mo); madeM.push(mo); }
        });
      } else if (x.kind === 'steps') {
        let card = S.cards.find(c => norm(c.name) === norm(x.card));
        if (!card) { card = { id: uid(), name: clip(x.card, 60) || L('From Claude', 'Z Clauda'), type: 'project', color: COLORS[S.cards.length % COLORS.length], deadline: null, note: '', created: T(), ms: [], from: 'claude' }; S.cards.push(card); madeC.push(card); }
        (x.steps || []).slice(0, 40).forEach(s => step(s, card));
      } else if (x.kind === 'done') {
        const i = S.items.find(y => y.id === x.iid), d = okDate(x.date); if (!i || !d || !occurs(i, d) || isDone(i, d) === !!x.done) return;
        setDone(i, d, !!x.done); ticked.push({ i, d, was: !x.done });
      } else if (x.kind === 'note') {
        const note = clip(x.text, 500); if (!note) return;
        const card = x.card ? S.cards.find(c => norm(c.name) === norm(x.card)) : null;
        const m = { id: uid(), kind: 'note', note, card: card ? card.id : null, d: T(), ts: Date.now(), src: 'claude' }; const u = okUrl(x.url); if (u) m.url = u;
        S.moments.push(m); madeM.push(m);
      }
    });
    markDone(items.map(x => x && x.id).filter(Boolean));
    if (!madeC.length && !madeI.length && !madeM.length && !ticked.length) return 0;
    save(); try { haptic(); } catch (e) {} rer();
    const parts = [];
    if (madeC.length) parts.push(madeC.length === 1 ? L('card ', 'karta ') + '„' + madeC[0].name + '“' : madeC.length + ' ' + L('cards', plural(madeC.length, 'karta', 'karty', 'karet')));
    if (madeI.length) parts.push(lang() === 'cs' ? madeI.length + ' ' + plural(madeI.length, 'krok', 'kroky', 'kroků') : madeI.length + (madeI.length === 1 ? ' step' : ' steps'));
    if (madeM.length) parts.push(lang() === 'cs' ? madeM.length + ' ' + plural(madeM.length, 'záznam', 'záznamy', 'záznamů') : madeM.length + (madeM.length === 1 ? ' record' : ' records'));
    const on = ticked.filter(x => !x.was).length, off = ticked.length - on;
    if (on) parts.push(on === 1 && ticked.length === 1 ? L('done: ', 'hotovo: ') + '„' + clip(ticked[0].i.t, 40) + '“' : (lang() === 'cs' ? 'hotovo ' + on : on + ' done'));
    if (off) parts.push(lang() === 'cs' ? 'vráceno ' + off : off + ' undone');
    toast('<i class="c82b">C</i>' + esc((madeC.length + madeI.length + madeM.length ? L('From Claude: ', 'Z Clauda: ') : L('From the widget: ', 'Z widgetu: ')) + parts.join(', ')), { label: L('Undo', 'Zpět'), fn: () => {
      S.cards = S.cards.filter(c => !madeC.includes(c)); S.items = S.items.filter(i => !madeI.includes(i)); S.moments = S.moments.filter(m => !madeM.includes(m));
      ticked.forEach(x => setDone(x.i, x.d, x.was)); save(); rer(); daySig = ''; poll(true); } });
    return madeC.length + madeI.length + madeM.length + ticked.length;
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
      const day = today(), dsig = JSON.stringify(day);
      if (dsig !== daySig || Date.now() - dayAt > 600000) { await req('/lab/today', day); daySig = dsig; dayAt = Date.now(); }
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
        const i = S.items.find(x => x.id === el.dataset.id); if (!i || i.src !== 'claude' || (i.card && (cardById(i.card) || {}).from === 'claude')) return; const want = norm(i.t); if (!want) return;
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
        + '<span class="p7note">' + esc(L('Only on this device. Aurora sends the server the names of your cards and today\'s plan (no notes, no shared cards), for the Claude widget.', 'Jen na tomhle zařízení. Aurora serveru posílá jména karet a dnešní plán (bez poznámek a sdílených karet) pro widget v Claudu.')) + '</span></div>',
      onSave: () => { const u = (document.getElementById('c82u').value || '').trim(), k = (document.getElementById('c82k').value || '').trim();
        if (u && !/^https:\/\//i.test(u)) return toast(esc(L('The address starts with https://', 'Adresa začíná https://')));
        ST.url = u; ST.key = k; keep(); closeSheet(true); err = ''; sentSig = ''; decorate(); poll(true); } });
  };

  /* leaving the app: hand over today once more, so the widget is right */
  function bye() {
    try { if (!ready() || typeof S === 'undefined' || !S || !S.items) return; const day = today(), dsig = JSON.stringify(day); if (dsig === daySig) return;
      fetch(base() + '/lab/today', { method: 'POST', keepalive: true, headers: { 'x-aurora-key': ST.key, 'content-type': 'application/json' }, body: dsig }).then(r => { if (r.ok) { daySig = dsig; dayAt = Date.now(); } }).catch(() => {}); } catch (e) {}
  }
  (window.SETTLE = window.SETTLE || {}).claude82 = decorate; 
  window.C82 = { poll, today, state: () => ({ on: ST.on, url: !!ST.url, key: !!ST.key, err }), reload: () => { load(); decorate(); }, apply };
  function start() {
    if (typeof S === 'undefined' || !S || !S.cards || typeof ACT === 'undefined') return setTimeout(start, 200);
    /* v2110 · a card from Claude carried src: 'claude', but src on a card means a connected data source: it would not open. Move the mark to from. */
    try { let fixed = 0; S.cards.forEach(c => { if (c && c.src === 'claude') { delete c.src; c.from = 'claude'; fixed++; } }); if (fixed) { save(); rer(); } } catch (e) {}
    load(); decorate(); let t = 0;
    try { new MutationObserver(() => { if (t) return; t = setTimeout(() => { t = 0; decorate(); }, 120); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); else bye(); });
    window.addEventListener('pagehide', bye);
    setInterval(() => poll(), 30000); setTimeout(() => poll(true), 1500);
  }
  start();
})();
