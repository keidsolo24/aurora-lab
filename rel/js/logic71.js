/* Aurora Lab · v2071 · the logic layer
   1. One sentence → a form you check: name, type, rhythm (how many times, which days, what time) or deadline + steps.
      Build makes the card AND its tasks, so "Move 4× a week" really puts Move into Plan 4 days a week.
   2. Rhythm of a card: days + time live on the card's repeating task, editable from the card head.
   3. Day measure: done / planned for every day (a shade, not yes/no). More than planned = an extra day (gold).
   4. Watcher (Hlídač): a habit that can no longer make its week, a habit without rhythm → one line on Home.
   5. Sunday evening: after 3 weeks of data Aurora asks at most 3 questions and changes the cards when you say yes.
   The v2070 "card for two + Food" is removed (flags and Food tasks are cleaned up once). */
(function () {
  const L = (en, cs) => (lang() === 'cs' ? cs : en);
  const deacc = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const desk = () => typeof DESK !== 'undefined' && DESK.on;
  const rer = () => { try { render(); } catch (e) {} try { if (desk() && typeof deskRender === 'function') deskRender(); } catch (e) {} try { if (V.card && window.LABX && LABX.repaintCard) LABX.repaintCard(V.card); else if (V.card && typeof renderCard === 'function' && !desk()) renderCard(); } catch (e) {} };
  const WD1 = () => L('MTWTFSS', 'POÚSČPSN').split('').map((x, k) => lang() === 'cs' ? ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'][k] : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'][k]);
  const SPREAD = { 1: [2], 2: [1, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
  const daysTxt = ds => ds.length === 7 ? L('every day', 'každý den') : ds.map(k => WD1()[k]).join(' ');

  /* ---------- 1 · sentence → what Aurora understood ---------- */
  function guess(text) {
    const raw = String(text || '').trim();
    const r = window.QUICK ? QUICK.read(raw) : { type: 'project', name: raw, goal: null, deadline: null };
    const p = typeof NL === 'function' ? NL(raw) : { spans: [] };
    let days = null;
    if (p.repeat === 'daily') days = [0, 1, 2, 3, 4, 5, 6];
    else if (p.repeat === 'weekdays') days = [0, 1, 2, 3, 4];
    else if (p.repeat === 'days' && p.days) days = p.days.slice();
    let type = r.type, goal = r.goal;
    if (days && type === 'project' && !r.deadline) type = 'habit';
    if (type === 'habit') { if (!goal) goal = days ? days.length : 3; if (!days || days.length !== goal) days = days && days.length > goal ? days.slice(0, goal) : SPREAD[goal].slice(); }
    let name = r.name || '';
    try { const q = NL(name); if (q.spans && q.spans.length) name = stripSpans(name, q.spans); } catch (e) {}
    name = name.replace(/\b(v|ve|at|o)\s*$/i, '').replace(/\s{2,}/g, ' ').trim();
    name = name ? name.charAt(0).toUpperCase() + name.slice(1) : '';
    return { name, type, goal: goal || 3, days: days || SPREAD[3].slice(), time: p.time || '', deadline: r.deadline || '', steps: '', det: !!(days || p.time || r.deadline || r.goal || r.type === 'month'), from: 14, to: 20 };
  }
  /* does the sentence ask for a card (and not just one task)? */
  function intent(text) {
    const d = deacc(text);
    if (/\b(karta|kartu|card|navyk|habit|projekt|project|sledovat|track)\b/.test(d)) return true;
    const r = window.QUICK ? QUICK.read(text) : null; if (!r || !r.name) return false;
    if (r.type === 'habit' || r.type === 'month') return true;
    return r.type === 'project' && !!r.deadline && /\b(do|by|until)\b/.test(d) && String(text).trim().split(/\s+/).length >= 3;
  }

  /* ---------- the form ---------- */
  let F = null;
  const TY = () => [['habit', L('Repeating', 'Opakované'), '#3fc483', L('Something I do regularly', 'Něco, co dělám pravidelně'), L('workout, reading, even just Mon–Thu', 'cvičení, čtení, třeba jen Po–Čt')], ['project', L('Project', 'Projekt'), '#9a83f6', L('A project I move forward', 'Projekt, který posouvám'), L('an app, a thesis, a client', 'appka, bakalářka, klient')], ['month', L('Monthly', 'Měsíčně'), '#5fb2d4', L('A thing once a month', 'Věc jednou za měsíc'), L('invoices, payments, rent', 'faktury, platby, nájem')]];
  function summary() {
    if (!F.name.trim()) return F.edit ? L('Write a name first.', 'Nejdřív napiš název.') : L('Just a name. Rhythm, milestones and the rest you add in the card, or the card fills itself from the Board and Plan.', 'Jen název. Rytmus, milníky a zbytek přidáš až v kartě, nebo se karta naplní sama z boardu a plánu.');
    if (!F.edit && !F.more) return L('Aurora reads it as: ', 'Aurora tomu rozumí jako: ') + TY().find(x => x[0] === F.type)[1].toLowerCase() + L('. The rest you add in the card.', '. Zbytek přidáš až v kartě.');
    if (F.type === 'habit') return L(F.days.length + '× a week · ' + daysTxt(F.days) + (F.time ? ' · ' + F.time : '') + ' → it shows up in Plan on those days', F.days.length + '× týdně · ' + daysTxt(F.days) + (F.time ? ' · ' + F.time : '') + ' → ukáže se v Plánu v ty dny');
    if (F.type === 'project') { const n = stepsOf().length; return (F.deadline ? L('By ', 'Do ') + dayShort(F.deadline) : L('No deadline (milestones in the card)', 'Bez termínu (milníky přidáš v kartě)')) + ' · ' + (n ? L(n + ' steps', n + ' ' + (n === 1 ? 'krok' : n < 5 ? 'kroky' : 'kroků')) + (F.deadline ? L(', spread until the deadline', ', rozložené do termínu') : '') : L('steps can come later', 'kroky můžou přijít potom')); }
    return L('Every month, window ' + F.from + '–' + F.to, 'Každý měsíc, okno ' + F.from + '.–' + F.to + '.');
  }
  const stepsOf = () => String(F.steps || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 20);
  function formHTML() {
    const seg = '<div class="r7seg">' + TY().map(([k, n, c]) => '<button type="button" class="' + (F.type === k ? 'on' : '') + '" data-ty="' + k + '" style="--c:' + c + '">' + esc(n) + '</button>').join('') + '</div>';
    const habit = '<div class="r7f" data-for="habit"><span class="r7l">' + esc(L('How many times a week', 'Kolikrát týdně')) + '</span><div class="r7n">' + [1, 2, 3, 4, 5, 6, 7].map(n => '<button type="button" data-n="' + n + '" class="' + (F.days.length === n ? 'on' : '') + '">' + (n === 7 ? L('daily', 'denně') : n + '×') + '</button>').join('') + '</div>'
      + '<span class="r7l">' + esc(L('Which days', 'Které dny')) + '</span><div class="r7d">' + WD1().map((w, k) => '<button type="button" data-d="' + k + '" class="' + (F.days.includes(k) ? 'on' : '') + '">' + esc(w) + '</button>').join('') + '</div>'
      + '<span class="r7l">' + esc(L('Time (optional)', 'Čas (nemusí být)')) + '</span><div class="fld in"><input id="r7Time" type="time" value="' + esc(F.time) + '"></div></div>';
    const proj = '<div class="r7f" data-for="project"><span class="r7l">' + esc(L('Deadline (optional)', 'Termín (nemusí být)')) + '</span><div class="fld in"><input id="r7Dl" type="date" value="' + esc(F.deadline) + '" min="' + T() + '"></div>'
      + '<span class="r7l">' + esc(L('Steps, one per line', 'Kroky, každý na řádek')) + '</span><div class="fld in"><textarea id="r7St" rows="4" placeholder="' + esc(L('Find free days\nWrite the shifts\nSend to the team', 'Zjistit volna\nSepsat směny\nPoslat týmu')) + '">' + esc(F.steps) + '</textarea></div></div>';
    const month = '<div class="r7f" data-for="month"><span class="r7l">' + esc(L('Window in the month (from – to)', 'Okno v měsíci (od – do)')) + '</span><div class="k7w2"><div class="fld in"><input id="k7Wf" type="number" inputmode="numeric" min="1" max="31" value="' + F.from + '"></div><span>–</span><div class="fld in"><input id="k7Wt" type="number" inputmode="numeric" min="1" max="31" value="' + F.to + '"></div></div></div>';
    if (F.edit) return '<div class="fld in big"><input id="r7Name" autocomplete="off" enterkeyhint="done" placeholder="' + esc(L('Name of the card', 'Název karty')) + '" value="' + esc(F.name) + '"></div>' + seg + habit + proj + '<div class="r7sum" id="r7Sum"></div>';
    /* v2114: three plain choices, a coloured icon instead of a colour blob, the short name only */
    const TYI = { habit: 'repeat', project: 'flame', month: 'cal' };
    const tiles = '<div class="k7ty k7ty3">' + TY().map(([k, n, c, b]) => '<button type="button" data-ty="' + k + '" style="--c:' + c + '" aria-pressed="' + (F.type === k) + '" aria-label="' + esc(b) + '">' + ico(TYI[k], 22, 2.2) + '<b>' + esc(n) + '</b></button>').join('') + '</div>';
    return '<h2 class="k7q">' + esc(L('What do you want to track?', 'Co chceš sledovat?')) + '</h2><div class="fld in big"><input id="r7Name" autocomplete="off" enterkeyhint="done" placeholder="' + esc(L('Gym, Aurora app, Invoices…', 'Gym, Aurora appka, Faktury…')) + '" value="' + esc(F.name) + '"></div>'
      + tiles
      + '<button type="button" class="k7more" id="k7More" aria-expanded="' + !!F.more + '"><span>' + esc(L('More · rhythm, deadline, steps', 'Víc · rytmus, termín, kroky')) + '</span><i>›</i></button><div id="k7MoreBox">' + habit + proj + month + '</div>'
      + '<div class="r7sum" id="r7Sum"></div>';
  }
  function paint(el) {
    el.querySelectorAll('[data-ty]').forEach(b => { b.classList.toggle('on', b.dataset.ty === F.type); b.setAttribute('aria-pressed', b.dataset.ty === F.type); });
    el.querySelectorAll('.r7f').forEach(f => { f.hidden = f.dataset.for !== F.type; });
    if (F.edit) el.querySelector('.r7seg').hidden = true;
    const mb = el.querySelector('#k7MoreBox'); if (mb) { mb.hidden = !F.more; const mo = el.querySelector('#k7More'); mo.classList.toggle('on', !!F.more); mo.setAttribute('aria-expanded', !!F.more); }
    el.querySelectorAll('.r7n button').forEach(b => b.classList.toggle('on', +b.dataset.n === F.days.length));
    el.querySelectorAll('.r7d button').forEach(b => b.classList.toggle('on', F.days.includes(+b.dataset.d)));
    { const sm = el.querySelector('#r7Sum'), t0 = F.name.trim() && (F.more || F.edit) ? summary() : ''; sm.textContent = t0; sm.hidden = !t0; }   /* v2114: no hint box before there is a name */
    const sv = document.getElementById('sheetSave'); if (sv) sv.disabled = !F.name.trim() || (F.type === 'habit' && !F.days.length);
  }
  function form(text, opts) {
    opts = opts || {};
    F = Object.assign(guess(text || ''), opts.pre || {}); F.edit = opts.edit || null; F.more = !!F.edit || !!F.det; F.picked = !!(text && F.name);
    openSheet({ title: F.edit ? L('Rhythm', 'Rytmus') : text ? L('Aurora understood', 'Aurora pochopila') : t('newCard'), right: F.edit ? L('Save', 'Uložit') : L('Create', 'Vytvořit'), rightDisabled: !F.name, cls: 'qcsheet r7sheet',
      body: formHTML(),
      mount: el => {
        const nm = el.querySelector('#r7Name'); paint(el); if (!F.name) setTimeout(() => nm.focus(), 320);
        nm.addEventListener('input', () => { F.name = nm.value; if (!F.edit && !F.picked) { try { const g = guess(nm.value); F.type = g.type; if (g.det && !F.more) { F.more = true; F.auto = true; F.days = g.days; F.time = g.time; F.deadline = g.deadline; const ti = el.querySelector('#r7Time'), dl = el.querySelector('#r7Dl'); if (ti) ti.value = F.time; if (dl) dl.value = F.deadline; } } catch (e) {} } paint(el); });
        el.querySelectorAll('[data-ty]').forEach(b => b.onclick = () => { F.type = b.dataset.ty; F.picked = true; paint(el); });
        const mo = el.querySelector('#k7More'); if (mo) mo.onclick = () => { F.more = !F.more; paint(el); };
        const wf = el.querySelector('#k7Wf'), wt = el.querySelector('#k7Wt'); const wv = x => Math.max(1, Math.min(31, parseInt(x.value, 10) || 1)); if (wf) wf.onchange = () => { F.from = wv(wf); if (F.to < F.from) { F.to = F.from; wt.value = F.to; } paint(el); }; if (wt) wt.onchange = () => { F.to = Math.max(F.from, wv(wt)); wt.value = F.to; paint(el); };
        el.querySelectorAll('.r7n button').forEach(b => b.onclick = () => { F.days = SPREAD[+b.dataset.n].slice(); paint(el); });
        el.querySelectorAll('.r7d button').forEach(b => b.onclick = () => { const k = +b.dataset.d; F.days = F.days.includes(k) ? F.days.filter(x => x !== k) : F.days.concat(k).sort((a, b2) => a - b2); paint(el); });
        el.querySelector('#r7Time').onchange = e => { F.time = e.target.value; paint(el); };
        el.querySelector('#r7Dl').onchange = e => { F.deadline = e.target.value; paint(el); };
        el.querySelector('#r7St').oninput = e => { F.steps = e.target.value; paint(el); };
        const ad = el.querySelector('#r7Add'); if (ad) ad.onclick = () => { closeSheet(true); setTimeout(() => window.P5 && P5.addOns(), 300); };
      },
      onSave: () => { if (!F.name.trim()) return; closeSheet(true); F.edit ? saveRhythm(F) : build(F); } });
  }
  function repItem(c) { return cardItems(c.id).find(i => i.repeat && i.repeat !== 'monthly'); }
  function setRep(i, f) {
    const all = f.days.length === 7; i.repeat = all ? 'daily' : 'days'; i.days = all ? null : f.days.slice(); i.time = f.time || null; if (i.time && i.remind == null) i.remind = 10;
    if (!Array.isArray(i.doneDates)) i.doneDates = [];
  }
  function build(f) {
    const c = { id: uid(), name: (f.auto ? (guess(f.name).name || f.name) : f.name).trim(), type: f.type, color: COLORS[S.cards.length % COLORS.length], deadline: f.type === 'project' && f.more && f.deadline ? f.deadline : null, note: '', created: T() };
    const made = [];
    const rhythm = f.type === 'habit' && (f.more || f.edit);
    if (rhythm) { c.goal = f.days.length; if (window.O74 && O74.askHabit) setTimeout(() => O74.askHabit(c.id, f.days, f.time), 900); else { const i = { id: uid(), t: c.name, card: c.id, created: T(), date: T() }; setRep(i, f); made.push(i); } }
    else if (f.type === 'habit') c.goal = 3;
    if (f.type === 'month') c.win = { from: f.from || 14, to: f.to || 20 };
    if (f.type === 'project') { const st = f.more ? stepsOf() : []; const span = c.deadline ? Math.max(0, daysBetween(T(), c.deadline)) : 0;
      st.forEach((s, k) => made.push({ id: uid(), t: s, card: c.id, created: T(), date: c.deadline ? addD(T(), Math.round(span * (k + 1) / st.length)) : null, done: false })); }
    S.cards.push(c); made.forEach(i => S.items.push(i)); save(); haptic(); rer();
    toast(esc(rhythm && !(window.O74 && O74.askHabit) ? L('Card built · ' + f.days.length + '× a week in Plan', 'Karta postavená · ' + f.days.length + '× týdně v Plánu') : L('Card built', 'Karta je postavená')),
      { label: L('Undo', 'Vrátit'), fn: () => { S.cards = S.cards.filter(x => x.id !== c.id); S.items = S.items.filter(i => i.card !== c.id); save(); if (V.card === c.id && typeof closeCard === 'function') closeCard(); rer(); } });
    setTimeout(() => openCard(c.id), 300);
  }
  /* ---------- 2 · rhythm of an existing card ---------- */
  function rhythm(cardId) {
    const c = cardById(cardId); if (!c) return;
    const i = repItem(c); const days = i ? (i.repeat === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : i.repeat === 'weekdays' ? [0, 1, 2, 3, 4] : i.repeat === 'weekly' ? [dow(i.date || T())] : (i.days || []).slice()) : SPREAD[Math.min(7, goalOf(c))].slice();
    form('', { edit: c.id, pre: { name: c.name, type: 'habit', days, time: (i && i.time) || '' } });
  }
  function saveRhythm(f) {
    const c = cardById(f.edit); if (!c) return; let i = repItem(c);
    if (!i) { i = { id: uid(), t: c.name, card: c.id, created: T(), date: T() }; S.items.push(i); }
    setRep(i, f); c.goal = f.days.length; if (f.name.trim()) c.name = f.name.trim(); save(); haptic(); rer();
    toast(esc(L('Rhythm saved · ', 'Rytmus uložen · ') + daysTxt(f.days) + (f.time ? ' · ' + f.time : '')));
  }
  const rhythmText = c => { const i = repItem(c); if (!i) return ''; const ds = i.repeat === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : i.repeat === 'weekdays' ? [0, 1, 2, 3, 4] : i.repeat === 'days' ? i.days || [] : [dow(i.date || T())]; return daysTxt(ds) + (i.time ? ' · ' + i.time : ''); };

  /* ---------- 3 · day measure ---------- */
  function measure(d) {
    d = d || T(); let its = []; try { its = itemsOn(d); } catch (e) {}
    const plan = its.length, doneP = its.filter(i => isDone(i, d)).length;
    let done = doneP; try { done = Math.max(doneP, completionsOn(d)); } catch (e) {}
    return { plan, done, f: plan ? Math.min(1, doneP / plan) : done ? 1 : 0, extra: Math.max(0, done - plan) };
  }
  /* a habit week beyond its goal is an "extra day" too */
  const weekOver = c => { try { return c.type === 'habit' && habitWeek(c.id).filter(Boolean).length > goalOf(c); } catch (e) { return false; } };

  /* ---------- 4 · watcher ---------- */
  function watch() {
    if (!S || !S.cards) return null; const d = T(), left = 7 - dow(d);
    for (const c of S.cards) {
      if (c.type !== 'habit' || c.paused) continue;
      if (!repItem(c)) return { id: 'r7rh:' + c.id, c: c.color, s: L('Watcher · ', 'Hlídač · ') + c.name, t: L(c.name + ' has no rhythm yet, so it never lands in Plan', c.name + ' nemá rytmus, takže se nikdy neobjeví v Plánu'), btn: L('Set it', 'Nastavit'), act: 'r7Rhythm', cid: c.id };
      const n = habitWeek(c.id).filter(Boolean).length, g = goalOf(c), need = g - n;
      if (need > 0 && (need > left || (need === left && g < 7 && left <= 4)) && !(c._r7snooze === d)) {
        const doneToday = cardDaySet(c.id).has(d);
        if (!doneToday) return { id: 'r7w:' + c.id, c: c.color, s: L('Watcher · ', 'Hlídač · ') + c.name + ' ' + n + '/' + g, t: need > left ? L('The week is out of reach, keep the streak alive with one today', 'Týden už nedáš, udrž aspoň sérii a dej jeden dnes') : L(need + ' left and ' + left + ' days to go, today counts', 'Zbývá ' + need + ' a ' + left + ' ' + (left === 1 ? 'den' : left < 5 ? 'dny' : 'dní') + ', dnešek se počítá'), btn: L('Add to today', 'Na dnešek'), act: 'r7Today', cid: c.id };
      }
    }
    return null;
  }
  const cidOf = el => String((el && el.dataset && (el.dataset.cid || el.dataset.id)) || '').split(':').pop();
  ACT.r7Rhythm = el => rhythm(cidOf(el) || V.card);
  ACT.r7Today = el => {
    const c = cardById(cidOf(el)); if (!c) return; const d = T();
    if (!itemsOn(d).some(i => i.card === c.id)) S.items.push({ id: uid(), t: c.name, card: c.id, created: d, date: d, done: false });
    c._r7snooze = d; save(); haptic(); rer(); toast(esc(L(c.name + ' is on today', c.name + ' je na dnešku')));
  };

  /* ---------- 5 · Sunday evening ---------- */
  const wkKey = () => weekStart(T());
  function dataDays() { let first = T(); for (const i of S.items) { if (i.created && i.created < first) first = i.created; (i.doneDates || []).forEach(x => { if (x < first) first = x; }); } return daysBetween(first, T()); }
  function sundayDue() { if (S.weekly === false) return false; const now = new Date(); return dow(T()) === 6 && now.getHours() >= 17 && S.r7sun !== wkKey() && dataDays() >= 21; }
  function weekCount(c, back) { const s = cardDaySet(c.id), ws = addD(weekStart(T()), -7 * back); let n = 0; for (let k = 0; k < 7; k++) if (s.has(addD(ws, k))) n++; return n; }
  function questions() {
    const q = [];
    S.cards.filter(c => c.type === 'habit').forEach(c => {
      const g = goalOf(c), a = weekCount(c, 0), b = weekCount(c, 1), i = repItem(c);
      if (a < g && b < g && g > 1) q.push({ t: L(c.name + ': ' + a + '/' + g + ' this week, ' + b + '/' + g + ' last week. Go down to ' + (g - 1) + '× a week?', c.name + ': tento týden ' + a + '/' + g + ', minulý ' + b + '/' + g + '. Snížit na ' + (g - 1) + '× týdně?'), c: c.color,
        yes: () => { c.goal = g - 1; if (i && i.repeat === 'days' && i.days && i.days.length > 1) { const s = cardDaySet(c.id); const hits = i.days.map(k => [k, [1, 2, 3, 4].filter(w => s.has(addD(weekStart(T()), k - 7 * w))).length]); hits.sort((x, y) => x[1] - y[1]); i.days = i.days.filter(k => k !== hits[0][0]); } } });
      else if (a > g && b >= g && g < 7) q.push({ t: L(c.name + ': ' + a + '/' + g + ' this week. Raise it to ' + (g + 1) + '× a week?', c.name + ': tento týden ' + a + '/' + g + '. Zvednout na ' + (g + 1) + '× týdně?'), c: c.color,
        yes: () => { c.goal = g + 1; if (i && i.repeat === 'days' && i.days) { const free = [0, 1, 2, 3, 4, 5, 6].filter(k => !i.days.includes(k)); if (free.length) i.days = i.days.concat(free[0]).sort((x, y) => x - y); } } });
    });
    S.cards.filter(c => c.type === 'project' && c.deadline && daysBetween(T(), c.deadline) >= 0 && daysBetween(T(), c.deadline) <= 10).forEach(c => {
      const open = cardItems(c.id).filter(i => !i.repeat && !i.done && !i.date); if (!open.length) return;
      q.push({ t: L(c.name + ': ' + open.length + ' steps have no day. Spread them until ' + dayShort(c.deadline) + '?', c.name + ': ' + open.length + ' kroků nemá den. Rozložit je do ' + dayShort(c.deadline) + '?'), c: c.color,
        yes: () => { const span = Math.max(1, daysBetween(addD(T(), 1), c.deadline)); open.forEach((i, k) => { i.date = addD(addD(T(), 1), Math.round(span * k / open.length)); }); } });
    });
    return q.slice(0, 3);
  }
  ACT.r7Sun = () => {
    const qs = questions(); let k = 0, yes = 0;
    const step = el => {
      const box = el.querySelector('#r7Q');
      if (k >= qs.length) { box.innerHTML = '<div class="r7qd"><b>' + esc(qs.length ? L(yes ? 'Done, the cards are updated.' : 'Nothing changed.', yes ? 'Hotovo, karty jsou upravené.' : 'Nic se nemění.') : L('A good week. Nothing to change.', 'Dobrý týden. Nic měnit nemusíš.')) + '</b></div>'; S.r7sun = wkKey(); save(); rer(); return; }
      const q = qs[k]; box.innerHTML = '<div class="r7qn">' + (k + 1) + ' / ' + qs.length + '</div><div class="r7qt" style="--c:' + q.c + '">' + esc(q.t) + '</div><div class="r7qb"><button class="pbtn ghost press" data-r="0">' + esc(L('No', 'Ne')) + '</button><button class="pbtn press" data-r="1">' + esc(L('Yes', 'Ano')) + '</button></div>';
      box.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.r === '1') { try { q.yes(); yes++; } catch (e) {} save(); haptic(); } k++; step(el); });
    };
    openSheet({ title: L('Sunday · your week', 'Neděle · tvůj týden'), right: L('Close', 'Zavřít'), cls: 'r7sheet', body: '<div id="r7Q"></div>', mount: step, onSave: () => { closeSheet(true); S.r7sun = wkKey(); save(); rer(); } });
  };
  function sundayNote() { if (!sundayDue()) return null; const n = questions().length; return { id: 'r7sun', c: '#ffcf5c', s: L('Sunday evening', 'Neděle večer'), t: n ? L('Aurora has ' + n + ' question' + (n > 1 ? 's' : '') + ' about your week', 'Aurora má ' + n + ' ' + (n === 1 ? 'otázku' : 'otázky') + ' k tvému týdnu') : L('Your week is done. Take a look?', 'Týden je za tebou. Mrkneš?'), btn: L('Open', 'Otevřít'), act: 'r7Sun' }; }

  /* ---------- extra day: crossing "more than planned" gets a gold moment ---------- */
  function hookToggle() {
    const t0 = ACT.toggle; if (!t0 || t0._r7) return;
    ACT.toggle = function (el) {
      const d = (el && el.dataset && el.dataset.d) || T(); const it = el && el.dataset ? S.items.find(i => i.id === el.dataset.id) : null; const c = it && it.card ? cardById(it.card) : null;
      const b = measure(d), bo = c ? weekOver(c) : false; const r = t0.apply(this, arguments);
      const a = measure(d), ao = c ? weekOver(c) : false;
      if ((a.extra > 0 && b.extra === 0) || (ao && !bo)) setTimeout(() => { toast('<span class="r7gold">✦</span> ' + esc(ao && !bo ? L(c.name + ': an extra day this week', c.name + ': den navíc tento týden') : L('An extra day, more than planned', 'Den navíc, víc než v plánu'))); try { navigator.vibrate && navigator.vibrate([12, 40, 18]); } catch (e) {} }, 380);
      return r;
    };
    ACT.toggle._r7 = 1;
  }


  /* ---------- dopamine: bars grow from where they were, the number pops, a finished day bursts ---------- */
  const PREV = {};
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches || S.a2motion === 'off';
  function burst(el, gold) {
    if (RM()) return; const r = el.getBoundingClientRect(); if (!r.width) return;
    const b = document.createElement('div'); b.className = 'b7burst'; b.style.left = (r.left + r.width / 2) + 'px'; b.style.top = (r.top + Math.min(r.height, 40) / 2) + 'px';
    const cols = gold ? ['#ffe08a', '#ffb84a', '#fff4c9', '#ffd36b'] : ['#fff', '#ffe08a', '#7de3dd', '#f6b3c8'];
    for (let k = 0; k < (gold ? 22 : 16); k++) { const i = document.createElement('i'); const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * (gold ? 90 : 60);
      i.style.setProperty('--x', Math.cos(a) * d + 'px'); i.style.setProperty('--y', Math.sin(a) * d - 20 + 'px'); i.style.background = cols[k % cols.length]; i.style.animationDelay = (Math.random() * 80) + 'ms'; b.appendChild(i); }
    document.body.appendChild(b); setTimeout(() => b.remove(), 1100);
    try { navigator.vibrate && navigator.vibrate(gold ? [14, 40, 22] : 12); } catch (e) {}
  }
  function animEl(el) {
    const k = el.dataset.b7k; if (!k) return;
    const h = el.dataset.b7h != null, v = +(h ? el.dataset.b7h : el.dataset.b7w), prop = h ? 'height' : 'width';
    const gold = !!el.closest('.g'), gk = k + ':g'; const p = PREV[k], pg = PREV[gk];
    PREV[k] = v; PREV[gk] = gold;
    if (RM()) return;
    const from = p == null ? (h ? 8 : 0) : p; if (from === v && pg === gold) return;
    el.style.transition = 'none'; el.style[prop] = from + '%'; void el.offsetWidth;
    el.style.transition = prop + ' ' + (p == null ? .9 : .75) + 's cubic-bezier(.34,1.56,.64,1)';
    requestAnimationFrame(() => { el.style[prop] = v + '%'; });
    if (p != null && (v > p || (gold && !pg))) { el.classList.add('b7hit'); setTimeout(() => el.classList.remove('b7hit'), 800);
      if ((v >= 100 && p < 100) || (gold && !pg)) setTimeout(() => burst(el, gold), 420); }
  }
  function animNum(el) {
    const [k, n] = el.dataset.b7n.split(':'); const p = PREV['n:' + k]; PREV['n:' + k] = +n;
    if (p != null && p !== +n && !RM()) { el.classList.remove('b7bump'); void el.offsetWidth; el.classList.add('b7bump'); }
  }
  function scan(root) {
    if (!root.querySelectorAll) return;
    if (root.matches && root.matches('[data-b7k]')) animEl(root);
    root.querySelectorAll('[data-b7k]').forEach(animEl); root.querySelectorAll('[data-b7n]').forEach(animNum);
  }
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && scan(n)))).observe(document.documentElement, { childList: true, subtree: true });

  /* ---------- clean the v2070 card for two + Food once ---------- */
  function migrate() {
    if (!S || S.r7mig) return;
    S.items = (S.items || []).filter(i => i.track !== 'food');
    (S.cards || []).forEach(c => { delete c.duo; delete c.food; });
    S.r7mig = 1; save();
  }

  document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try { migrate(); } catch (e) {}
    if (typeof HOME_NOTES !== 'undefined') { HOME_NOTES.unshift(sundayNote); HOME_NOTES.push(watch); }
    hookToggle();
    if (window.P5) { P5.propose = text => intent(text) ? (form(text), true) : false; P5.duoBlk = () => ''; P5.foodBlk = () => ''; }
    ACT.newCard = el => { if (el && el._suppress && Date.now() - el._suppress < 500) return; form(''); };
    if (window.QUICK) QUICK.card = pre => form(pre || '');
  }, 30));
  window.R71 = { guess, intent, form, rhythm, rhythmText, measure, weekOver, watch, questions, repItem, burst };
})();
