/* Aurora Lab · v2070 · three pillars
   1. AI proposes before it builds: one sentence → what Aurora understood → a preview card → Build / Edit / 2 cards.
      A card can be "for two" (an invite follows) and can carry a Food track (daily yes/no, photo when you want).
   2. Add-ons: the 4th tile of New card. Connectors (where Aurora reads data from) and Skills (what it does for you).
   3. Studio Edit: a short series of questions instead of a free brief, Publish (preview only) and a Content block.
   Things that do not run yet are marked "Preview" in the app. */
(function () {
  const L = (en, cs) => (lang() === 'cs' ? cs : en);
  const deacc = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const desk = () => typeof DESK !== 'undefined' && DESK.on;
  const rer = () => { try { render(); } catch (e) {} try { if (desk() && typeof deskRender === 'function') deskRender(); } catch (e) {} try { if (V.card && window.LABX && LABX.repaintCard) LABX.repaintCard(V.card); else if (V.card && typeof renderCard === 'function' && !desk()) renderCard(); } catch (e) {} };

  /* ---------- tracks: a Food item ticks per person but never counts as a habit day ---------- */
  const trk = i => !!(i && i.track);
  document.addEventListener('DOMContentLoaded', () => {
    if (typeof itemsOn === 'function') { const f = itemsOn; itemsOn = function (d) { return f(d).filter(i => !trk(i)); }; }
    if (typeof cardItems === 'function') { const f = cardItems; cardItems = function (id) { return f(id).filter(i => !trk(i)); }; }
    if (typeof cardDaySet === 'function') cardDaySet = function (cardId) { const s = new Set(); for (const i of S.items) { if (i.card !== cardId || trk(i)) continue; if (i.repeat === 'monthly') Object.values(i.mDone || {}).forEach(x => s.add(x)); else if (i.repeat) (i.doneDates || []).forEach(x => s.add(x)); else if (i.done && i.doneOn) s.add(i.doneOn); } return s; };
    if (typeof memberDaySet === 'function') { const f = memberDaySet; memberDaySet = function (cardId, memId) { if (typeof meId === 'function' && memId === meId()) return cardDaySet(cardId); const s = new Set(); for (const i of S.items) { if (i.card !== cardId || trk(i)) continue; if (typeof isTeam === 'function' && isTeam(i)) { if (i.done && i.doneOn && i.doneBy === memId) s.add(i.doneOn); continue; } const b = (i._by || {})[memId]; if (!b) continue; if (i.repeat) (b.doneDates || []).forEach(x => s.add(x)); else if (b.done && b.doneOn) s.add(b.doneOn); } return s; }; void f; }
  });
  const foodItem = c => S.items.find(i => i.card === c.id && i.track === 'food');

  /* ---------- 1 · AI proposes ---------- */
  const TWO = /\b(s|se)\s+(holkou|pritelkyni|partnerkou|zenou|manzelkou|klukem|pritelem|partnerem|muzem|manzelem|kamaradem|kamaradkou|mamou|mamkou|tatou|bratrem|brachou|segrou|sestrou|ni|nim)\b|\bspolu\b|\bve dvou\b|\bpro dva\b|\btogether\b|\bwith (my|her|him)\b|\bfor two\b/;
  const KIND = [
    [/pohyb|sport|beh|behat|cvic|gym|fitko|posil|trenink|move|movement|run|workout|exercise|kolo|plav/, 'move', ['Movement', 'Pohyb']],
    [/jidl|jist|strav|food|eat|vareni|varit/, 'food', ['Food', 'Jídlo']],
    [/span|spat|sleep/, 'day', ['Sleep', 'Spánek']],
    [/vod[auy]|water|pit/, 'day', ['Water', 'Voda']],
    [/cten|cist|knih|read/, 'habit', ['Reading', 'Čtení']],
    [/medit|jog/, 'habit', ['Meditation', 'Meditace']]
  ];
  function understand(text) {
    const raw = String(text || '').trim(), d = deacc(raw);
    const wantsCard = /track|sledov|zapisov|karta|card|navyk|habit|chci .*(kazdy|tydne|denne|spolu|s )|budem|budeme|want to (track|keep)/.test(d);
    const two = TWO.test(d);
    const things = []; KIND.forEach(([re, k, n]) => { if (re.test(d) && !things.some(x => x.n[0] === n[0])) things.push({ k, n }); });
    if (!wantsCard && !(two && things.length) && things.length < 2) return null;
    if (!things.length) return null;
    const q = window.QUICK ? QUICK.read(raw) : { goal: null };
    const goal = q.type === 'habit' && q.goal ? q.goal : 3;
    return { raw, two, things, goal };
  }
  const nameOf = th => th.map(x => L(x.n[0], x.n[1])).join(' & ');
  function lineOf(x, g) {
    if (x.k === 'food') return L('Food: every day “ate well”, a photo when you want', 'Jídlo: denně „jedl jsem dobře“, fotka když chceš');
    if (x.k === 'day') return L(x.n[0] + ': every day', x.n[1] + ': každý den');
    return L(x.n[0] + ': ' + g + '× a week', x.n[1] + ': ' + g + '× týdně') + (W.two ? L(' each, you see each other', ' každý, vidíte se navzájem') : '');
  }
  let W = null;
  function propose(text) {
    const u = understand(text); if (!u) return false; W = u;
    const g = u.goal, main = u.things.filter(x => x.k !== 'food'), food = u.things.some(x => x.k === 'food');
    const chips = (u.two ? [L('you two', 'vy dva')] : []).concat(u.things.map(x => L(x.n[0], x.n[1]).toLowerCase()));
    const av = '<span class="p5av"><i>' + esc((S.name || 'J').charAt(0).toUpperCase()) + '</i>' + (u.two ? '<i class="b">+</i>' : '') + '</span>';
    const lines = u.things.map(x => '<div class="p5ln"><i>' + (x.k === 'food' ? '◐' : '↻') + '</i><span>' + esc(lineOf(x, g)) + '</span></div>').join('') + (u.two ? '<div class="p5ln"><i>★</i><span>' + esc(L('A shared streak: it holds only when you both make it', 'Společný streak: drží, jen když to splníte oba')) + '</span></div>' : '');
    const two = u.things.length > 1;
    openSheet({ title: L('Aurora understood', 'Aurora pochopila'), leftLabel: L('Back', 'Zpět'), right: L('Build', 'Postavit'), cls: 'p5sh',
      body: '<div class="p5ch">' + chips.map(c => '<span>' + esc(c) + '</span>').join('') + '</div>'
        + '<div class="p5pv"><div class="p5h"><b>' + esc(nameOf(u.things)) + '</b>' + av + '</div>' + lines + '</div>'
        + '<div class="p5row"><button class="pbtn ghost press" id="p5Ed">' + esc(L('Edit', 'Upravit')) + '</button>' + (two ? '<button class="pbtn ghost press" id="p5Two">' + esc(L(u.things.length + ' cards instead of 1', u.things.length + ' karty místo 1')) + '</button>' : '') + '</div>'
        + '<p class="p5ft">' + esc(L('Nothing is built until you tap Build.', 'Nic se nepostaví, dokud neťukneš Postavit.')) + '</p>',
      mount: el => {
        el.querySelector('#p5Ed').onclick = () => { closeSheet(true); setTimeout(() => window.QUICK && QUICK.card(nameOf(u.things) + (g ? ' ' + g + '× týdně' : '')), 300); };
        const t2 = el.querySelector('#p5Two'); if (t2) t2.onclick = () => { closeSheet(true); build(u, true); };
      },
      onSave: () => { closeSheet(true); build(u, false); } });
    void main; void food;
    return true;
  }
  function mkCard(name, goal, extra) {
    const c = Object.assign({ id: uid(), name, type: 'habit', color: COLORS[S.cards.length % COLORS.length], deadline: null, note: '', created: T(), goal }, extra || {});
    S.cards.push(c); return c;
  }
  function addFood(c) { c.food = true; S.items.push({ id: uid(), t: L('Ate well today', 'Dnes jsem jedl dobře'), card: c.id, created: T(), date: T(), repeat: 'daily', track: 'food' }); }
  function build(u, split) {
    const made = [];
    if (split) u.things.forEach(x => { const c = mkCard(L(x.n[0], x.n[1]), x.k === 'move' || x.k === 'habit' ? u.goal : 7, u.two ? { duo: true } : null); if (x.k === 'food') { c.goal = 7; addFood(c); } made.push(c); });
    else { const moves = u.things.filter(x => x.k !== 'food'); const c = mkCard(nameOf(u.things), moves.length ? (moves.every(x => x.k === 'day') ? 7 : u.goal) : 7, u.two ? { duo: true } : null); if (u.things.some(x => x.k === 'food')) addFood(c); made.push(c); }
    save(); haptic(); rer();
    toast(esc(made.length > 1 ? L(made.length + ' cards built', 'Postaveno ' + made.length + ' karet') : L('Card built', 'Karta je postavená')), { label: L('Undo', 'Vrátit'), fn: () => { const ids = made.map(c => c.id); S.cards = S.cards.filter(c => !ids.includes(c.id)); S.items = S.items.filter(i => !ids.includes(i.card)); save(); if (V.card && ids.includes(V.card) && typeof closeCard === 'function') closeCard(); rer(); } });
    setTimeout(() => { openCard(made[0].id); if (u.two && ACT.spInvite) setTimeout(() => ACT.spInvite({ dataset: { id: made[0].id } }), 650); }, 320);
  }

  /* ---------- card blocks: Together (waiting for the second person) and Food ---------- */
  function duoBlk(c) {
    if (!c.duo || c.sh) return '';
    const me = (S.name || 'J').charAt(0).toUpperCase(), wd = typeof habitWeek === 'function' ? habitWeek(c.id) : [], td = dow(T());
    const row = (ini, cls, cells, lab) => '<div class="p5pr"><span class="p5who ' + cls + '">' + esc(ini) + '</span>' + cells + '<b>' + esc(lab) + '</b></div>';
    const mine = '<span class="p5d">' + [0, 1, 2, 3, 4, 5, 6].map(k => '<i class="' + (wd[k] ? 'on' : '') + (k === td ? ' td' : '') + '"></i>').join('') + '</span>';
    return '<div class="a2-glass a2-in p5duo"><span class="a2-lab">' + esc(L('Together', 'Spolu')) + '</span>'
      + row(me, '', mine, wd.filter(Boolean).length + '/' + goalOf(c))
      + row('+', 'b', '<span class="p5wait">' + esc(L('waiting for your partner', 'čeká se na druhého')) + '</span>', '')
      + '<button class="a2-btn p5inv" data-a="spInvite" data-id="' + c.id + '">' + esc(L('Invite', 'Pozvat')) + '</button></div>';
  }
  function foodBlk(c) {
    const i = foodItem(c); if (!i) return '';
    const d = T(), me = (S.name || 'J').charAt(0).toUpperCase(), on = isDone(i, d);
    let others = [];
    try { const ch = c.sh && typeof chOfCard === 'function' ? chOfCard(c) : null; if (ch) others = members(ch).filter(m => !m.me).map(m => ({ ini: m.ini, col: m.color, on: doneBy(i, d, m.id) })); } catch (e) {}
    const wk = typeof weekDays === 'function' ? weekDays(d) : []; const n = wk.filter(x => isDone(i, x)).length;
    const mc = typeof cardMoments === 'function' ? cardMoments(c.id).length : 0;
    return '<div class="a2-glass a2-in p5food"><div class="p5fh"><span class="a2-lab">' + esc(L('Food · today', 'Jídlo · dnes')) + '</span><span class="a2-t3">' + esc(L(n + ' of 7 days this week', n + ' ze 7 dní tento týden')) + '</span></div>'
      + '<div class="p5yn"><button class="p5y' + (on ? ' ok' : '') + '" data-a="p5Food" data-id="' + c.id + '"><span class="p5who">' + esc(me) + '</span>' + esc(on ? L('ate well ✓', 'dnes dobře ✓') : L('tap when yes', 'ťukni, až ano')) + '</button>'
      + others.map(o => '<span class="p5y' + (o.on ? ' ok' : '') + '"><span class="p5who" style="background:' + o.col + '">' + esc(o.ini) + '</span>' + esc(o.on ? L('ate well ✓', 'dnes dobře ✓') : L('not yet', 'ještě ne')) + '</span>').join('')
      + (c.duo && !c.sh ? '<span class="p5y"><span class="p5who b">+</span>' + esc(L('waiting', 'čeká')) + '</span>' : '') + '</div>'
      + '<button class="p5ph press" data-a="p5FoodPh" data-id="' + c.id + '">' + ico('plus', 14, 2.4) + esc(L('Photo of the meal', 'Fotka jídla')) + (mc ? ' · ' + mc + ' ' + esc(L('in Moments', 'v Moments')) : '') + '</button></div>';
  }
  ACT.p5Food = el => { const c = cardById(el.dataset.id); const i = c && foodItem(c); if (!i) return; const v = !isDone(i, T()); setDone(i, T(), v); haptic(); rer(); };
  ACT.p5FoodPh = el => openAdd({ card: el.dataset.id, mode: 'note' });

  /* ---------- 2 · Add-ons ---------- */
  /* v2113: inside the iPhone app the own-automation rows (they open the owner's DLC page) stay hidden */
  const natHide = () => !!window.NATIVE && !document.documentElement.classList.contains('ndev');
  const CON = () => [
    ['sheet', 'G', '#1f9d55', 'Google Sheets', L('tables, schedules', 'tabulky, rozpisy'), 'link', 'docs.google.com/spreadsheets/…'],
    ['yt', 'Y', '#e0342b', 'YouTube', L('views, subscribers', 'zhlédnutí, odběry'), 'link', 'youtube.com/@…'],
    ['cal', 'C', '#3b7de0', 'Google Calendar', L('events in Plan', 'události v Planu'), 'link', 'calendar.google.com/…'],
    /* v2113: Keiro is Matej's own tool, so it shows only where it is switched on */
    ...(window.KCFG && KCFG().on ? [['keiro', 'K', '#8b6cf0', 'Keiro', L('your automation', 'tvůj automat'), 'own']] : []),
    ['make', 'M', '#7a4dff', 'Make / n8n', L('your own address', 'vlastní adresa'), 'own'],
    ['ig', 'I', '#d6408f', 'Instagram', L('followers, reach', 'sledující, dosah'), 'soon'],
    ['tt', 'T', '#111', 'TikTok', L('videos, reach', 'videa, dosah'), 'soon'],
    ['strava', 'R', '#f26322', 'Strava', L('runs, km', 'běhy, km'), 'soon'],
    ['notion', 'N', '#444', 'Notion', L('databases, tasks', 'databáze, úkoly'), 'soon']].filter(x => !((x[5] === 'own' || x[5] === 'soon') && natHide()));
  const SKI = () => [['edit', '✂', '#2b8f9b', 'Edit', L('cut, captions, sounds, graphics', 'střih, titulky, zvuky, grafika'), 'Plus']];
  let AO = 'con';
  function addOns(tab) {
    if (tab) AO = tab;
    const tag = k => k === 'soon' ? '<span class="p5tg">' + esc(L('soon', 'brzy')) + '</span>' : k === 'own' ? '<span class="p5tg fr">' + esc(L('works', 'funguje')) + '</span>' : '<span class="p5tg fr">' + esc(L('link', 'odkaz')) + '</span>';
    const con = '<div class="fld in big lkf"><input id="p5Url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="' + esc(L('Paste a link · Aurora recognises it', 'Vlož odkaz · Aurora pozná, co to je')) + '"></div>'
      + '<div class="p5list">' + CON().map(x => '<button class="p5it press' + (x[5] === 'soon' ? ' off' : '') + '" data-k="' + x[0] + '"><i style="background:' + x[2] + '">' + x[1] + '</i><span><b>' + esc(x[3]) + '</b><small>' + esc(x[4]) + '</small></span>' + tag(x[5]) + '</button>').join('') + '</div>';
    const ski = '<div class="p5list">' + SKI().map(x => '<button class="p5it press" data-s="' + x[0] + '"><i style="background:' + x[2] + '">' + x[1] + '</i><span><b>' + esc(x[3]) + '</b><small>' + esc(x[4]) + '</small></span><span class="p5tg pl">' + x[5] + '</span></button>').join('') + '</div><p class="p5ft">' + esc(L('More skills will land here.', 'Další skilly přibudou sem.')) + '</p>';
    openSheet({ title: L('Add-ons', 'Doplňky'), leftLabel: L('Close', 'Zavřít'), cls: 'p5sh p5ao',
      body: '<div class="p5seg"><button data-t="con" class="' + (AO === 'con' ? 'on' : '') + '">' + esc(L('Connectors', 'Napojení')) + '</button><button data-t="ski" class="' + (AO === 'ski' ? 'on' : '') + '">' + esc(L('Skills', 'Skilly')) + '</button></div><div id="p5AoB">' + (AO === 'con' ? con : ski) + '</div>',
      mount: el => {
        el.querySelectorAll('.p5seg button').forEach(b => b.onclick = () => { AO = b.dataset.t; el.querySelectorAll('.p5seg button').forEach(x => x.classList.toggle('on', x === b)); el.querySelector('#p5AoB').innerHTML = AO === 'con' ? con : ski; wire(el); haptic(); });
        wire(el);
      } });
  }
  function toLink(v) { closeSheet(true); setTimeout(() => { if (!ACT.srcLink) return; ACT.srcLink(); setTimeout(() => { const i = $('#lkUrl'); if (i) { i.value = v || ''; i.dispatchEvent(new Event('input')); i.focus(); } }, 380); }, 300); }
  function wire(el) {
    const u = el.querySelector('#p5Url'); if (u) u.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); toLink(u.value.trim()); } });
    if (u) u.addEventListener('paste', () => setTimeout(() => { if (u.value.trim()) toLink(u.value.trim()); }, 30));
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const x = CON().find(y => y[0] === b.dataset.k);
      if (x[5] === 'soon') { try { const w = JSON.parse(localStorage.getItem('srcWant') || '[]'); w.push({ k: x[0], at: Date.now() }); localStorage.setItem('srcWant', JSON.stringify(w.slice(-50))); } catch (e) {} toast(esc(L(x[3] + ' comes later · noted that you want it', x[3] + ' přijde později · zapsáno, že ho chceš'))); return; }
      if (x[5] === 'own') { closeSheet(true); setTimeout(() => ACT.srcAdv && ACT.srcAdv(), 300); return; }
      toLink(''); setTimeout(() => { const i = $('#lkUrl'); if (i) i.placeholder = x[6]; }, 720); });
    el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => skill());
  }
  function skill() {
    openSheet({ title: 'Edit', leftLabel: L('Back', 'Zpět'), right: L('Open', 'Otevřít'), cls: 'p5sh',
      body: '<div class="p5it big"><i style="background:#2b8f9b">✂</i><span><b>Edit</b><small>' + esc(L('video in, reel out', 'video dovnitř, reel ven')) + '</small></span><span class="p5tg pl">Plus</span></div>'
        + '<div class="p5kv"><span>' + esc(L('What it does', 'Co udělá')) + '</span><b>' + esc(L('cut, captions, sounds, graphics', 'střih, titulky, zvuky, grafika')) + '</b></div>'
        + '<div class="p5kv"><span>' + esc(L('Limit', 'Limit')) + '</span><b>' + esc(L('a few videos a day', 'pár videí denně')) + '</b></div>'
        + '<div class="p5kv"><span>' + esc(L('Publishes by itself', 'Vydává samo')) + '</span><b>' + esc(L('never, you confirm', 'nikdy, vždy potvrdíš')) + '</b></div>'
        + '<p class="p5ft">' + esc(L('In the lab Edit is free while the skill is being tuned.', 'V laboratoři je Edit zdarma, dokud se skill ladí.')) + '</p>',
      onSave: () => { closeSheet(true); setTimeout(() => window.A3S && A3S.open(), 300); } });
  }
  ACT.p5AddOns = () => addOns();

  /* ---------- 3 · Studio: the questions, Publish (preview), Content ---------- */
  const QS = () => [
    [L('What do you want from it?', 'Co z toho chceš?'), [[L('Reel', 'Reel'), L('one short video', 'jedno krátké video'), L('one reel', 'jeden reel')], [L('Clips', 'Klipy'), L('several clips from a longer video', 'víc klipů z delšího videa'), L('3 clips', '3 klipy')], [L('Montage', 'Montáž'), L('no talking, to music', 'bez řeči, na hudbu'), L('a montage to music', 'montáž na hudbu')]]],
    [L('How long?', 'Jak dlouhé?'), [['15 s', L('fast', 'rychlé'), '15 s'], ['30 s', L('most common', 'nejčastější'), '30 s'], ['45 s', L('when there is a lot to say', 'když je co říct'), '45 s']]],
    [L('How should it start?', 'Jak má začít?'), [[L('Surprise', 'Překvapení'), L('the strongest moment first', 'silný moment hned'), L('hook: the strongest moment first', 'hook: nejsilnější moment hned')], [L('Question', 'Otázka'), L('pulls people in', 'vtáhne do tématu'), L('hook: a question', 'hook: otázka')], [L('Promise', 'Slib'), L('what they will learn', 'co se divák dozví'), L('hook: a promise', 'hook: slib')]]],
    [L('Captions?', 'Titulky?'), [[L('Word by word', 'Slovo po slovu'), L('bold', 'výrazné'), L('captions word by word', 'titulky slovo po slovu')], [L('By sentence', 'Po větách'), L('calmer', 'klidnější'), L('captions by sentence', 'titulky po větách')], [L('No captions', 'Bez titulků'), '', L('no captions', 'bez titulků')]]],
    [L('What to add?', 'Co přidat?'), [[L('Graphics and sounds', 'Grafika a zvuky'), L('numbers, lists, effects', 'čísla, seznamy, efekty'), L('graphics and sound effects', 'grafika a zvukové efekty')], [L('Graphics only', 'Jen grafika'), L('no sound effects', 'bez zvukových efektů'), L('graphics, no sound effects', 'grafika bez zvukových efektů')], [L('Nothing extra', 'Nic navíc'), L('clean cut and captions', 'čistý střih a titulky'), L('clean cut', 'čistý střih')]]]];
  const QA = { a: [0, 1, 0, 0, 0], n: 0 };
  window.P5Q = {
    html() { const q = QS(); return '<div id="p5Q" class="p5q"></div>'; void q; },
    mount(e2) { QA.a = [0, 1, 0, 0, 0]; QA.n = 0; this.paint(e2); },
    paint(e2) {
      const box = e2.querySelector('#p5Q'); if (!box) return; const q = QS();
      if (QA.n >= q.length) {
        box.innerHTML = '<div class="p5qp">' + q.map((_, i) => '<i class="on"></i>').join('') + '</div><span class="cap" style="display:block;margin:12px 2px 8px">' + esc(L('This is how I will cut it', 'Takhle to střihnu')) + '</span><div class="p5ch">' + q.map((x, i) => '<button data-back="' + i + '">' + esc(x[1][QA.a[i]][0]) + '</button>').join('') + '</div>';
        box.querySelectorAll('[data-back]').forEach(b => b.onclick = () => { QA.n = +b.dataset.back; this.paint(e2); });
        const pr = e2.querySelector('#stPr'); if (pr) pr.placeholder = L('Anything else? (optional)', 'Ještě něco? (nepovinné)');
        return;
      }
      const cur = q[QA.n];
      box.innerHTML = '<div class="p5qp">' + q.map((_, i) => '<i class="' + (i <= QA.n ? 'on' : '') + '"></i>').join('') + '</div><b class="p5qh">' + esc(cur[0]) + '</b><div class="p5qs">' + cur[1].map((o, i) => '<button class="press' + (QA.a[QA.n] === i ? ' on' : '') + '" data-o="' + i + '"><b>' + esc(o[0]) + '</b>' + (o[1] ? '<small>' + esc(o[1]) + '</small>' : '') + '</button>').join('') + '</div>';
      box.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { QA.a[QA.n] = +b.dataset.o; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); haptic(); setTimeout(() => { QA.n++; this.paint(e2); }, 220); });
    },
    prompt(extra) { const q = QS(); return q.map((x, i) => x[1][QA.a[i]][2]).join(', ') + (extra ? '. ' + extra : ''); }
  };
  /* Publish: a preview. Nothing leaves Aurora; it only remembers what you would publish for the Content block */
  ACT.p5Pub = el => {
    const j = window.STUDIO && STUDIO.ST.jobs.find(x => x.id === el.dataset.id); const nm = j ? (j.prompt || j.name || 'Video') : 'Video';
    let pl = { ig: 1, yt: 1, tt: 0 };
    openSheet({ title: L('Publish', 'Vydat'), leftLabel: L('Back', 'Zpět'), right: L('Schedule', 'Naplánovat'), cls: 'p5sh',
      body: '<span class="p5pre">' + esc(L('Preview · publishing does not run yet', 'Ukázka · vydávání zatím neběží')) + '</span><div class="p5ch p5pl">' + [['ig', 'Instagram'], ['yt', 'YT Shorts'], ['tt', 'TikTok']].map(x => '<button data-p="' + x[0] + '" class="' + (pl[x[0]] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div>'
        + '<div class="fld in"><input id="p5When" value="' + esc(L('today 18:00', 'dnes 18:00')) + '"></div><div class="fld in" style="margin-top:8px"><input id="p5Cap" placeholder="' + esc(L('Caption', 'Popisek')) + '"></div>'
        + '<p class="p5ft">' + esc(L('For now download the video and post it yourself. Aurora writes it into Content so you see how it will look.', 'Zatím si video stáhni a vydej sám. Aurora ho zapíše do Content, ať vidíš, jak to bude vypadat.')) + '</p>',
      mount: e2 => e2.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { pl[b.dataset.p] = !pl[b.dataset.p]; b.classList.toggle('on'); }),
      onSave: () => { const list = S.p5pub || (S.p5pub = []); list.unshift({ id: uid(), name: (($('#p5Cap') || {}).value || nm).slice(0, 60), when: ($('#p5When') || {}).value || '', on: Object.keys(pl).filter(k => pl[k]), at: Date.now() }); S.p5pub = list.slice(0, 20); save(); closeSheet(true); toast(esc(L('In Content (preview)', 'V Content (ukázka)'))); window.A3S && A3S.paint(); } });
  };
  function contentBlk() {
    const list = S.p5pub || []; if (!list.length) return '';
    const seed = s => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
    const views = list.map(p => 600 + seed(p.id) % 2200), tot = views.reduce((a, b) => a + b, 0);
    const k = n => n >= 1000 ? (n / 1000).toFixed(1).replace('.', ',') + 'k' : String(n);
    return '<div class="a2-glass a2-in p5con"><div class="p5fh"><span class="a2-lab">Content</span><span class="p5pre">' + esc(L('preview numbers', 'ukázková čísla')) + '</span></div>'
      + '<div class="p5big"><b class="a2-d">' + k(tot) + '</b><span class="a2-t2">' + esc(L('views · ' + list.length + ' videos', 'zhlédnutí · ' + list.length + ' videí')) + '</span></div>'
      + list.slice(0, 4).map((p, i) => '<div class="p5vr"><i></i><span><b>' + esc(p.name) + '</b><small>' + esc((p.when || '') + ' · ' + p.on.map(x => ({ ig: 'IG', yt: 'YT', tt: 'TikTok' })[x]).join(' + ')) + '</small></span><em>' + k(views[i]) + '</em></div>').join('') + '</div>';
  }

  window.P5 = { propose, understand, duoBlk, foodBlk, addOns, contentBlk };
})();
