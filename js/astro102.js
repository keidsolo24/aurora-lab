/* Aurora Lab · v2102 · Astro builds.
   A sentence typed to Astro goes to the server, comes back as a proposal made of six blocks
   (card, steps, list, due date, Board items, one question), and nothing exists until the person taps Create.
   Also: the List block inside a card.
   v2103 · no guessing which sentence is "big": everything typed to Astro comes here. The thing he was dropped on
   travels along as the target, and two more blocks come back: a short answer and times for a day. */
(function () {
  'use strict';
  if (window.A102) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const can = () => !!(window.T83 && T83.has());
  const own = () => S.cards.filter(c => !c.team && !c.sh && !c.serOld && !c.archived);
  const prof = () => S.teamProfile || {};
  let ST = null;   /* { text, plan, off:Set, title, o:{ tg, label }, ids } */
  /* ---------- what travels with the sentence: titles only, never notes, amounts or shared cards ---------- */
  const mineItem = i => !i.card || own().some(c => c.id === i.card);
  const cardOfTarget = tg => { if (!tg) return null; let id = tg.type === 'card' || tg.type === 'block' ? tg.card : null; if (tg.type === 'task') { const i = S.items.find(x => x.id === tg.id); id = i && i.card; } const c = id && cardById(id); return c && own().includes(c) ? c : null; };
  const dayTasks = d => (typeof itemsOn === 'function' ? itemsOn(d) : []).filter(i => !isDone(i, d) && mineItem(i) && (i.time || !i.repeat)).slice(0, 20);
  function targetCtx(tg) {
    if (!tg) return { t: null, ids: [] };
    if (tg.type === 'card' || tg.type === 'block') { const c = cardOfTarget(tg); if (!c) return { t: null, ids: [] }; const its = S.items.filter(i => i.card === c.id && i.src !== 'team');
      return { t: { kind: 'card', name: c.name, type: c.type, due: c.deadline || '', open: its.filter(i => !i.done).map(i => String(i.t || '').slice(0, 120)).slice(0, 25), done: its.filter(i => i.done).map(i => String(i.t || '').slice(0, 120)).slice(-10), list: (c.list || []).map(g => g.g) }, ids: [] }; }
    if (tg.type === 'task') { const i = S.items.find(x => x.id === tg.id); if (!i || !mineItem(i)) return { t: null, ids: [] }; const c = cardOfTarget(tg); return { t: { kind: 'task', t: i.t, card: c ? c.name : '', date: i.date || '' }, ids: [] }; }
    if (tg.type === 'day') { const its = dayTasks(tg.d); return { t: { kind: 'day', date: tg.d, tasks: its.map(i => ({ t: i.t, time: i.time || '', dur: i.dur || 0 })) }, ids: its.map(i => i.id) }; }
    if (tg.type === 'photo') { const m = S.moments.find(x => x.id === tg.id); if (!m) return { t: null, ids: [] }; let host = ''; try { host = m.url ? new URL(m.url).hostname.replace(/^www\./, '') : ''; } catch (e) {}
      return { t: { kind: 'board', what: m.kind === 'link' ? 'odkaz' : m.kind === 'note' ? 'poznamka' : 'fotka', text: String(m.note || m.title || '').slice(0, 160), host }, ids: [] }; }
    return { t: null, ids: [] };
  }
  /* v2106: the next seven days, so a plan does not clash with what already has a time (titles only, own things) */
  const weekCtx = () => { const out = []; for (let k = 0; k < 7 && out.length < 40; k++) { const d = addD(T(), k); dayTasks(d).forEach(i => { if (out.length < 40) out.push({ date: d, time: i.time || '', t: String(i.t || '').slice(0, 80) }); }); } return out; };
  const whenOf = i => { const w = ST && ST.plan && Array.isArray(ST.plan.when) ? ST.plan.when[i] : null; return w && /^\d{4}-\d\d-\d\d$/.test(w.date) ? { date: w.date, time: /^\d\d:\d\d$/.test(w.time || '') ? w.time : '' } : null; };
  const whenTxt = w => { if (!w) return ''; const d = w.date === T() ? L('today', 'dnes') : w.date === addD(T(), 1) ? L('tomorrow', 'zítra') : dOf(w.date).toLocaleDateString(lang() === 'cs' ? 'cs-CZ' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'numeric' }); return d + (w.time ? ' ' + w.time : ''); };
  const todayCtx = () => dayTasks(T()).map(i => { const c = i.card && cardById(i.card); return { t: i.t, time: i.time || '', card: c ? c.name : '' }; });
  const openCtx = () => { const out = []; own().forEach(c => S.items.filter(i => i.card === c.id && !i.done && i.src !== 'team').slice(0, 4).forEach(i => out.push({ card: c.name, t: String(i.t || '').slice(0, 120) }))); return out.slice(0, 20); };

  const face = mood => '<span class="a102f">' + (window.M100 ? M100.html('astro', mood) : '') + '</span>';
  function waitSheet(text, err, o) {
    openSheet({ title: 'Astro', cls: 'r7sheet t98sheet a102sh', right: err ? L('Try again', 'Zkusit znovu') : '',
      body: '<div class="p7s t98s"><div class="a102w">' + face(err ? 'bad' : 'work') + '<span><b>' + esc(err ? L('It did not work', 'Nepovedlo se') : L('Astro is building', 'Astro staví')) + '</b><small>' + esc(err || (o && o.label) || text) + '</small></span></div>'
        + (err ? '' : '<div class="a102th"><i></i><i></i><i></i></div><span class="p7note">' + esc(L('A few seconds. Nothing is created until you confirm.', 'Pár vteřin. Nic nevznikne, dokud to nepotvrdíš.')) + '</span>') + '</div>',
      onSave: () => build(text, o) });
  }
  /* o: { tg: the thing Astro was dropped on, label: the offer that was tapped, prev + edit: change the last proposal } */
  async function build(text, o) {
    o = o || {}; waitSheet(text, '', o);
    if (!can()) return waitSheet(text, L('Astro is not connected on this device. Settings → Team.', 'Astro na tomhle zařízení není připojený. Nastavení → Tým.'), o);
    const p = window.T98 ? T98.pack('astro') : { profile: [] }, tc = targetCtx(o.tg);
    try {
      const j = await T83.api('/lab/astro/build', { text, prev: o.prev || undefined, edit: o.edit || undefined, ctx: { city: prof().city || '', today: T(), profile: p.profile || [], cards: own().map(c => c.name).slice(0, 30), target: tc.t || undefined, day: todayCtx(), open: openCtx(), week: weekCtx(), review: window.R107 ? R107.ctx(14) : undefined } });
      if (!j || !j.plan) throw new Error('empty');
      ST = { text, plan: j.plan, off: new Set(), left: j.left, o: { tg: o.tg, label: o.label }, ids: tc.ids }; preview();
    } catch (e) { waitSheet(text, e.msg || (e.message === 'key' ? L('Wrong key.', 'Špatný klíč.') : L('The server is not reachable. Nothing was sent anywhere else.', 'Server nejde. Nic se neposlalo jinam.')), o); }
  }
  /* the card the result belongs to: the one Astro was dropped on wins over any name the model wrote */
  const intoCard = P => { const tc = ST && ST.o && cardOfTarget(ST.o.tg); if (tc) return tc; const n = P.card && (P.card.into || '').trim().toLowerCase(); return n ? own().find(c => c.name.trim().toLowerCase() === n) : null; };
  const dayItem = x => { const i = S.items.find(k => k.id === (ST.ids || [])[x.i]); return i && !i.time ? i : null; };   /* only tasks that still have no time */
  const tick = (k, t, sub) => '<button class="a102r' + (ST.off.has(k) ? ' off' : '') + '" data-a="a102T" data-k="' + k + '" role="checkbox" aria-checked="' + !ST.off.has(k) + '"><i></i><span>' + esc(t) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></button>';
  function preview() {
    const P = ST.plan, into = intoCard(P), KL = { misto: L('Place', 'Místo'), odkaz: L('Link', 'Odkaz'), napad: L('Idea', 'Nápad') };
    let h = '<div class="p7s t98s a102p"><div class="a102h">' + face('ok') + '<span><small>' + esc(P.card || P.task || P.day ? L('Astro suggests', 'Astro navrhuje') : P.answer ? L('Astro answers', 'Astro odpovídá') : L('Astro asks', 'Astro se ptá')) + '</small>';
    if (P.card) h += '<input id="a102n" class="a102n" maxlength="40" value="' + esc(ST.title != null ? ST.title : (into ? into.name : P.card.name)) + '"' + (into ? ' disabled' : '') + ' aria-label="' + esc(L('Card name', 'Název karty')) + '">';
    else h += '<b>' + esc(P.task ? L('One task', 'Jeden úkol') : P.day ? L('Times for the day', 'Časy pro den') : P.answer ? (P.answer.title || L('Answer', 'Odpověď')) : L('One question first', 'Nejdřív jedna otázka')) + '</b>';
    h += '</span></div>';
    if (P.cant) h += '<div class="a102c">' + esc(P.cant) + '</div>';
    if (P.answer && (P.answer.lines.length || P.card || P.task || P.day)) h += '<div class="a103a">' + (P.card || P.task || P.day ? '<b>' + esc(P.answer.title) + '</b>' : '') + P.answer.lines.map(l => '<p>' + esc(l) + '</p>').join('') + '</div>';
    /* v2107: a review answer brings its numbers, what to do next, and a way to Vito who looks 90 days back */
    if (P.answer && Array.isArray(P.answer.nums) && P.answer.nums.length) h += '<div class="a107n">' + P.answer.nums.map(x => '<div><small>' + esc(x.l) + '</small><b>' + esc(x.v) + '</b></div>').join('') + '</div>';
    if (P.answer && ((P.answer.next || []).length || (P.answer.nums || []).length)) { const vito = P.answer.nums && P.answer.nums.length && window.M100 && M100.active && M100.active('vedouci') && window.R107;
      if ((P.answer.next || []).length || vito) h += '<div class="a107x">' + (P.answer.next || []).map((x, i) => '<button data-a="a107Next" data-i="' + i + '">' + esc(x) + '</button>').join('') + (vito ? '<button class="v" data-a="a107Vito">' + (window.M100 ? M100.html('vedouci', 'idle', 'sm') : '') + esc(L('Vito: 3 months back', 'Vito: 3 měsíce zpět')) + '</button>' : '') + '</div>'; }
    const dl = P.card || P.task ? [] : (P.day || []).filter(x => dayItem(x));
    if (dl.length) h += '<div class="a102s"><h4>' + esc(L('Times', 'Časy')) + '</h4>' + dl.map(x => tick('d' + x.i, dayItem(x).t, x.time)).join('') + '</div>';
    if (P.task && !P.card) h += '<div class="a102s"><h4>' + esc(L('Task', 'Úkol') + ' · ' + (P.task.date && P.task.date !== T() ? P.task.date : L('today', 'dnes'))) + '</h4>' + tick('t', P.task.t, P.task.time ? P.task.time : '') + '</div>';
    if (P.card) {
      const TY = { project: L('project', 'projekt'), habit: L('habit', 'návyk'), month: L('monthly', 'měsíční') };
      h += '<div class="a102s"><h4>' + esc(into ? L('Into your card', 'Do tvé karty') : L('New card', 'Nová karta') + ' · ' + TY[P.card.type] + (P.card.due ? ' · ' + L('due ', 'do ') + P.card.due.slice(8) + '. ' + P.card.due.slice(5, 7) + '.' : '')) + '</h4>' + (P.steps || []).map((s, i) => tick('s' + i, s, whenTxt(whenOf(i)))).join('') + '</div>';
      if ((P.list || []).length) h += '<div class="a102s"><h4>' + esc(L('List', 'Seznam')) + '</h4>' + P.list.map((g, gi) => '<b class="a102g">' + esc(g.g) + '</b><div class="a102li">' + g.it.map((t, i) => '<button class="a102i' + (ST.off.has('l' + gi + '_' + i) ? ' off' : '') + '" data-a="a102T" data-k="l' + gi + '_' + i + '" aria-pressed="' + !ST.off.has('l' + gi + '_' + i) + '">' + esc(t) + '</button>').join('') + '</div>').join('') + '</div>';
      if ((P.board || []).length) h += '<div class="a102s"><h4>Board</h4>' + P.board.map((b, i) => tick('b' + i, b.t, KL[b.kind] + (b.kind === 'misto' ? ' · ' + (b.url ? L('checked on the web', 'ověřeno na webu') : L('not verified', 'neověřeno')) : ''))).join('') + '</div>';
    }
    if ((P.src || []).length) h += '<div class="a102src"><small>' + esc(L('Sources', 'Zdroje')) + '</small>' + P.src.map(x => '<a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.t || x.url) + '</a>').join('') + '</div>';
    if (P.ask) h += '<div class="a102q"><small>' + esc(L('Astro asks', 'Astro se ptá')) + '</small><b>' + esc(P.ask.q) + '</b><div class="p7chips t83pick">' + (P.ask.opts || []).map((o, i) => '<button data-a="a102Ans" data-i="' + i + '">' + esc(o) + '</button>').join('') + '</div></div>';
    const makes = !!(P.card || P.task || dl.length);
    h += '<div class="a102e"><input id="a102e" class="p8ta t98in" maxlength="200" enterkeyhint="send" autocomplete="off" placeholder="' + esc(makes ? L('Change it: “add labels”, “no IKEA”…', 'Uprav větou: „přidej etikety“, „bez Ikey“…') : L('Ask on, or say what to build…', 'Zeptej se dál, nebo řekni, co postavit…')) + '"><button data-a="a102Edit" aria-label="' + esc(L('Change', 'Upravit')) + '">↻</button></div>';
    h += '<span class="p7note">' + esc((makes ? L('Nothing exists until you tap ' + (P.card || P.task ? 'Create' : 'Set times') + '. You can undo it after.', 'Nic nevznikne, dokud neklepneš na ' + (P.card || P.task ? 'Vytvořit' : 'Nastavit časy') + '. Pak jde vrátit.') : L('Just an answer. Nothing was created.', 'Jen odpověď. Nic se nezaložilo.')) + (ST.left != null ? ' ' + L('Astro today: ' + ST.left + ' left.', 'Astro dnes: zbývá ' + ST.left + '.') : '')) + '</span></div>';
    openSheet({ title: 'Astro', cls: 'r7sheet t98sheet a102sh', right: P.card || P.task ? L('Create', 'Vytvořit') : dl.length ? L('Set times', 'Nastavit časy') : P.answer ? L('Done', 'Hotovo') : '', body: h, onSave: create,
      mount: el => { const e = el.querySelector('#a102e'); if (e) e.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); ACT.a102Edit(); } }); const n = el.querySelector('#a102n'); if (n) n.addEventListener('input', () => { ST.title = n.value; }); } });
  }
  ACT.a107Next = el => { const x = ST && ST.plan && ST.plan.answer && (ST.plan.answer.next || [])[+el.dataset.i]; if (!x) return; try { haptic(); } catch (e) {} build(x); };
  ACT.a107Vito = () => { try { haptic(); } catch (e) {} if (window.R107) R107.toVito(); };
  ACT.a102T = el => { const k = el.dataset.k; if (ST.off.has(k)) ST.off.delete(k); else ST.off.add(k); el.classList.toggle('off', ST.off.has(k)); el.setAttribute(el.hasAttribute('aria-pressed') ? 'aria-pressed' : 'aria-checked', !ST.off.has(k)); try { haptic(); } catch (e) {} };
  ACT.a102Ans = el => { const P = ST.plan, o = (P.ask.opts || [])[+el.dataset.i]; if (!o) return; build(ST.text, { prev: P, edit: 'Odpověď na otázku „' + P.ask.q + '“: ' + o, tg: ST.o.tg, label: ST.o.label }); };
  ACT.a102Edit = () => { const v = (document.getElementById('a102e').value || '').trim(); if (!v) return toast(esc(L('Write what to change.', 'Napiš, co změnit.'))); build(ST.text, { prev: ST.plan, edit: v, tg: ST.o.tg, label: ST.o.label }); };

  function create() {
    const P = ST.plan, off = ST.off, made = { cards: [], items: [], moms: [], lists: [], times: [], pin: null };
    if (!P.card && !P.task) { const dl = (P.day || []).filter(x => dayItem(x) && !off.has('d' + x.i));
      if (!dl.length) { closeSheet(true); ST = null; return; }
      dl.forEach(x => { const i = dayItem(x); if (i.time) return; i.time = x.time; made.times.push(i.id); });
      save(); closeSheet(true); try { haptic(); } catch (e) {} try { render(); } catch (e) {}
      toast(esc(L('Times set · ' + made.times.length, 'Časy nastavené · ' + made.times.length)), { label: L('Undo', 'Zpět'), fn: () => { S.items.forEach(i => { if (made.times.includes(i.id)) i.time = ''; }); save(); try { render(); } catch (e) {} } });
      ST = null; return; }
    if (P.task && !P.card) { if (off.has('t')) return closeSheet(true); const i = { id: uid(), t: P.task.t, card: null, date: P.task.date || T(), time: /^\d\d:\d\d$/.test(P.task.time || '') ? P.task.time : '', created: T(), done: false }; S.items.push(i); made.items.push(i.id); }
    let c = null;
    if (P.card) {
      c = intoCard(P);
      if (!c) { const nm = ((ST.title != null ? ST.title : P.card.name) || P.card.name).trim().slice(0, 40) || P.card.name;
        c = { id: uid(), name: nm, type: P.card.type, color: COLORS[S.cards.length % COLORS.length], deadline: P.card.due || null, note: '', created: T(), ms: [] }; if (c.type === 'habit') c.goal = 5; S.cards.push(c); made.cards.push(c.id); }
      (P.steps || []).forEach((t, i) => { if (off.has('s' + i)) return; const w = whenOf(i), it = { id: uid(), t, card: c.id, created: T(), done: false }; if (w) { it.date = w.date; if (w.time) it.time = w.time; } S.items.push(it); made.items.push(it.id); });
      (P.list || []).forEach((g, gi) => { const it = g.it.filter((t, i) => !off.has('l' + gi + '_' + i)).map(t => ({ t, d: false })); if (!it.length) return; const lid = uid(); c.list = (c.list || []).concat([{ id: lid, g: g.g, it }]); made.lists.push([c.id, lid]); });
      (P.board || []).forEach((b, i) => { if (off.has('b' + i)) return; let host = ''; try { host = b.url ? new URL(b.url).hostname.replace(/^www\./, '') : ''; } catch (e) {}
        const m = b.url ? { id: uid(), kind: 'link', url: b.url, title: b.t, site: host, card: c.id, d: T(), ts: Date.now() } : { id: uid(), kind: 'note', card: c.id, note: b.t, d: T(), ts: Date.now() }; S.moments.push(m); made.moms.push(m.id); });
      /* a card made out of a Board item keeps that item */
      const src = ST.o && ST.o.tg && ST.o.tg.type === 'photo' && S.moments.find(x => x.id === ST.o.tg.id); if (src && !src.card && made.cards.length) { src.card = c.id; made.pin = src.id; }
    }
    save(); closeSheet(true); try { haptic(); } catch (e) {}
    try { if (V.settingsOpen) closeSettings(true); if (c) openCard(c.id); else render(); } catch (e) { try { render(); } catch (e2) {} }
    const n = made.items.length;
    toast(esc(c ? L((made.cards.length ? 'Card created' : 'Added to the card') + ' · ' + n + ' steps', (made.cards.length ? 'Karta vytvořena' : 'Přidáno do karty') + ' · ' + n + ' ' + (n === 1 ? 'krok' : n > 1 && n < 5 ? 'kroky' : 'kroků')) : L('Task added', 'Úkol přidán')), { label: L('Undo', 'Zpět'), fn: () => {
      S.items = S.items.filter(i => !made.items.includes(i.id)); S.moments = S.moments.filter(m => !made.moms.includes(m.id));
      if (made.pin) { const pm = S.moments.find(m => m.id === made.pin); if (pm) pm.card = null; }
      made.lists.forEach(([cid, lid]) => { const k = cardById(cid); if (k && k.list) k.list = k.list.filter(g => g.id !== lid); });
      if (made.cards.length) { if (V.card && made.cards.includes(V.card)) { try { closeCard(true); } catch (e) {} } S.cards = S.cards.filter(k => !made.cards.includes(k.id)); }
      save(); try { render(); } catch (e) {} } });
    ST = null;
  }

  /* ---------- the List block in a card ---------- */
  const listHtml = c => '<div class="a102s a102in"><h4>' + esc(L('List', 'Seznam')) + '</h4>' + c.list.map((g, gi) => '<div class="a102gh"><b class="a102g">' + esc(g.g) + '</b><button data-a="a102Clr" data-g="' + gi + '" aria-label="' + esc(L('Remove ticked', 'Smazat odškrtnuté')) + '"' + (g.it.some(x => x.d) ? '' : ' hidden') + '>' + esc(L('clear ticked', 'smazat hotové')) + '</button></div>'
    + g.it.map((x, i) => '<button class="a102r' + (x.d ? ' done' : ' off') + '" data-a="a102Tk" data-g="' + gi + '" data-i="' + i + '" role="checkbox" aria-checked="' + !!x.d + '"><i></i><span>' + esc(x.t) + '</span></button>').join('')).join('') + '</div>';
  function paint() {
    try {
      const c = V.card && cardById(V.card), old = document.querySelector('.a102l');
      if (!c || !Array.isArray(c.list) || !c.list.length) { if (old) old.remove(); return; }
      const head = document.querySelector('#s-card.on .a3cti, #desk .a3ctit'); if (!head) return;
      const anchor = head.parentElement.querySelector('.m100c') || head, sig = c.id + '|' + lang() + '|' + JSON.stringify(c.list).length + '|' + c.list.map(g => g.it.map(x => x.d ? 1 : 0).join('')).join();
      if (old && old.dataset.h === sig && old.previousElementSibling === anchor) return;
      if (old) old.remove(); anchor.insertAdjacentHTML('afterend', '<div class="a102l" data-h="' + esc(sig) + '">' + listHtml(c) + '</div>');
    } catch (e) { console.error(e); }
  }
  ACT.a102Tk = el => { const c = cardById(V.card); if (!c || !c.list) return; const x = (c.list[+el.dataset.g] || { it: [] }).it[+el.dataset.i]; if (!x) return; x.d = !x.d; save(); try { haptic(); } catch (e) {} paint(); };
  ACT.a102Clr = el => { const c = cardById(V.card); if (!c || !c.list) return; const g = c.list[+el.dataset.g]; if (!g) return; g.it = g.it.filter(x => !x.d); if (!g.it.length) c.list = c.list.filter(k => k !== g); save(); paint(); };

  window.A102 = { build, paint, can, cardOf: cardOfTarget, dayTasks };
  (window.SETTLE = window.SETTLE || {}).astro102 = paint; 
  setInterval(paint, 700);
})();
