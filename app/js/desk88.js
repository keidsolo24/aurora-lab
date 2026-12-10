/* Aurora Lab · v2088 · Calm look on the computer: a card opens in three zones.
   Left = the card itself (its colour, name and the one number that matters), middle = steps, right = data.
   Nothing new is drawn for the zones: the card's own blocks are only sorted into them. An empty card shows the panel and its guide.
   The Data block (when it goes well, done, moved) is counted by the app from what it already knows; it shows on the phone too. */
(function () {
  'use strict';
  if (window.D88) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const SUM = { nums: 1, week: 1, month: 1 };
  const RIGHT = { hist: 1, val: 1, moments: 1, note: 1, rhythm: 1, monthcal: 1, stats: 1, year: 1, history: 1, nextm: 1, people: 1 };
  const calm = () => !!(window.A3 && A3.calm && A3.calm());
  const el = (t, c) => { const e = document.createElement(t); e.className = c; return e; };

  /* ---- Data: counted from the steps the card already has ---- */
  function stats(c) {
    const its = S.items.filter(i => i.card === c.id), days = [], wd = [0, 0, 0, 0, 0, 0, 0];
    its.forEach(i => { if (i.repeat === 'monthly') Object.values(i.mDone || {}).forEach(d => days.push(d)); else if (i.repeat) (i.doneDates || []).forEach(d => days.push(d)); else if (i.done && i.doneOn) days.push(i.doneOn); });
    days.forEach(d => { const g = new Date(d + 'T12:00:00').getDay(); if (!isNaN(g)) wd[(g + 6) % 7]++; });
    const one = its.filter(i => !i.repeat), done = one.filter(i => i.done).length;
    const moved = its.reduce((n, i) => n + (i.mv || 0), 0);
    const from = (() => { const b = new Date(T() + 'T12:00:00'); b.setDate(b.getDate() - 29); return ds(b); })();
    return { n: days.length, wd, done, total: one.length, moved, last30: days.filter(d => d >= from).length, best: wd.indexOf(Math.max.apply(null, wd)) };
  }
  const WD = () => lang() === 'cs' ? ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'] : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  function dataHtml(c) {
    const s = stats(c); if (!s.n) return '';
    const mx = Math.max(1, Math.max.apply(null, s.wd)), names = WD();
    const bars = s.wd.map((n, i) => '<div class="' + (i === s.best ? 'on' : '') + '"><i style="height:' + Math.max(6, Math.round(n / mx * 100)) + '%"></i><em>' + names[i] + '</em></div>').join('');
    const second = c.type === 'project' && s.total ? [L('Done', 'Hotovo'), Math.round(s.done / s.total * 100) + ' %'] : [L('Last 30 days', 'Posledních 30 dní'), s.last30 + '×'];
    return '<div class="k88dt" data-h="' + s.n + '.' + s.moved + '.' + s.done + '.' + s.total + lang() + '" style="--c:' + c.color + '"><span class="a2-lab">Data</span><div class="k88dg">'
      + '<div class="k88t w2"><small>' + esc(L('When it goes well', 'Kdy ti to jde')) + ' · ' + esc(names[s.best]) + '</small><div class="k88bars">' + bars + '</div></div>'
      + '<div class="k88t"><small>' + esc(second[0]) + '</small><b>' + esc(second[1]) + '</b></div>'
      + '<div class="k88t"><small>' + esc(L('Moved', 'Přeneseno')) + '</small><b>' + s.moved + '×</b></div></div></div>';
  }
  function paintData(host, c, first) {
    const cur = host.querySelector('.k88dt'), h = dataHtml(c);
    if (!h) { if (cur) cur.remove(); return; }
    const key = (h.match(/data-h="([^"]*)"/) || [])[1];
    if (cur && cur.dataset.h === key) return;
    if (cur) cur.remove();
    host.insertAdjacentHTML(first ? 'afterbegin' : 'beforeend', h);
  }


  /* ---- a row of cards (one per month or period) and the Mirror over it ---- */
  const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
  const thisPer = () => T().slice(0, 7);
  const perName = p => { if (!p) return ''; const m = +p.slice(5, 7); return cap(MONF[lang() === 'cs' ? 'cs' : 'en'][m - 1] || p) + (p.slice(0, 4) !== T().slice(0, 4) ? ' ' + p.slice(2, 4) : ''); };
  const prevPer = p => { let y = +p.slice(0, 4), m = +p.slice(5, 7) - 1; if (m < 1) { m = 12; y--; } return y + '-' + String(m).padStart(2, '0'); };
  const rowOf = c => c && c.ser ? S.cards.filter(x => x.ser === c.ser).sort((a, b) => (a.per || '').localeCompare(b.per || '')) : [];
  const typeName = c => c.type === 'habit' ? L('Habit', 'Návyk') : c.type === 'month' ? L('Monthly', 'Měsíčně') : L('Project', 'Projekt');
  function perStats(c) { const s = stats(c), total = s.total + (c.car || 0); return { c, n: s.n, done: s.done, total, pct: total ? Math.round(s.done / total * 100) : null, moved: s.moved, wd: s.wd }; }
  function rowHtml(c) {
    const row = rowOf(c); if (!row.length) return '';
    return '<div class="k88s" data-h="' + row.map(x => x.id + x.per).join(',') + c.id + lang() + '"><span class="a2-lab">' + esc(L('Row', 'Řada')) + '</span><div class="k88sp">'
      + row.map(x => '<button class="' + (x.id === c.id ? 'on' : '') + '" data-a="k88Go" data-id="' + x.id + '">' + esc(perName(x.per)) + '</button>').join('')
      + '<button class="k88sm" data-a="k88Row" data-id="' + c.id + '" aria-label="' + esc(L('Row settings', 'Nastavení řady')) + '">···</button></div>'
      + (row.length > 1 ? '<button class="k88zb" data-a="k88Mir" data-id="' + c.id + '">' + esc(L('Mirror', 'Zrcadlo')) + ' ›</button>' : '<span class="k88sh">' + esc(L('The Mirror appears with the second period.', 'Zrcadlo se objeví s druhým obdobím.')) + '</span>') + '</div>';
  }
  const makeHtml = c => '<div class="k88s k88s0" data-h="0' + c.id + lang() + '"><button class="k88zb" data-a="k88Row" data-id="' + c.id + '">' + esc(L('Make a row from this card', 'Udělat z karty řadu')) + '</button></div>';
  function paintRow(host, c, where) {
    const h = c.ser ? rowHtml(c) : makeHtml(c), cur = host.querySelector(':scope > .k88s'), key = (h.match(/data-h="([^"]*)"/) || [])[1];
    if (cur && cur.dataset.h === key) return; if (cur) cur.remove();
    host.insertAdjacentHTML(where || 'beforeend', h);
  }
  function sayLocal(P) {
    const a = P[0], z = P[P.length - 1], out = [], withPct = P.filter(x => x.pct != null);
    if (withPct.length > 1) { const best = withPct.slice().sort((x, y) => y.pct - x.pct)[0]; out.push(L(perName(best.c.per) + ' went best: ' + best.pct + ' % done.', 'Nejlíp vyšel ' + perName(best.c.per).toLowerCase() + ': ' + best.pct + ' % hotovo.')); }
    if (z.moved < a.moved) out.push(L('You move fewer steps to another day than at the start.', 'Kroky přenášíš na jindy míň než na začátku.'));
    else if (z.moved > a.moved) out.push(L('You move more steps to another day than at the start.', 'Kroky přenášíš na jindy víc než na začátku.'));
    const wd = [0, 0, 0, 0, 0, 0, 0]; P.forEach(x => x.wd.forEach((n, i) => wd[i] += n)); const top = Math.max.apply(null, wd);
    if (top) out.push(L('Your strongest day is ' + WD()[wd.indexOf(top)] + '.', 'Nejsilnější den je ' + WD()[wd.indexOf(top)] + '.'));
    return out;
  }
  function factsText(P) { return 'Card row "' + P[0].c.name + '" by period:\n' + P.map(x => perName(x.c.per) + ': done ' + x.done + ' of ' + x.total + ' steps' + (x.pct != null ? ' (' + x.pct + ' %)' : '') + ', moved to another day ' + x.moved + ' times, completions by weekday Mon..Sun ' + x.wd.join(',')).join('\n'); }
  let SAID = null;
  function mirrorHtml(c, inSheet) {
    const P = rowOf(c).map(perStats); if (P.length < 2) return '';
    const a = P[0], z = P[P.length - 1], names = WD();
    const wd = [0, 0, 0, 0, 0, 0, 0]; P.forEach(x => x.wd.forEach((n, i) => wd[i] += n)); const top = Math.max.apply(null, wd);
    const dp = a.pct != null && z.pct != null ? z.pct - a.pct : null, dn = z.done - a.done;
    const tile = (lab, big, sub, cls) => '<div class="k88t"><small>' + esc(lab) + '</small><b class="' + (cls || '') + '">' + big + '</b><small>' + esc(sub) + '</small></div>';
    const tiles = tile(L('Done', 'Dokončeno'), dp != null ? (dp > 0 ? '+' : dp < 0 ? '−' : '') + Math.abs(dp) + ' %' : (dn > 0 ? '+' : dn < 0 ? '−' : '') + Math.abs(dn), perName(a.c.per).toLowerCase() + ' → ' + perName(z.c.per).toLowerCase(), dp > 0 || (dp == null && dn > 0) ? 'up' : '')
      + tile(L('Moving', 'Přenášení'), a.moved + ' → ' + z.moved, L('steps to another day', 'kroků na jindy'), z.moved < a.moved ? 'up' : '')
      + tile(L('Strongest day', 'Nejsilnější den'), top ? esc(names[wd.indexOf(top)]) : '–', L('over the whole row', 'za celou řadu'));
    const per = P.map(x => { const mx = Math.max(1, Math.max.apply(null, x.wd)); return '<button class="k88p' + (x.c.id === c.id ? ' on' : '') + '" data-a="k88Go" data-id="' + x.c.id + '"><span class="k88ph"><b>' + esc(perName(x.c.per)) + '</b><small>' + x.done + '/' + x.total + '</small></span>'
      + '<span class="k88pf"><i style="height:' + (x.pct != null ? x.pct : x.n ? 100 : 0) + '%"></i></span><b class="k88pn">' + (x.pct != null ? x.pct + ' %' : x.n + '×') + '</b>'
      + '<span class="k88pm"><small>' + esc(L('Moved', 'Přeneseno')) + '</small><b>' + x.moved + '×</b></span><span class="k88pd">' + x.wd.map(n => '<i style="opacity:' + (.18 + .82 * n / mx).toFixed(2) + '"></i>').join('') + '</span></button>'; }).join('');
    const key = c.ser + P.map(x => x.done + '.' + x.total + '.' + x.moved).join('|'), ai = SAID && SAID.k === key ? SAID.lines : null, lines = ai || sayLocal(P);
    const can = !!(window.A75 && A75.can && A75.can('say')), plus = !!(window.PLUS && PLUS.on && PLUS.on());
    const orbH = '<i class="px-orb"></i>';
    const say = '<div class="k88o">' + orbH + '<div><b>' + esc(L('What follows from it', 'Co z toho plyne')) + (plus ? '<em>Plus</em>' : '') + '</b>' + lines.map(x => '<p>' + esc(x) + '</p>').join('')
      + '<small>' + esc(ai ? L('Written by AI only from the numbers Aurora counted.', 'Napsala AI jen z čísel, která Aurora spočítala.') : L('Aurora counts the numbers herself.', 'Čísla počítá Aurora sama.')) + '</small>'
      + (can && !ai ? '<button class="k88ob" data-a="k88Ask" data-id="' + c.id + '">' + esc(L('Ask the orb', 'Zeptat se orbu')) + '</button>' : '') + '</div></div>';
    return '<div class="k88m' + (inSheet ? ' ins' : '') + '" data-h="' + key + (ai ? 'a' : '') + c.id + lang() + '" style="--c:' + c.color + '"><div class="k88mh"><span class="a2-lab">' + esc(L('Mirror', 'Zrcadlo') + ' · ' + perName(a.c.per).toLowerCase() + L(' to ', ' až ') + perName(z.c.per).toLowerCase()) + '</span>'
      + (inSheet ? '' : '<button class="k88mx" data-a="k88MirX">' + esc(L('Back to steps', 'Zpět na kroky')) + '</button>') + '</div><div class="k88m3">' + tiles + '</div><div class="k88mp">' + per + '</div>' + say + '</div>';
  }
  const isDesk = () => typeof DESK !== 'undefined' && DESK.on;
  const rer = () => { try { if (isDesk()) deskRender(); else render(); } catch (e) {} };
  function showMirror(c) {
    if (isDesk()) { V.k88mir = c.ser; zones(); return; }
    openSheet({ title: L('Mirror', 'Zrcadlo'), cls: 'r7sheet', right: '', body: '<div class="p7s k88msh">' + mirrorHtml(c, true) + '</div>' });
  }
  function reMirror(c) { if (isDesk()) zones(); else { const b = document.querySelector('#sheet .k88msh'); if (b) b.innerHTML = mirrorHtml(c, true); } }
  function unlink(c) { rowOf(c).forEach(x => { delete x.ser; delete x.per; delete x.serOld; delete x.serAuto; }); V.k88mir = null; save(); }
  function rowSheet(c) {
    const row = rowOf(c), auto = row.length && row[row.length - 1].serAuto;
    const r = (act, b, sub, cls) => '<button class="k88r' + (cls || '') + '" data-a="' + act + '" data-id="' + c.id + '"><b>' + esc(b) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>';
    const body = !c.ser
      ? (c.type === 'project' ? r('k88Auto', L('Repeat every month', 'Opakovat každý měsíc'), L('Aurora starts the next period herself and links them.', 'Aurora založí další období sama a spojí je.'), ' p') : '')
        + r('k88Pick', L('Link to a card…', 'Navázat na kartu…'), L('You pick the previous card yourself. It tucks under this one.', 'Vybereš předchozí kartu ručně. Schová se pod tuhle.'), c.type === 'project' ? '' : ' p')
      : (c.type === 'project' ? r('k88Auto', auto ? L('Stop repeating every month', 'Přestat opakovat každý měsíc') : L('Repeat every month', 'Opakovat každý měsíc'), auto ? L('The row stays, new periods you add yourself.', 'Řada zůstane, další období přidáš sám.') : L('Aurora starts the next period herself.', 'Aurora založí další období sama.')) : '')
        + r('k88Pick', L('Add an earlier card…', 'Přidat starší kartu…'), L('It joins the row as a previous period.', 'Zařadí se do řady jako předchozí období.'))
        + r('k88Un', L('Unlink the row', 'Rozpojit řadu'), L('Every card stands alone again. Nothing is deleted.', 'Každá karta bude zase sama. Nic se nesmaže.'));
    openSheet({ title: c.ser ? L('Row', 'Řada') : L('Make a row from this card', 'Udělat z karty řadu'), cls: 'r7sheet', right: '', body: '<div class="p7s k88rs">' + body + '</div>' });
  }
  function pickSheet(c) {
    const list = S.cards.filter(x => x.id !== c.id && x.type === c.type && !x.team && (!x.ser || x.ser !== c.ser));
    const body = list.length ? list.map(x => '<button class="k88r" data-a="k88Link" data-id="' + c.id + '" data-p="' + x.id + '"><b><i class="k88dot" style="background:' + x.color + '"></i>' + esc(x.name) + '</b><small>' + esc(x.ser ? L('already in a row', 'už je v řadě') + ' · ' + perName(x.per) : typeName(x)) + '</small></button>').join('')
      : '<div class="p7ans q">' + esc(L('There is no other card of this kind yet.', 'Zatím tu není jiná karta stejného druhu.')) + '</div>';
    openSheet({ title: L('Previous card', 'Předchozí karta'), cls: 'r7sheet', right: '', body: '<div class="p7s k88rs">' + body + '</div>' });
  }
  function link(c, p) {
    if (p.ser && !c.ser) { c.ser = p.ser; } else if (!c.ser) c.ser = uid();
    if (!c.per) c.per = thisPer();
    const mine = p.ser && p.ser !== c.ser ? S.cards.filter(x => x.ser === p.ser) : [p];
    mine.sort((a, b) => (b.per || b.created || '').localeCompare(a.per || a.created || ''));
    const used = new Set(S.cards.filter(x => x.ser === c.ser).map(x => x.per));
    let at = [...used].sort()[0] || c.per;
    mine.forEach(x => { x.ser = c.ser; let want = x.per || (x.created || '').slice(0, 7) || prevPer(at); while (used.has(want) || want >= at) want = prevPer(want < at ? want : at); x.per = want; used.add(want); at = want; x.serOld = 1; delete x.serAuto; });
    const row = rowOf(c); row.forEach((x, i) => { if (i === row.length - 1) delete x.serOld; else x.serOld = 1; });
    save();
  }
  /* a new month: a repeating row gets its next card by itself */
  function roll() {
    try {
      const now = thisPer(), seen = {}; let made = null, from = null;
      S.cards.slice().forEach(c => { if (!c.ser || seen[c.ser]) return; seen[c.ser] = 1; const row = rowOf(c), last = row[row.length - 1]; if (!last || !last.serAuto || !last.per || last.per >= now) return;
        const n = { id: uid(), name: last.name, type: last.type, color: last.color, deadline: null, note: '', created: T(), ser: last.ser, per: now, serAuto: 1 };
        ['goal', 'blocks', 'border', 'bsize', 'win', 'hview', 'bgImg'].forEach(k => { if (last[k] != null) n[k] = JSON.parse(JSON.stringify(last[k])); });
        last.serOld = 1; delete last.serAuto; S.cards.splice(S.cards.indexOf(last) + 1, 0, n); made = n; from = last; });
      if (!made) return; save(); rer();
      const open = S.items.filter(i => i.card === from.id && !i.repeat && !i.done);
      toast(esc(L('New period: ', 'Nové období: ') + made.name + ' · ' + perName(made.per)), open.length ? { label: L('Bring ' + open.length + ' open', 'Převzít ' + open.length + ' otevřené'), fn: () => { open.forEach(i => { i.card = made.id; }); from.car = (from.car || 0) + open.length; save(); rer(); } } : undefined);
    } catch (e) { console.error(e); }
  }
  ACT.k88Go = el => { const c = cardById(el.dataset.id); if (!c) return; try { closeSheet(true); } catch (e) {} if (c.id === V.card) { V.k88mir = null; zones(); return; } const keep = V.k88mir; try { haptic(); } catch (e) {} openCard(c.id); V.k88mir = keep && isDesk() ? null : null; };
  ACT.k88Row = el => { const c = cardById(el.dataset.id); if (c) rowSheet(c); };
  ACT.k88Pick = el => { const c = cardById(el.dataset.id); if (c) pickSheet(c); };
  ACT.k88Auto = el => { const c = cardById(el.dataset.id); if (!c) return; closeSheet(true);
    if (!c.ser) { c.ser = uid(); c.per = thisPer(); c.serAuto = 1; save(); rer(); return toast(esc(L('It is a row now. Next month Aurora starts the next card.', 'Je z ní řada. Příští měsíc Aurora založí další kartu.')), { label: t('undo'), fn: () => { unlink(c); rer(); } }); }
    const row = rowOf(c), last = row[row.length - 1], on = !last.serAuto; row.forEach(x => delete x.serAuto); if (on) last.serAuto = 1; save(); rer(); toast(esc(on ? L('The row repeats every month.', 'Řada se opakuje každý měsíc.') : L('The row no longer repeats.', 'Řada se už neopakuje.'))); };
  ACT.k88Link = el => { const c = cardById(el.dataset.id), p = cardById(el.dataset.p); if (!c || !p) return; const snap = JSON.stringify(S.cards.map(x => [x.id, x.ser || null, x.per || null, x.serOld || null, x.serAuto || null]));
    closeSheet(true); link(c, p); rer();
    toast(esc(L('Linked: ', 'Spojeno: ') + p.name + ' → ' + c.name), { label: t('undo'), fn: () => { JSON.parse(snap).forEach(a => { const x = cardById(a[0]); if (!x) return; ['ser', 'per', 'serOld', 'serAuto'].forEach((k, i) => { if (a[i + 1] == null) delete x[k]; else x[k] = a[i + 1]; }); }); save(); rer(); } }); };
  ACT.k88Un = el => { const c = cardById(el.dataset.id); if (!c) return; closeSheet(true); unlink(c); rer(); toast(esc(L('The row is unlinked. All cards are back in Spaces.', 'Řada je rozpojená. Všechny karty jsou zpět ve Spaces.'))); };
  ACT.k88Mir = el => { const c = cardById(el.dataset.id); if (c) { try { haptic(); } catch (e) {} showMirror(c); } };
  ACT.k88MirX = () => { V.k88mir = null; zones(); };
  ACT.k88Ask = async el => { const c = cardById(el.dataset.id); if (!c || !window.A75) return; const P = rowOf(c).map(perStats); if (P.length < 2) return;
    const go = async () => { const b = document.querySelector('.k88ob'); if (b) { b.disabled = true; b.textContent = L('Writing…', 'Píšu…'); }
      const j = await A75.say('retro', factsText(P)); if (j.err || !j.lines || !j.lines.length) { if (b) { b.disabled = false; b.textContent = L('Ask the orb', 'Zeptat se orbu'); } return toast(esc(j.err || L('It did not work this time.', 'Tentokrát to nevyšlo.'))); }
      SAID = { k: c.ser + P.map(x => x.done + '.' + x.total + '.' + x.moved).join('|'), lines: j.lines.slice(0, 4) }; reMirror(c); };
    const w = window.PLUS && PLUS.on() ? PLUS.check('say') : ''; if (w) return PLUS.offer(w, 'say', go); go(); };

  /* ---- zones on the computer ---- */
  let busy = false;
  function zones() {
    if (busy || typeof S === 'undefined' || !S || !S.cards) return; busy = true;
    try {
      if (window.A3 && A3.calmSync) A3.calmSync(); /* the look follows the data even when they are swapped after the start (sample, restore, sync) */
      /* v2090 · phone bar: Settings is the last icon in the bar, the orb stands on its own to the right */
      const bar = document.querySelector('#nav .bar');
      if (bar && calm() && !bar.querySelector('.k90set')) bar.insertAdjacentHTML('beforeend', '<button class="tab k90set" data-a="openSettings" aria-label="' + esc(t('settings')) + '">' + ico('gear', 22, 1.9) + '</button>');
      const gs = bar && bar.querySelector('.k90set'); if (gs) { const on = !!V.settingsOpen; if (gs.classList.contains('on') !== on) gs.classList.toggle('on', on); }
      const m = document.getElementById('dCardMain'), c = V.card && cardById(V.card);
      const on = !!(calm() && m && c && typeof DESK !== 'undefined' && DESK.on && V.blkEdit !== c.id);
      document.body.classList.toggle('k88card', on);
      if (on) {
        let a = m.querySelector(':scope > .k88a'), z = m.querySelector(':scope > .k88z');
        if (!a) {
          const tit = m.querySelector(':scope > .a3ctit'); if (!tit) return;
          a = el('aside', 'k88a'); z = el('div', 'p7d2 k88z'); z.dataset.card = c.id;
          const b = el('div', 'k88b'), d = el('div', 'k88d'); z.appendChild(b); z.appendChild(d);
          const blocks = [...m.querySelectorAll('.a3bk[data-bk]')];
          const rest = [...m.children].filter(x => x !== tit && x.tagName !== 'I' && !x.classList.contains('p7lnks') && !x.classList.contains('a3bg') && !x.classList.contains('p7d2'));
          const old = [...m.querySelectorAll(':scope > .a3bg, :scope > .p7d2')];
          const tb = el('div', 'k88tb'); tb.innerHTML = '<button class="a2-icon" data-a="closeCard" aria-label="' + esc(L('Back', 'Zpět')) + '">' + ico('back', 20, 2.2) + '</button>';
          a.appendChild(tb); a.appendChild(tit);
          rest.forEach(x => b.appendChild(x));
          blocks.forEach(x => { const k = x.dataset.bk; (SUM[k] ? a : RIGHT[k] ? d : b).appendChild(x); });
          old.forEach(x => x.remove());
          m.insertBefore(z, m.firstChild); m.insertBefore(a, z);
          m.style.setProperty('--cc', c.color);
        }
        const lk = m.querySelector(':scope > .p7lnks'); if (lk) a.appendChild(lk);
        if (!c.team) paintRow(a, c);
        const d = z.querySelector(':scope > .k88d'); paintData(d, c, true);
        const mir = !!(c.ser && V.k88mir === c.ser && rowOf(c).length > 1), curM = m.querySelector(':scope > .k88m');
        if (mir) { const h = mirrorHtml(c, false), key = (h.match(/data-h="([^"]*)"/) || [])[1]; if (!curM || curM.dataset.h !== key) { if (curM) curM.remove(); z.insertAdjacentHTML('afterend', h); } } else if (curM) curM.remove();
        m.classList.toggle('k88mir', mir);
        m.classList.toggle('k88nod', !mir && !d.children.length);
      }
      /* phone: the same Data block closes the card */
      const p = document.getElementById('s-card'), pc = V.card && cardById(V.card);
      if (p && pc && calm() && !isDesk() && V.blkEdit !== pc.id) { const bg = p.querySelector('.a3bg'); if (bg && !p.querySelector('.k7e')) paintData(bg, pc, false);
        const hd = p.querySelector('.a3card > .a3cti'); if (hd && !pc.team) { if (pc.ser) { paintRow(hd, pc); const f = hd.querySelector(':scope > .f87'), r = hd.querySelector(':scope > .k88s'); if (f && r && (f.compareDocumentPosition(r) & 2)) hd.appendChild(r); } else { const old = hd.querySelector(':scope > .k88s'); if (old) old.remove(); const host = p.querySelector('.a3card'); if (host && bg) { let w = host.querySelector(':scope > .k88lk'); if (!w) { w = el('div', 'k88lk'); (host.querySelector(':scope > .p7lnks') || bg).after(w); } paintRow(w, pc); } } }
        if (pc.ser) { const w = p.querySelector('.k88lk'); if (w) w.remove(); } }
      /* the period sits in the kicker: PROJECT · DECEMBER */
      [m, p].forEach(r => { const cc = r && V.card && cardById(V.card); if (!cc) return; const k = r.querySelector('.a3kk > span:last-child'); if (!k) return; const want = cc.ser && cc.per ? typeName(cc) + ' · ' + perName(cc.per) : k.textContent.replace(/\s*·\s*$/, ''); if (k.textContent !== want) k.textContent = want; });
      if (m) { const b = m.querySelector('.k88a .a3ctit > b'); if (b) b.classList.toggle('lg', b.textContent.length > 16); }
    } catch (e) { console.error(e); } finally { busy = false; }
  }

  function start() {
    if (typeof S === 'undefined' || !S || typeof ACT === 'undefined' || !window.A3) return setTimeout(start, 300);
    let raf = 0; const kick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; zones(); }); };
    new MutationObserver(kick).observe(document.body, { childList: true, subtree: true });
    kick(); setTimeout(roll, 1800);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) roll(); });
  }
  window.D88 = { zones, stats, roll, rowOf, link };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
