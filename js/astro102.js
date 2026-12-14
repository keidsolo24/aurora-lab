/* Aurora Lab · v2102 · Astro builds.
   A sentence typed to Astro goes to the server, comes back as a proposal made of six blocks
   (card, steps, list, due date, Board items, one question), and nothing exists until the person taps Create.
   Also: the List block inside a card. */
(function () {
  'use strict';
  if (window.A102) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const can = () => !!(window.T83 && T83.has());
  /* a bigger ask: a planning verb, or a real sentence; "what is on today" style questions stay with the old helper */
  const BIG = /napl[aá]n|p[rř]iprav|zalo[zž]|vytvo[rř]|postav|seznam|n[aá]kup|chci |pot[rř]ebuj|st[eě]huj|organiz|udělej|udelej|p[rř]idej|kup |build|create|plan |list|organi[sz]e|i want|i need|set up|add /i;
  const big = v => BIG.test(v + ' ') || v.split(/\s+/).length >= 6;
  const own = () => S.cards.filter(c => !c.team && !c.sh && !c.serOld && !c.archived);
  const prof = () => S.teamProfile || {};
  let ST = null;   /* { text, plan, off:Set, title } */

  function hook(el, t, close) {
    if (!can()) return;
    const inp = el.querySelector('.obi'); if (!inp) return;
    inp.placeholder = L('Tell Astro what you need…', 'Napiš Astrovi, co potřebuješ…');
    el.addEventListener('submit', e => { const v = inp.value.trim(); if (!v || !big(v)) return; e.preventDefault(); e.stopPropagation(); close(); setTimeout(() => build(v), 200); }, true);
  }
  const face = mood => '<span class="a102f">' + (window.M100 ? M100.html('astro', mood) : '') + '</span>';
  function waitSheet(text, err) {
    openSheet({ title: 'Astro', cls: 'r7sheet t98sheet a102sh', right: err ? L('Try again', 'Zkusit znovu') : '',
      body: '<div class="p7s t98s"><div class="a102w">' + face(err ? 'bad' : 'work') + '<span><b>' + esc(err ? L('It did not work', 'Nepovedlo se') : L('Astro is building', 'Astro staví')) + '</b><small>' + esc(err || text) + '</small></span></div>'
        + (err ? '' : '<div class="a102th"><i></i><i></i><i></i></div><span class="p7note">' + esc(L('A few seconds. Nothing is created until you confirm.', 'Pár vteřin. Nic nevznikne, dokud to nepotvrdíš.')) + '</span>') + '</div>',
      onSave: () => build(text) });
  }
  async function build(text, prev, edit) {
    waitSheet(text);
    const p = window.T98 ? T98.pack('astro') : { profile: [] };
    try {
      const j = await T83.api('/lab/astro/build', { text, prev: prev || undefined, edit: edit || undefined, ctx: { city: prof().city || '', today: T(), profile: p.profile || [], cards: own().map(c => c.name).slice(0, 30) } });
      if (!j || !j.plan) throw new Error('empty');
      ST = { text, plan: j.plan, off: new Set(), left: j.left }; preview();
    } catch (e) { waitSheet(text, e.msg || (e.message === 'key' ? L('Wrong key.', 'Špatný klíč.') : L('The server is not reachable.', 'Server nejde.'))); }
  }
  const intoCard = P => { const n = P.card && (P.card.into || '').trim().toLowerCase(); return n ? own().find(c => c.name.trim().toLowerCase() === n) : null; };
  const tick = (k, t, sub) => '<button class="a102r' + (ST.off.has(k) ? ' off' : '') + '" data-a="a102T" data-k="' + k + '" role="checkbox" aria-checked="' + !ST.off.has(k) + '"><i></i><span>' + esc(t) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></button>';
  function preview() {
    const P = ST.plan, into = intoCard(P), KL = { misto: L('Place', 'Místo'), odkaz: L('Link', 'Odkaz'), napad: L('Idea', 'Nápad') };
    let h = '<div class="p7s t98s a102p"><div class="a102h">' + face('ok') + '<span><small>' + esc(L('Astro suggests', 'Astro navrhuje')) + '</small>';
    if (P.card) h += '<input id="a102n" class="a102n" maxlength="40" value="' + esc(ST.title != null ? ST.title : (into ? into.name : P.card.name)) + '"' + (into ? ' disabled' : '') + ' aria-label="' + esc(L('Card name', 'Název karty')) + '">';
    else h += '<b>' + esc(P.task ? L('One task', 'Jeden úkol') : L('One question first', 'Nejdřív jedna otázka')) + '</b>';
    h += '</span></div>';
    if (P.cant) h += '<div class="a102c">' + esc(P.cant) + '</div>';
    if (P.task && !P.card) h += '<div class="a102s"><h4>' + esc(L('Task', 'Úkol') + ' · ' + (P.task.date && P.task.date !== T() ? P.task.date : L('today', 'dnes'))) + '</h4>' + tick('t', P.task.t) + '</div>';
    if (P.card) {
      const TY = { project: L('project', 'projekt'), habit: L('habit', 'návyk'), month: L('monthly', 'měsíční') };
      h += '<div class="a102s"><h4>' + esc(into ? L('Into your card', 'Do tvé karty') : L('New card', 'Nová karta') + ' · ' + TY[P.card.type] + (P.card.due ? ' · ' + L('due ', 'do ') + P.card.due.slice(8) + '. ' + P.card.due.slice(5, 7) + '.' : '')) + '</h4>' + (P.steps || []).map((s, i) => tick('s' + i, s)).join('') + '</div>';
      if ((P.list || []).length) h += '<div class="a102s"><h4>' + esc(L('List', 'Seznam')) + '</h4>' + P.list.map((g, gi) => '<b class="a102g">' + esc(g.g) + '</b><div class="a102li">' + g.it.map((t, i) => '<button class="a102i' + (ST.off.has('l' + gi + '_' + i) ? ' off' : '') + '" data-a="a102T" data-k="l' + gi + '_' + i + '" aria-pressed="' + !ST.off.has('l' + gi + '_' + i) + '">' + esc(t) + '</button>').join('') + '</div>').join('') + '</div>';
      if ((P.board || []).length) h += '<div class="a102s"><h4>Board</h4>' + P.board.map((b, i) => tick('b' + i, b.t, KL[b.kind] + (b.kind === 'misto' ? ' · ' + (b.url ? L('checked on the web', 'ověřeno na webu') : L('not verified', 'neověřeno')) : ''))).join('') + '</div>';
    }
    if ((P.src || []).length) h += '<div class="a102src"><small>' + esc(L('Sources', 'Zdroje')) + '</small>' + P.src.map(x => '<a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.t || x.url) + '</a>').join('') + '</div>';
    if (P.ask) h += '<div class="a102q"><small>' + esc(L('Astro asks', 'Astro se ptá')) + '</small><b>' + esc(P.ask.q) + '</b><div class="p7chips t83pick">' + (P.ask.opts || []).map((o, i) => '<button data-a="a102Ans" data-i="' + i + '">' + esc(o) + '</button>').join('') + '</div></div>';
    h += '<div class="a102e"><input id="a102e" class="p8ta t98in" maxlength="200" enterkeyhint="send" autocomplete="off" placeholder="' + esc(L('Change it: “add labels”, “no IKEA”…', 'Uprav větou: „přidej etikety“, „bez Ikey“…')) + '"><button data-a="a102Edit" aria-label="' + esc(L('Change', 'Upravit')) + '">↻</button></div>';
    h += '<span class="p7note">' + esc(L('Nothing exists until you tap Create. You can undo it after.', 'Nic nevznikne, dokud neklepneš na Vytvořit. Pak jde vrátit.')) + '</span></div>';
    openSheet({ title: 'Astro', cls: 'r7sheet t98sheet a102sh', right: P.card || P.task ? L('Create', 'Vytvořit') : '', body: h, onSave: create,
      mount: el => { const e = el.querySelector('#a102e'); if (e) e.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); ACT.a102Edit(); } }); const n = el.querySelector('#a102n'); if (n) n.addEventListener('input', () => { ST.title = n.value; }); } });
  }
  ACT.a102T = el => { const k = el.dataset.k; if (ST.off.has(k)) ST.off.delete(k); else ST.off.add(k); el.classList.toggle('off', ST.off.has(k)); el.setAttribute(el.hasAttribute('aria-pressed') ? 'aria-pressed' : 'aria-checked', !ST.off.has(k)); try { haptic(); } catch (e) {} };
  ACT.a102Ans = el => { const P = ST.plan, o = (P.ask.opts || [])[+el.dataset.i]; if (!o) return; build(ST.text, P, 'Odpověď na otázku „' + P.ask.q + '“: ' + o); };
  ACT.a102Edit = () => { const v = (document.getElementById('a102e').value || '').trim(); if (!v) return toast(esc(L('Write what to change.', 'Napiš, co změnit.'))); build(ST.text, ST.plan, v); };

  function create() {
    const P = ST.plan, off = ST.off, made = { cards: [], items: [], moms: [], lists: [] };
    if (P.task && !P.card) { if (off.has('t')) return closeSheet(true); const i = { id: uid(), t: P.task.t, card: null, date: P.task.date || T(), time: '', created: T(), done: false }; S.items.push(i); made.items.push(i.id); }
    let c = null;
    if (P.card) {
      c = intoCard(P);
      if (!c) { const nm = ((ST.title != null ? ST.title : P.card.name) || P.card.name).trim().slice(0, 40) || P.card.name;
        c = { id: uid(), name: nm, type: P.card.type, color: COLORS[S.cards.length % COLORS.length], deadline: P.card.due || null, note: '', created: T(), ms: [] }; if (c.type === 'habit') c.goal = 5; S.cards.push(c); made.cards.push(c.id); }
      (P.steps || []).forEach((t, i) => { if (off.has('s' + i)) return; const it = { id: uid(), t, card: c.id, created: T(), done: false }; S.items.push(it); made.items.push(it.id); });
      (P.list || []).forEach((g, gi) => { const it = g.it.filter((t, i) => !off.has('l' + gi + '_' + i)).map(t => ({ t, d: false })); if (!it.length) return; const lid = uid(); c.list = (c.list || []).concat([{ id: lid, g: g.g, it }]); made.lists.push([c.id, lid]); });
      (P.board || []).forEach((b, i) => { if (off.has('b' + i)) return; let host = ''; try { host = b.url ? new URL(b.url).hostname.replace(/^www\./, '') : ''; } catch (e) {}
        const m = b.url ? { id: uid(), kind: 'link', url: b.url, title: b.t, site: host, card: c.id, d: T(), ts: Date.now() } : { id: uid(), kind: 'note', card: c.id, note: b.t, d: T(), ts: Date.now() }; S.moments.push(m); made.moms.push(m.id); });
    }
    save(); closeSheet(true); try { haptic(); } catch (e) {}
    try { if (V.settingsOpen) closeSettings(true); if (c) openCard(c.id); else render(); } catch (e) { try { render(); } catch (e2) {} }
    const n = made.items.length;
    toast(esc(c ? L((made.cards.length ? 'Card created' : 'Added to the card') + ' · ' + n + ' steps', (made.cards.length ? 'Karta vytvořena' : 'Přidáno do karty') + ' · ' + n + ' ' + (n === 1 ? 'krok' : n > 1 && n < 5 ? 'kroky' : 'kroků')) : L('Task added', 'Úkol přidán')), { label: L('Undo', 'Zpět'), fn: () => {
      S.items = S.items.filter(i => !made.items.includes(i.id)); S.moments = S.moments.filter(m => !made.moms.includes(m.id));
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

  window.A102 = { hook, build, paint, big };
  setInterval(paint, 700);
})();
