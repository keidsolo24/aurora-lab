/* Aurora Lab · v2091 · the card in widgets.
   The page of a card stands still; only the widget you point at scrolls.
   Every kind of card has its own middle: a project is a path to its milestones, a habit is its rhythm,
   a monthly card is a set of tiles. The Plan stays the only plain list of tasks in the app.
   The orb no longer speaks through banners: its hints sit behind a small orb in the header of a widget or a page.
   Works only in the calm look and never while the card is being edited (then the card is the old one, block by block). */
(function () {
  'use strict';
  if (window.C91) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const calm = () => !!(window.A3 && A3.calm && A3.calm());
  const isDesk = () => typeof DESK !== 'undefined' && DESK.on;
  const WD = () => lang() === 'cs' ? ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'] : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  const MON = () => lang() === 'cs' ? ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'] : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
  const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return ds(x); };
  const chk = (i, d, c) => '<button class="a2-check a3ck k91ck" style="--c:' + c.color + '" data-a="toggle" data-id="' + i.id + '" data-d="' + d + '" aria-label="' + esc(L('Done', 'Hotovo')) + '"' + (isDone(i, d) ? ' aria-pressed="true"' : '') + '></button>';
  const when = (i, d) => { try { return A3.whenTxt ? A3.whenTxt(i, d) : (i.date || ''); } catch (e) { return i.date || ''; } };

  /* v2110 · a step can belong to a milestone (i.ms): the steps show only the milestone you are on, later milestones show a count */
  function msView(ms, cur, its) {
    const ids = new Set(ms.map(m => m.id)), mOf = i => (i.ms && ids.has(i.ms) ? ms.findIndex(m => m.id === i.ms) : -1);
    const linked = cur >= 0 && its.some(i => !i.done && mOf(i) >= 0);
    let at = cur; if (linked) while (at < ms.length - 1 && !its.some(i => !i.done && mOf(i) <= at)) at++;
    return { linked, at, later: k => its.filter(i => !i.done && mOf(i) === k).length, shows: i => !linked || mOf(i) <= at };
  }
  /* ---------- project: a path to the milestones ---------- */
  function project(c) {
    const d = T(), ms = c.ms || [], cur = ms.findIndex(m => !m.done);
    const its = cardItems(c.id).filter(i => !i.repeat);
    const MV = msView(ms, cur, its), at = MV.at, later = MV.later, linked = MV.linked;
    const open = its.filter(i => !i.done && MV.shows(i)).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || (a.time || '99').localeCompare(b.time || '99'));
    let nx = null; try { nx = projectStats(c.id).next; } catch (e) {}
    if (nx) { const k = open.findIndex(i => i.id === nx.id); if (k > 0) { open.splice(k, 1); open.unshift(nx); } }
    const done = its.filter(i => i.done).sort((a, b) => (b.doneOn || '').localeCompare(a.doneOn || ''));
    const first = open[0], rest = open.slice(1);
    const now = first ? '<div class="k91nw k91now" style="--c:' + c.color + '"><button class="k91tt" data-a="openItem" data-id="' + first.id + '"><span>' + esc(L('Now', 'Teď') + (when(first, d) ? ' · ' + when(first, d) : '')) + '</span><b>' + esc(first.t) + '</b></button><button class="k91go" data-a="o7Focus" data-id="' + first.id + '">' + esc(L('Start', 'Začít')) + '</button>' + chk(first, first.date || d, c) + '</div>' : '';
    const rows = rest.map(i => '<div class="k91r"><button class="k91tt" data-a="openItem" data-id="' + i.id + '"><b>' + esc(i.t) + '</b><small>' + esc(when(i, d) || L('no day', 'bez dne')) + '</small></button>' + chk(i, i.date || d, c) + '</div>').join('');
    const add = A3.addLine ? '<div class="k91add">' + A3.addLine(c, L('Add a step, e.g. test fri', 'Přidat krok, např. test pá')) + '</div>' : '';
    const doneRow = done.length ? '<button class="k91dn" data-a="k91Done" data-id="' + c.id + '"><span>' + esc(L('Done', 'Hotovo')) + ' · ' + done.length + '</span><i>' + (V.k91done === c.id ? '−' : '+') + '</i></button>' + (V.k91done === c.id ? '<div class="k91dl">' + done.map(i => '<div class="k91r dn"><button class="k91tt" data-a="openItem" data-id="' + i.id + '"><b>' + esc(i.t) + '</b><small>' + esc(i.doneOn ? dayShort(i.doneOn) : '') + '</small></button>' + chk(i, i.date || d, c) + '</div>').join('') + '</div>' : '') : '';
    const sect = (title, sub) => '<div class="k91m now" style="--c:' + c.color + '"><span class="k91dt"></span>' + (ms.length ? '<span class="k91kk">' + esc(L('You are here', 'Teď jsi tady')) + '</span>' : '') + '<b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '<div class="k91ss">' + now + rows + add + '</div></div>';
    let path;
    const deskL = !!(typeof DESK !== 'undefined' && DESK.on);
    if (deskL && ms.length) path = cur < 0 ? sect(L('All milestones reached', 'Všechny milníky hotové'), '') : sect(ms[at].t, open.length + ' ' + L('open', plural(open.length, 'otevřený krok', 'otevřené kroky', 'otevřených kroků')));
    else if (!ms.length) path = sect(L('Now', 'Teď'), open.length ? (open.length + ' ' + L(open.length === 1 ? 'step' : 'steps', plural(open.length, 'krok', 'kroky', 'kroků'))) : '');
    else path = ms.map((m, k) => k < cur || (cur < 0) ? '<div class="k91m done"><span class="k91dt"></span><b>' + esc(m.t) + '</b><small>' + esc(L('reached', 'hotovo') + (m.done ? ' · ' + dayShort(m.done) : '')) + '</small></div>'
      : k === at ? sect(m.t, open.length + ' ' + L('open', plural(open.length, 'otevřený krok', 'otevřené kroky', 'otevřených kroků')))
      : '<div class="k91m"><span class="k91dt"></span><b>' + esc(m.t) + '</b><small>' + esc(linked && k > at && later(k) ? later(k) + ' ' + L(later(k) === 1 ? 'step' : 'steps', plural(later(k), 'krok', 'kroky', 'kroků')) : L('milestone', 'milník')) + '</small></div>').join('') + (cur < 0 ? sect(L('Now', 'Teď'), '') : '');
    const msBtn = '<button class="k91ms" data-a="k7MsEdit" data-id="' + c.id + '">' + esc(ms.length ? L('Edit milestones', 'Upravit milníky') : L('Add milestones', 'Přidat milníky')) + '</button>';
    const title = ms.length && cur >= 0 && !deskL ? L('Path', 'Cesta') + ' · ' + ms[at].t : L('Steps', 'Kroky') + (its.length ? ' · ' + done.length + ' / ' + its.length : '');
    return { title, body: '<div class="k91pa">' + path + '</div>' + doneRow + moms(c) + (deskL ? '' : msBtn), empty: !its.length };
  }

  /* ---------- habit: today and the rhythm ---------- */
  function habitDays(c) { const set = new Set(); cardItems(c.id).forEach(i => (i.doneDates || []).forEach(x => set.add(x)) || (i.done && i.doneOn && set.add(i.doneOn))); return set; }
  function heat(set, y, m, c) {
    const first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate(), lead = (first.getDay() + 6) % 7, today = T();
    let h = '<div class="k91hmo"><div class="k91hm">' + esc(cap(MON()[m])) + '</div><div class="k91ht">' + WD().map(x => '<em>' + x + '</em>').join('');
    for (let k = 0; k < lead; k++) h += '<i class="no"></i>';
    for (let k = 1; k <= n; k++) { const dd = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(k).padStart(2, '0'); h += '<i class="' + (set.has(dd) ? 'on' : '') + (dd === today ? ' td' : '') + (dd > today ? ' fu' : '') + '"' + (set.has(dd) ? ' style="background:' + c.color + '"' : '') + '></i>'; }
    return h + '</div></div>';
  }
  /* a shared card: who has it today (a filled circle = done), the week side by side, the streak you hold together */
  function shared(c) {
    try {
      if (!c.sh || typeof chOfCard !== 'function' || typeof members !== 'function') return null;
      const mem = members(chOfCard(c)); if (mem.length < 2) return null;
      const d = T(), ws = weekDays(d), g = goalOf(c);
      const setOf = m => m.me ? cardDaySet(c.id) : (typeof memberDaySet === 'function' ? memberDaySet(c.id, m.id) : new Set());
      const P = mem.slice(0, 5).map(m => ({ m, set: setOf(m) })); P.sort((a, b) => (b.m.me ? 1 : 0) - (a.m.me ? 1 : 0));
      const nm = m => m.me ? L('You', 'Ty') : (m.name || '?').split(' ')[0];
      const people = '<div class="k91pp">' + P.map(({ m, set }) => { const ok = set.has(d); return '<div class="k91pr">' + avHTML(m, 30) + '<div><b>' + esc(nm(m)) + '</b><small>' + esc(ok ? L('done today', 'dnes hotovo') : L('not yet today', 'dnes ještě ne')) + '</small></div><span class="k91pc' + (ok ? ' dn' : '') + '" role="img" aria-label="' + esc(ok ? L('done', 'hotovo') : L('waiting', 'čeká')) + '">' + (ok ? '✓' : '') + '</span></div>'; }).join('') + '</div>';
      const all = P.every(x => x.set.has(d));
      let st = 0; for (let w = 1; w <= 26; w++) { const s0 = addD(weekStart(d), -7 * w); if (P.every(x => [0, 1, 2, 3, 4, 5, 6].filter(k => x.set.has(addD(s0, k))).length >= g)) st++; else break; }
      const cnt = P.map(x => ws.filter(y => x.set.has(y)).length); if (cnt.every(n => n >= g)) st++;
      const duo = '<div class="k91duo"><span></span>' + WD().map(x => '<em>' + x + '</em>').join('') + P.map(({ m, set }) => avHTML(m, 24) + ws.map(y => '<i class="' + (set.has(y) ? 'on' : '') + (y === d ? ' td' : '') + (y > d ? ' fu' : '') + '"' + (set.has(y) ? ' style="background:' + (m.color || c.color) + '"' : '') + '>' + (set.has(y) ? '✓' : '') + '</i>').join('')).join('') + '</div>';
      const week = '<div class="k91sub"><span class="lab">' + esc(L('This week together', 'Tento týden spolu')) + '</span><small>' + cnt.reduce((a, b) => a + b, 0) + ' ' + L('of', 'z') + ' ' + g * P.length + '</small></div>' + duo
        + '<div class="k91sk"><b>' + st + '</b><small>' + esc(L(st === 1 ? 'week in a row' : 'weeks in a row', plural(st, 'týden v řadě', 'týdny v řadě', 'týdnů v řadě'))) + '<br>' + esc(L('holds when you all make it', P.length > 2 ? 'drží, když to dáte všichni' : 'drží, když to dáte oba')) + '</small></div>';
      return { st, people, week, both: all ? '<div class="k91both">' + esc(L('Today you all have it. The streak holds.', P.length > 2 ? 'Dnes to máte všichni. Série drží.' : 'Dnes to máte oba. Série drží.')) + '</div>' : '', P, cnt, g, nm };
    } catch (e) { return null; }
  }
  ACT.k91People = el => { const c = cardById((el && el.dataset.id) || V.card); if (!c || typeof spoluPeople !== 'function') return; openSheet({ title: L('People', 'Lidé'), cls: 'r7sheet k91psh', body: spoluPeople(c) }); };
  function habit(c) {
    const d = T(), its = cardItems(c.id), set = habitDays(c);
    const today = its.filter(i => occurs(i, d));
    const rows = (today.length ? today : its.filter(i => i.repeat).slice(0, 2)).map(i => '<div class="k91td"><button class="k91tt" data-a="openItem" data-id="' + i.id + '"><b>' + esc(i.t) + '</b><small>' + esc(isDone(i, d) ? L('done today', 'dnes hotovo') : (when(i, d) || L('today', 'dnes'))) + '</small></button>' + chk(i, d, c) + '</div>').join('')
      || (document.querySelector('#s-card .k7e, #dCardMain .k7e') ? '' : '<div class="k91em">' + esc(L('Nothing for today. Add how often, e.g. read 3× a week.', 'Dnes nic. Přidej, jak často, třeba číst 3× týdně.')) + '</div>');
    const once = its.filter(i => !i.repeat && !i.done && !today.includes(i));
    const tasks = once.length ? '<div class="k91sub"><span class="lab">' + esc(L('Tasks', 'Úkoly')) + ' · ' + once.length + '</span></div>' + once.map(i => '<div class="k91r"><button class="k91tt" data-a="openItem" data-id="' + i.id + '"><b>' + esc(i.t) + '</b><small>' + esc(when(i, d) || L('no day', 'bez dne')) + '</small></button>' + chk(i, i.date || d, c) + '</div>').join('') : '';
    const now = new Date(d + 'T12:00:00'), y = now.getFullYear(), m = now.getMonth();
    const pm = m ? m - 1 : 11, py = m ? y : y - 1;
    const inMonth = [...set].filter(x => x.slice(0, 7) === d.slice(0, 7)).length;
    const add = A3.addLine ? '<div class="k91add">' + A3.addLine(c, L('Add a habit, e.g. read 3× a week', 'Přidat návyk, např. číst 3× týdně')) + '</div>' : '';
    const sh = shared(c);
    return { title: L('Today', 'Dnes'), body: rows + (sh ? sh.people + sh.both : '') + tasks + add + (sh ? sh.week : '') + '<div class="k91sub"><span class="lab">' + esc(L('Rhythm', 'Rytmus')) + '</span><small>' + inMonth + ' ' + esc(L('days this month', plural(inMonth, 'den tento měsíc', 'dny tento měsíc', 'dní tento měsíc'))) + '</small></div><div class="k91hms">' + heat(set, y, m, c) + heat(set, py, pm, c) + '</div>' + (c.sh ? '' : moms(c)), empty: !its.length };
  }

  /* ---------- monthly: tiles ---------- */
  function monthly(c) {
    const d = T(), its = cardItems(c.id);
    const tiles = its.map(i => { const on = isDone(i, d); return '<button class="k91mt' + (on ? ' dn' : '') + '" style="--c:' + c.color + '" data-a="toggle" data-id="' + i.id + '" data-d="' + d + '" aria-pressed="' + on + '"><div class="k91mk"><b>' + esc(i.t) + '</b><span class="k91cm">✓</span></div><small>' + esc(on ? L('done', 'hotovo') : (when(i, d) || L('this month', 'tento měsíc'))) + '</small></button>'; }).join('');
    const n = its.filter(i => isDone(i, d)).length;
    const add = A3.addLine ? '<div class="k91add">' + A3.addLine(c, L('Add an item, e.g. Rent', 'Přidat položku, např. Nájem')) + '</div>' : '';
    return { title: L('This month', 'Tento měsíc') + (its.length ? ' · ' + n + ' / ' + its.length : ''), body: (its.length ? '<div class="k91mo">' + tiles + '</div>' : '') + add + moms(c), empty: !its.length };
  }

  /* ---------- data row on the phone ---------- */
  function dataRow(c) {
    const st = window.D88 && D88.stats ? D88.stats(c) : null; if (!st) return '';
    const W = WD(), mx = Math.max(1, Math.max.apply(null, st.wd));
    const bars = '<div class="k91bs k91s">' + st.wd.map((n, i) => '<div><span style="height:' + Math.max(8, Math.round(n / mx * 100)) + '%;' + (i === st.best && st.n ? 'background:' + c.color : '') + '"></span></div>').join('') + '</div>';
    let t2, t3;
    if (c.type === 'project') t2 = [L('Done', 'Hotovo'), st.total ? Math.round(st.done / st.total * 100) + ' %' : '–'];
    else if (c.type === 'month') { const its = cardItems(c.id); t2 = [L('This month', 'Tento měsíc'), its.filter(i => isDone(i, T())).length + '/' + its.length]; }
    else t2 = [L('Last 30 days', '30 dní'), st.last30 + '×'];
    t3 = [L('Moved', 'Přeneseno'), st.moved + '×'];
    const sh = c.type === 'habit' ? shared(c) : null;
    if (sh) { t2 = [sh.nm(sh.P[0].m), sh.cnt[0] + '/' + sh.g]; t3 = [sh.nm(sh.P[1].m), sh.cnt[1] + '/' + sh.g]; }
    return '<div class="k91dr k91d"><div class="k91ti"><small>' + esc(L('When it goes well', 'Kdy ti to jde') + (st.n ? ' · ' + W[st.best] : '')) + '</small>' + bars + '</div><div class="k91ti"><small>' + esc(t2[0]) + '</small><b>' + esc(t2[1]) + '</b></div><div class="k91ti"><small>' + esc(t3[0]) + '</small><b>' + esc(t3[1]) + '</b></div></div>';
  }

  /* moments that belong to the card: shown in the middle whenever there are some */
  let SPLIT = false;
  function moms(c) {
    if (SPLIT) return '';
    let n = 0; try { n = cardMoments(c.id).length; } catch (e) {}
    if (!n || !A3.momGrid) return '';
    return '<div class="k91sub"><span class="lab">' + esc(t('moments')) + ' · ' + n + '</span></div><div class="k91mm"><div class="a3mog">' + A3.momGrid(c, 6) + '</div></div>';
  }
  const mid = c => c.type === 'habit' ? habit(c) : c.type === 'month' ? monthly(c) : project(c);
  const widget = (c, m, hold) => '<div class="k91w" style="--c:' + c.color + '"><div class="k91h"><span class="lab">' + esc(m.title) + '</span><span class="k91hr">' + (hold ? '<button class="k91o" data-a="k91Orb" aria-label="' + esc(L('Aurora has an idea', 'Aurora má nápad')) + '"></button>' : '') + '</span></div><div class="k91wb">' + m.body + '</div></div>';

  /* ---------- the orb hints: banners go behind a small orb ---------- */
  const HINTS = '.k7ai, .a3ndr, .v-hint';
  function tuck(root, host) {
    if (!root || !calm()) return null;
    const found = [...root.querySelectorAll(HINTS)].filter(e => !e.closest('.k91hold') && !e.closest('#k91pop'));
    let hold = root.querySelector(':scope .k91hold');
    if (found.length) { if (!hold) { hold = document.createElement('div'); hold.className = 'k91hold'; hold.hidden = true; root.appendChild(hold); } found.forEach(e => hold.appendChild(e)); }
    const has = !!(hold && hold.children.length);
    if (host) { let b = host.querySelector('.k91o'); if (has && !b) host.insertAdjacentHTML('afterbegin', '<button class="k91o" data-a="k91Orb" aria-label="' + esc(L('Aurora has an idea', 'Aurora má nápad')) + '"></button>'); if (!has && b) b.remove(); }
    return has;
  }
  ACT.k91Orb = el => {
    const root = el.closest('#s-card, #s-board, #s-plan, #desk main, #dCardMain, #desk') || document.body;
    const hold = root.querySelector('.k91hold') || document.querySelector('.k91hold'); if (!hold || !hold.children.length) return;
    closePop(); try { haptic(); } catch (e) {}
    const r = el.getBoundingClientRect(), pop = document.createElement('div'); pop.id = 'k91pop';
    pop.innerHTML = '<div class="k91sc"></div><div class="k91pb" role="dialog" aria-label="Aurora"><span class="k91ph"><span class="k91po"></span>Aurora</span></div>';
    const box = pop.querySelector('.k91pb'); [...hold.children].forEach(n => box.appendChild(n));
    pop._hold = hold; document.body.appendChild(pop);
    const w = Math.min(420, innerWidth - 24), left = Math.max(12, Math.min(innerWidth - w - 12, r.right - w)), below = r.bottom + 10;
    Object.assign(box.style, { width: w + 'px', left: left + 'px' });
    if (below + 260 > innerHeight) box.style.bottom = (innerHeight - r.top + 10) + 'px'; else box.style.top = below + 'px';
    pop.querySelector('.k91sc').addEventListener('pointerdown', e => { e.preventDefault(); closePop(); });
    box.addEventListener('click', e => { if (e.target.closest('[data-a]')) setTimeout(closePop, 0); });
  };
  function closePop() { const p = document.getElementById('k91pop'); if (!p) return; const box = p.querySelector('.k91pb'), hold = p._hold; if (hold && hold.isConnected) [...box.children].slice(1).forEach(n => hold.appendChild(n)); p.remove(); }
  /* v2114: what opens slides in (rows one after another), not just appears */
  const reveal = sel => requestAnimationFrame(() => { try { document.querySelectorAll(sel).forEach((e, k) => { e.classList.remove('u114in'); void e.offsetWidth; e.style.setProperty('--u114d', Math.min(k, 8) * 40 + 'ms'); e.classList.add('u114in'); }); } catch (e) {} });
  ACT.k91More = el => { V.k91more = V.k91more === el.dataset.id ? null : el.dataset.id; try { haptic(); render(); } catch (e) {} if (V.k91more) reveal('.k93more:not(.shut) > .a3bg, .k93more:not(.shut) > .k88lk'); };
  ACT.k91Done = el => { V.k91done = V.k91done === el.dataset.id ? null : el.dataset.id; try { haptic(); if (isDesk()) deskRender(); else render(); } catch (e) {} if (V.k91done) reveal('#s-card .k93r.dn, #dCardMain .k93r.dn'); };

  /* ================= v2096 · phone: one skeleton for every card =================
     head (stays) · Now · numbers with a big ring · a switch of three · one solid panel.
     The page scrolls as a whole; nothing lies loose on the background. */
  const ring = (p, col, p2, col2, size) => { const C = (r, q, cl) => { const Ln = 2 * Math.PI * r; return '<circle cx="44" cy="44" r="' + r + '" fill="none" stroke="var(--k-pan2)" stroke-width="9"/><circle cx="44" cy="44" r="' + r + '" fill="none" stroke="' + cl + '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (Ln * Math.max(0, Math.min(1, q))) + ' ' + Ln + '" transform="rotate(-90 44 44)"/>'; }; return '<svg viewBox="0 0 88 88" aria-hidden="true"' + (size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '') + '>' + C(38, p, col) + (p2 != null ? C(25, p2, col2) : '') + '</svg>'; };
  const row = (i, d, c, sub, dn) => '<div class="k93r' + (dn ? ' dn' : '') + '"><button class="k93tt" data-a="openItem" data-id="' + i.id + '"><b>' + esc(i.t) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>' + chk(i, d, c) + '</div>';
  const addRow = (c, ph) => A3.addLine ? '<div class="k93add">' + A3.addLine(c, ph) + '</div>' : '';
  const panel = (h, cls) => h ? '<div class="k93p ' + (cls || '') + '">' + h + '</div>' : '';
  const empty = (t1, t2) => '<div class="k93em"><b>' + esc(t1) + '</b><small>' + esc(t2) + '</small></div>';
  const fold = (c, n) => '<button class="k93fold" data-a="k91Done" data-id="' + c.id + '" aria-expanded="' + (V.k91done === c.id) + '"><span>' + esc(L('Done', 'Hotovo')) + ' · ' + n + '</span><i>' + (V.k91done === c.id ? '−' : '+') + '</i></button>';
  const nowBox = (c, lab, title, sub, btn, item) => '<div class="k93now" style="--c:' + c.color + '">' + (item ? '<button class="k93nt" data-a="openItem" data-id="' + item.id + '">' : '<div class="k93nt">') + '<span>' + esc(lab) + '</span><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + (item ? '</button>' : '</div>') + (btn || '') + '<span class="k91hr k93orb"></span></div>';
  const momPanel = c => { let n = 0; try { n = cardMoments(c.id).length; } catch (e) {} return n && A3.momGrid ? panel('<div class="a3mog k93mg">' + A3.momGrid(c, 12) + '</div>', 'np') : panel(empty(L('No moments yet', 'Zatím žádný moment'), L('A photo, a note or a link for this card. Add it from the Board.', 'Fotka, poznámka nebo odkaz k téhle kartě. Přidáš ho z Boardu.'))); };
  const momN = c => { try { return cardMoments(c.id).length; } catch (e) { return 0; } };
  const st0 = c => (window.D88 && D88.stats ? D88.stats(c) : { wd: [0, 0, 0, 0, 0, 0, 0], best: 0, n: 0, moved: 0, last30: 0, done: 0, total: 0 });
  function dataBox(c, big, small, duo) {
    const st = st0(c), W = WD(), mx = Math.max(1, Math.max.apply(null, st.wd));
    const bars = '<div class="k93bs">' + st.wd.map((n, i) => '<div><span style="height:' + Math.max(8, Math.round(n / mx * 100)) + '%;' + (i === st.best && st.n ? 'background:' + c.color : '') + '"></span></div>').join('') + '</div>';
    return '<div class="k93d"><button class="k93big" data-a="k93Data" data-id="' + c.id + '" aria-label="' + esc(L('Open the data', 'Otevřít data')) + '">' + (duo ? ring(duo[0].p, duo[0].col, duo[1].p, duo[1].col) + '<div class="k93lg">' + duo.map(x => '<div><i style="background:' + x.col + '"></i>' + esc(x.n + ' ' + x.v) + '</div>').join('') + '<small>' + esc(L('this week', 'tento týden')) + '</small></div>' : ring(big[2], c.color) + '<div><small>' + esc(big[0]) + '</small><b>' + esc(big[1]) + '</b></div>') + '</button>'
      + '<div class="k93col"><button class="k93ti" data-a="k93Data" data-id="' + c.id + '"><small>' + esc((duo ? L('When it goes well', 'Kdy vám to jde') : L('When it goes well', 'Kdy ti to jde')) + (st.n ? ' · ' + W[st.best] : '')) + '</small>' + bars + '</button><div class="k93ti"><small>' + esc(small[0]) + '</small><b>' + esc(small[1]) + '</b></div></div></div>';
  }
  const seg = (c, tabs, on) => '<div class="k93seg" role="tablist">' + tabs.map(([k, l, n]) => '<button role="tab" aria-selected="' + (k === on) + '" class="' + (k === on ? 'on' : '') + '" data-a="k93Tab" data-id="' + c.id + '" data-k="' + k + '">' + esc(l) + (n != null ? '<em>' + n + '</em>' : '') + '</button>').join('') + '</div>';
  const tabOf = (c, tabs) => { const t0 = (V.k93tab || {})[c.id]; return tabs.some(x => x[0] === t0) ? t0 : tabs[0][0]; };

  function p3project(c) {
    const d = T(), ms = c.ms || [], cur = ms.findIndex(m => !m.done);
    const its = cardItems(c.id).filter(i => !i.repeat);
    const MV = msView(ms, cur, its), at = MV.at, later = MV.later, linked = MV.linked;
    const open = its.filter(i => !i.done && MV.shows(i)).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || (a.time || '99').localeCompare(b.time || '99'));
    let nx = null; try { nx = projectStats(c.id).next; } catch (e) {}
    if (nx) { const k = open.findIndex(i => i.id === nx.id); if (k > 0) { open.splice(k, 1); open.unshift(nx); } }
    const done = its.filter(i => i.done).sort((a, b) => (b.doneOn || '').localeCompare(a.doneOn || ''));
    const first = open[0], rest = open.slice(1), st = st0(c);
    const now = first ? nowBox(c, L('Now', 'Teď') + (when(first, d) ? ' · ' + when(first, d) : ''), first.t, '', '<button class="k93btn" data-a="o7Focus" data-id="' + first.id + '">' + esc(L('Start', 'Začít')) + '</button>' + chk(first, first.date || d, c), first)
      : its.length ? nowBox(c, L('All done', 'Vše hotovo'), L('Nothing is waiting', 'Nic nečeká'), L('add the next step below', 'další krok přidáš níž'), '')
      : nowBox(c, L('Start here', 'Začni tady'), L('Add the first step', 'Přidej první krok'), L('one is enough, the rest comes later', 'stačí jeden, zbytek doplníš potom'), '<button class="k93btn" data-a="k93Add" data-id="' + c.id + '">' + esc(L('Add', 'Přidat')) + '</button>');
    const tabs = [['steps', L('Steps', 'Kroky'), open.length], ['path', L('Path', 'Cesta'), ms.length || null], ['moms', t('moments'), momN(c)]], on = tabOf(c, tabs);
    let body;
    if (on === 'path') body = ms.length ? panel(ms.map((m, k) => '<div class="k93ms ' + (k < cur || cur < 0 ? 'dn' : k === at ? 'nw' : '') + '" style="--c:' + c.color + '"><i></i><div><b>' + esc(m.t) + '</b><small>' + esc(k < cur || cur < 0 ? L('reached', 'hotovo') : k === at ? L('you are here · ', 'teď jsi tady · ') + open.length + ' ' + L('open', plural(open.length, 'otevřený krok', 'otevřené kroky', 'otevřených kroků')) : linked && k > at && later(k) ? later(k) + ' ' + L(later(k) === 1 ? 'step' : 'steps', plural(later(k), 'krok', 'kroky', 'kroků')) : L('milestone', 'milník')) + '</small></div></div>').join('')) + panel('<button class="k93lnk" data-a="k7MsEdit" data-id="' + c.id + '">' + esc(L('Edit milestones', 'Upravit milníky')) + '</button>')
      : panel(empty(L('No milestones yet', 'Zatím žádné milníky'), L('Split the project into two or three stops, so you see where you are.', 'Rozděl projekt na dvě tři zastávky, ať vidíš, kde jsi.')) + '<button class="k93btn k93sec" data-a="k7MsEdit" data-id="' + c.id + '">' + esc(L('Add milestones', 'Přidat milníky')) + '</button>', 'ce');
    else if (on === 'moms') body = momPanel(c);
    else body = panel(open.map(i => row(i, i.date || d, c, when(i, d) || L('no day', 'bez dne'))).join('') + addRow(c, L('Add a step, e.g. test fri', 'Přidat krok, např. test pá')))
      + (done.length ? panel(fold(c, done.length) + (V.k91done === c.id ? done.map(i => row(i, i.date || d, c, i.doneOn ? dayShort(i.doneOn) : '', 1)).join('') : '')) : '');
    return { now, data: dataBox(c, [L('Done', 'Hotovo'), st.total ? Math.round(st.done / st.total * 100) + ' %' : '0 %', st.total ? st.done / st.total : 0], [L('Moved', 'Přeneseno'), st.moved + '×']), seg: seg(c, tabs, on), body };
  }
  function p3habit(c) {
    const d = T(), its = cardItems(c.id), set = habitDays(c), sh = shared(c), st = st0(c);
    const today = its.filter(i => occurs(i, d)), left = today.filter(i => !isDone(i, d));
    const once = its.filter(i => !i.repeat && !i.done && !today.includes(i));
    const g = goalOf(c), wk = weekDays(d).filter(y => cardDaySet(c.id).has(y)).length;
    let streak = 0; try { streak = streakOf(c.id) || 0; if (typeof streak === 'object') streak = streak.n || streak.cur || 0; } catch (e) {}
    const dayName = cap(new Date(d + 'T12:00:00').toLocaleDateString(lang() === 'cs' ? 'cs-CZ' : 'en-GB', { weekday: 'long' }));
    const f = left[0];
    const now = f ? nowBox(c, L('Today · ', 'Dnes · ') + dayName, f.t, sh ? L('your part for today', 'tvůj díl na dnešek') : (streak ? L('streak ', 'série ') + streak : ''), '<button class="k93btn" data-a="toggle" data-id="' + f.id + '" data-d="' + d + '">' + esc(L('Done', 'Hotovo')) + '</button>', f)
      : today.length ? nowBox(c, L('Today · ', 'Dnes · ') + dayName, L('Done for today', 'Dnes máš splněno'), streak ? L('streak ', 'série ') + streak : '', '')
      : its.length ? nowBox(c, L('Today · ', 'Dnes · ') + dayName, L('Nothing today', 'Dnes nic'), L('a free day', 'volný den'), '')
      : nowBox(c, L('Start here', 'Začni tady'), L('Add what you want to repeat', 'Přidej, co chceš opakovat'), L('e.g. read 3× a week', 'třeba číst 3× týdně'), '<button class="k93btn" data-a="k93Add" data-id="' + c.id + '">' + esc(L('Add', 'Přidat')) + '</button>');
    const now0 = new Date(d + 'T12:00:00'), y = now0.getFullYear(), m = now0.getMonth(), pm = m ? m - 1 : 11, py = m ? y : y - 1;
    const tabs = sh ? [['today', L('Today', 'Dnes'), left.length + once.length || null], ['week', L('Week', 'Týden')], ['rhythm', L('Rhythm', 'Rytmus')]] : [['today', L('Today', 'Dnes'), left.length + once.length || null], ['rhythm', L('Rhythm', 'Rytmus')], ['moms', t('moments'), momN(c)]];
    const on = tabOf(c, tabs);
    let body;
    if (on === 'week' && sh) body = panel(sh.week + sh.both, 'np');
    else if (on === 'rhythm') body = panel(heat(set, y, m, c), 'np') + panel(heat(set, py, pm, c), 'np') + (sh && momN(c) ? momPanel(c) : '');
    else if (on === 'moms') body = momPanel(c);
    else body = (sh ? panel(sh.people) : '') + panel(today.map(i => row(i, d, c, isDone(i, d) ? L('done today', 'dnes hotovo') : (when(i, d) || L('today', 'dnes')), isDone(i, d))).join('') + its.filter(i => i.repeat && !today.includes(i)).map(i => '<div class="k93r off"><button class="k93tt" data-a="openItem" data-id="' + i.id + '"><b>' + esc(i.t) + '</b><small>' + esc(when(i, d) || L('another day', 'jiný den')) + '</small></button></div>').join('') + once.map(i => row(i, i.date || d, c, (when(i, d) || L('no day', 'bez dne')) + L(' · once', ' · jednou'))).join('') + addRow(c, L('Add a habit, e.g. read 3× a week', 'Přidat návyk, např. číst 3× týdně')));
    const data = sh ? dataBox(c, null, [L('Streak together', 'Série spolu'), (sh.st || 0) + ' ' + L('wk', plural(sh.st || 0, 'týden', 'týdny', 'týdnů'))], sh.P.slice(0, 2).map((x, k) => ({ p: sh.g ? sh.cnt[k] / sh.g : 0, col: x.m.color || (k ? '#f6a6c6' : '#f3e9d6'), n: sh.nm(x.m), v: sh.cnt[k] + '/' + sh.g })))
      : dataBox(c, [L('This week', 'Tento týden'), wk + '/' + g, g ? wk / g : 0], [L('Streak', 'Série'), String(streak)]);
    return { now, data, seg: seg(c, tabs, on), body };
  }
  function p3month(c, bg) {
    const d = T(), its = cardItems(c.id), st = st0(c);
    const leftI = its.filter(i => !isDone(i, d)), n = its.length - leftI.length, f = leftI[0];
    const now = f ? nowBox(c, L('Next', 'Další') + (when(f, d) ? ' · ' + when(f, d) : ''), f.t, L('left ', 'zbývá ') + leftI.length + L(' of ', ' z ') + its.length, '<button class="k93btn" data-a="toggle" data-id="' + f.id + '" data-d="' + d + '">' + esc(L('Done', 'Hotovo')) + '</button>', f)
      : its.length ? nowBox(c, L('This month', 'Tento měsíc'), L('Everything is done', 'Vše je hotovo'), its.length + ' / ' + its.length, '')
      : nowBox(c, L('Start here', 'Začni tady'), L('Add the first item', 'Přidej první položku'), L('e.g. Rent', 'třeba Nájem'), '<button class="k93btn" data-a="k93Add" data-id="' + c.id + '">' + esc(L('Add', 'Přidat')) + '</button>');
    const hasNote = !!(bg && bg.querySelector(':scope > .a3bk[data-bk="note"]'));
    const tabs = [['month', cap(MON()[new Date(d + 'T12:00:00').getMonth()]), leftI.length || null], ['year', L('Year', 'Rok')], hasNote ? ['note', L('Note', 'Poznámka')] : ['moms', t('moments'), momN(c)]], on = tabOf(c, tabs);
    let body;
    if (on === 'year') body = '<div class="k93p np k93host" data-bk="year"></div>';
    else if (on === 'note') body = '<div class="k93p np k93host" data-bk="note"></div>';
    else if (on === 'moms') body = momPanel(c);
    else body = (its.length ? panel('<div class="k93g">' + its.map(i => { const dn = isDone(i, d); return '<button class="k93m' + (dn ? ' dn' : '') + '" style="--c:' + c.color + '" data-a="toggle" data-id="' + i.id + '" data-d="' + d + '" aria-pressed="' + dn + '"><span class="k"><b>' + esc(i.t) + '</b><span class="k93ck' + (dn ? ' dn' : '') + '">' + (dn ? '✓' : '') + '</span></span><small>' + esc(dn ? L('done', 'hotovo') : (when(i, d) || L('this month', 'tento měsíc'))) + '</small></button>'; }).join('') + '</div>', 'np') : '') + panel(addRow(c, L('Add an item, e.g. Rent', 'Přidat položku, např. Nájem')));
    return { now, data: dataBox(c, [L('This month', 'Tento měsíc'), n + '/' + its.length, its.length ? n / its.length : 0], [L('Moved', 'Přeneseno'), st.moved + '×']), seg: seg(c, tabs, on), body };
  }
  ACT.k93Tab = el => { (V.k93tab || (V.k93tab = {}))[el.dataset.id] = el.dataset.k; try { haptic(); } catch (e) {} const card = document.querySelector('#s-card > .a3card'); if (card) card.dataset.k91 = ''; run(); reveal('#s-card .k93body > *'); };
  ACT.k93Add = el => { (V.k93tab || (V.k93tab = {}))[el.dataset.id] = null; const card = document.querySelector('#s-card > .a3card'); if (card) card.dataset.k91 = ''; run(); setTimeout(() => { const i = document.querySelector('#s-card .k93add .a3addi'); if (i) { i.scrollIntoView({ block: 'center', behavior: 'smooth' }); i.focus(); } }, 60); };
  ACT.k93Data = el => {
    const c = cardById(el.dataset.id); if (!c) return; const st = st0(c), W = WD(), mx = Math.max(1, Math.max.apply(null, st.wd)), sh = c.type === 'habit' ? shared(c) : null;
    const bars = '<div class="k93bb">' + st.wd.map((n, i) => '<div><span style="height:' + Math.max(6, Math.round(n / mx * 100)) + '%;' + (i === st.best && st.n ? 'background:' + c.color : '') + '"></span><em>' + W[i] + '</em></div>').join('') + '</div>';
    const tile = (a, b) => '<div class="k93ti s"><small>' + esc(a) + '</small><b>' + esc(b) + '</b></div>';
    openSheet({ title: L('Data · ', 'Data · ') + c.name, cls: 'r7sheet k93sheet',
      body: '<div class="k93ds">' + (sh ? '<div class="k93bx duo">' + ring(sh.g ? sh.cnt[0] / sh.g : 0, sh.P[0].m.color || '#f3e9d6', sh.g ? sh.cnt[1] / sh.g : 0, sh.P[1].m.color || '#f6a6c6', 120) + '<div>' + sh.P.map((x, k) => '<div class="k93pl">' + avHTML(x.m, 30) + '<b>' + esc(sh.nm(x.m) + ' · ' + sh.cnt[k] + ' / ' + sh.g) + '</b></div>').join('') + '</div></div>' : '')
        + '<div class="k93bx"><span class="lab">' + esc((sh ? L('When it goes well', 'Kdy vám to jde') : L('When it goes well', 'Kdy ti to jde')) + (st.n ? ' · ' + L('mostly ', 'nejvíc ') + W[st.best] : '')) + '</span>' + bars + '</div>'
        + '<div class="k93g2">' + (c.type === 'project' ? tile(L('Done', 'Hotovo'), st.total ? Math.round(st.done / st.total * 100) + ' %' : '–') + tile(L('Steps', 'Kroky'), st.done + ' / ' + st.total) : tile(L('Last 30 days', 'Posledních 30 dní'), st.last30 + '×') + tile(L('In total', 'Celkem'), st.n + '×')) + tile(L('Moved', 'Přeneseno'), st.moved + '×') + (sh ? tile(L('Streak together', 'Série spolu'), String(sh.st || 0)) : '') + '</div></div>' });
  };

  /* ---------- lay the card out ---------- */
  const HIDE = { project: { next: 1, ms: 1, nums: 1, noday: 1 }, habit: { week: 1, rdays: 1, tasks: 1, rhythm: 1, stats: 1, moments: 1 }, month: { month: 1, items: 1, moments: 1 } };
  const HIDE_D = { project: { next: 1, ms: 1, nums: 1 }, habit: { week: 1, rdays: 1, tasks: 1, rhythm: 1 }, month: { month: 1, items: 1 } };
  function phone() {
    const sc = document.getElementById('s-card'), c = V.card && cardById(V.card);
    const on = !!(sc && c && calm() && !isDesk() && V.blkEdit !== c.id && !c.team && !V.keiro && (sc.querySelector('.a3card > .a3bg') || sc.querySelector('.a3card > .k7e') || sc.querySelector('.a3card > .k93now')));
    const card0 = sc && sc.querySelector(':scope > .a3card'); if (card0) { if (on) card0.dataset.k91c = '1'; else delete card0.dataset.k91c; }
    if (!on) return;
    const card = card0;
    const cti = card.querySelector(':scope > .a3cti'); if (cti) { const h = cti.offsetHeight; if (h && card._k91h !== h) { card._k91h = h; card.style.setProperty('--k91h', h + 'px'); } }
    if (card.dataset.k91 === sig(c)) { tuck(card, card.querySelector('.k93orb')); return; }
    card.dataset.k91 = sig(c);
    const keepY = sc.scrollTop || 0;
    let bg = card.querySelector('.a3bg'); if (!bg) { bg = document.createElement('div'); bg.className = 'a3bg'; }
    card.querySelectorAll('.k93host > .a3bk').forEach(b => bg.appendChild(b));
    const more0 = card.querySelector(':scope > .k93more'); if (more0) card.appendChild(bg);
    card.querySelectorAll(':scope > .k93now, :scope > .k93d, :scope > .k93seg, :scope > .k93body, :scope > .k93more, :scope > .k91w, :scope > .k91d').forEach(e => e.remove());
    const hide = HIDE[c.type] || HIDE.project;
    bg.querySelectorAll(':scope > .a3bk[data-bk]').forEach(b => b.classList.toggle('k91x', !!hide[b.dataset.bk]));
    bg.querySelectorAll('.k88dt').forEach(e => e.remove());
    const p = c.type === 'habit' ? p3habit(c) : c.type === 'month' ? p3month(c, bg) : p3project(c);
    card.insertAdjacentHTML('beforeend', p.now + p.data + p.seg + '<div class="k93body">' + p.body + '</div>');
    card.querySelectorAll('.k93host').forEach(h => { const b = bg.querySelector(':scope > .a3bk[data-bk="' + h.dataset.bk + '"]'); if (b) { b.classList.remove('k91x'); h.appendChild(b); } else h.innerHTML = empty(L('Nothing here yet', 'Zatím tu nic není'), L('Switch this block on in the card settings.', 'Tenhle blok zapneš v úpravě karty.')); });
    /* what is left of the old blocks (source, reader, history…) waits folded at the end */
    const rest = [...bg.querySelectorAll(':scope > .a3bk[data-bk]')].filter(b => !b.classList.contains('k91x') && b.offsetHeight !== 0 && b.textContent.trim());
    const more = document.createElement('div'); more.className = 'k93more k93p' + (rest.length ? '' : ' none');
    const open = V.k91more === c.id; more.classList.toggle('shut', !open);
    more.innerHTML = '<button class="k93fold" data-a="k91More" data-id="' + c.id + '" aria-expanded="' + open + '"><span>' + esc(L('More in this card', 'Další v kartě')) + ' · ' + rest.length + '</span><i>' + (open ? '−' : '+') + '</i></button>';
    more.appendChild(bg); card.querySelectorAll(':scope > .p7lnks, :scope > .k88lk').forEach(e => more.appendChild(e));
    card.appendChild(more);
    try { A3.bindAdd && A3.bindAdd(card); } catch (e) {}
    if (c.sh) card.querySelectorAll('.a3cti .pavs, .v-tn .pavs').forEach(p0 => { p0.dataset.a = 'k91People'; p0.dataset.id = c.id; p0.setAttribute('role', 'button'); p0.setAttribute('aria-label', L('People in this card', 'Lidé v kartě')); p0.classList.add('k91pb2'); });
    tuck(card, card.querySelector('.k93orb'));
    if (keepY) sc.scrollTop = keepY;
  }
  function desk() {
    const mn = document.getElementById('dCardMain'), c = V.card && cardById(V.card);
    if (!mn || !c || !calm() || V.blkEdit === c.id || c.team) return;
    const b = mn.querySelector('.k88b'), d = mn.querySelector('.k88d'); if (!b || !d) return;
    if (b.dataset.k91 === sig(c)) { tuck(mn, b.querySelector('.k91w .k91hr')); return; }
    b.dataset.k91 = sig(c);
    const keepY = (b.querySelector('.k91wb') || {}).scrollTop || 0;
    b.querySelectorAll(':scope > .k91w, :scope > .k91row2').forEach(e => e.remove());
    const hide = HIDE_D[c.type] || HIDE_D.project;
    [...mn.querySelectorAll('.a3bk[data-bk]')].forEach(x => { if (x.closest('.k88a')) return; if (hide[x.dataset.bk]) x.classList.add('k91x'); else if (x.parentElement === b || x.closest('.k88b')) d.appendChild(x); });
    [...b.children].forEach(x => { if (!x.classList.contains('k91w') && !x.classList.contains('a3bk') && x.textContent.trim() && !x.matches('.k91hold')) d.appendChild(x); });
    /* v2111 · on the computer the middle is two blocks side by side: what to do, and the moments, so nothing hides below the fold */
    SPLIT = true; let main; try { main = widget(c, mid(c), false); } finally { SPLIT = false; }
    let mn2 = 0; try { mn2 = cardMoments(c.id).length; } catch (e) {}
    const side = mn2 && A3.momGrid ? '<div class="k91w k91mo" style="--c:' + c.color + '"><div class="k91h"><span class="lab">' + esc(t('moments')) + ' · ' + mn2 + '</span><span class="k91hr"></span></div><div class="k91wb"><div class="a3mog k91mog">' + A3.momGrid(c, 12) + '</div></div></div>' : '';
    b.insertAdjacentHTML('afterbegin', side ? '<div class="k91row2">' + main + side + '</div>' : main);
    /* the moments live in the middle now: the old moments block on the right would show them twice */
    d.querySelectorAll('.a3bk[data-bk="moments"]').forEach(x => x.classList.toggle('k91x', !!side));
    const guide = mn.querySelector('.k7e'); const wb0 = b.querySelector('.k91wb'); if (guide && wb0) wb0.insertBefore(guide, wb0.firstChild);
    try { A3.bindAdd && A3.bindAdd(b); } catch (e) {}
    tuck(mn, b.querySelector('.k91w .k91hr'));
    const wb = b.querySelector('.k91wb'); if (wb) wb.scrollTop = keepY;
  }
  /* a signature of what the middle shows: rebuild only when it changes */
  function sig(c) {
    const its = cardItems(c.id), d = T();
    let mm = ''; try { mm = cardMoments(c.id).map(m => m.id).join(); const sh = c.type === 'habit' ? shared(c) : null; if (sh) mm += '|' + sh.P.map(x => x.m.id + x.set.size).join(); } catch (e) {}
    return [c.id, c.type, lang(), mm, (V.k93tab || {})[c.id] || '', V.k91more === c.id ? 1 : 0, V.k91done === c.id ? 1 : 0, JSON.stringify(c.ms || []), its.map(i => i.id + (isDone(i, i.repeat ? d : (i.date || d)) ? 1 : 0) + (i.date || '') + (i.time || '') + i.t).join('|'), d].join('~');
  }
  /* pages: Board and Plan keep their hints behind the orb too (Home stays as it is) */
  function pages() {
    if (!calm()) return;
    ['s-board', 's-plan'].forEach(id => { const s = document.getElementById(id); if (!s || !s.classList.contains('on')) return; const h = s.querySelector('.a3hd .a3hr, .a3hd > div:last-child, .a3hd'); tuck(s, h && h.matches('.a3hd') ? null : h) || tuckFloat(s); });
    const dm = isDesk() && !V.card && document.querySelector('#desk main.dmain');
    if (dm) tuck(dm, null) && tuckFloat(dm);
  }
  function tuckFloat(root) {
    const hold = root.querySelector('.k91hold'), has = !!(hold && hold.children.length);
    let b = root.querySelector(':scope > .k91f');
    if (has && !b) { root.insertAdjacentHTML('afterbegin', '<button class="k91o k91f" data-a="k91Orb" aria-label="' + esc(L('Aurora has an idea', 'Aurora má nápad')) + '"></button>'); }
    if (!has && b) b.remove();
    return has;
  }

  let busy = false;
  function run() {
    if (busy || typeof S === 'undefined' || !S || !S.cards) return; busy = true;
    try { phone(); desk(); pages(); } catch (e) { console.error('c91', e); } finally { busy = false; }
  }
  function start() {
    if (typeof S === 'undefined' || !S || typeof ACT === 'undefined' || !window.A3 || !A3.calm) return setTimeout(start, 300);
    let raf = 0; const kick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; run(); }); };
    new MutationObserver(muts => { for (const m of muts) { const t = m.target; if (t && t.closest && t.closest('#k91pop, .k91wb .k91add, .k93add')) continue; kick(); return; } }).observe(document.body, { childList: true, subtree: true });
    addEventListener('resize', closePop);
    kick(); (window.SETTLE = window.SETTLE || {}).card91 = run; 
  }
  /* v2111 · the path as its own block in the left panel on the computer: every milestone, where you are, how many steps wait */
  function msLeft(c) {
    if (c.type !== 'project') return '';
    const ms = c.ms || [], cur = ms.findIndex(m => !m.done), its = cardItems(c.id).filter(i => !i.repeat), MV = msView(ms, cur, its);
    if (!ms.length) return '<div class="k91ml e" data-h="e' + c.id + lang() + '"><span class="a2-lab">' + esc(L('Path', 'Cesta')) + '</span><p>' + esc(L('Split the project into two or three stops.', 'Rozděl projekt na dvě tři zastávky.')) + '</p><button class="k91mlb" data-a="k7MsEdit" data-id="' + c.id + '">' + esc(L('Add milestones', 'Přidat milníky')) + '</button></div>';
    const ids = new Set(ms.map(m => m.id)), cnt = k => its.filter(i => !i.done && i.ms === ms[k].id).length;
    const rows = ms.map((m, k) => { const st = k < cur || cur < 0 ? 'dn' : k === MV.at ? 'nw' : '';
      const sub = st === 'dn' ? L('reached', 'hotovo') + (m.done ? ' · ' + dayShort(m.done) : '') : st === 'nw' ? L('you are here', 'teď jsi tady') : MV.linked && cnt(k) ? cnt(k) + ' ' + L(cnt(k) === 1 ? 'step' : 'steps', plural(cnt(k), 'krok', 'kroky', 'kroků')) : L('milestone', 'milník');
      return '<div class="k91mr ' + st + '"><i></i><div><b>' + esc(m.t) + '</b><small>' + esc(sub) + '</small></div></div>'; }).join('');
    const h = ms.map(m => m.id + (m.done || '') + m.t).join('|') + MV.at + its.filter(i => !i.done).length + lang();
    return '<div class="k91ml" data-h="' + esc(h) + '" style="--c:' + c.color + '"><span class="a2-lab">' + esc(L('Path', 'Cesta')) + ' · ' + (cur < 0 ? ms.length : cur) + ' / ' + ms.length + '</span>' + rows + '<button class="k91mlb" data-a="k7MsEdit" data-id="' + c.id + '">' + esc(L('Edit milestones', 'Upravit milníky')) + '</button></div>';
  }
  window.C91 = { run, project, habit, monthly, closePop, msLeft };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
