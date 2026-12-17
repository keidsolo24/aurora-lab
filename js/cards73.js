/* Aurora Lab · v2073 · the card is an anchor that fills itself from Plan and Board
   1. Where a check lands: "Logged in Gym · 3/4" (toast), a card tag in Plan, "Landed in …" on Board, "Landed today" on Home.
   2. An empty card shows how it fills (3 steps); connecting a source is a small link at the bottom.
   3. Project in 3 layers: what is next · history (steps + screenshots by week) · added value (the week in short, tempo).
   4. Milestones instead of a deadline (the deadline stays optional).
   5. Monthly card: the window on a month strip, the year in circles.
   6. Repeating card: days outside the rhythm are "free", the rhythm is changed by tapping the days.
   7. "Aurora suggests": rule-based suggestions (no model behind it), always Yes / No, switched in Settings.
   8. Orb: "Does it belong to a card?"; Spaces: a "new" mark on cards something landed in. */
(function () {
  const cs = () => lang() === 'cs';
  const L = (en, cz) => cs() ? cz : en;
  const pl = (n, one, few, many) => n === 1 ? one : n > 1 && n < 5 ? few : many;
  const desk = () => typeof DESK !== 'undefined' && DESK.on;
  const A3 = () => window.A3C || {};
  const rer = () => { try { render(); } catch (e) {} try { if (desk() && typeof deskRender === 'function') deskRender(); } catch (e) {} try { if (V.card && window.LABX && LABX.repaintCard) LABX.repaintCard(V.card); else if (V.card && typeof renderCard === 'function' && !desk()) renderCard(); } catch (e) {} };
  const WD2 = () => cs() ? ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'] : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  const MO3 = () => cs() ? ['led', 'úno', 'bře', 'dub', 'kvě', 'čvn', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MOF = () => cs() ? ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'] : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const da = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const ai = () => { const a = (S && S.ai) || {}; return { sun: S.weekly !== false, board: a.board !== false, ms: a.ms !== false, layout: !!a.layout }; };
  const mTitle = m => { try { if (A3().ideaTitle) return A3().ideaTitle(m); } catch (e) {} return (m.note || m.title || '').split('\n')[0] || (m.kind === 'photo' ? L('Photo', 'Fotka') : m.kind === 'video' ? 'Video' : m.kind === 'link' ? L('Link', 'Odkaz') : L('Idea', 'Nápad')); };
  const mKind = m => m.kind === 'photo' ? L('Screenshot', 'Screenshot') : m.kind === 'video' ? 'Video' : m.kind === 'link' ? L('Link', 'Odkaz') : L('Idea', 'Nápad');
  const gold = el => { try { if (el && window.R71 && R71.burst) R71.burst(el, true); } catch (e) {} };

  /* ---------- 1 · where things land ---------- */
  function prog(c) {
    if (c.type === 'habit') return habitWeek(c.id).filter(Boolean).length + '/' + goalOf(c);
    if (c.type === 'month') { const ms = monthStats(c, T()); return ms.done + '/' + ms.total; }
    const ps = projectStats(c.id); return ps.done + '/' + ps.total;
  }
  const dotc = c => '<span class="k7td" style="--c:' + c.color + '"></span>';
  function log(cardId, o) {
    if (!S) return; S.k7log = (S.k7log || []).filter(x => !(o.i && x.i === o.i && x.d === o.d) && !(o.m && x.m === o.m)).slice(-60);
    S.k7log.push(Object.assign({ c: cardId, ts: Date.now() }, o));
  }
  const valid = x => { if (!cardById(x.c)) return false; if (x.i) { const i = itemById(x.i); return !!(i && i.card === x.c && isDone(i, x.d)); } if (x.m) { const m = S.moments.find(y => y.id === x.m); return !!(m && m.card === x.c); } if (x.s) { const c = cardById(x.c); return !!((c.ms || []).find(y => y.id === x.s && y.done)); } return false; };
  /* what landed in a card since you last opened it */
  function fresh(c) { if (!c || !S.k7log) return 0; const since = c.seen || 0; return S.k7log.filter(x => x.c === c.id && x.ts > since && valid(x)).length; }
  function seen(c) { if (!c) return; if (fresh(c)) { c.seen = Date.now(); setTimeout(() => { try { save(); } catch (e) {} }, 0); } }
  /* the toast after a check */
  function doneMsg(i, d) {
    const c = i && i.card ? cardById(i.card) : null; if (!c) return esc(t('completed', i.t));
    try { log(c.id, { i: i.id, d: i.repeat === 'monthly' ? T() : (d || (i.repeat ? T() : i.date || T())) }); } catch (e) {}
    return dotc(c) + esc(L('Logged in ', 'Zapsáno do ') + c.name + ' · ' + prog(c));
  }
  /* the toast after something new on the Board */
  function momMsg(m, fallback) {
    const c = m && m.card ? cardById(m.card) : null; if (!c) return esc(fallback);
    try { log(c.id, { m: m.id }); } catch (e) {}
    return dotc(c) + esc(L('Landed in ', 'Přistálo v ') + c.name);
  }
  function landedToast(m) {
    const c = m && m.card ? cardById(m.card) : null; if (!c) { toast(esc(t('noCard'))); return; }
    toast(momMsg(m, ''), { label: L('Open', 'Otevřít'), fn: () => { try { if (typeof closeViewer === 'function') closeViewer(); } catch (e) {} openCard(c.id); } });
    try { save(); } catch (e) {}
  }
  /* Home · "Landed today" */
  function landedToday() {
    const d = T(), rows = [];
    S.items.forEach(i => { const c = i.card && cardById(i.card); if (!c) return; const on = i.repeat === 'monthly' ? Object.values(i.mDone || {}).includes(d) : i.repeat ? (i.doneDates || []).includes(d) : (i.done && i.doneOn === d); if (on) rows.push({ c, t: i.t, ts: ((S.k7log || []).find(x => x.i === i.id) || {}).ts || 0 }); });
    S.moments.forEach(m => { const c = m.card && cardById(m.card); if (!c || m.sys) return; if (m.d === d) rows.push({ c, t: m.kind === 'note' ? mTitle(m) : mKind(m) + (m.note ? ' · ' + m.note.split('\n')[0] : ''), ts: m.ts || 0, m: 1 }); });
    S.cards.forEach(c => (c.ms || []).forEach(x => { if (x.done === d) rows.push({ c, t: '✦ ' + x.t, ts: Date.now() }); }));
    return rows.sort((a, b) => b.ts - a.ts);
  }
  function landedPage() {
    const rows = landedToday(); if (!rows.length) return null;
    const cards = [...new Set(rows.map(r => r.c))];
    return '<div class="a3wp k7ld"><div class="a3sh" style="padding:0"><span class="a2-lab">' + esc(L('Landed in cards today', 'Dnes přistálo v kartách')) + ' · ' + rows.length + '</span></div>'
      + '<div class="k7ldl">' + rows.slice(0, 3).map(r => '<button class="k7ldr" data-a="openCard" data-id="' + r.c.id + '"><span class="k7td" style="--c:' + r.c.color + '"></span><span class="k7ldt">' + esc(r.t) + '</span><span class="k7tag" style="--c:' + r.c.color + '">' + esc(r.c.name) + '</span></button>').join('') + '</div>'
      + '<div class="k7ldc">' + cards.slice(0, 3).map(c => '<button class="k7ldk" style="--c:' + c.color + '" data-a="openCard" data-id="' + c.id + '"><span>' + esc(c.name) + '</span><b class="a2-num">' + esc(prog(c)) + '</b></button>').join('') + (rows.length > 3 ? '<span class="a2-t3 k7ldm">+' + (rows.length - 3) + '</span>' : '') + '</div></div>';
  }

  /* ---------- rhythm days of a repeating card ---------- */
  function rdays(c) {
    const i = window.R71 && R71.repItem ? R71.repItem(c) : null; if (!i) return null;
    if (i.repeat === 'daily') return [0, 1, 2, 3, 4, 5, 6]; if (i.repeat === 'weekdays') return [0, 1, 2, 3, 4];
    if (i.repeat === 'days') return (i.days || []).slice().sort((a, b) => a - b); return [dow(i.date || T())];
  }
  /* is this day outside the rhythm (a free day)? */
  function isFree(c, d) { const r = rdays(c); return !!(r && r.length && r.length < 7 && !r.includes(dow(d))); }
  function daysBlk(c) {
    const r = rdays(c) || []; const it = window.R71 && R71.repItem ? R71.repItem(c) : null;
    return '<div class="a2-glass a2-in k7rd"><div class="a3sh" style="padding:0"><span class="a2-lab">' + esc(L('Rhythm · tap to change', 'Rytmus · ťukni a změň')) + '</span><button class="a2-t2" data-a="r7Rhythm" data-id="' + c.id + '">' + esc(it && it.time ? it.time : L('time', 'čas')) + ' ›</button></div>'
      + '<div class="k7rdd" style="--c:' + c.color + '">' + WD2().map((w, k) => '<button class="' + (r.includes(k) ? 'on' : '') + '" data-a="k7Day" data-id="' + c.id + '" data-k="' + k + '" aria-pressed="' + r.includes(k) + '">' + esc(w) + '</button>').join('') + '</div>'
      + '<span class="a2-t3 k7sm">' + esc(r.length ? (r.length === 7 ? L('Every day.', 'Každý den.') : L('The other days are free, they do not count as missed.', 'Ostatní dny jsou volno, nepočítají se jako vynechané.')) : L('No rhythm yet. Tap the days and the task shows up in Plan.', 'Zatím bez rytmu. Ťukni na dny a úkol se objeví v Plánu.')) + '</span></div>';
  }
  ACT.k7Day = el => {
    const c = cardById(el.dataset.id); if (!c) return; const k = +el.dataset.k; let r = rdays(c) || [];
    r = r.includes(k) ? r.filter(x => x !== k) : r.concat(k).sort((a, b) => a - b);
    if (!r.length) { toast(esc(L('Keep at least one day', 'Nech aspoň jeden den'))); return; }
    let i = window.R71 && R71.repItem ? R71.repItem(c) : null;
    if (!i) { i = { id: uid(), t: c.name, card: c.id, created: T(), date: T(), doneDates: [] }; S.items.push(i); }
    i.repeat = r.length === 7 ? 'daily' : 'days'; i.days = r.length === 7 ? null : r; if (!Array.isArray(i.doneDates)) i.doneDates = [];
    c.goal = r.length; save(); haptic(); rer();
  };

  /* ---------- 4 · milestones ---------- */
  function msBlk(c) {
    const ms = c.ms || [];
    if (!ms.length) return '<div class="a2-glass a2-in k7ms0"><span class="k7msi">' + [0, 1, 2].map(() => '<i></i>').join('') + '</span><span class="k7mst"><b>' + esc(L('Milestones', 'Milníky')) + '</b><span class="a2-t2">' + esc(L('Big points on the way, instead of a deadline.', 'Velké body na cestě, místo termínu.')) + '</span></span><button class="a2-btn k7sb" data-a="k7MsEdit" data-id="' + c.id + '">' + esc(L('Add', 'Přidat')) + '</button></div>';
    const dn = ms.filter(m => m.done).length; const cur = ms.findIndex(m => !m.done);
    return '<div class="a2-glass a2-in k7ms" style="--c:' + c.color + '"><div class="a3sh" style="padding:0"><span class="a2-lab">' + esc(L('Milestones', 'Milníky')) + ' · <b class="a2-num" data-b7n="ms' + c.id + ':' + dn + '">' + dn + '</b>/' + ms.length + '</span><button class="a2-t2" data-a="k7MsEdit" data-id="' + c.id + '">' + esc(L('Edit', 'Upravit')) + ' ›</button></div>'
      + '<div class="k7msr">' + ms.map((m, k) => '<button class="k7m' + (m.done ? ' on' : k === cur ? ' cur' : '') + '" data-a="k7Ms" data-id="' + c.id + '" data-k="' + m.id + '" aria-pressed="' + !!m.done + '"><span class="k7mc">' + (m.done ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : '') + '</span><span class="k7ml">' + esc(m.t) + '</span></button>').join('') + '</div>'
      + '<div class="k7msb"><i data-b7w="' + Math.round(dn / ms.length * 100) + '" data-b7k="ms:' + c.id + '" style="width:' + Math.round(dn / ms.length * 100) + '%"></i></div></div>';
  }
  ACT.k7Ms = el => {
    const c = cardById(el.dataset.id); if (!c) return; const m = (c.ms || []).find(x => x.id === el.dataset.k); if (!m) return;
    const was = m.done || null; m.done = was ? null : T(); if (m.done) log(c.id, { s: m.id }); save(); haptic(); rer();
    if (m.done) { setTimeout(() => gold(document.querySelector('.k7m[data-k="' + m.id + '"] .k7mc')), 80);
      toast('<span class="r7gold">✦</span> ' + esc(L('Milestone reached · ', 'Milník splněn · ') + m.t), { label: L('Undo', 'Vrátit'), fn: () => { m.done = was; save(); rer(); } }); }
  };
  function msEdit(cardId, preset) {
    const c = cardById(cardId); if (!c) return; const cur = (preset || (c.ms || []).map(m => m.t)).join('\n');
    openSheet({ title: L('Milestones', 'Milníky'), right: L('Save', 'Uložit'), cls: 'r7sheet',
      body: '<span class="r7l">' + esc(L('One per line, in the order they come', 'Každý na řádek, v pořadí jak jdou za sebou')) + '</span><div class="fld in"><textarea id="k7MsT" rows="6" placeholder="' + esc(L('First version\nBeta for 5 people\nApp Store', 'První verze\nBeta pro 5 lidí\nApp Store')) + '">' + esc(cur) + '</textarea></div><span class="a2-t3 k7sm" style="display:block;margin-top:10px">' + esc(L('A milestone has no date. You tick it off when you get there.', 'Milník nemá datum. Odškrtneš ho, až tam budeš.')) + '</span>',
      mount: el => { if (!cur) setTimeout(() => { const x = el.querySelector('#k7MsT'); x && x.focus(); }, 320); },
      onSave: () => { const x = document.getElementById('k7MsT'); const lines = String(x ? x.value : '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 8); const old = c.ms || [];
        c.ms = lines.map(tx => { const o = old.find(m => m.t === tx); return o ? o : { id: uid(), t: tx.slice(0, 60), done: null }; }); if (!c.ms.length) delete c.ms; closeSheet(true); save(); haptic(); rer(); } });
  }
  ACT.k7MsEdit = el => msEdit((el && el.dataset && el.dataset.id) || V.card);
  /* a rule: three milestones out of the steps the project already has */
  function msGuess(c) {
    const its = cardItems(c.id).filter(i => !i.repeat && !/^(https?:|www\.)|^[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(String(i.t || '').trim())).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
    if (its.length >= 3) { const n = its.length; return [its[Math.ceil(n / 3) - 1], its[Math.ceil(2 * n / 3) - 1], its[n - 1]].map(i => i.t.slice(0, 40)).filter((x, k, a) => a.indexOf(x) === k); }
    return [L('First version', 'První verze'), L('Tested with people', 'Otestováno s lidmi'), L('Done', 'Hotovo')];
  }

  /* ---------- 3 · project in three layers ---------- */
  const layer = (n, txt, right) => '<div class="k7lh"><span class="k7ln">' + n + '</span><b>' + esc(txt) + '</b>' + (right || '') + '</div>';
  function nextBlk(c, isDesk) {
    const a = A3(); const d = T(); const ps = projectStats(c.id); const nx = ps.next;
    const open = cardItems(c.id).filter(i => !i.repeat && !i.done && (!nx || i.id !== nx.id)).sort((x, y) => (x.date || '9999').localeCompare(y.date || '9999'));
    const doneToday = cardItems(c.id).filter(i => !i.repeat && i.done && i.doneOn === d);
    const all = V.k7all === c.id; const show = all ? open : open.slice(0, 3);
    const hero = nx && a.projNext ? a.projNext(c, isDesk) : '<div class="a2-glass a2-in k7gh"><span class="k7ghc"></span><span class="a2-t2">' + esc(ps.total ? L('All steps are done. Add the next one.', 'Všechny kroky jsou hotové. Přidej další.') : L('Your next step will be here', 'Tady bude tvůj další krok')) + '</span></div>';
    const list = '<div class="a2-glass a2-in a3tl' + (isDesk ? ' d' : '') + ' k7nl">' + doneToday.map(i => a.taskRow(i, d, c)).join('') + show.map(i => a.taskRow(i, d, c)).join('')
      + (open.length > 3 ? '<button class="a3tr k7all" data-a="k7All" data-id="' + c.id + '"><span class="a2-t2">' + esc(all ? L('Show less', 'Zobrazit méně') : L('All steps · ', 'Všechny kroky · ') + open.length) + '</span></button>' : '')
      + a.addLine(c, L('Add a step, e.g. test fri', 'Přidat krok, např. test pá')) + '</div>';
    return '<div class="k7lay">' + layer(1, L('What is next', 'Co tě čeká')) + hero + list + '</div>';
  }
  ACT.k7All = el => { V.k7all = V.k7all === el.dataset.id ? null : el.dataset.id; rer(); };
  /* history: finished steps, things from the Board and reached milestones, newest first, by week */
  function histRows(c) {
    const rows = [];
    cardItems(c.id).forEach(i => { if (i.repeat) (i.doneDates || []).forEach(x => rows.push({ d: x, t: i.t, k: 'i' })); else if (i.done && i.doneOn) rows.push({ d: i.doneOn, t: i.t, k: 'i' }); });
    cardMoments(c.id).forEach(m => rows.push({ d: m.d || T(), t: mTitle(m), k: 'm', m }));
    (c.ms || []).forEach(m => { if (m.done) rows.push({ d: m.done, t: m.t, k: 's' }); });
    return rows.sort((a, b) => b.d.localeCompare(a.d) || (a.k === 's' ? -1 : 1));
  }
  const wkLabel = ws => { const k = Math.round(daysBetween(ws, weekStart(T())) / 7); return k <= 0 ? L('This week', 'Tento týden') : k === 1 ? L('Last week', 'Minulý týden') : L('Week of ', 'Týden od ') + dayShort(ws); };
  function histBlk(c, isDesk) {
    /* v2111 · on the computer the right side is for what happened: finished steps and milestones; the moments live in the middle */
    const rows = histRows(c).filter(r => !(isDesk && typeof DESK !== 'undefined' && DESK.on && r.k === 'm')); const gal = c.hview === 'gal'; const a = A3();
    const shots = rows.filter(r => r.k === 'm' && a.thumb && a.thumb(r.m));
    const sw = shots.length ? '<span class="k7sw"><button class="' + (gal ? '' : 'on') + '" data-a="k7Hv" data-id="' + c.id + '" data-k="list">' + esc(L('List', 'Seznam')) + '</button><button class="' + (gal ? 'on' : '') + '" data-a="k7Hv" data-id="' + c.id + '" data-k="gal">' + esc(L('Gallery', 'Galerie')) + '</button></span>' : '';
    let body;
    if (!rows.length) body = '<div class="a2-glass a2-in k7he"><div class="k7gsk"><i></i><i></i><i></i></div><span class="a2-t3 k7sm">' + esc(L('Finished steps and screenshots from the Board line up here by week.', 'Splněné kroky a screenshoty z boardu se tu řadí po týdnech.')) + '</span></div>';
    else if (gal) body = '<div class="a2-glass a2-in k7hg">' + shots.slice(0, 12).map(r => '<button class="k7hs" style="background-image:url(' + esc(a.thumb(r.m)) + ')" data-a="viewMoment" data-id="' + r.m.id + '" aria-label="' + esc(r.t) + '"><em>' + esc(dayShort(r.d)) + '</em></button>').join('') + '</div>';
    else { const dsk = isDesk && typeof DESK !== 'undefined' && DESK.on, all = dsk || V.k7hall === c.id; const cut = all ? rows : rows.slice(0, 8); let lastW = null, h = '';
      cut.forEach((r, k) => { const ws = weekStart(r.d); if (ws !== lastW) { h += '<span class="a2-lab k7hw">' + esc(wkLabel(ws)) + '</span>'; lastW = ws; }
        const u = r.k === 'm' && a.thumb ? a.thumb(r.m) : '';
        h += '<div class="k7hr' + (r.k === 's' ? ' s' : '') + '"' + (r.k === 'm' ? ' role="button" data-a="viewMoment" data-id="' + r.m.id + '"' : '') + '><span class="k7hd"><i style="background:' + (r.k === 's' ? '#ffd36b' : r.k === 'm' ? 'transparent;box-shadow:inset 0 0 0 2px ' + c.color : c.color) + '"></i></span><span class="k7hb"><span class="a2-t3">' + esc(dayShort(r.d) + ' · ' + (r.k === 's' ? L('milestone', 'milník') : r.k === 'm' ? mKind(r.m).toLowerCase() : L('done', 'hotovo'))) + '</span><b>' + esc(r.t) + '</b>' + (u ? '<span class="k7hi" style="background-image:url(' + esc(u) + ')"></span>' : '') + '</span></div>'; });
      body = '<div class="a2-glass a2-in k7hl">' + h + (rows.length > 8 && !dsk ? '<button class="k7hm a2-t2" data-a="k7HAll" data-id="' + c.id + '">' + esc(all ? L('Show less', 'Zobrazit méně') : L('Whole history · ', 'Celá historie · ') + rows.length) + '</button>' : '') + '</div>'; }
    return '<div class="k7lay">' + layer(2, L('History', 'Historie'), sw) + body + '</div>';
  }
  ACT.k7Hv = el => { const c = cardById(el.dataset.id); if (!c) return; c.hview = el.dataset.k === 'gal' ? 'gal' : 'list'; save(); haptic(); rer(); };
  ACT.k7HAll = el => { V.k7hall = V.k7hall === el.dataset.id ? null : el.dataset.id; rer(); };
  /* added value: the week in short + tempo over 6 weeks (counted from the data, nothing generated) */
  function tempo(c) { const rows = histRows(c); const w0 = weekStart(T()); return [5, 4, 3, 2, 1, 0].map(k => { const ws = addD(w0, -7 * k), we = addD(ws, 6); return rows.filter(r => r.d >= ws && r.d <= we).length; }); }
  function stuck(c) {
    const d = T(); const open = cardItems(c.id).filter(i => !i.repeat && !i.done); let worst = null;
    open.forEach(i => { const since = i.date && i.date < d ? i.date : (!i.date ? i.created : null); if (!since) return; const n = daysBetween(since, d); if (n >= 7 && (!worst || n > worst.n)) worst = { i, n }; });
    return worst;
  }
  function valBlk(c) {
    const tp = tempo(c), mx = Math.max(1, ...tp); const ws = weekStart(T()); const rows = histRows(c).filter(r => r.d >= ws);
    const ni = rows.filter(r => r.k === 'i').length, nm = rows.filter(r => r.k === 'm').length, ns = rows.filter(r => r.k === 's').length; const st = stuck(c);
    const any = tp.some(Boolean);
    if (!any && !st) return '<div class="k7lay">' + layer(3, L('Added value', 'Přidaná hodnota')) + '<div class="a2-in k7val k7v0"><span class="k7orb"></span><span class="a2-t2">' + esc(L('After the first week Aurora sums up what happened, what got stuck and what is next.', 'Po prvním týdnu ti Aurora shrne, co se stalo, co se zaseklo a co dál.')) + '</span></div></div>';
    const parts = []; if (ni) parts.push(ni + ' ' + L(ni === 1 ? 'step' : 'steps', pl(ni, 'krok', 'kroky', 'kroků'))); if (nm) parts.push(nm + ' ' + L('from the Board', 'z boardu')); if (ns) parts.push(ns + ' ' + L(ns === 1 ? 'milestone' : 'milestones', pl(ns, 'milník', 'milníky', 'milníků')));
    const nx = projectStats(c.id).next; const d2 = tp[5] - tp[4];
    return '<div class="k7lay">' + layer(3, L('Added value', 'Přidaná hodnota')) + '<div class="a2-in k7val"><b class="k7vt">' + esc(L('The week in short', 'Týden v kostce')) + '</b>'
      + '<span class="k7vr"><b class="ok">' + esc(L('Happened:', 'Stalo se:')) + '</b> ' + esc(parts.length ? parts.join(', ') + '.' : L('nothing yet this week.', 'tento týden zatím nic.')) + '</span>'
      + (st ? '<span class="k7vr"><b class="wr">' + esc(L('Stuck:', 'Zaseklo se:')) + '</b> ' + esc(st.i.t + ' · ' + st.n + ' ' + L('days without a move.', 'dní bez pohybu.')) + '</span>' : '')
      + (nx ? '<span class="k7vr"><b class="nx">' + esc(L('Next:', 'Co dál:')) + '</b> ' + esc(nx.t + (nx.date ? '' : L(' (has no day yet)', ' (zatím nemá den)')) + '.') + '</span>' : '')
      + '<div class="k7tp">' + tp.map((n, k) => '<span><i data-b7h="' + Math.max(8, Math.round(n / mx * 100)) + '" data-b7k="tp:' + c.id + ':' + k + '" class="' + (k === 5 ? 'now' : '') + '" style="height:' + Math.max(8, Math.round(n / mx * 100)) + '%"></i><em>' + (k === 5 ? esc(L('now', 'teď')) : '−' + (5 - k)) + '</em></span>').join('') + '</div>'
      + '<span class="a2-t3 k7sm">' + esc(L('Tempo · 6 weeks', 'Tempo · 6 týdnů') + (tp[4] || tp[5] ? ' · ' + (d2 > 0 ? L('up by ', 'o ') + d2 + L('', ' víc než minule') : d2 < 0 ? L('down by ', 'o ') + (-d2) + L('', ' míň než minule') : L('same as last week', 'stejně jako minule')) : '')) + '</span></div></div>';
  }

  /* ---------- 5 · monthly card ---------- */
  function monthHero(c, isDesk, colour) {
    const d = T(), ym = d.slice(0, 7), n = dimOf(ym), day = +d.slice(8); const ms = monthStats(c, d); const w = c.win || { from: 1, to: n };
    const a = w.last ? n : Math.min(w.from || 1, n), b = w.last ? n : Math.min(Math.max(w.to || w.from || 1, w.from || 1), n);
    const all = ms.total && ms.done >= ms.total; const st = all ? L('done ✓', 'hotovo ✓') : !ms.total ? L('no items yet', 'zatím bez položek') : day < a ? L('before the window', 'před oknem') : day > b ? L('after the window', 'po okně') : L('in the window', 'v okně');
    const segs = ms.total ? '<div class="k7sg">' + Array.from({ length: Math.min(12, ms.total) }, (_, k) => '<i class="a2-pop' + (k < Math.round(ms.done / ms.total * Math.min(12, ms.total)) ? ' on' : '') + '" style="--i:' + (k + 2) + '"></i>').join('') + '</div>' : '';
    const pos = x => ((x - .5) / n * 100).toFixed(1);
    return '<div class="a2-in k7mh ' + (colour ? 'b7c' : 'a2-glass a2-tint') + (isDesk ? ' d' : '') + (all ? ' all' : '') + '" style="--i:2;--c:' + c.color + '"><div class="k7mhh"><b>' + esc(MOF()[+ym.slice(5) - 1]) + '</b><span class="k7bdg">' + esc(st) + '</span></div>'
      + '<b class="k7big"><span class="a2-num" data-b7n="mh' + c.id + ':' + ms.done + '">' + ms.done + '</span><small> / ' + ms.total + ' ' + esc(L(ms.total === 1 ? 'item' : 'items', pl(ms.total, 'položka', 'položky', 'položek'))) + '</small></b>' + segs
      + '<div class="k7strip"><span class="k7win" style="left:' + ((a - 1) / n * 100).toFixed(1) + '%;width:' + ((b - a + 1) / n * 100).toFixed(1) + '%"></span><span class="k7now" style="left:' + pos(day) + '%"></span></div>'
      + '<div class="k7cap"><span>1.</span><span>' + esc(L('today ', 'dnes ') + day + '. · ' + L('window ', 'okno ') + winText(w)) + '</span><span>' + n + '.</span></div></div>';
  }
  function yearBlk(c) {
    const its = monthItems(c.id); const now = dOf(T()), y = now.getFullYear(), cm = now.getMonth(); let good = 0;
    const cells = MO3().map((lab, k) => { const ym = y + '-' + pad(k + 1), dd = ym + '-15'; if (k > cm) return '<div class="k7yc f"><span></span><em>' + esc(lab) + '</em></div>';
      const act = its.filter(i => (i.date || i.created || '2000-01-01').slice(0, 7) <= ym); let dn = 0, ok = 0;
      act.forEach(i => { const key = mKey(i, dd); const on = (i.mDone || {})[key] || ((i.doneDates || []).includes(key) ? key : null); if (on) { dn++; if (on <= mRange(i, dd)[1]) ok++; } });
      const tot = act.length; const full = tot && dn >= tot; if (full && ok === tot) good++;
      return '<div class="k7yc' + (!tot ? ' z' : full && ok === tot ? ' on' : full ? ' late' : dn ? ' part' : ' z') + (k === cm ? ' cur' : '') + '"><span class="a2-num a2-pop" style="--i:' + (k + 2) + '">' + (!tot ? '' : full ? (ok === tot ? '✓' : dn) : dn || '') + '</span><em>' + esc(lab) + '</em></div>'; }).join('');
    return '<div class="a2-glass a2-in k7yr" style="--c:' + c.color + '"><div class="a3sh" style="padding:0"><span class="a2-lab">' + esc(L('The year · when you made it', 'Rok · kdy jsi to dal')) + '</span><span class="a2-t2 a2-num"><b style="color:var(--cream)">' + good + '</b> ' + esc(L('on time', 'včas')) + '</span></div><div class="k7yg">' + cells + '</div><span class="a2-t3 k7sm">' + esc(L('Full = everything in the window · number = done late or in part', 'Plné = vše v okně · číslo = pozdě nebo jen část')) + '</span></div>';
  }

  /* ---------- 2 · an empty card shows how it fills ---------- */
  function isEmpty(c) { try { return !cardItems(c.id).length && !cardMoments(c.id).length && !c.src && !(c.ms && c.ms.length) && !c.sh; } catch (e) { return false; } }
  function empty(c, isDesk) {
    if (!isEmpty(c) || V.k7full === c.id) return '';
    const step = (n, b, s, btn) => '<div class="k7es"><span class="k7en">' + n + '</span><span class="k7et"><b>' + esc(b) + '</b><span class="a2-t2">' + esc(s) + '</span></span>' + (btn || '') + '</div>';
    const bt = (act, lab) => '<button class="a2-btn k7sb" data-a="' + act + '" data-id="' + c.id + '">' + esc(lab) + '</button>';
    let steps, ghosts;
    if (c.type === 'habit') { steps = step(1, L('Set the rhythm', 'Nastav rytmus'), L('which days, even just Mon–Thu', 'které dny, třeba jen Po–Čt'), bt('r7Rhythm', L('Rhythm', 'Rytmus'))) + step(2, L('Tick it off in Plan', 'Odškrtni ho v Plánu'), L('the task shows up there on those days', 'úkol se tam objeví v ty dny')) + step(3, L('The week fills itself', 'Týden se plní sám'), L('a day on top of the plan glows gold', 'den navíc svítí zlatě'));
      ghosts = '<span class="a2-lab k7gl">' + esc(L('This week', 'Tento týden')) + '</span><div class="a2-glass k7gb"><div class="k7gw">' + [30, 55, 20, 70, 40, 20, 20].map(h => '<i style="height:' + h + '%"></i>').join('') + '</div></div>'; }
    else if (c.type === 'month') { steps = step(1, L('Add the first item', 'Přidej první položku'), L('rent, an invoice, a payment', 'nájem, faktura, platba')) + step(2, L('Tick it off in the window', 'Odškrtni ji v okně'), L('window ', 'okno ') + winText(c.win || { from: 14, to: 20 })) + step(3, L('The year builds up in circles', 'Rok se skládá do koleček'), L('you see which months you made in time', 'vidíš, které měsíce jsi dal včas'));
      ghosts = '<span class="a2-lab k7gl">' + esc(L('The year', 'Rok')) + '</span><div class="a2-glass k7gb"><div class="k7gy">' + Array.from({ length: 12 }, () => '<i></i>').join('') + '</div></div>'; }
    else { steps = step(1, L('Drop a screenshot or an idea here', 'Hoď sem screenshot nebo nápad'), L('through the orb or from the Board', 'přes orb nebo z boardu'), bt('k7Mom', L('+ Moment', '+ Moment'))) + step(2, L('Plan the first step', 'Naplánuj první krok'), L('it shows in Plan with the card tag', 'ukáže se v Plánu se štítkem karty'), bt('k7Plan', L('To Plan', 'Do plánu'))) + step(3, L('Tick it off', 'Odškrtni ho'), L('and it appears below in the history', 'a objeví se níž v historii'));
      ghosts = '<span class="a2-lab k7gl">' + esc(L('What is next', 'Co tě čeká')) + '</span><div class="a2-glass k7gh"><span class="k7ghc"></span><span class="a2-t2">' + esc(L('Your next step will be here', 'Tady bude tvůj další krok')) + '</span></div>'
        + '<span class="a2-lab k7gl">' + esc(L('History', 'Historie')) + '</span><div class="a2-glass k7gb"><div class="k7gsk"><i></i><i></i><i></i></div><span class="a2-t3 k7sm">' + esc(L('Finished steps and screenshots from the Board line up here by week.', 'Splněné kroky a screenshoty z boardu se tu řadí po týdnech.')) + '</span></div>'
        + '<span class="a2-lab k7gl">' + esc(L('Added value', 'Přidaná hodnota')) + '</span><div class="k7val k7v0"><span class="k7orb"></span><span class="a2-t2">' + esc(L('After the first week Aurora sums up what happened, what got stuck and what is next.', 'Po prvním týdnu ti Aurora shrne, co se stalo, co se zaseklo a co dál.')) + '</span></div>'; }
    const add = c.type !== 'habit' && A3().addLine ? '<div class="a2-glass a3tl k7ea">' + A3().addLine(c, c.type === 'month' ? L('Add an item, e.g. Rent', 'Přidat položku, např. Nájem') : L('Add a step, e.g. test fri', 'Přidat krok, např. test pá')) + '</div>' : '';
    return '<div class="k7e' + (isDesk ? ' d' : '') + '" style="--c:' + c.color + '"><div class="a2-in k7ec" style="--i:2"><div class="k7eh"><b>' + esc(L('The card fills itself', 'Karta se plní sama')) + '</b><span>' + esc(L('What you do on the Board and in Plan builds up here over time. Start with one of these three.', 'Co uděláš v boardu a plánu, se tu skládá v čase. Začni jednou z těch tří věcí.')) + '</span></div>' + steps + '</div>'
      + add + '<div class="a2-in k7eg" style="--i:3">' + ghosts + '</div>'
      + (c.type === 'project' ? '<button class="k7lnk" data-a="k7Src" data-id="' + c.id + '">' + esc(L('Connect a source, later', 'Napojit zdroj, později')) + '</button>' : '') + '</div>';
  }
  ACT.k7Src = el => { V.k7full = (el && el.dataset.id) || V.card; V.a3src = true; rer(); };
  ACT.k7Mom = el => { const id = (el && el.dataset.id) || V.card; openAdd({ mode: 'note', card: id }); };
  ACT.k7Plan = el => { const id = (el && el.dataset.id) || V.card; openAdd({ mode: 'plan', card: id }); };

  /* ---------- 7 · Aurora suggests (rules over your own data; you always confirm) ---------- */
  const snoozed = (c, k, days) => { const x = c.aiNo && c.aiNo[k]; return !!(x && daysBetween(x, T()) < days); };
  function suggest(c) {
    const on = ai(), out = [], d = T(); if (!c) return out;
    if (c.type === 'project') {
      if (on.ms && !(c.ms && c.ms.length) && !snoozed(c, 'ms', 60) && cardItems(c.id).filter(i => !i.repeat).length >= 3) { const g = msGuess(c);
        out.push({ k: 'ms', t: L('Milestones for this project: ', 'Milníky pro tenhle projekt: ') + g.join(' → ') + L('. Use them?', '. Použít?'), yes: () => { c.ms = g.map(x => ({ id: uid(), t: x, done: null })); }, done: L('Milestones added', 'Milníky přidané') }); }
      const nod = cardItems(c.id).filter(i => !i.repeat && !i.done && !i.date);
      if (on.board && nod.length >= 2 && !snoozed(c, 'spread', 7)) out.push({ k: 'spread', t: nod.length + ' ' + L('steps have no day. Spread them over the next 7 days?', pl(nod.length, 'krok nemá', 'kroky nemají', 'kroků nemá') + ' den. Rozložit je do příštích 7 dní?'),
        yes: () => { nod.forEach((i, k) => { i.date = addD(d, 1 + Math.round(6 * k / Math.max(1, nod.length - 1))); }); }, undo: () => { nod.forEach(i => { i.date = null; }); }, done: L('In Plan', 'Je to v Plánu') });
    }
    if (on.board) { const m = cardMoments(c.id).find(x => x.kind === 'note' && !(x.planned && itemById(x.planned)) && !x.sys && daysBetween(x.d || d, d) <= 21);
      if (m && !snoozed(c, 'bd:' + m.id, 30)) out.push({ k: 'bd:' + m.id, t: L('From the Board: “', 'Z boardu: „') + mTitle(m).slice(0, 60) + L('”. Give it a day?', '“. Dát tomu den?'), open: () => { if (typeof planMoment === 'function') planMoment(m); }, yl: L('Plan', 'Naplánovat') }); }
    if (c.type === 'habit') { const r = rdays(c); const set = cardDaySet(c.id);
      if (on.sun && r && r.length > 1 && r.length < 7 && !snoozed(c, 'day', 21)) { const w0 = weekStart(d);
        const miss = r.find(k => [1, 2, 3].every(w => { const x = addD(w0, k - 7 * w); return x >= (c.created || '2000-01-01') && !set.has(x); }));
        if (miss != null) { const free = [0, 1, 2, 3, 4, 5, 6].filter(k => !r.includes(k)); const sc = k => [1, 2, 3].filter(w => set.has(addD(w0, k - 7 * w))).length; free.sort((x, y) => sc(y) - sc(x) || Math.abs(x - miss) - Math.abs(y - miss)); const to = free[0];
          if (to != null) out.push({ k: 'day', t: WD2()[miss] + L(' did not work out 3 weeks in a row. Move it to ', ' ti 3 týdny po sobě nevyšel. Přesunout na ') + WD2()[to] + '?',
            yes: () => { const i = R71.repItem(c); if (!i) return; i.repeat = 'days'; i.days = r.filter(k => k !== miss).concat(to).sort((x, y) => x - y); }, done: L('Rhythm changed', 'Rytmus upravený') }); } }
    }
    if (on.layout) { const shots = cardMoments(c.id).filter(m => m.kind === 'photo' || m.kind === 'video').length;
      if (c.type === 'project' && shots >= 4 && c.hview !== 'gal' && !snoozed(c, 'gal', 60)) out.push({ k: 'gal', t: L('There are ', 'Máš tu ') + shots + L(' screenshots here. Show the history as a gallery?', ' screenshotů. Ukázat historii jako galerii?'), yes: () => { c.hview = 'gal'; }, undo: () => { c.hview = 'list'; }, done: L('Gallery is on', 'Galerie zapnutá') });
      else if (c.type !== 'project' && shots >= 3 && c.blocks && c.blocks.moments === false && !snoozed(c, 'mom', 60)) out.push({ k: 'mom', t: L('This card has ', 'V kartě je ') + shots + L(' photos. Show the Moments block?', ' fotek. Ukázat blok Momenty?'), yes: () => { c.blocks = Object.assign({}, c.blocks, { moments: true }); }, done: L('Block is on', 'Blok zapnutý') }); }
    return out;
  }
  const orb = '<span class="k7orb"></span>';
  function aiBlk(c) {
    const s = suggest(c); if (!s.length) return '';
    const x = s[0];
    return '<div class="a2-in k7ai" style="--i:1" data-k7ai="' + esc(x.k) + '"><div class="k7aih">' + orb + '<span><b>' + esc(L('Aurora suggests', 'Aurora navrhuje')) + '</b><span class="a2-t2">' + esc(L('You confirm', 'Ty potvrdíš') + (s.length > 1 ? ' · 1 / ' + s.length : '')) + '</span></span></div><span class="k7ait">' + esc(x.t) + '</span>'
      + '<div class="k7aib"><button class="k7no" data-a="k7AiNo" data-id="' + c.id + '" data-k="' + esc(x.k) + '">' + esc(L('No', 'Ne')) + '</button><button class="k7yes" data-a="k7AiYes" data-id="' + c.id + '" data-k="' + esc(x.k) + '">' + esc(x.yl || L('Yes', 'Ano')) + '</button></div></div>';
  }
  ACT.k7AiNo = el => { const c = cardById(el.dataset.id); if (!c) return; c.aiNo = Object.assign({}, c.aiNo || {}); c.aiNo[el.dataset.k] = T(); save(); haptic(); rer(); };
  ACT.k7AiYes = el => {
    const c = cardById(el.dataset.id); if (!c) return; const x = suggest(c).find(y => y.k === el.dataset.k); if (!x) { rer(); return; }
    if (x.open) { x.open(); return; }
    try { x.yes(); } catch (e) {} save(); haptic(); rer();
    toast('<span class="k7orb s"></span>' + esc(x.done || L('Done', 'Hotovo')), x.undo ? { label: L('Undo', 'Vrátit'), fn: () => { try { x.undo(); } catch (e) {} save(); rer(); } } : undefined);
  };
  /* Board: one thing without a day */
  function boardAi() {
    if (!ai().board || S.k7bno === T()) return '';
    const ms = S.moments.filter(m => m.kind === 'note' && !m.sys && !(m.planned && itemById(m.planned))); if (!ms.length) return '';
    const m = ms.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0))[0]; const c = m.card && cardById(m.card);
    return '<div class="a2-in k7ai k7bai" style="--i:1"><div class="k7aih">' + orb + '<span class="k7ait">' + esc(ms.length + ' ' + L(ms.length === 1 ? 'idea has no day. ' : 'ideas have no day. ', pl(ms.length, 'nápad nemá den. ', 'nápady nemají den. ', 'nápadů nemá den. ')) + L('Plan “', 'Naplánovat „') + mTitle(m).slice(0, 44) + (c ? L('” for ', '“ do ') + c.name : L('”', '“')) + '?') + '</span></div>'
      + '<div class="k7aib"><button class="k7no" data-a="k7BNo">' + esc(L('Not today', 'Dnes ne')) + '</button><button class="k7yes" data-a="tilePlan" data-id="' + m.id + '">' + esc(L('Plan', 'Naplánovat')) + '</button></div></div>';
  }
  ACT.k7BNo = () => { S.k7bno = T(); save(); haptic(); rer(); };

  /* ---------- 8 · orb: does it belong to a card? ---------- */
  function guessCard(text) {
    const d = ' ' + da(text) + ' '; if (!S.cards.length) return null;
    const byName = S.cards.find(c => { const n = da(c.name).trim(); return n.length >= 3 && d.includes(n); }); if (byName) return byName;
    const words = d.split(/[^a-z0-9]+/).filter(w => w.length >= 4); if (!words.length) return null; let best = null, bs = 0;
    S.cards.forEach(c => { const hay = ' ' + cardItems(c.id).map(i => da(i.t)).concat(cardMoments(c.id).map(m => da(m.note || m.title || ''))).join(' ') + ' '; const sc = words.filter(w => hay.includes(w)).length; if (sc > bs) { bs = sc; best = c; } });
    return bs >= 1 ? best : null;
  }
  let askT = 0;
  function closeAsk() { clearTimeout(askT); const e = document.getElementById('k7ask'); if (e) { e.classList.remove('on'); setTimeout(() => e.remove(), 320); } }
  function askCard(ids) {
    try {
      const its = (ids || []).map(id => itemById(id)).filter(i => i && !i.card); if (!its.length) return;
      const c = guessCard(its.map(i => i.t).join(' ')); if (!c) return;
      closeAsk(); const e = document.createElement('div'); e.id = 'k7ask'; e.className = 'k7ask'; e.setAttribute('role', 'status');
      e.innerHTML = '<span class="k7orb s"></span><span class="k7askt">' + esc(L('Does it belong to ', 'Patří to ke kartě ')) + '<b style="color:' + c.color + '">' + esc(c.name) + '</b>?</span><button class="k7no" data-r="0">' + esc(L('No', 'Ne')) + '</button><button class="k7yes" data-r="1">' + esc(L('Yes', 'Ano')) + '</button>';
      document.body.appendChild(e); requestAnimationFrame(() => e.classList.add('on'));
      e.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.r === '1') { its.forEach(i => { i.card = c.id; }); save(); haptic(); rer(); toast(dotc(c) + esc(L('It is in ', 'Je to v kartě ') + c.name)); } closeAsk(); });
      askT = setTimeout(closeAsk, 8000);
      setTimeout(() => { const off = ev => { if (!e.contains(ev.target)) { document.removeEventListener('pointerdown', off, true); closeAsk(); } }; document.addEventListener('pointerdown', off, true); }, 400);
    } catch (e) {}
  }

  /* ---------- 13 · Settings ---------- */
  function setRows(srow2, tg) {
    const a = ai(); const r = (k, lab) => srow2('k7Ai', esc(lab), tg(a[k]), ' data-k="' + k + '" role="switch" aria-checked="' + !!a[k] + '"');
    return '<div class="k7aih k7seth">' + orb + '<span><b>' + esc(L('Aurora suggests', 'Aurora navrhuje')) + '</b><span class="a2-t2">' + esc(L('It suggests, you confirm. Counted from your data.', 'Navrhne, ty potvrdíš. Počítá z tvých dat.')) + '</span></span></div>'
      + r('sun', L('Weekly summary on Sunday', 'Týdenní shrnutí v neděli')) + r('board', L('What to plan from the Board', 'Co naplánovat z boardu')) + r('ms', L('Milestones for projects', 'Milníky u projektů'));
  }
  ACT.k7Ai = el => { const k = el.dataset.k; if (k === 'sun') S.weekly = S.weekly === false; else { const a = ai(); S.ai = Object.assign({}, S.ai || {}); S.ai[k] = !a[k]; } save(); haptic(); try { renderSettings(); } catch (e) {} try { if (desk()) deskRender(); } catch (e) {} };

  /* ---------- Plan: add with or without a card ---------- */
  function planAdd(day) {
    const top = S.cards.filter(c => c.type !== 'month' && !c.paused).slice(0, 3);
    return '<div class="k7pa"><button class="a2-chip" data-a="add" data-date="' + day + '">+ ' + esc(L('Just a task', 'Jen úkol')) + '</button>' + top.map(c => '<button class="a2-chip" data-a="k7PAdd" data-id="' + c.id + '" data-date="' + day + '"><span class="a2-dot" style="--c:' + c.color + '"></span>+ ' + esc(c.name) + '</button>').join('') + '</div>';
  }
  ACT.k7PAdd = el => openAdd({ mode: 'plan', card: el.dataset.id, date: el.dataset.date || T() });
  const tag = c => c ? '<span class="k7tag" style="--c:' + c.color + '">' + esc(c.name) + '</span>' : '';

  window.K73 = { doneMsg, momMsg, landedToast, landedPage, fresh, seen, prog, rdays, isFree, daysBlk, msBlk, nextBlk, histBlk, valBlk, monthHero, yearBlk, empty, isEmpty, aiBlk, boardAi, askCard, setRows, planAdd, tag, suggest, ai };
})();
