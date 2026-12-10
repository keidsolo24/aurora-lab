/* Aurora Lab · v2074 · the orb gets a voice, the app gets hands
   1. Fixes: link previews, card name is never copied into a habit, colour blocks, desktop card in two columns, desktop nav at the bottom.
   2. Orb: mood in the nav, one sentence on Home, "Just this now" (one thing + timer), the notebook ("What Aurora knows about you").
   3. Aurora's hands: plan my week, I can't make it today, find 2 hours, ask the card, week in words, evening wrap-up,
      idea → project, board clean-up, rebuild the card, project retro, set up the app, how do I…
   Everything here is counted from your own data by rules. No model is called. Every change goes through a preview, OK and Undo. */
(function () {
  const O = window.O74 = {};
  const cs = () => lang() === 'cs';
  const L = (en, cz) => cs() ? cz : en;
  const pl = (n, a, b, c) => n === 1 ? a : n > 1 && n < 5 ? b : c;
  const N = (n, en1, enN, c1, c2, c5) => n + ' ' + (cs() ? pl(n, c1, c2, c5) : (n === 1 ? en1 : enN));
  const desk = () => typeof DESK !== 'undefined' && DESK.on;
  const colour = () => S.b7look !== 'glass';
  const rer = () => { try { render(); } catch (e) {} try { if (desk() && typeof deskRender === 'function') deskRender(); } catch (e) {} try { if (V.card && window.LABX && LABX.repaintCard) LABX.repaintCard(V.card); else if (V.card && typeof renderCard === 'function' && !desk()) renderCard(); } catch (e) {} setTimeout(decorate, 60); };
  const WD = () => cs() ? ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'] : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  const WDL = () => cs() ? ['pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota', 'neděle'] : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const WDV = () => cs() ? ['v pondělí', 'v úterý', 've středu', 've čtvrtek', 'v pátek', 'v sobotu', 'v neděli'] : WDL().map(x => 'on ' + x);
  const orb = cls => '<span class="k7orb ' + (cls || '') + '"></span>';
  const tag = c => c ? '<span class="k7tag" style="--c:' + c.color + '">' + esc(c.name) + '</span>' : '<span class="p7bd">' + esc(L('no card', 'bez karty')) + '</span>';
  const lvl = () => S.o7on === false ? 0 : (S.o7lvl || 1); /* 0 off · 1 suggests · 2 small things on its own */
  O.on = () => lvl() > 0;
  const sheet = (title, body, o) => { o = o || {}; openSheet({ title, right: o.right || '', cls: 'r7sheet', body: '<div class="p7s">' + body + '</div>', mount: o.mount || (() => {}), onSave: o.onSave || (() => {}) }); };
  const openItems = () => S.items.filter(i => !i.repeat && !i.done);
  const todayOpen = () => itemsOn(T()).filter(i => !isDone(i, T()));
  const FROM = () => '<span class="p7note">' + esc(L('Counted from your data.', 'Spočítáno z tvých dat.')) + '</span>';
  const two = (yes, yl, nl) => '<div class="p7two2"><button class="p7gb" data-a="sheetCancel">' + esc(nl || L('Cancel', 'Zrušit')) + '</button><button class="p7vb" data-a="' + yes + '">' + esc(yl || L('OK', 'Sedí')) + '</button></div>';
  const why = (t, id) => '<span class="p7why">' + esc(L('Because: ', 'Protože: ') + t) + ' · <button data-a="o7Notes"' + (id ? ' data-id="' + id + '"' : '') + '>' + esc(L('notebook', 'zápisník')) + '</button></span>';
  let PEND = null;
  ACT.o7Apply = () => { const p = PEND; PEND = null; if (!p) return closeSheet(true); let undo = null; try { undo = p.apply(); } catch (e) {} closeSheet(true); save(); haptic(); rer(); toast(orb('s') + esc(p.done || L('Done', 'Hotovo')), undo ? { label: L('Undo', 'Vrátit'), fn: () => { try { undo(); } catch (e) {} save(); rer(); } } : undefined); };

  /* ================= the notebook: what Aurora knows about you ================= */
  function notes(cardId) {
    const out = [], d = T(), w0 = weekStart(d);
    S.cards.filter(c => c.type === 'habit').forEach(c => {
      const r = window.K73 ? K73.rdays(c) : null; if (!r || !r.length) return; const set = cardDaySet(c.id);
      const by = r.map(k => [k, [1, 2, 3, 4, 5, 6].filter(w => set.has(addD(w0, k - 7 * w))).length]).sort((a, b) => b[1] - a[1]);
      if (by[0] && by[0][1] >= 3) out.push({ k: 'best:' + c.id, c: c.id, t: L(c.name + ' works best for you ' + WDV()[by[0][0]], c.name + ' ti nejvíc vychází ' + WDV()[by[0][0]]), s: L(by[0][1] + ' of 6 weeks', by[0][1] + ' z 6 týdnů') });
      const old = addD(w0, -21) >= (c.created || '2000-01-01'); const miss = old && r.length > 1 ? r.find(k => [1, 2, 3].every(w => !set.has(addD(w0, k - 7 * w)))) : null;
      if (miss != null) { const w = WDL()[miss]; out.push({ k: 'miss:' + c.id, c: c.id, t: L(w + ' has not worked out for ' + c.name + ' 3 weeks in a row', w[0].toUpperCase() + w.slice(1) + ' ti u karty ' + c.name + ' 3 týdny po sobě nevyšel'), s: L('this is behind a suggestion in the card', 'z toho je návrh v kartě') }); }
    });
    S.cards.filter(c => c.type === 'month').forEach(c => { const ds = []; cardItems(c.id).forEach(i => Object.values(i.mDone || {}).forEach(x => { if (x && x.length >= 10) ds.push(+x.slice(8)); })); if (ds.length >= 4) { const avg = Math.round(ds.reduce((a, b) => a + b, 0) / ds.length); out.push({ k: 'pay:' + c.id, c: c.id, t: L('You usually tick ' + c.name + ' around the ' + avg + 'th', c.name + ' odškrtáváš kolem ' + avg + '.'), s: L('from ' + ds.length + ' months', 'z ' + ds.length + ' měsíců') + (c.win && c.win.from ? ' · ' + L('window ', 'okno ') + c.win.from + '.–' + (c.win.to || c.win.from) + '.' : '') }); } });
    const cnt = {}; let media = 0; S.moments.forEach(m => { if (m.sys) return; if (m.kind === 'photo' || m.kind === 'video') { media++; if (m.card) cnt[m.card] = (cnt[m.card] || 0) + 1; } }); const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= 3 && cardById(top[0])) out.push({ k: 'shots', c: top[0], t: L('Your screenshots and videos mostly go to ' + cardById(top[0]).name, 'Screenshoty a videa házíš hlavně do karty ' + cardById(top[0]).name), s: top[1] + L(' of ', ' z ') + media });
    const nod = openItems().filter(i => !i.date && i.card); if (nod.length >= 3) out.push({ k: 'noday', t: L('You often leave steps without a day', 'Kroky často necháváš bez dne'), s: N(nod.length, 'step is waiting', 'steps are waiting', 'krok čeká', 'kroky čekají', 'kroků čeká') });
    const late = openItems().filter(i => i.date && daysBetween(i.date, d) >= 5); if (late.length >= 2) out.push({ k: 'late', t: L('Some things stay overdue for days', 'Některé věci ti zůstávají po termínu několik dní'), s: late.slice(0, 2).map(i => i.t).join(' · ') });
    (S.o7nb || []).forEach(n => { if (!n.c || cardById(n.c)) out.push(n); });
    return out.filter(n => !cardId || n.c === cardId).map(n => Object.assign({}, n, { fix: (S.o7fix || {})[n.k] || '', ok: !!(S.o7ok || {})[n.k] }));
  }
  O.notes = notes;
  ACT.o7Notes = el => {
    const cid = el && el.dataset ? el.dataset.id || '' : ''; const ns = notes(cid);
    const row = n => '<div class="p7nb' + (n.fix ? ' fix' : '') + '"><b>' + esc(n.t) + '</b><span>' + esc(n.fix ? L('corrected by you: ', 'opraveno tebou: ') + n.fix : n.s) + '</span>' + (n.fix ? '<div><button data-a="o7NbFix" data-k="' + esc(n.k) + '" data-id="' + esc(cid) + '">' + esc(L('Change', 'Změnit opravu')) + '</button></div>' : '<div><button class="' + (n.ok ? 'on' : '') + '" data-a="o7NbOk" data-k="' + esc(n.k) + '" data-id="' + esc(cid) + '" aria-pressed="' + n.ok + '">' + esc(L('Right', 'Sedí') + (n.ok ? ' ✓' : '')) + '</button><button data-a="o7NbFix" data-k="' + esc(n.k) + '" data-id="' + esc(cid) + '">' + esc(L('Correct it', 'Oprav')) + '</button></div>') + '</div>';
    sheet(cid && cardById(cid) ? L('What Aurora knows · ', 'Co Aurora ví · ') + cardById(cid).name : L('What Aurora knows about you', 'Co o tobě Aurora ví'), (ns.length ? ns.map(row).join('') : '<span class="p7note">' + esc(L('Nothing yet. The notebook fills from what you do.', 'Zatím nic. Zápisník se plní z toho, co děláš.')) + '</span>') + '<span class="p7note">' + esc(L('Every line is counted from your data. What you correct stays.', 'Každá věta se počítá z tvých dat. Co opravíš, zůstane.')) + '</span>');
  };
  ACT.o7NbOk = el => { S.o7ok = S.o7ok || {}; S.o7ok[el.dataset.k] = !S.o7ok[el.dataset.k]; save(); haptic(); ACT.o7Notes({ dataset: { id: el.dataset.id || '' } }); };
  ACT.o7NbFix = el => { const box = el.closest('.p7nb'); if (!box || box.querySelector('input')) return; const d = document.createElement('div'); d.style.cssText = 'flex-direction:column;align-items:stretch'; d.innerHTML = '<input placeholder="' + esc(L('How is it really?', 'Jak je to doopravdy?')) + '" aria-label="' + esc(L('Correction', 'Oprava')) + '"><button data-a="o7NbSave" data-k="' + esc(el.dataset.k) + '" data-id="' + esc(el.dataset.id || '') + '" style="align-self:flex-start">' + esc(L('Save', 'Uložit')) + '</button>'; box.appendChild(d); d.querySelector('input').focus(); };
  ACT.o7NbSave = el => { const v = (el.closest('.p7nb').querySelector('input').value || '').trim(); if (!v) return; S.o7fix = S.o7fix || {}; S.o7fix[el.dataset.k] = v.slice(0, 140); save(); haptic(); toast(orb('s') + esc(L('Noted.', 'Zapsáno.'))); ACT.o7Notes({ dataset: { id: el.dataset.id || '' } }); };

  /* ================= the orb: mood and one sentence ================= */
  function mood() {
    const d = T(), h = new Date().getHours();
    if (S.cards.some(c => (c.ms || []).some(m => m.done === d))) return 'gold';
    if (h >= 22 || h < 6) return 'sleep';
    if (itemsOn(d).some(i => isDone(i, d))) return 'happy';
    if (openItems().some(i => i.date && i.date < addD(d, -2))) return 'worry';
    if (lvl() && S.moments.some(m => m.kind === 'note' && !m.card && !m.sys)) return 'think';
    return '';
  }
  function sentence() { const s0 = sentence0(); if (s0 && window.A75 && A75.homeLine) { let t = null; try { t = A75.homeLine(s0.t); } catch (e) {} if (t) return { t, f: s0.f }; } return s0; }
  function sentence0() {
    const d = T(), h = new Date().getHours(); const its = itemsOn(d), dn = its.filter(i => isDone(i, d)).length, left = its.length - dn;
    const g = S.cards.find(c => c.type === 'habit' && !c.paused && window.K73 && K73.rdays(c)); const gw = g ? g.name + L(' is ', ' je ') + habitWeek(g.id).filter(Boolean).length + '/' + goalOf(g) + '.' : '';
    const things = n => N(n, 'thing', 'things', 'věc', 'věci', 'věcí');
    let w = null; try { w = window.R71 && R71.watch ? R71.watch() : null; } catch (e) {}
    if (h >= 21 && its.length) return { t: L('Today ' + dn + ' of ' + its.length + '. Close the day?', 'Dnes ' + dn + ' z ' + its.length + '. Zavřít den?'), f: 'evening' };
    if (dn) return { t: L(things(dn) + ' landed today.', 'Dnes ' + pl(dn, 'přistála', 'přistály', 'přistálo') + ' ' + things(dn) + '.') + (gw ? ' ' + gw : '') + (left ? ' ' + L(left + ' left.', 'Zbývá ' + left + '.') : ''), f: 'sumday' };
    if (w && w.t) return { t: /[.!?]$/.test(w.t) ? w.t : w.t + '.', f: 'sumday' };
    const stale = openItems().filter(i => i.date && i.date < d).sort((a, b) => a.date.localeCompare(b.date))[0];
    if (stale) return { t: L(things(its.length) + ' today. “' + stale.t + '” has been waiting since ' + dayShort(stale.date) + '.', 'Dnes ' + things(its.length) + '. „' + stale.t + '“ čeká od ' + dayShort(stale.date).toLowerCase() + '.'), f: 'sumday' };
    if (!its.length) return { t: L('Nothing planned today.', 'Na dnešek nic v plánu.') + (gw ? ' ' + gw : ''), f: 'week' };
    return { t: L(things(its.length) + ' today.', 'Dnes ' + things(its.length) + '.') + (gw ? ' ' + gw : ''), f: 'sumday' };
  }

  /* ================= Just this now ================= */
  let FT = 0;
  function pickNow(skip) {
    const d = T(); const c = todayOpen().concat(openItems().filter(i => i.date && i.date < d)).filter((x, k, a) => a.indexOf(x) === k);
    c.sort((a, b) => ((a.date || d) < d ? 0 : 1) - ((b.date || d) < d ? 0 : 1) || (a.time || '99').localeCompare(b.time || '99'));
    const rest = c.filter(i => !(skip || []).includes(i.id)); return { i: rest[0] || c[0] || null, n: c.length };
  }
  function closeFocus() { clearInterval(FT); document.querySelectorAll('.p7focus').forEach(x => x.remove()); }
  function focus(id, skip) {
    closeFocus(); const pk = id && itemById(id) ? { i: itemById(id), n: Math.max(1, pickNow().n) } : pickNow(skip); const i = pk.i;
    if (!i) { toast(orb('s') + esc(L('Nothing left for today.', 'Na dnešek nic nezbývá.'))); return; }
    const c = i.card && cardById(i.card); const total = Math.max(5, Math.min(120, +i.dur || 25)) * 60; let left = total;
    const el = document.createElement('div'); el.className = 'p7focus'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', L('Just this now', 'Teď jen tohle'));
    const rest = pk.n - 1;
    el.innerHTML = '<button class="p7x" aria-label="' + esc(L('Close', 'Zavřít')) + '">×</button><small>' + esc(L('Just this now', 'Teď jen tohle')) + '</small><h2>' + esc(i.t) + '</h2>' + (c ? '<span class="k7tag" style="--c:' + c.color + ';height:26px;font-size:13px;padding:0 12px;max-width:none">' + esc(c.name) + '</span>' : '') + '<div class="p7ring"><b></b></div><span class="p7fr">' + esc(rest > 0 ? L('the orb holds the other ' + rest, pl(rest, 'zbylou ', 'zbylé ', 'zbylých ') + N(rest, '', '', 'věc', 'věci', 'věcí') + ' drží orb') : L('nothing else is waiting', 'nic dalšího nečeká')) + '</span><div class="p7two"><button data-r="skip">' + esc(L('Another one', 'Jiná věc')) + '</button><button class="w" data-r="done">' + esc(L('Done', 'Hotovo')) + '</button></div>';
    document.body.appendChild(el); const ring = el.querySelector('.p7ring'), num = ring.querySelector('b');
    const paint = () => { const p = 1 - left / total; ring.style.background = 'conic-gradient(' + (c ? c.color : '#9a83f6') + ' 0 ' + (p * 100).toFixed(2) + '%, rgb(255 255 255/.1) 0)'; num.textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0'); };
    const t0 = Date.now(); paint(); FT = setInterval(() => { left = Math.max(0, total - Math.round((Date.now() - t0) / 1000)); paint(); if (!left) { clearInterval(FT); try { haptic(); } catch (e) {} } }, 1000);
    el.querySelector('.p7x').onclick = closeFocus;
    el.querySelector('[data-r=skip]').disabled = pk.n < 2; el.querySelector('[data-r=skip]').onclick = () => focus(null, (skip || []).concat(i.id));
    el.querySelector('[data-r=done]').onclick = () => { const dd = i.repeat ? T() : (i.date && i.date <= T() ? i.date : T()); setDone(i, dd, true); closeFocus(); rer(); const nx = pickNow().i;
      toast(window.K73 ? K73.doneMsg(i, dd) : esc(t('completed', i.t)), nx ? { label: L('Next one', 'Další věc'), fn: () => focus(nx.id) } : { label: t('undo'), fn: () => { setDone(i, dd, false); rer(); } }); };
    document.addEventListener('keydown', function esc0(e) { if (!document.body.contains(el)) return document.removeEventListener('keydown', esc0); if (e.key === 'Escape') closeFocus(); });
  }
  O.focus = focus;
  ACT.o7Focus = el => { try { closeSheet(true); } catch (e) {} focus(el && el.dataset ? el.dataset.id : null); };

  /* ================= Aurora's hands ================= */
  const CMDS = () => ({
    now: [['week', L('Plan my week', 'Naplánuj mi týden')], ['late', L('I can’t make it today', 'Dneska nestíhám')], ['two', L('Find me 2 hours', 'Najdi mi 2 hodiny')], ['sumday', L('Sum up my day', 'Shrň mi den')], ['weekly', L('My week in words', 'Shrnutí týdne')], ['evening', L('Evening wrap-up', 'Večerní uzávěrka')], ['setup', L('Set up the app', 'Nastav mi appku')], ['how', L('How do I…?', 'Jak udělám…?')]],
    board: [['clean', L('Clean up the board', 'Úklid boardu')], ['week', L('Plan my week', 'Naplánuj mi týden')], ['two', L('Find me 2 hours', 'Najdi mi 2 hodiny')]],
    card: [['card', L('How am I doing?', 'Jak jsem na tom?')], ['stuck', L('What is holding me back?', 'Co mě brzdí?')], ['weekly', L('Sum up the week', 'Shrň týden')], ['layout', L('Rebuild the card', 'Přestav kartu')], ['week', L('Plan the rest', 'Naplánuj zbytek')]]
  });
  let CTX = {};
  const RX = [[/napl[aá]nuj.*t[yý]d|rozlo[zž].*t[yý]d|plan (my|the) week/i, 'week'], [/nest[ií]h|v[sš]e(chno)? na z[ií]tra|can.?t make it|move (everything|all) to tomorrow/i, 'late'], [/2 hod|dv[eě] hod|najdi.*[cč]as|find.*(2|two) hours/i, 'two'], [/jak jsem na tom|jak to jde|how am i doing/i, 'card'], [/co m[eě] brzd|zasekl|holding me back|stuck/i, 'stuck'], [/shr[nň].*den|sum up.*day/i, 'sumday'], [/shr[nň].*t[yý]d|t[yý]denn[ií] shrnut|week in words|sum up.*week/i, 'weekly'], [/ve[cč]ern[ií] uz[aá]v|zav[rř][ií]t den|wrap.?up|close the day/i, 'evening'], [/[uú]klid.*board|clean.*board/i, 'clean'], [/p[rř]estav.*kart|rebuild.*card/i, 'layout'], [/^(nastav|zm[eě][nň]).*(vzhled|re[zž]im)|tmav[yý] re[zž]|sv[eě]tl[yý] re[zž]|liquid vzhled|barevn[yý] vzhled|(dark|light) mode|(liquid|colour|color) look/i, 'setup'], [/^jak (ud[eě]l|zm[eě]n|p[rř]id|vypn)|^kde (je|najdu|vypnu)|^how do i/i, 'how']];
  function route(text, t) { if (!lvl()) return false; const m = RX.find(r => r[0].test(String(text || ''))); if (!m) return false; CTX = t && t.type ? t : (V.card ? { type: 'card', card: V.card } : {}); run(m[1], text); return true; }
  O.route = route;
  function run(f, text) { const fn = FLOW[f]; if (!fn) return; try { fn(text || ''); const sh = document.querySelector('#sheet .p7s'); if (sh) sh.dataset.f = f; } catch (e) { console.error(e); toast(esc(L('That did not work.', 'Tohle se nepovedlo.'))); } setTimeout(decorate, 80); }
  O.run = run;
  O.ai = function (t) {
    CTX = t && t.type ? t : {}; if (!CTX.card && V.card) CTX = { type: 'card', card: V.card };
    const k = CTX.type === 'card' ? 'card' : V.tab === 'board' ? 'board' : 'now'; const c = CTX.card && cardById(CTX.card);
    sheet(c ? c.name : L('Ask Aurora', 'Zeptej se Aurory'), '<div class="p7in"><input id="p7q" placeholder="' + esc(L('Write it your way…', 'Napiš to po svém…')) + '" autocomplete="off" enterkeyhint="send"></div><span class="p7lab">' + esc(L('Or straight away', 'Nebo rovnou')) + '</span><div class="p7chips">' + CMDS()[k].map(([f, l]) => '<button data-a="o7Run" data-f="' + f + '">' + esc(l) + '</button>').join('') + '</div>' + FROM().replace('</span>', ' ' + esc(L('Anything else you type goes on as before.', 'Cokoli jiného napíšeš, jde dál jako dřív.')) + '</span>'),
      { mount: el => { const q = el.querySelector('#p7q'); q.addEventListener('keydown', e => { if (e.key !== 'Enter' || !q.value.trim()) return; const v = q.value.trim(); if (route(v, CTX)) return; closeSheet(true); setTimeout(() => { try { window.ORB && ORB.ask ? ORB.ask(CTX.type ? CTX : null, v, true) : openAdd({ text: v }); } catch (er) {} }, 240); }); } });
  };
  ACT.o7Run = el => run(el.dataset.f, el.dataset.x || '');
  /* v2078 · the Home sentence: shown once per kind and day, then a chip in the header */
  let SAYOPEN = false, SAYT = 0;
  const sayKey = sn => T() + '|' + (sn && sn.f || '');
  const saySeen = () => { let sn = null; try { sn = sentence(); } catch (e) {} SAYOPEN = false; clearTimeout(SAYT); SAYT = 0; if (sn && S.o7seen !== sayKey(sn)) { S.o7seen = sayKey(sn); save(); } decorate(); };
  const sayTimer = () => { clearTimeout(SAYT); SAYT = setTimeout(() => { if (document.hidden) return sayTimer(); saySeen(); }, 9000); };
  ACT.o7SayX = (el, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); haptic(); saySeen(); };
  ACT.o7SayGo = el => { const f = el.dataset.f; saySeen(); run(f, ''); };
  ACT.o7SayOpen = () => { haptic(); SAYOPEN = true; decorate(); };
  ACT.o7Ask = el => { CTX = { type: 'card', card: el.dataset.id || V.card }; run('card'); };
  const FLOW = {};
  const cardOf = () => cardById(CTX.card || V.card) || null;

  FLOW.week = () => {
    const d = T(), cid = CTX.card || null; const nod = openItems().filter(i => !i.date && i.card && (!cid || i.card === cid)).slice(0, 7);
    const over = openItems().filter(i => i.date && i.date < d && (!cid || i.card === cid)).slice(0, 5);
    const pool = over.concat(nod); if (!pool.length) return sheet(L('Plan my week', 'Naplánuj mi týden'), '<div class="p7ans"><p>' + esc(L('Everything already has its day. Nothing to spread.', 'Všechno už má svůj den. Není co rozkládat.')) + '</p></div>');
    /* a day you never tick anything on stays free */
    const dn = [0, 0, 0, 0, 0, 0, 0]; S.items.forEach(i => { if (i.repeat) (i.doneDates || []).forEach(x => { if (x >= addD(d, -42)) dn[dow(x)]++; }); else if (i.done && i.doneOn && i.doneOn >= addD(d, -42)) dn[dow(i.doneOn)]++; });
    const tot = dn.reduce((a, b) => a + b, 0); const off = tot >= 12 ? dn.map((n, k) => n === 0 ? k : -1).filter(k => k >= 0 && k >= 5) : [];
    const days = []; for (let k = 0; k < 9 && days.length < 6; k++) { const x = addD(d, k); if (off.includes(dow(x))) continue; days.push(x); }
    const load = x => itemsOn(x).filter(i => !isDone(i, x)).length; const plan = [];
    pool.forEach(i => { const x = days.slice().sort((a, b) => (load(a) + plan.filter(p => p.d === a).length) - (load(b) + plan.filter(p => p.d === b).length) || a.localeCompare(b))[0]; plan.push({ i, d: x }); });
    plan.sort((a, b) => a.d.localeCompare(b.d));
    PEND = { apply: () => { const old = plan.map(p => [p.i, p.i.date]); plan.forEach(p => { p.i.date = p.d; }); return () => old.forEach(([i, x]) => { i.date = x; }); }, done: L('The week is spread · ', 'Týden je rozložený · ') + plan.length };
    sheet(L('Plan my week', 'Naplánuj mi týden'), plan.map(p => '<div class="p7row"><small>' + WD()[dow(p.d)] + '</small><b>' + esc(p.i.t) + '</b>' + (p.i.date ? '<span class="p7bd">' + esc(L('overdue', 'po termínu')) + '</span>' : '<span class="p7bd nv">' + esc(L('new', 'nové')) + '</span>') + '</div>').join('')
      + off.map(k => '<div class="p7row"><small>' + WD()[k] + '</small><b style="opacity:.55">' + esc(L('free', 'volno')) + '</b><span class="p7bd">' + esc(L('you never tick anything', 'nic neodškrtáváš')) + '</span></div>').join('')
      + why(L('these have no day or are overdue, spread over the lightest days', 'tyhle věci nemají den nebo jsou po termínu, rozkládám je na nejvolnější dny')) + '<span class="p7note">' + esc(L('Nothing is written until you tap OK.', 'Nic se nezapíše, dokud nedáš Sedí.')) + '</span>' + two('o7Apply'));
  };
  FLOW.late = text => {
    const d = T(), tm = addD(d, 1); const its = todayOpen(); const mv = its.filter(i => !i.repeat), st = its.filter(i => i.repeat);
    if (!mv.length) return sheet(L('I can’t make it today', 'Dneska nestíhám'), '<div class="p7ans"><p>' + esc(L('There is nothing left today that can be moved.', 'Na dnešku už není nic, co by šlo přesunout.')) + '</p></div>');
    PEND = { apply: () => { const old = mv.map(i => [i, i.date]); mv.forEach(i => { i.date = tm; }); return () => old.forEach(([i, x]) => { i.date = x; }); }, done: L('Moved to tomorrow · ', 'Přesunuto na zítra · ') + mv.length };
    sheet(L('I can’t make it today', 'Dneska nestíhám'), mv.map(i => '<div class="p7row"><b>' + esc(i.t) + '</b><span class="p7bd nv">→ ' + esc(L('tomorrow', 'zítra') + (i.time ? ' ' + i.time : '')) + '</span></div>').join('') + st.map(i => '<div class="p7row"><b>' + esc(i.t + (i.time ? ' · ' + i.time : '')) + '</b><span class="p7bd">' + esc(L('stays', 'zůstává')) + '</span></div>').join('') + '<span class="p7note">' + esc(st.length ? L('Repeating things stay where they are.', 'Opakované věci zůstávají, kde jsou.') : L('You can undo it.', 'Jde to vrátit.')) + '</span>' + two('o7Apply', L('Move', 'Přesuň')));
  };
  FLOW.two = () => {
    const d = T(); const cand = [1, 2, 3, 4, 5, 6].map(k => addD(d, k)).map(x => ({ x, n: itemsOn(x).length, am: itemsOn(x).filter(i => i.time && i.time < '12:00').length })).sort((a, b) => a.am - b.am || a.n - b.n || a.x.localeCompare(b.x))[0];
    const nx = S.cards.filter(c => c.type === 'project' && !c.paused).map(c => projectStats(c.id).next).filter(Boolean)[0] || null; const c = nx && nx.card ? cardById(nx.card) : null;
    PEND = { apply: () => { const it = { id: uid(), t: L('2 h block', 'Blok 2 h') + (nx ? ' · ' + nx.t : ''), date: cand.x, time: '09:00', dur: 120, remind: 10, created: T(), card: c ? c.id : null }; S.items.push(it); return () => { S.items = S.items.filter(i => i !== it); }; }, done: L('The block is in Plan · ', 'Blok je v Plánu · ') + dayShort(cand.x) };
    sheet(L('Find me 2 hours', 'Najdi mi 2 hodiny'), '<div class="p7ans"><p><b>' + esc(dayName(cand.x) + ', 9:00–11:00') + '</b></p><p>' + esc(cand.n ? L('That day has ' + N(cand.n, 'thing', 'things') + ' and nothing with a time before noon.', 'Ten den máš ' + N(cand.n, '', '', 'věc', 'věci', 'věcí') + ' a nic s časem před polednem.') : L('That day is empty so far.', 'Ten den je zatím prázdný.')) + (nx ? ' ' + esc(L('I would use it for “' + nx.t + '”.', 'Dal bych tam „' + nx.t + '“.')) : '') + '</p></div>' + FROM() + two('o7Apply', L('Block it', 'Zablokovat'), L('Just to know', 'Jen vědět')));
  };
  FLOW.card = () => {
    const c = cardOf(); if (!c) return FLOW.sumday(); let h = '';
    if (c.type === 'project') { const ps = projectStats(c.id), ms = c.ms || [], md = ms.filter(m => m.done).length; const st = openItems().filter(i => i.card === c.id && i.date && i.date < T())[0]; const nm = ms.find(m => !m.done);
      h = '<p><b>' + esc(L(ps.done + ' of ' + ps.total + ' steps', ps.done + ' z ' + ps.total + ' kroků') + (ms.length ? L(', ' + md + ' of ' + ms.length + ' milestones', ', ' + md + ' z ' + ms.length + ' milníků') : '')) + '.</b></p><p>' + esc((st ? L('“' + st.t + '” has been waiting since ' + dayShort(st.date) + '. ', '„' + st.t + '“ čeká od ' + dayShort(st.date).toLowerCase() + '. ') : '') + (ps.next ? L('The next step is “' + ps.next.t + '”', 'Další krok je „' + ps.next.t + '“') + (ps.next.date ? ' (' + dayShort(ps.next.date).toLowerCase() + '). ' : L(', it has no day yet. ', ', zatím nemá den. ')) : L('No next step. ', 'Žádný další krok. ')) + (nm ? L('Next milestone: ' + nm.t + '.', 'Další milník: ' + nm.t + '.') : '')) + '</p>'; }
    else if (c.type === 'habit') { const w = habitWeek(c.id).filter(Boolean).length, g = goalOf(c); h = '<p><b>' + esc(L('This week ' + w + ' of ' + g, 'Tento týden ' + w + ' z ' + g)) + '.</b></p>' + notes(c.id).slice(0, 2).map(n => '<p>' + esc(n.t) + '.</p>').join(''); }
    else { const ms = monthStats(c, T()); h = '<p><b>' + esc(L('This month ' + ms.done + ' of ' + ms.total, 'Tento měsíc ' + ms.done + ' z ' + ms.total)) + '.</b></p>' + notes(c.id).slice(0, 2).map(n => '<p>' + esc(n.t) + '.</p>').join(''); }
    sheet(c.name, '<div class="p7ans">' + h + '</div>' + '<span class="p7why">' + esc(L('From: the card’s history and this week’s plan', 'Z čeho: historie karty a plán na tento týden')) + ' · <button data-a="o7Notes" data-id="' + c.id + '">' + esc(L('notebook', 'zápisník')) + '</button></span><div class="p7chips"><button data-a="o7Run" data-f="stuck">' + esc(L('What is holding me back?', 'Co mě brzdí?')) + '</button><button data-a="o7Run" data-f="week">' + esc(L('Plan the rest', 'Naplánuj zbytek')) + '</button><button data-a="o7Run" data-f="weekly">' + esc(L('Sum up the week', 'Shrň týden')) + '</button></div>');
  };
  FLOW.stuck = () => { const c = cardOf(); const st = openItems().filter(i => (!c || i.card === c.id)).map(i => ({ i, n: daysBetween(i.date && i.date < T() ? i.date : (i.created || T()), T()) })).filter(x => x.n >= 5).sort((a, b) => b.n - a.n).slice(0, 3);
    sheet(L('What is holding me back?', 'Co mě brzdí?'), '<div class="p7ans">' + (st.length ? '<p><b>' + esc(L(N(st.length, 'thing has', 'things have') + ' been standing for more than 5 days.', N(st.length, '', '', 'věc stojí', 'věci stojí', 'věcí stojí') + ' déle než 5 dní.')) + '</b></p>' + st.map(x => '<p>' + esc('„' + x.i.t + '“ · ' + N(x.n, 'day', 'days', 'den', 'dny', 'dní') + (x.i.date ? '' : L(', no day', ', nemá den'))) + '</p>').join('') : '<p>' + esc(L('Nothing is stuck.', 'Nic se nezaseklo.')) + '</p>') + '</div>' + FROM() + (st.length ? '<div class="p7chips"><button class="v" data-a="o7Run" data-f="week">' + esc(L('Give them a day', 'Dát jim den')) + '</button><button data-a="o7Focus" data-id="' + st[0].i.id + '">' + esc(L('Start the first', 'Začít první')) + '</button></div>' : '')); };
  FLOW.sumday = () => { const d = T(), its = itemsOn(d), dn = its.filter(i => isDone(i, d)); const tm = its.filter(i => i.time && !isDone(i, d)).sort((a, b) => a.time.localeCompare(b.time)); const left = its.length - dn.length;
    sheet(L('Today', 'Dnešek'), '<div class="p7ans"><p><b>' + esc(L(dn.length + ' of ' + its.length + ' done', dn.length + ' z ' + its.length + ' hotovo')) + '.</b></p>' + (tm.length ? '<p>' + esc(L('With a time: ', 'S časem: ') + tm.map(i => i.time + ' ' + i.t).join(', ')) + '.</p>' : '') + '<p>' + esc(!its.length ? L('Nothing is planned.', 'Nic není v plánu.') : left > 4 ? L('That is a lot for one day, I would move something.', 'Je toho na jeden den hodně, něco bych posunul.') : left ? L('It can be done.', 'Dá se to stihnout.') : L('All done.', 'Všechno hotovo.')) + '</p></div>' + FROM() + (left ? '<div class="p7chips"><button class="v" data-a="o7Focus">' + esc(L('Just this now', 'Teď jen tohle')) + '</button><button data-a="o7Run" data-f="late">' + esc(L('I can’t make it', 'Nestíhám')) + '</button></div>' : '')); };
  function weekText(c) { const ws = weekStart(T()); const dn = S.items.filter(i => !i.repeat && i.done && i.doneOn >= ws && (!c || i.card === c.id)); const reps = S.items.filter(i => i.repeat && i.repeat !== 'monthly' && (!c || i.card === c.id)).reduce((n, i) => n + (i.doneDates || []).filter(x => x >= ws).length, 0); const mo = S.moments.filter(m => !m.sys && (m.d || '') >= ws && (!c || m.card === c.id)).length; const st = openItems().filter(i => i.date && i.date < T() && (!c || i.card === c.id));
    return '<p><b>' + esc(L('What happened.', 'Co se stalo.')) + '</b> ' + esc((dn.length ? L(N(dn.length, 'step', 'steps') + ' done: ', 'Hotovo ' + N(dn.length, '', '', 'krok', 'kroky', 'kroků') + ': ') + dn.slice(0, 3).map(i => i.t).join(', ') + '.' : L('No step this week.', 'Žádný krok tento týden.')) + (reps ? ' ' + L('Rhythm ', 'Rytmus ') + reps + '×.' : '') + (mo ? ' ' + L(N(mo, 'thing', 'things') + ' on the board.', 'Na board ' + pl(mo, 'přibyla', 'přibyly', 'přibylo') + ' ' + N(mo, '', '', 'věc', 'věci', 'věcí') + '.') : '')) + '</p><p><b>' + esc(L('What is standing.', 'Co stojí.')) + '</b> ' + esc(st.length ? st.slice(0, 2).map(i => '„' + i.t + '“').join(L(' and ', ' a ')) + '.' : L('Nothing.', 'Nic.')) + '</p><p><b>' + esc(L('What next.', 'Co dál.')) + '</b> ' + esc(st.length ? L('I would start with what has been standing the longest.', 'Začal bych tím, co stojí nejdéle.') : L('Keep the pace.', 'Drž tempo.')) + '</p>'; }
  FLOW.weekly = () => { const c = CTX.card ? cardById(CTX.card) : null; sheet(c ? L('The week · ', 'Týden · ') + c.name : L('Your week', 'Tvůj týden'), '<div class="p7ans">' + weekText(c) + '</div>' + FROM() + '<div class="p7chips"><button class="v" data-a="o7Run" data-f="week">' + esc(L('Plan what is left', 'Naplánuj, co zbývá')) + '</button></div>'); };
  FLOW.evening = () => { const d = T(), its = itemsOn(d), dn = its.filter(i => isDone(i, d)), left = its.filter(i => !isDone(i, d) && !i.repeat); const x = left[0];
    PEND = x ? { apply: () => { const od = x.date, ot = x.time; x.date = addD(d, 1); if (!x.time) x.time = '08:00'; const k = 'ev:' + x.id; const prev = (S.o7nb || []).slice(); S.o7nb = prev.filter(n => n.k !== k).concat({ k, c: x.card || '', t: L('You put off “' + x.t + '”, so it goes first in the morning', '„' + x.t + '“ odkládáš, proto jde ráno jako první'), s: L('from the evening wrap-up ', 'z večerní uzávěrky ') + dayShort(d) }).slice(-12); return () => { x.date = od; x.time = ot; S.o7nb = prev; }; }, done: L('First thing tomorrow · noted', 'Zítra ráno jako první · zapsáno') } : null;
    sheet(L('Evening wrap-up', 'Večerní uzávěrka'), '<div class="p7ans"><p><b>' + esc(L(dn.length + ' of ' + its.length + ' done', dn.length + ' z ' + its.length + ' hotovo')) + '.</b></p><p>' + esc(dn.length ? L('Landed: ', 'Přistálo: ') + dn.slice(0, 3).map(i => i.t).join(', ') + '.' : L('Nothing landed today. It happens.', 'Dnes nepřistálo nic. To se stává.')) + '</p>' + (x ? '<p>' + esc(L('Left: “' + x.t + '”', 'Zůstalo: „' + x.t + '“') + (left.length > 1 ? ' +' + (left.length - 1) : '') + '.') + '</p>' : '') + '</div>' + (x ? '<div class="p7ans p7ask"><b>' + esc(L('Do you want it first thing tomorrow?', 'Chceš ji zítra ráno jako první?')) + '</b></div>' + two('o7Apply', L('Yes', 'Ano'), L('No', 'Ne')) : '<button class="p7vb" data-a="sheetCancel">' + esc(L('Close the day', 'Zavřít den')) + '</button>')); };
  FLOW.proj = id => { const m = S.moments.find(x => x.id === id); if (!m) return; const name = (m.note || L('New project', 'Nový projekt')).split('\n')[0].slice(0, 32).trim(); const steps = [L('Check the idea', 'Ověřit nápad'), L('First version', 'První verze'), L('Show it to people', 'Ukázat lidem')]; const first = L('Write down what it should do', 'Sepsat, co to má umět');
    PEND = { apply: () => { const c = { id: uid(), name, type: 'project', color: '#e0843a', deadline: null, note: '', created: T(), ms: steps.map(tx => ({ id: uid(), t: tx, done: null })) }; const it = { id: uid(), t: first, card: c.id, date: addD(T(), 1), created: T() }; S.cards.push(c); S.items.push(it); const oc = m.card; m.card = c.id; setTimeout(() => { try { openCard(c.id); } catch (e) {} }, 500); return () => { S.cards = S.cards.filter(x => x !== c); S.items = S.items.filter(x => x !== it); m.card = oc; if (V.card === c.id) closeCard(true); }; }, done: L('Project created', 'Projekt založený') };
    try { if (typeof closeViewer === 'function') closeViewer(); } catch (e) {}
    sheet(L('Idea → project', 'Z nápadu projekt'), '<div class="p7ans q">„' + esc(m.note || '') + '“</div><div class="p7row"><b>' + esc(L('Card', 'Karta')) + '</b><span class="p7bd nv">' + esc(name) + '</span></div><div class="p7row"><b>' + esc(L('Milestones', 'Milníky')) + '</b><span class="p7bd wrap">' + esc(steps.join(' → ')) + '</span></div><div class="p7row"><b>' + esc(L('First step', 'První krok')) + '</b><span class="p7bd wrap">' + esc(first + ' · ' + L('tomorrow', 'zítra')) + '</span></div><span class="p7note">' + esc(L('You can change the milestones and the step in the card.', 'Milníky a krok si pak v kartě upravíš.')) + '</span>' + two('o7Apply', L('Create', 'Založit'))); };
  FLOW.clean = () => { const seenT = {}, dup = [], old = []; S.moments.forEach(m => { if (m.kind !== 'note' || m.sys || m.pin) return; const k = (m.note || '').trim().toLowerCase(); if (!k) return; if (seenT[k]) dup.push(m); else seenT[k] = m; });
    S.moments.forEach(m => { if (m.sys || m.pin || dup.includes(m) || m.kind !== 'note') return; if (!(m.planned && itemById(m.planned)) && !m.card && daysBetween(m.d || T(), T()) >= 30) old.push(m); });
    const all = dup.concat(old).slice(0, 12); if (!all.length) return sheet(L('Clean up the board', 'Úklid boardu'), '<div class="p7ans"><p>' + esc(L('The board is clean. Nothing old, nothing twice.', 'Board je čistý. Nic starého ani dvakrát.')) + '</p></div>');
    PEND = { apply: () => { const gone = all.slice(); S.moments = S.moments.filter(m => !gone.includes(m)); return () => { gone.forEach(m => S.moments.push(m)); }; }, done: L('Cleaned · ', 'Uklizeno · ') + all.length };
    sheet(L('Clean up the board', 'Úklid boardu'), all.map(m => '<div class="p7row"><b>' + esc(m.note || '') + '</b><span class="p7bd' + (dup.includes(m) ? ' nv' : '') + '">' + esc(dup.includes(m) ? L('twice', 'dvakrát') : N(daysBetween(m.d, T()), 'day', 'days', 'den', 'dny', 'dní')) + '</span></div>').join('') + '<span class="p7note">' + esc(L('Only ideas without a card and without a day, older than 30 days, or written twice. You can undo it.', 'Jen nápady bez karty a bez dne starší 30 dní, nebo zapsané dvakrát. Jde to vrátit.')) + '</span>' + two('o7Apply', L('Clean up', 'Uklidit'), L('Keep', 'Nechat'))); };
  FLOW.layout = () => { const c = cardOf(); if (!c) return; if (c.type !== 'project') return sheet(L('Rebuild the card', 'Přestav kartu'), '<div class="p7ans"><p>' + esc(L('This works for project cards. Here use Edit at the top of the card.', 'Tohle umím u projektů. Tady použij Upravit nahoře v kartě.')) + '</p></div>');
    const shots = cardMoments(c.id).filter(m => m.kind === 'photo' || m.kind === 'video').length; const gal = c.hview !== 'gal' && shots >= 2;
    if (!gal && c.hview !== 'gal') return sheet(L('Rebuild the card', 'Přestav kartu'), '<div class="p7ans"><p>' + esc(L('The card has few pictures, the list fits it best.', 'V kartě je málo obrázků, seznam jí sedí nejlíp.')) + '</p></div>');
    PEND = { apply: () => { const o = c.hview, ob = c.border ? c.border.slice() : null; c.hview = gal ? 'gal' : 'list'; if (gal) c.border = ['nums', 'hist', 'ms', 'next', 'noday', 'val', 'tools']; else delete c.border; return () => { c.hview = o; if (ob) c.border = ob; else delete c.border; }; }, done: gal ? L('Rebuilt: gallery on top', 'Přestavěno: galerie nahoře') : L('Back to the list', 'Zpátky na seznam') };
    sheet(L('Rebuild the card', 'Přestav kartu'), '<div class="p7ans"><p><b>' + esc(L('The card has ' + N(shots, 'picture', 'pictures'), 'V kartě ' + pl(shots, 'je', 'jsou', 'je') + ' ' + N(shots, '', '', 'obrázek', 'obrázky', 'obrázků')) + '.') + '</b></p><p>' + esc(gal ? L('I would show the history as a gallery right under the progress, steps below it.', 'Dal bych historii jako galerii hned pod postup, kroky až pod ni.') : L('I would put the history back as a list and the steps on top.', 'Vrátil bych historii na seznam a kroky nahoru.')) + '</p></div>' + two('o7Apply', L('Rebuild', 'Přestav'), L('Keep', 'Nechat'))); };
  FLOW.retro = () => { const c = cardOf(); if (!c) return; const dn = cardItems(c.id).filter(i => i.done && i.doneOn).map(i => ({ i, n: Math.max(0, daysBetween(i.created || i.doneOn, i.doneOn)) })).sort((a, b) => b.n - a.n); const days = daysBetween(c.created || T(), T()); const noday = dn.filter(x => !x.i.date).length;
    sheet('Retro · ' + c.name, '<div class="p7ans"><p><b>' + esc(N(days, 'day', 'days', 'den', 'dny', 'dní') + ', ' + N(dn.length, 'step', 'steps', 'krok', 'kroky', 'kroků') + ', ' + N((c.ms || []).length, 'milestone', 'milestones', 'milník', 'milníky', 'milníků')) + '.</b></p>' + (dn[0] ? '<p><b>' + esc(L('Took the longest:', 'Nejdéle trvalo:')) + '</b> ' + esc('„' + dn[0].i.t + '“, ' + N(dn[0].n, 'day', 'days', 'den', 'dny', 'dní')) + '.</p>' : '') + (dn.length > 1 ? '<p><b>' + esc(L('Quickest:', 'Nejrychleji:')) + '</b> ' + esc('„' + dn[dn.length - 1].i.t + '“') + '.</p>' : '') + '</div>' + FROM() + '<button class="p7vb" data-a="o7RetroSave">' + esc(L('Save to the notebook', 'Uložit do zápisníku')) + '</button>'); };
  ACT.o7RetroSave = () => { const c = cardOf(); if (!c) return closeSheet(true); const dn = cardItems(c.id).filter(i => i.done && i.doneOn).map(i => ({ i, n: Math.max(0, daysBetween(i.created || i.doneOn, i.doneOn)) })).sort((a, b) => b.n - a.n)[0]; const k = 'retro:' + c.id; S.o7nb = (S.o7nb || []).filter(n => n.k !== k).concat({ k, c: c.id, t: L(c.name + ' took ' + daysBetween(c.created || T(), T()) + ' days', c.name + ' trval ' + daysBetween(c.created || T(), T()) + ' dní') + (dn ? L(', the longest was “' + dn.i.t + '”', ', nejdéle „' + dn.i.t + '“') : ''), s: L('from the project retro', 'z retra projektu') }).slice(-12); save(); closeSheet(true); toast(orb('s') + esc(L('Saved to the notebook', 'Uloženo do zápisníku'))); };
  FLOW.setup = text => { const tx = String(text || '').toLowerCase(); const act = /klidn|calm|\bcist|\bčist|clean/.test(tx) ? [L('Calm look', 'Klidný vzhled'), () => { S.b7look = 'calm'; }] : /liquid/.test(tx) ? [L('Liquid look', 'Vzhled Liquid'), () => { S.b7look = 'glass'; }] : /barev|colou?r/.test(tx) ? [L('Colour look', 'Barevný vzhled'), () => { S.b7look = 'color'; }] : /sv[eě]tl|light/.test(tx) ? [L('Light mode', 'Světlý režim'), () => { S.mode = 'light'; }] : /tmav|dark/.test(tx) ? [L('Dark mode', 'Tmavý režim'), () => { S.mode = 'dark'; }] : null;
    if (act) { const o = { l: S.b7look, m: S.mode }; act[1](); save(); try { applyLook(); } catch (e) {} closeSheet(true); rer(); toast(orb('s') + esc(act[0] + L(' is on', ' je zapnutý')), { label: L('Undo', 'Vrátit'), fn: () => { S.b7look = o.l; S.mode = o.m; save(); try { applyLook(); } catch (e) {} rer(); } }); return; }
    sheet(L('Set up the app', 'Nastav mi appku'), '<div class="p7chips">' + [['calm', L('Calm look', 'Klidný vzhled')], ['liquid', L('Liquid look', 'Liquid vzhled')], ['colour', L('Colour look', 'Barevný vzhled')], ['light', L('Light mode', 'Světlý režim')], ['dark', L('Dark mode', 'Tmavý režim')]].map(x => '<button data-a="o7Run" data-f="setup" data-x="' + x[0] + '">' + esc(x[1]) + '</button>').join('') + '</div>'); };
  const HOW = () => { const h = S.cards.find(c => c.type === 'habit'), p = S.cards.find(c => c.type === 'project'), any = S.cards[0]; return [
    h && [L('How do I change the rhythm?', 'Jak změním rytmus?'), L('Open the repeating card and tap the days in the Rhythm block.', 'Otevři opakovanou kartu a ťukni na dny v bloku Rytmus.'), () => { openCard(h.id); return '.k7rdd'; }],
    p && [L('How do I add a milestone?', 'Jak přidám milník?'), L('In a project card there is a Milestones block.', 'V kartě projektu je blok Milníky.'), () => { openCard(p.id); return '.k7ms, .k7ms0'; }],
    any && [L('How do I give a card my own photo?', 'Jak dám kartě vlastní fotku?'), L('In the card tap Edit at the top, the first choice is the background.', 'V kartě nahoře Upravit, první volba je pozadí.'), () => { openCard(any.id); return '[data-a="a3Blocks"]'; }],
    [L('Where do I switch this helper off?', 'Kde tohohle pomocníka vypnu?'), L('Settings, the Aurora helps block.', 'Nastavení, blok Aurora pomáhá.'), () => { openSettings(); return '.p7setg'; }]].filter(Boolean); };
  FLOW.how = text => { const H = HOW(); const k = text ? H.findIndex(h => h[0] === text) : -1;
    if (k >= 0) return sheet(L('How do I…?', 'Jak udělám…?'), '<div class="p7ans q">' + esc(H[k][0]) + '</div><div class="p7ans"><p>' + esc(H[k][1]) + '</p></div><button class="p7vb" data-a="o7Show" data-k="' + k + '">' + esc(L('Show me', 'Ukaž mi to')) + '</button>');
    sheet(L('How do I…?', 'Jak udělám…?'), '<div class="p7chips col">' + H.map(h => '<button data-a="o7Run" data-f="how" data-x="' + esc(h[0]) + '">' + esc(h[0]) + '</button>').join('') + '</div>'); };
  ACT.o7Show = el => { const h = HOW()[+el.dataset.k]; closeSheet(true); if (!h) return; let sel = ''; try { sel = h[2](); } catch (e) {} setTimeout(() => { decorate(); const tg = [...document.querySelectorAll(sel)].find(e => e.offsetParent !== null); if (tg) { tg.scrollIntoView({ block: 'center', behavior: 'smooth' }); tg.classList.add('p7hl'); setTimeout(() => tg.classList.remove('p7hl'), 3400); } }, 900); };

  /* ================= Where does it belong? · small things on its own ================= */
  ACT.o7Kam = (el, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); const m = S.moments.find(x => x.id === el.dataset.id); if (!m) return;
    sheet(L('Where does it belong?', 'Kam to patří?'), '<div class="p7ans q">„' + esc((m.note || m.title || '').slice(0, 140)) + '“</div><div class="p7chips">' + S.cards.map(c => '<button data-a="o7KamSet" data-id="' + m.id + '" data-c="' + c.id + '"><span class="a2-dot" style="--c:' + c.color + ';margin-right:6px"></span>' + esc(c.name) + '</button>').join('') + '</div>' + (m.kind === 'note' ? '<button class="p7gb" data-a="o7Proj" data-id="' + m.id + '">' + esc(L('Make a project out of it', 'Udělat z toho projekt')) + '</button>' : '')); };
  ACT.o7KamSet = el => { const m = S.moments.find(x => x.id === el.dataset.id); if (!m) return; m.card = el.dataset.c; closeSheet(true); save(); rer(); if (window.K73) K73.landedToast(m); };
  ACT.o7Proj = el => { FLOW.proj(el.dataset.id); };
  const da = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  function guessCard(text) { const d = ' ' + da(text) + ' '; return S.cards.find(c => { const n = da(c.name).trim(); return n.length >= 3 && d.includes(n); }) || null; }
  let KNOWN = null;
  function autoSort() {
    const ids = new Set(S.moments.map(m => m.id)); if (!KNOWN) { KNOWN = ids; return; }
    const fresh = S.moments.filter(m => !KNOWN.has(m.id)); KNOWN = ids; if (lvl() < 2) return;
    fresh.forEach(m => { if (m.card || m.sys || m.kind !== 'note' || (Date.now() - (m.ts || 0)) > 60000) return; const c = guessCard(m.note); if (!c) return; m.card = c.id; save();
      setTimeout(() => { rer(); toast('<span class="k7td" style="--c:' + c.color + '"></span>' + esc(L('Filed under ', 'Zařazeno do ') + c.name), { label: L('Undo', 'Vrátit'), fn: () => { m.card = null; save(); rer(); } }); }, 700); });
  }

  /* ================= a repeating card is just a name: the habit gets its own ================= */
  function askHabit(cid, days, time) { const c = cardById(cid); if (!c) return; let sel = (days && days.length ? days : [0, 2, 4]).slice();
    sheet(L('Rhythm', 'Rytmus'), '<h2 class="k7q">' + esc(L('What will you do there?', 'Co tam budeš dělat?')) + '</h2><span class="r7l">' + esc(L('The habit in the card ', 'Návyk v kartě ') + c.name) + '</span><div class="fld in big"><input id="p7hn" placeholder="' + esc(L('e.g. 20 pages before sleep', 'např. 20 stran před spaním')) + '" autocomplete="off" enterkeyhint="done"></div><span class="r7l" style="display:block;margin-top:14px">' + esc(L('Which days', 'Které dny')) + '</span><div class="k7rdd" style="--c:' + c.color + '">' + WD().map((w, k) => '<button type="button" data-k="' + k + '" class="' + (sel.includes(k) ? 'on' : '') + '" aria-pressed="' + sel.includes(k) + '">' + w + '</button>').join('') + '</div><span class="p7note">' + esc(L('The card keeps the name ' + c.name + '. The name is not copied into the habit.', 'Karta se dál jmenuje ' + c.name + '. Název se do návyku nepropíše.')) + '</span>',
      { right: L('Save', 'Uložit'), mount: e => { e.querySelectorAll('.k7rdd button').forEach(b => b.onclick = () => { const k = +b.dataset.k; sel = sel.includes(k) ? sel.filter(x => x !== k) : sel.concat(k); if (!sel.length) sel = [k]; e.querySelectorAll('.k7rdd button').forEach(x => { x.classList.toggle('on', sel.includes(+x.dataset.k)); x.setAttribute('aria-pressed', sel.includes(+x.dataset.k)); }); }); setTimeout(() => { const i = e.querySelector('#p7hn'); i && i.focus(); }, 320); },
        onSave: () => { const v = (document.getElementById('p7hn').value || '').trim(); if (!v) { toast(esc(L('Write what you will do there.', 'Napiš, co tam budeš dělat.'))); return; } sel.sort((a, b) => a - b); S.items.push({ id: uid(), t: v.slice(0, 80), card: c.id, created: T(), date: T(), time: time || '', remind: time ? 10 : undefined, repeat: sel.length === 7 ? 'daily' : 'days', days: sel.length === 7 ? null : sel, doneDates: [] }); c.goal = sel.length; closeSheet(true); save(); haptic(); rer(); toast('<span class="k7td" style="--c:' + c.color + '"></span>' + esc('„' + v + '“ · ' + sel.map(k => WD()[k]).join(' '))); } }); }
  O.askHabit = askHabit;
  const noRep = c => c && c.type === 'habit' && window.R71 && R71.repItem && !R71.repItem(c);
  const _kd = ACT.k7Day; if (_kd) ACT.k7Day = function (el) { const c = cardById(el.dataset.id); if (noRep(c)) return askHabit(c.id, [+el.dataset.k]); return _kd.apply(this, arguments); };
  const _rr = ACT.r7Rhythm; if (_rr) ACT.r7Rhythm = function (el) { const id = String((el && el.dataset && (el.dataset.cid || el.dataset.id)) || '').split(':').pop() || V.card; const c = cardById(id); if (noRep(c)) return askHabit(c.id); return _rr.apply(this, arguments); };
  const _ms = ACT.k7Ms; if (_ms) ACT.k7Ms = function (el) { const r = _ms.apply(this, arguments); try { const c = cardById(el.dataset.id); if (lvl() && c && c.ms && c.ms.length >= 2 && c.ms.every(m => m.done) && (c.ms.find(m => m.id === el.dataset.k) || {}).done) setTimeout(() => { if (V.card === c.id) { CTX = { type: 'card', card: c.id }; run('retro'); } }, 2200); } catch (e) {} return r; };

  /* ================= link previews ================= */
  const ytId = u => { const m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/.exec(String(u || '')); return m ? m[1] : ''; };
  const ASKED = new Set();
  function linkMeta(m) {
    if (!m || m.kind !== 'link' || ASKED.has(m.id)) return; ASKED.add(m.id); const id = ytId(m.url); let ch = false;
    if (id && !m.image) { m.image = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'; ch = true; }
    const bare = !m.title || m.title === m.site || /^https?:\/\//.test(m.title);
    if (id && bare && navigator.onLine !== false) { fetch('https://noembed.com/embed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id)).then(r => r.json()).then(j => { if (j && j.title) { const old = m.title; m.title = String(j.title).slice(0, 120); m.site = 'youtube.com';
      S.items.forEach(i => { if (m.planned === i.id && (i.t === old || i.t === m.site || /^(youtu\.be|youtube\.com|https?:)/.test(i.t))) i.t = m.title.slice(0, 80); }); save(); rer(); } }).catch(() => {}); }
    if (ch) { save(); }
  }

  /* ================= decorate the screens after each render ================= */
  let BUSY = false;
  const WHY = () => ({ spread: L('steps in this card have no day', 'kroky v téhle kartě nemají den'), ms: L('the project has steps but no milestone', 'projekt má kroky, ale žádný milník'), day: L('that day did not work out 3 weeks in a row', 'ten den ti 3 týdny po sobě nevyšel'), gal: L('the card has many pictures', 'v kartě je hodně obrázků'), mom: L('the card has many photos', 'v kartě je hodně fotek'), bd: L('an idea for this card is lying on the board without a day', 'na boardu leží nápad k téhle kartě bez dne') });
  function navMove() { const fresh = document.querySelector('#desk .dnav'); if (fresh) { /* v2079: the orb moves over with the nav, so it does not blink out on every repaint */ const orb = document.querySelector('body > .dnav.p7mv .dorb'), sp = fresh.querySelector('[data-k="spaces"]'); if (orb && sp && !fresh.querySelector('.dorb')) sp.after(orb); document.querySelectorAll('body > .dnav.p7mv').forEach(x => x.remove()); fresh.classList.add('p7mv'); document.body.appendChild(fresh); } }
  function decorate() {
    if (BUSY || typeof S === 'undefined' || !S || !S.cards) return; BUSY = true;
    try {
      document.body.classList.toggle('o7col', colour() && S.b7look !== 'calm'); /* v2088: in the Calm look only the card itself carries colour */
      const md = mood(); document.querySelectorAll('#plusBtn, .dnav .aorb, .dnav .plus').forEach(o => { ['happy', 'gold', 'worry', 'sleep', 'think'].forEach(m => o.classList.toggle('p7m-' + m, m === md)); });
      /* Home: one sentence + Just this now */
      [document.querySelector('#s-home .a2'), desk() ? document.querySelector('#desk') : null].filter(Boolean).forEach(r => { const td = r.querySelector('.a3today'); let say = r.querySelector('.p7say'); if (!td || !lvl()) { if (say) say.remove(); if (!td) return; } const sn = lvl() ? sentence() : null; if (sn) {
        /* v2078: the sentence never pushes Home down. On the phone it lies over the header for a moment, then folds into a chip; it can be put away. */
        const mob = r.id !== 'desk', hd = mob ? r.querySelector('.a3hd') : null, seen = sayKey(sn) === S.o7seen && !SAYOPEN; let chip = r.querySelector('.p7chip');
        if (seen || (mob && !hd)) { if (say) { say.remove(); say = null; } }
        else { if (!say) { say = document.createElement('div'); say.className = 'p7say a2-in' + (mob ? ' m' : ' d'); say.setAttribute('role', 'button'); say.tabIndex = 0; say.dataset.a = 'o7SayGo'; if (mob) hd.appendChild(say); else { const host = r.querySelector('.a3g3') || td; host.parentNode.insertBefore(say, host); } sayTimer(sn); }
          if (say.dataset.h !== sn.t) { say.innerHTML = orb('s') + '<span class="tx">' + esc(sn.t) + '</span><button class="p7sx" data-a="o7SayX" aria-label="' + esc(L('Put away', 'Dát pryč')) + '">×</button>'; say.dataset.h = sn.t; } say.dataset.f = sn.f; }
        if (mob && hd && seen) { if (!chip) { chip = document.createElement('button'); chip.className = 'p7chip'; chip.dataset.a = 'o7SayOpen'; hd.insertBefore(chip, hd.lastElementChild); } if (chip.dataset.h !== sn.t) { chip.innerHTML = orb('s') + '<span>' + esc(sn.t) + '</span>'; chip.dataset.h = sn.t; chip.setAttribute('aria-label', sn.t); } } else if (chip) chip.remove(); }
        else { if (say) say.remove(); const chip = r.querySelector('.p7chip'); if (chip) chip.remove(); }
        { const hb = td.querySelector('.a3foc .a3big[data-id]'); const pn = (hb && itemById(hb.dataset.id)) || pickNow().i, pc = pn && pn.card && cardById(pn.card); const ob = td.querySelector('.a3foc .p7btn'); if (ob && hb) ob.dataset.id = hb.dataset.id; td.classList.toggle('p7hero', !!pn); td.style.setProperty('--c', pc ? pc.color : '#7d62e6'); }
        const f = td.querySelector('.a3foc'); if (f && !f.querySelector('.p7btn') && pickNow().i) { const b = document.createElement('button'); b.className = 'p7btn'; b.dataset.a = 'o7Focus'; { const hb = f.querySelector('.a3big[data-id]'); if (hb) b.dataset.id = hb.dataset.id; } b.textContent = L('Just this now', 'Teď jen tohle'); f.appendChild(b); } });
      /* Board: previews, "Where does it belong?" */
      document.querySelectorAll('.a3bt').forEach(tl => { const im = tl.querySelector('.a3bimg'); if (!im || im.dataset.p7) return; const m = S.moments.find(x => x.id === im.dataset.id); if (!m || m.kind !== 'link') { if (im) im.dataset.p7 = 1; return; } im.dataset.p7 = 1; linkMeta(m); const yt = ytId(m.url);
        if (m.image) { if (yt) { im.style.aspectRatio = '16/9'; im.style.backgroundImage = 'url(' + m.image + ')'; im.style.backgroundSize = 'cover'; im.style.backgroundPosition = 'center'; const k = im.querySelector('.a3blk'); if (k) k.remove(); im.insertAdjacentHTML('beforeend', '<span class="p7play"></span><span class="p7yt"><i></i>YouTube</span>'); } }
        else { const k = im.querySelector('.a3blk'); if (k && m.site) { k.innerHTML = '<span class="p7fav"><img alt="" src="https://www.google.com/s2/favicons?sz=64&domain=' + encodeURIComponent(m.site) + '"><b>' + esc(m.site[0].toUpperCase()) + '</b></span><b>' + esc(m.site) + '</b>'; const g = k.querySelector('img'); g.onerror = () => g.remove(); } } });
      document.querySelectorAll('.a3bn').forEach(n => { if (n.dataset.p7) return; n.dataset.p7 = 1; const m = S.moments.find(x => x.id === n.dataset.id); if (m && !m.card && !m.sys && S.cards.length) n.insertAdjacentHTML('beforeend', '<button class="p7q" data-a="o7Kam" data-id="' + m.id + '">' + esc(L('Where does it belong?', 'Kam to patří?')) + '</button>'); });
      /* Card */
      [document.getElementById('s-card'), document.getElementById('dCardMain')].filter(Boolean).forEach(r => { const c = V.card && cardById(V.card); if (!c) return;
        r.querySelectorAll('.k7ms').forEach(e => e.classList.add('p7gold'));
        r.querySelectorAll('.a3tl, .b7lst').forEach(e => { e.classList.add('p7tl'); e.style.setProperty('--c', c.color); });
        r.querySelectorAll('.k7rd').forEach(e => { e.classList.add('p7rd'); e.style.setProperty('--c', c.color); });
        r.querySelectorAll('.k7yr').forEach(e => e.classList.add('p7yr')); r.querySelectorAll('.k7val').forEach(e => e.classList.add('p7vl')); r.querySelectorAll('.k7ai').forEach(e => e.classList.add('p7av'));
        r.querySelectorAll('.a3ndr').forEach(e => e.classList.add('p7am')); r.querySelectorAll('.a3rh').forEach(e => { e.classList.add('p7rh'); e.style.setProperty('--c', c.color); });
        const nx = r.querySelector('.a3nxt'); const hero = nx && nx.parentElement; if (hero && !hero.dataset.p7) { hero.dataset.p7 = 1; hero.classList.add('p7col'); hero.style.setProperty('--c', c.color); const ps = projectStats(c.id); if (ps.next) hero.insertAdjacentHTML('beforeend', '<button class="p7btn" data-a="o7Focus" data-id="' + ps.next.id + '">' + esc(L('Start', 'Začít')) + '</button>'); }
        const ai = r.querySelector('.k7ai[data-k7ai]'); if (ai && !ai.querySelector('.p7why')) { const w = WHY()[(ai.dataset.k7ai || '').split(':')[0]]; const tx = ai.querySelector('.k7ait'); if (w && tx) tx.insertAdjacentHTML('afterend', why(w, c.id)); }
        const slot = r.querySelector('.a3slot'); r.querySelectorAll('.srcp.srcadd, .stud.empty1').forEach(p => { if (p.classList.contains('srcadd') && V.a3src && slot) return; p.remove(); });
        const bg = r.querySelector('.a3bg, .p7d2'); if (bg && !r.querySelector('.p7lnks') && !r.querySelector('.k7e') && V.blkEdit !== c.id && lvl()) bg.insertAdjacentHTML('afterend', '<div class="p7lnks"><button class="p7lnk" data-a="o7Ask" data-id="' + c.id + '">' + esc(L('How am I doing?', 'Jak jsem na tom?')) + '</button>' + (notes(c.id).length ? '<button class="p7lnk" data-a="o7Notes" data-id="' + c.id + '">' + esc(L('What Aurora knows about this card', 'Co Aurora ví o téhle kartě')) + '</button>' : '') + '</div>');
        if (r.id === 'dCardMain' && c.type === 'project' && V.blkEdit !== c.id) { const g = r.querySelector('.a3bg.d'); if (g && g.children.length > 1) { const A = document.createElement('div'), B = document.createElement('div'); const bk = k => g.querySelector(':scope > [data-bk="' + k + '"]'); const right = c.hview === 'gal' ? ['val', 'moments', 'note'] : ['hist', 'val', 'moments', 'note']; right.forEach(k => { const e = bk(k); if (e) B.appendChild(e); }); [...g.children].forEach(x => A.appendChild(x)); if (B.children.length) { const w = document.createElement('div'); w.className = 'p7d2'; w.dataset.card = c.id; w.appendChild(A); w.appendChild(B); g.replaceWith(w); } else [...A.children].forEach(x => g.appendChild(x)); } }
      });
      /* desktop: own card background in Spaces, the nav at the bottom */
      if (desk()) { document.querySelectorAll('#desk [data-a="openCard"]').forEach(tl => { const c = cardById(tl.dataset.id); if (c && c.bgImg && !tl.dataset.p7 && tl.querySelector('.a3dcn')) { tl.dataset.p7 = 1; tl.style.setProperty('background', 'linear-gradient(180deg,rgb(0 0 0/.1),rgb(0 0 0/.62)),url(' + c.bgImg + ') center/cover', 'important'); } });
        navMove(); }
      else document.querySelectorAll('body > .dnav.p7mv').forEach(x => x.remove());
      /* Settings */
      const st = document.getElementById('s-settings'); if (st && V.settingsOpen && (V.settingsPage || 'main') === 'main') { const anchor = st.querySelector('.k7aig'); const cur = st.querySelector('.p7setg'); const key = lvl() + '|' + lang();
        if (anchor && (!cur || cur.dataset.h !== key)) { if (cur) cur.remove(); anchor.insertAdjacentHTML('afterend', setBlock(key)); } }
      const dp = document.querySelector('#desk .a3grp.d.k7aig'); if (dp) { const cur = dp.parentNode.querySelector('.p7setg'); const key = lvl() + '|' + lang(); if (!cur || cur.dataset.h !== key) { if (cur) cur.remove(); dp.insertAdjacentHTML('afterend', setBlock(key)); } }
      autoSort();
    } catch (e) { console.error('o74', e); }
    BUSY = false;
  }
  O.decorate = decorate;
  const LV = () => [[L('Suggests', 'Navrhuje'), L('shows a preview, you tap OK', 'ukáže náhled, ty dáš Sedí')], [L('Small things on its own', 'Drobnosti sama'), L('files a new idea under a card when its name is in the text. Always with Undo.', 'zařadí nový nápad do karty, když je v textu její název. Vždy s Vrátit.')]];
  const setBlock = key => '<div class="p7setg" data-h="' + key + '"><div class="k7aih">' + orb() + '<span><b>' + esc(L('Aurora helps', 'Aurora pomáhá')) + '</b><span class="a2-t2">' + esc(L('Preview, OK and Undo. Counted from your data.', 'Náhled, Sedí a Vrátit. Počítá z tvých dat.')) + '</span></span></div><button class="p7setr" data-a="o7Toggle" role="switch" aria-checked="' + (lvl() > 0) + '"><span>' + esc(L('Sentence on Home and suggestions', 'Věta na Home a návrhy')) + '</span><span class="p7bd' + (lvl() ? ' nv' : '') + '">' + esc(lvl() ? L('on', 'zapnuto') : L('off', 'vypnuto')) + '</span></button><button class="p7setr" data-a="o7Level"><span>' + esc(L('How much it may do', 'Kolik jí dovolíš')) + '</span><span class="a2-t2">' + esc(lvl() ? LV()[lvl() - 1][0] : '–') + ' ›</span></button><button class="p7setr" data-a="o7Notes"><span>' + esc(L('What Aurora knows about you', 'Co o tobě Aurora ví')) + '</span><span class="a2-t2">' + esc(L('notebook', 'zápisník')) + ' ›</span></button><button class="p7setr" data-a="p76Open"><span>' + esc(L('Add a plan', 'Vložit plán')) + '</span><span class="a2-t2">' + esc(L('text or note', 'text nebo poznámka')) + ' ›</span></button></div>';
  ACT.o7Level = () => sheet(L('How much it may do', 'Kolik jí dovolíš'), '<div class="p7dial">' + LV().map((l, k) => '<button class="' + (lvl() === k + 1 ? 'on' : '') + '" data-a="o7LevelSet" data-k="' + (k + 1) + '" aria-pressed="' + (lvl() === k + 1) + '"><b>' + esc(l[0]) + '</b><span>' + esc(l[1]) + '</span></button>').join('') + '</div>');
  ACT.o7LevelSet = el => { S.o7lvl = +el.dataset.k; S.o7on = true; save(); haptic(); ACT.o7Level(); decorate(); };
  ACT.o7Toggle = () => { S.o7on = S.o7on === false; save(); haptic(); decorate(); rer(); };

  function start() {
    if (typeof S === 'undefined' || !S || !S.cards) return setTimeout(start, 150);
    /* the Watcher now speaks through the sentence on Home; with the helper off it stays a note as before */
    try { if (typeof HOME_NOTES !== 'undefined' && window.R71 && R71.watch) { const k = HOME_NOTES.indexOf(R71.watch); if (k >= 0) HOME_NOTES[k] = () => lvl() ? null : R71.watch(); } } catch (e) {}
    decorate();
    try { document.body.classList.add('p7nav'); } catch (e) {}
    /* v2079: the nav is moved in the same tick as the repaint, so the lit tab never lags behind the click */
    try { if (typeof deskRender === 'function') { const _d = deskRender; deskRender = function () { const r = _d.apply(this, arguments); try { if (desk()) navMove(); } catch (e) {} return r; }; } } catch (e) {}
    try { const mo = new MutationObserver(() => { if (BUSY) return; clearTimeout(start.t); start.t = setTimeout(decorate, 50); });
      ['app', 'desk', 'nav'].forEach(id => { const e = document.getElementById(id); if (e) mo.observe(e, { childList: true, subtree: true }); }); } catch (e) {}
    setInterval(decorate, 2000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 500)); else setTimeout(start, 500);
})();
