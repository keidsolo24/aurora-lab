/* Aurora Lab · v2093 · the team as one coloured space (Tým v2). v2097: the phone has the card skeleton (members strip, Now, switch, panels).
   Members are you and the AI roles. Three things live here: tasks, ideas, decisions.
   A result an AI role hands in shows on top of the tasks with Accept / Return; from that the evaluation is counted.
   Everything reads what team83.js keeps (cards with .team and .tm, calls from the server); new fields: res.acc ('ok' | 'ret'), res.why. */
(function () {
  'use strict';
  if (window.TM91) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const calm = () => !!(window.A3 && A3.calm && A3.calm());
  const isDesk = () => typeof DESK !== 'undefined' && DESK.on;
  const TC = '#7d62e6', ME = '#f3e9d6';
  const grad = c => 'background:linear-gradient(165deg,color-mix(in oklab,' + c + ' 88%,#fff 12%),color-mix(in oklab,' + c + ' 52%,#000))';
  const order = ['vedouci', 'finance', 'marketing', 'podpora', 'release', 'pravo'];
  const team = () => S.cards.filter(c => c.team && !c.serOld && !(S.teamOff && S.teamOff[c.team])).sort((a, b) => order.indexOf(a.team) - order.indexOf(b.team));
  const calls = () => (window.T83 && T83.calls ? T83.calls() : []);
  const runOf = c => calls().filter(x => (x.role === c.team || (x.kind === 'meeting' && ((x.roles || []).includes(c.team) || c.team === 'vedouci'))) && (x.state === 'running' || x.state === 'queued'));
  const ago = ts => { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? L('now', 'teď') : m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : dayShort(ds(new Date(ts))); };
  const meIni = () => ((S.name || (S.me && S.me.name) || 'M') + '').trim().charAt(0).toUpperCase() || 'M';
  /* v2099: the face says the state: waits for you > works > last run failed > calm */
  const moodOf = c => { try { if (((c.tm && c.tm.res) || []).some(pending)) return 'wait'; if (runOf(c).length) return 'work'; if (badOf(c).length) return 'bad'; } catch (e) {} return 'idle'; };
  const av = (c, cls) => c && window.T98 && T98.img(c.team) ? T98.av(c.team, cls, moodOf(c)) : c ? '<span class="t92av ai ' + (cls || '') + '" style="background:color-mix(in oklab,' + c.color + ' 55%,#fff)">' + esc(c.name.charAt(0)) + '</span>' : '<span class="t92av ' + (cls || '') + '" style="background:' + ME + '">' + esc(meIni()) + '</span>';
  const FRESH = 3 * 86400000;
  /* a result waits for you until you accept or return it (older ones without a verdict count as taken) */
  const pending = r => !r.acc && Date.now() - (r.ts || 0) < FRESH;
  const HID = 'team99x'; const hidden = () => { try { return JSON.parse(localStorage.getItem(HID) || '[]'); } catch (e) { return []; } };
  function badOf(c) { const h = hidden(); return (window.T83 ? T83.calls() : []).filter(x => x.state === 'error' && x.role === c.team && Date.now() - (x.doneAt || x.ts || 0) < 86400000 && !h.includes(x.id)); }
  const badRow = ({ c, x }) => '<div class="t92r t99bad">' + av(c) + '<div><b>' + esc((x.text || c.name).slice(0, 80)) + '</b><small>' + esc(c.name + ' · ' + L('did not finish', 'nedoběhlo') + (x.err ? ' · ' + String(x.err).slice(0, 90) : '')) + '</small><span class="t99ba"><button data-a="t99Retry" data-id="' + esc(x.id) + '">' + esc(L('Try again', 'Zkusit znovu')) + '</button><button class="q" data-a="t99Hide" data-id="' + esc(x.id) + '">' + esc(L('Dismiss', 'Zahodit')) + '</button></span></div></div>';
  const badAll = m => { const out = []; team().forEach(c => { if (!m || m === c.id) badOf(c).forEach(x => out.push({ c, x })); }); return out; };
  function all() {
    const hin = [], done = [], dec = [], decOld = [], run = [];
    team().forEach(c => {
      ((c.tm && c.tm.res) || []).forEach(r => (pending(r) ? hin : done).push({ c, r }));
      ((c.tm && c.tm.dec) || []).forEach(d => (d.ans ? decOld : dec).push({ c, d }));
      runOf(c).forEach(x => { if (!run.some(y => y.x === x)) run.push({ c, x }); });
    });
    hin.sort((a, b) => (b.r.ts || 0) - (a.r.ts || 0)); done.sort((a, b) => (b.r.ts || 0) - (a.r.ts || 0));
    const mine = S.items.filter(i => i.src === 'team' && !i.done), mineDone = S.items.filter(i => i.src === 'team' && i.done).slice(-6).reverse();
    return { hin, done, dec, decOld, run, mine, mineDone };
  }
  function ideas() { const out = []; team().forEach(c => { try { cardMoments(c.id).forEach(m => out.push({ c, m })); } catch (e) {} }); return out.sort((a, b) => (b.m.ts || 0) - (a.m.ts || 0)); }
  function score() {
    let ok = 0, ret = 0; const by = {};
    team().forEach(c => { const b = by[c.id] = { ok: 0, ret: 0 }; ((c.tm && c.tm.res) || []).forEach(r => { if (r.acc === 'ok') { ok++; b.ok++; } else if (r.acc === 'ret') { ret++; b.ret++; } }); });
    return { ok, ret, by };
  }
  function station() {
    const seen = window.T83 && T83.seen ? T83.seen() : 0, left = window.T83 && T83.left ? T83.left() : null;
    const on = seen && Date.now() - seen < 150000;
    const cl = window.T83 && T83.cloud ? T83.cloud() : null;   /* v2098: with the team in the cloud the PC does not matter */
    if (cl && !cl.known && !seen) return '<span class="t92st"><i></i>' + esc(L('Connecting', 'Připojuji')) + '</span>';
    if (cl && cl.on) { const m = cl.month && cl.month.left != null ? cl.month.left : null, n = m != null ? Math.min(m, left != null ? left : m) : left;
      return '<span class="t92st on"><i></i>' + esc(n == null ? L('Cloud', 'Cloud') : m != null ? n + ' ' + L(n === 1 ? 'task' : 'tasks', n === 1 ? 'úkol' : n > 1 && n < 5 ? 'úkoly' : 'úkolů') : L('today ', 'dnes ') + n + '/10') + '</span>'; }
    return '<span class="t92st' + (on ? ' on' : '') + '"><i></i>' + esc(on ? 'PC' + (left != null ? ' · ' + left + '/10' : '') : L('PC asleep', 'PC spí')) + '</span>';
  }

  /* ---------- pieces ---------- */
  const roleName = r => { const c = team().find(x => x.team === r); return c ? c.name : ''; };
  const hinCard = ({ c, r }) => '<div class="t92hin" style="--c:' + c.color + '"><div class="t92top">' + av(c) + '<div><span>' + esc(L('Handed in · ', 'Nově odevzdáno · ') + c.name + ' · ' + ago(r.ts || Date.now())) + '</span><b>' + esc(r.title) + '</b></div></div>'
    + (window.M100 && (r.parts || []).length ? M100.body(r) : '') + (!(window.M100 && (r.parts || []).length) && (r.lines || []).length ? '<div class="t92nt"><ul>' + r.lines.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>' + (r.vault ? '<small>' + esc(r.vault) + '</small>' : '') + '</div>' : '')
    + '<div class="t92ab"><button class="pri" data-a="t92Acc" data-c="' + c.id + '" data-id="' + r.id + '">' + esc(L('Accept', 'Přijmout')) + '</button><button data-a="t92Ret" data-c="' + c.id + '" data-id="' + r.id + '">' + esc(L('Return', 'Vrátit')) + '</button></div></div>';
  const runRow = ({ c, x }) => '<div class="t92r">' + av(c) + '<div><b>' + esc((x.text || c.name).slice(0, 80)) + '</b><small>' + esc(c.name + ' · ' + (x.state === 'running' ? L('working', 'pracuje') + ' · ' + ago(x.startedAt || x.ts || Date.now()) : L('waits for the PC', 'čeká na PC'))) + '</small></div><i class="t92pip"></i></div>';
  const myRow = i => '<div class="t92r me" style="--c:' + TC + '">' + av(null) + '<button class="t92tt" data-a="openItem" data-id="' + i.id + '"><b>' + esc(i.t) + '</b><small>' + esc(L('You', 'Ty') + ' · ' + (i.date ? dayShort(i.date) : L('no day', 'bez dne')) + (i.role && roleName(i.role) ? ' · ' + L('from ', 'zadal ') + roleName(i.role) : '')) + '</small></button><button class="a2-check a3ck" data-a="toggle" data-id="' + i.id + '" data-d="' + (i.date || T()) + '" aria-label="' + esc(L('Done', 'Hotovo')) + '"></button></div>';
  const doneRow = ({ c, r }) => { const o = V.t92open === r.id; return '<div class="t92r dn">' + av(c) + '<button class="t92tt" data-a="t92Open" data-id="' + r.id + '" aria-expanded="' + o + '"><b>' + esc(r.title) + '</b><small>' + esc(c.name) + ' · ' + (r.acc === 'ret' ? '<em class="rt">' + esc(L('returned', 'vráceno')) + '</em>' : '<em>' + esc(L('accepted', 'přijato')) + '</em>') + ' · ' + esc(ago(r.ts || Date.now())) + '</small></button><span class="t92ck' + (r.acc === 'ret' ? ' rt' : ' dn') + '">' + (r.acc === 'ret' ? '↩' : '✓') + '</span></div>'
    + (o ? '<div class="t92nt in"><ul>' + (r.lines || []).map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>' + (r.why ? '<small>' + esc(L('Returned: ', 'Vráceno: ') + r.why) + '</small>' : '') + '</div>' : ''); };
  const myDone = i => '<div class="t92r dn">' + av(null) + '<button class="t92tt" data-a="openItem" data-id="' + i.id + '"><b>' + esc(i.t) + '</b><small>' + esc(L('You · done', 'Ty · hotovo')) + '</small></button><span class="t92ck dn">✓</span></div>';
  function tasksBody(A) {
    const h = A.hin.map(hinCard).join('') + badAll().map(badRow).join('') + A.mine.map(myRow).join('') + A.run.map(runRow).join('') + A.done.slice(0, 8).map(doneRow).join('') + A.mineDone.map(myDone).join('');
    return h || '<div class="t92em">' + esc(L('Nothing yet. Tap + and give someone a task.', 'Zatím nic. Klepni na + a zadej někomu úkol.')) + '</div>';
  }
  const ideaTile = ({ c, m }) => '<button class="t92i" style="' + grad(c.color) + '" data-a="viewMoment" data-id="' + m.id + '"><b>' + esc(((m.note || (window.A3C && A3C.ideaTitle ? A3C.ideaTitle(m) : '') || L('Moment', 'Moment')) + '').slice(0, 70)) + '</b><span class="k">' + av(c) + '<small>' + esc(m.d ? dayShort(m.d) : '') + '</small></span></button>';
  function ideasBody(cols) { const I = ideas(); return I.length ? '<div class="t92g' + (cols === 3 ? ' c3' : '') + '">' + I.slice(0, 18).map(ideaTile).join('') + '</div>' : '<div class="t92em">' + esc(L('No ideas yet. Tap + and drop one in.', 'Zatím žádné nápady. Klepni na + a hoď sem první.')) + '</div>'; }
  const decCard = ({ c, d }) => '<div class="t92dec" style="--c:' + c.color + '"><span class="t92who"><i></i>' + esc(c.name + L(' asks', ' se ptá')) + '</span><b>' + esc(d.q) + '</b><div class="t92v">' + d.opts.map((o, k) => '<button data-a="t83Ans" data-c="' + c.id + '" data-d="' + d.id + '" data-k="' + k + '"><span>' + esc(o) + '</span></button>').join('') + '</div></div>';
  const decDone = ({ c, d }) => '<div class="t92r dn">' + av(c) + '<div class="t92tt"><b>' + esc(d.q) + '</b><small>' + esc(L('You chose: ', 'Vybral jsi: ') + d.ans) + '</small></div><span class="t92ck dn">✓</span></div>';
  function decBody(A) { return (A.dec.map(decCard).join('') + A.decOld.slice(0, 5).map(decDone).join('')) || '<div class="t92em">' + esc(L('Nothing to decide.', 'Není co rozhodovat.')) + '</div>'; }
  function tiles(A) {
    const sc = score(), n = sc.ok + sc.ret, wait = A.hin.length + A.dec.length + A.mine.length;
    return '<div class="t92d"><div class="t92t"><small>' + esc(L('Waiting for you', 'Čeká na tebe')) + '</small><b>' + wait + '</b></div><div class="t92t"><small>' + esc(L('Accepted first time', 'Přijato napoprvé')) + '</small><b>' + (n ? sc.ok + ' ' + L('of', 'z') + ' ' + n : '–') + '</b></div><div class="t92t"><small>' + esc(L('Returned', 'Vráceno')) + '</small><b>' + sc.ret + '×</b></div></div>';
  }
  const head = () => '<div class="t92hd" style="' + grad(TC) + '"><div class="t92tb"><button class="t92cb" data-a="deckFilter" data-k="all" aria-label="' + esc(L('Back to Spaces', 'Zpět do Spaces')) + '">‹</button>' + station() + '</div><span class="t92kk">' + esc(L('Team · you · ', 'Tým · ty · ') + team().length + ' AI') + '</span><div class="t92nm"><b>' + esc(L('Team', 'Tým')) + '</b><button class="t92avs" data-a="t92Mem" aria-label="' + esc(L('Members', 'Členové')) + '">' + av(null) + team().map(c => av(c)).join('') + '</button></div></div>';
  const seg = (A, on) => '<div class="t92seg" role="tablist">' + [['tasks', L('Tasks', 'Úkoly'), A.hin.length + A.mine.length + A.run.length], ['ideas', L('Ideas', 'Nápady'), ideas().length], ['dec', L('Decisions', 'Rozhodnutí'), A.dec.length]].map(([k, l, n]) => '<button role="tab" aria-selected="' + (k === on) + '" class="' + (k === on ? 'on' : '') + '" data-a="t92Seg" data-k="' + k + '">' + esc(l) + (n ? '<em>' + n + '</em>' : '') + '</button>').join('') + '</div>';
  const wid = (lab, body, plus, cls) => '<div class="t92w ' + (cls || '') + '"><div class="t92wh"><span class="lab">' + esc(lab) + '</span>' + (plus ? '<button class="t92pl" data-a="' + plus + '" aria-label="' + esc(L('Add', 'Přidat')) + '">+</button>' : '') + '</div><div class="t92wb">' + body + '</div></div>';
  const sigOf = A => [lang(), badAll().map(b => b.x.id).join(), team().map(moodOf).join(), V.t92seg || '', V.t92open || '', A.hin.map(x => x.r.id).join(), A.done.map(x => x.r.id + (x.r.acc || '')).join(), A.dec.map(x => x.d.id).join(), A.decOld.length, A.run.map(x => (x.x.id || x.x.ts) + x.x.state).join(), A.mine.map(i => i.id).join(), A.mineDone.length, ideas().length, station(), meIni()].join('~');
  const nOpen = A => A.hin.length + A.mine.length + A.run.length;

  /* ---------- phone · v2097: members strip, Now, switch, panels (same skeleton as a card) ---------- */
  const addD = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return ds(x); };
  const memOf = () => { const m = V.t92mem; return m === 'me' ? 'me' : (m && team().some(c => c.id === m) ? m : null); };
  const filt = (A, m) => !m ? A : m === 'me' ? { hin: [], done: [], dec: [], decOld: [], run: [], mine: A.mine, mineDone: A.mineDone }
    : { hin: A.hin.filter(x => x.c.id === m), done: A.done.filter(x => x.c.id === m), dec: A.dec.filter(x => x.c.id === m), decOld: A.decOld.filter(x => x.c.id === m), run: A.run.filter(x => x.c.id === m), mine: A.mine.filter(i => i.card === m), mineDone: A.mineDone.filter(i => i.card === m) };
  const ideasOf = m => { const I = ideas(); return !m ? I : m === 'me' ? [] : I.filter(x => x.c.id === m); };
  const meeting = () => calls().find(x => x.kind === 'meeting' && (x.state === 'running' || x.state === 'queued'));
  const byRole = r => team().find(c => c.team === r);
  function strip(A, m) {
    const b = (k, inner, dot) => '<button role="tab" aria-selected="' + ((m || '') === k) + '" class="' + ((m || '') === k ? 'on' : '') + '" data-a="t97Mem" data-k="' + k + '">' + inner + (dot ? '<em class="' + dot + '"></em>' : '') + '</button>';
    return '<div class="t97mem" role="tablist" aria-label="' + esc(L('Members', 'Členové')) + '">' + b('', esc(L('Everyone', 'Všichni')))
      + b('me', av(null) + esc(L('You', 'Ty')), A.mine.length ? 'w' : '')
      + team().map(c => b(c.id, av(c) + esc(c.name), runOf(c).length ? 'r' : (A.hin.some(x => x.c === c) || A.dec.some(x => x.c === c)) ? 'w' : '')).join('') + '</div>';
  }
  const nowB = (col, lab, title, sub, btn) => '<div class="k93now t97now" style="--c:' + col + '"><div class="k93nt"><span>' + esc(lab) + '</span><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>' + (btn || '') + '</div>';
  const nb = (txt, a, extra) => '<button class="k93btn" data-a="' + a + '" ' + (extra || '') + '>' + esc(txt) + '</button>';
  function meetBox(x) {
    const rs = ['vedouci'].concat(x.roles || []).map(byRole).filter(Boolean);
    return '<div class="t97mt" style="--c:' + TC + '"><div class="t97mh"><div><span>' + esc(x.state === 'running' ? L('Meeting is on · ', 'Meeting běží · ') + ago(x.startedAt || x.ts || Date.now()) : L('Meeting waits for the PC', 'Meeting čeká na PC')) + '</span><b>' + esc((x.text || '').slice(0, 110)) + '</b></div><span class="t92avs">' + rs.map(c => av(c)).join('') + '</span></div><div class="t97pg' + (x.state === 'running' ? ' go' : '') + '"><i></i></div>'
      + '<small>' + esc(L('You do not have to wait. The result lands in Tasks.', 'Nemusíš čekat. Výsledek přijde do Úkolů.')) + '</small></div>';
  }
  function nowOf(A, F, m, s) {
    if (m === 'me') return '<div class="k93now t97now" style="--c:' + TC + '"><div class="t97who">' + av(null) + '<div><span>' + esc(L('You · run the team', 'Ty · vedeš tým')) + '</span><b>' + esc(L('You', 'Ty')) + '</b><small>' + esc(F.mine.length + ' ' + L('open tasks', plural(F.mine.length, 'otevřený úkol', 'otevřené úkoly', 'otevřených úkolů'))) + '</small></div></div>' + nb(L('Give a task', 'Zadat úkol'), 't97Task', 'data-w="me"') + '</div>';
    if (m) {
      const c = cardById(m), r = runOf(c), w = F.hin.length + F.dec.length, b = score().by[c.id] || { ok: 0, ret: 0 }, n = b.ok + b.ret;
      return '<div class="k93now t97now" style="--c:' + c.color + '"><div class="t97who">' + av(c) + '<div><span>' + esc(L('AI role · ', 'AI role · ') + (r.length ? (r[0].x || r[0]).state === 'queued' ? L('waits for the PC', 'čeká na PC') : L('working', 'pracuje') : w ? L('waits for you', 'čeká na tebe') : L('calm', 'v klidu'))) + '</span><b>' + esc(c.name) + '</b><small>' + esc(n ? L('accepted first time ', 'přijato napoprvé ') + b.ok + L(' of ', ' z ') + n : L('no verdicts yet', 'zatím bez hodnocení')) + '</small></div></div>' + nb(L('Give a task', 'Zadat úkol'), 't97Task', 'data-w="' + c.id + '"') + '</div>';
    }
    const mt = meeting(); if (mt) return meetBox(mt);
    if (s === 'ideas') { const I = ideas()[0]; return I ? nowB(I.c.color, L('Newest idea · ', 'Nový nápad · ') + I.c.name, ((I.m.note || '') + '').slice(0, 90) || L('Moment', 'Moment'), I.m.d ? dayShort(I.m.d) : '', nb(L('Make a task', 'Na úkol'), 't97Task', 'data-w="' + I.c.id + '" data-m="' + I.m.id + '"')) : nowB(TC, L('Ideas', 'Nápady'), L('No idea yet', 'Zatím žádný nápad'), L('drop the first one in below', 'první přidáš níž'), ''); }
    if (s === 'dec') return A.dec.length ? nowB(A.dec[0].c.color, L('Waits for your vote · ', 'Čeká na tvůj hlas · ') + A.dec.length, A.dec[0].d.q, A.dec[0].c.name + L(' asks', ' se ptá'), '') : nowB(TC, L('Decisions', 'Rozhodnutí'), L('Nothing to decide', 'Není co rozhodovat'), '', '');
    const wait = A.hin.length + A.dec.length + A.mine.length;
    if (A.hin.length) return nowB(A.hin[0].c.color, L('Waits for you · ', 'Čeká na tebe · ') + wait, A.hin[0].r.title, L('handed in by ', 'nově odevzdal: ') + A.hin[0].c.name, nb(L('Open', 'Otevřít'), 't97Go', 'data-k="tasks"'));
    if (A.dec.length) return nowB(A.dec[0].c.color, L('Waits for you · ', 'Čeká na tebe · ') + wait, A.dec[0].d.q, A.dec[0].c.name + L(' asks', ' se ptá'), nb(L('Vote', 'Hlasovat'), 't97Go', 'data-k="dec"'));
    if (A.mine.length) { const i = A.mine[0]; return nowB(TC, L('Waits for you · ', 'Čeká na tebe · ') + wait, i.t, L('your task · ', 'tvůj úkol · ') + (i.date ? dayShort(i.date) : L('no day', 'bez dne')), nb(L('Done', 'Hotovo'), 'toggle', 'data-id="' + i.id + '" data-d="' + (i.date || T()) + '"')); }
    if (A.run.length) return nowB(A.run[0].c.color, L('The team works · ', 'Tým pracuje · ') + A.run.length, (A.run[0].x.text || A.run[0].c.name).slice(0, 90), A.run[0].c.name, '');
    return nowB(TC, L('All calm', 'Vše v klidu'), L('Nothing is waiting', 'Nic nečeká'), (window.T98 && !T98.owner() ? L('give a task to a teammate', 'zadej úkol někomu z týmu') : L('give a task or call a meeting', 'zadej úkol nebo svolej meeting')), nb(L('Give a task', 'Zadat úkol'), 't97Task', ''));
  }
  const addBtn = (txt, a, extra) => '<button class="t97add" data-a="' + a + '" ' + (extra || '') + '><i>+</i><span>' + esc(txt) + '</span></button>';
  const foldB = (k, lab, n) => '<button class="k93fold" data-a="t97Fold" data-k="' + k + '" aria-expanded="' + (V.t97fold === k) + '"><span>' + esc(lab) + ' · ' + n + '</span><i>' + (V.t97fold === k ? '−' : '+') + '</i></button>';
  function tasks97(F, m) {
    const rows = (m === 'me' ? '' : badAll(m).map(badRow).join('')) + F.mine.map(myRow).join('') + F.run.map(runRow).join(''), nd = F.done.length + F.mineDone.length;
    const first = !m && !rows && !F.hin.length && !nd && window.T98 ? T98.examples().filter(x => team().some(c => c.team === x.role)).slice(0, 3) : [];
    return (F.hin.length ? '<div class="t97hs">' + F.hin.map(hinCard).join('') + '</div>' : '')
      + (first.length ? '<span class="lab">' + esc(L('Try this', 'Zkus třeba')) + '</span><div class="k93p">' + first.map(x => { const c = team().find(k => k.team === x.role); return '<button class="t92r t98ex" data-a="t97Task" data-w="' + c.id + '" data-x="' + esc(x.text) + '">' + av(c) + '<span class="t92tt"><b>' + esc(x.text) + '</b><small>' + esc(c.name) + '</small></span><i>›</i></button>'; }).join('') + '</div>' : '')
      + '<div class="k93p">' + rows + addBtn(L('Give a task, e.g. store texts by Friday', 'Zadat úkol, např. texty do pátku'), 't97Task', m ? 'data-w="' + m + '"' : '') + '</div>'
      + (nd ? '<div class="k93p">' + foldB('done', L('Done', 'Hotovo'), nd) + (V.t97fold === 'done' ? F.done.slice(0, 12).map(doneRow).join('') + F.mineDone.map(myDone).join('') : '') + '</div>' : '');
  }
  function ideas97(m) {
    const I = ideasOf(m);
    return (I.length ? '<div class="k93p np"><div class="t92g">' + I.slice(0, 18).map(ideaTile).join('') + '</div></div>' : '<div class="k93p"><div class="k93em"><b>' + esc(L('No ideas yet', 'Zatím žádný nápad')) + '</b><small>' + esc(L('A thought, a link, a photo. Anyone on the team can turn it into a task.', 'Myšlenka, odkaz, fotka. Kdokoliv z týmu z něj může udělat úkol.')) + '</small></div></div>')
      + (m === 'me' ? '' : '<div class="k93p">' + addBtn(L('Add an idea', 'Přidat nápad'), 't92Idea', m ? 'data-w="' + m + '"' : '') + '</div>');
  }
  function dec97(F, m) {
    return (F.dec.length ? '<div class="t97hs">' + F.dec.map(decCard).join('') + '</div>' : '<div class="k93p"><div class="k93em"><b>' + esc(L('Nothing to decide', 'Není co rozhodovat')) + '</b><small>' + esc(L('When a role needs your call, the question shows here.', 'Když role potřebuje tvoje slovo, otázka se objeví tady.')) + '</small></div></div>')
      + (m || (window.T98 && !T98.owner()) ? '' : '<div class="k93p">' + addBtn(L('Ask the team a question', 'Položit otázku týmu'), 't83Meet', '') + '</div>')
      + (F.decOld.length ? '<div class="k93p">' + foldB('dec', L('Decided', 'Rozhodnuto'), F.decOld.length) + (V.t97fold === 'dec' ? F.decOld.slice(0, 8).map(decDone).join('') : '') + '</div>' : '');
  }
  const head97 = () => '<div class="t92hd" style="' + grad(TC) + '"><div class="t92tb"><button class="t92cb" data-a="deckFilter" data-k="all" aria-label="' + esc(L('Back to Spaces', 'Zpět do Spaces')) + '">‹</button><span class="t97hr">' + station() + (window.T98 && !T98.owner() ? '' : '<button class="t97mb" data-a="t83Meet">' + esc(L('Meeting', 'Meeting')) + '</button>') + '</span></div><span class="t92kk">' + esc(L('Team · you · ', 'Tým · ty · ') + team().length + ' AI') + '</span><div class="t92nm"><b>' + esc(L('Team', 'Tým')) + '</b></div></div>';
  const seg97 = (F, m, on) => '<div class="t92seg t97seg" role="tablist">' + [['tasks', L('Tasks', 'Úkoly'), F.hin.length + F.mine.length + F.run.length], ['ideas', L('Ideas', 'Nápady'), ideasOf(m).length], ['dec', L('Decisions', 'Rozhodnutí'), F.dec.length]].map(([k, l, n]) => '<button role="tab" aria-selected="' + (k === on) + '" class="' + (k === on ? 'on' : '') + '" data-a="t92Seg" data-k="' + k + '">' + esc(l) + (n ? '<em>' + n + '</em>' : '') + '</button>').join('') + '</div>';
  function phone() {
    const sp = document.getElementById('s-spaces'); if (!sp) return;
    const on = calm() && !isDesk() && V.deckFilter === 'team' && team().length;
    if (!on) { if (sp.dataset.k91t) delete sp.dataset.k91t; return; }
    const A = all(), m = memOf(), F = filt(A, m), s = V.t92seg || 'tasks', mt = meeting();
    const sig = sigOf(A) + '~' + (m || '') + '~' + (V.t97fold || '') + '~' + (mt ? (mt.id || mt.ts) + mt.state + Math.floor((Date.now() - (mt.startedAt || mt.ts || 0)) / 60000) : '');
    if (sp.dataset.k91t === sig && sp.querySelector('.t92room')) return;
    const old = sp.querySelector('.t92room'), keep = (old || {}).scrollTop || 0, sx = ((old && old.querySelector('.t97mem')) || {}).scrollLeft || 0;
    sp.dataset.k91t = sig;
    try { sp._walOff && sp._walOff(); } catch (e) {} sp._walHtml = '';
    const body = s === 'ideas' ? ideas97(m) : s === 'dec' ? dec97(F, m) : tasks97(F, m);
    sp.innerHTML = '<div class="t92room t97"><div class="t97pin">' + head97() + '</div>' + strip(A, m) + nowOf(A, F, m, s) + seg97(F, m, s) + '<div class="t97body">' + body + '</div>' + (m ? '' : tiles(A)) + '</div>';
    const rm = sp.querySelector('.t92room'); if (!rm) return;
    const hd = rm.querySelector('.t92hd'); rm.style.setProperty('--t97h', hd.offsetHeight + 'px');
    const sc = () => rm.classList.toggle('scd', rm.scrollTop > (rm.classList.contains('scd') ? 8 : 44));
    rm.addEventListener('scroll', sc, { passive: true });
    rm.scrollTop = keep; sc();
    const st = rm.querySelector('.t97mem'); if (st) { st.scrollLeft = sx; const o = st.querySelector('.on'); if (o && (o.offsetLeft < st.scrollLeft || o.offsetLeft + o.offsetWidth > st.scrollLeft + st.clientWidth)) st.scrollLeft = Math.max(0, o.offsetLeft - 16); }
  }

  /* ---------- computer ---------- */
  function desk() {
    if (!isDesk() || !calm() || V.card || V.tab !== 'spaces' || V.deckFilter !== 'team' || !team().length) return;
    const main = document.querySelector('#desk main.dmain'); if (!main) return;
    const A = all(), sig = sigOf(A);
    if (main.dataset.k91t === sig && main.querySelector('.t92z3')) return;
    const keep = [...main.querySelectorAll('.t92wb')].map(e => e.scrollTop);
    main.dataset.k91t = sig; main.classList.add('k91tm');
    const sc = score();
    const mem = '<div class="t92ml"><div class="t92m">' + av(null) + '<div><b>' + esc(L('You', 'Ty')) + '</b><small>' + esc(A.mine.length + ' ' + L('tasks', plural(A.mine.length, 'úkol', 'úkoly', 'úkolů'))) + '</small></div></div>'
      + team().map(c => { const r = runOf(c).length, h = A.hin.filter(x => x.c === c).length + A.dec.filter(x => x.c === c).length; return '<button class="t92m" data-a="t83Call" data-r="' + c.team + '">' + av(c) + '<div><b>' + esc(c.name) + '</b><small>' + esc(r ? L('working', 'pracuje') : h ? L('waits for you', 'čeká na tebe') : L('calm', 'v klidu')) + '</small></div><em>AI</em></button>'; }).join('') + '</div>';
    const ev = '<div class="t92w"><div class="t92wh"><span class="lab">' + esc(L('Evaluation', 'Vyhodnocení')) + '</span><small>' + (sc.ok + sc.ret ? sc.ok + ' ' + L('of', 'z') + ' ' + (sc.ok + sc.ret) + ' ' + L('first time', 'napoprvé') : '') + '</small></div><div class="t92ev">' + team().map(c => { const b = sc.by[c.id], n = b.ok + b.ret; return '<div class="t92er"><b>' + esc(c.name) + '</b><span>' + (n ? '<i style="width:' + Math.round(b.ok / n * 100) + '%"></i><i style="width:' + Math.round(b.ret / n * 100) + '%"></i>' : '') + '</span><small>' + (n ? b.ok + ' / ' + n : '–') + '</small></div>'; }).join('') + '<small class="t92lg">' + esc(L('green = accepted · orange = returned', 'zelená = přijato · oranžová = vráceno')) + '</small></div></div>';
    main.innerHTML = '<div class="t92z3"><div class="t92zp" style="' + grad(TC) + '"><div class="t92tb"><button class="t92cb" data-a="dDeck" data-k="all" aria-label="' + esc(L('Back to Spaces', 'Zpět do Spaces')) + '">‹</button>' + station() + '</div><span class="t92kk">' + esc(L('Team · you · ', 'Tým · ty · ') + team().length + ' AI') + '</span><b class="t92big">' + esc(L('Team', 'Tým')) + '</b>' + mem + '<button class="t92btn" data-a="t83Meet">' + esc(L('Call a meeting', 'Svolat meeting')) + '</button></div>'
      + '<div class="t92zm">' + wid(L('Tasks · ', 'Úkoly · ') + nOpen(A) + L(' open', ' otevřené'), tasksBody(A), 't92Mem', 'grow') + wid(L('Ideas · ', 'Nápady · ') + ideas().length, ideasBody(3), 't92Idea', 'grow') + '</div>'
      + '<div class="t92zd"><span class="lab">' + esc(L('Decisions · ', 'Rozhodnutí · ') + A.dec.length + L(' open', ' otevřená')) + '</span><div class="t92dl">' + decBody(A) + '</div>' + ev + '</div></div>';
    main.querySelectorAll('.t92wb').forEach((e, i) => { e.scrollTop = keep[i] || 0; });
  }

  /* ---------- actions ---------- */
  const find = el => { const c = cardById(el.dataset.c); const r = c && c.tm && (c.tm.res || []).find(x => x.id === el.dataset.id); return { c, r }; };
  ACT.t92Seg = el => { V.t92seg = el.dataset.k; try { haptic(); } catch (e) {} run(true); };
  ACT.t92Open = el => { V.t92open = V.t92open === el.dataset.id ? null : el.dataset.id; run(true); };
  ACT.t99Hide = el => { const h = hidden(); h.push(el.dataset.id); try { localStorage.setItem(HID, JSON.stringify(h.slice(-60))); } catch (e) {} run(true); };
  ACT.t99Retry = el => { const x = (window.T83 ? T83.calls() : []).find(k => k.id === el.dataset.id); if (!x) return; ACT.t99Hide(el); T83.call({ role: x.role, text: x.text }, L('Sent again', 'Posláno znovu')); };
  ACT.t92Acc = el => { const { c, r } = find(el); if (!r) return; r.acc = 'ok'; r.accAt = Date.now();
    try { const k = r.from && cardById(r.from), st = r.fi && S.items.find(i => i.id === r.fi); if (k && !r.kept) { r.kept = 1; const flat = (r.parts || []).length ? r.parts.map(p => (p.h ? p.h + ': ' : '') + p.l.join(' · ')).join('\n') : (r.lines || []).join(' · '); S.moments.push({ id: uid(), kind: 'note', card: k.id, note: ((st ? st.t + ' · ' : '') + r.title + '\n' + flat).slice(0, 600), d: T(), ts: Date.now() }); } } catch (e) {}
    save(); if (window.T98 && c) T98.verdict(c.team, true, r.title, '', r.id); try { haptic(); } catch (e) {} toast(esc(L('Accepted', 'Přijato'))); run(true); };
  ACT.t92Ret = el => {
    const { c, r } = find(el); if (!r) return;
    openSheet({ title: L('Return to ', 'Vrátit: ') + c.name, cls: 'r7sheet', right: L('Return', 'Vrátit'),
      body: '<div class="p7s"><div class="p7ans q"><b>' + esc(r.title) + '</b></div><textarea id="t92b" class="p8ta" rows="3" maxlength="300" placeholder="' + esc(L('One sentence: why?', 'Jednou větou proč')) + '"></textarea><span class="p7note">' + esc(L('It goes back to ' + c.name + ' and counts as returned.', 'Jde to zpět: ' + c.name + '. Počítá se jako vrácené.')) + '</span></div>',
      onSave: () => { const v = (document.getElementById('t92b').value || '').trim(); if (!v) return toast(esc(L('Write why.', 'Napiš proč.'))); closeSheet(true); r.acc = 'ret'; r.why = v.slice(0, 300); r.accAt = Date.now(); save(); run(true);
        const inCloud = window.T98 && T98.cloudRole(c.team); if (window.T98) T98.verdict(c.team, false, r.title, r.why, r.id);
        if (window.T98 && T98.note) setTimeout(() => toast(esc(L('Should the team always remember this?', 'Má si to parta pamatovat napořád?')), { label: L('To notebook', 'Do zápisníku'), fn: () => T98.note(v) }), 1600);
        if (window.T83 && T83.call) T83.call({ role: c.team, text: inCloud ? 'Vráceno „' + r.title + '“. Proč: ' + v + ' Udělej to znovu a lépe.' : 'Matej vrací „' + r.title + '“: ' + v + ' Oprav to a zapiš do Co Matej opravil.' }, L('Returned', 'Vráceno')); else toast(esc(L('Returned', 'Vráceno'))); } });
  };
  ACT.t92Mem = () => {
    openSheet({ title: L('Members · ', 'Členové · ') + (team().length + 1), cls: 'r7sheet',
      body: '<div class="p7s t92sh"><div class="t92sr">' + av(null) + '<div><b>' + esc(L('You', 'Ty')) + '</b><small>' + esc(L('you run the team', 'vedeš tým')) + '</small></div></div>'
        + team().map(c => '<div class="t92sr">' + av(c) + '<div><b>' + esc(c.name) + '</b><small>' + esc(L('AI role · runs on your PC', 'AI role · běží na tvém PC')) + '</small></div><button data-a="t92Call" data-r="' + c.team + '">' + esc(L('Give a task', 'Zadat úkol')) + '</button></div>').join('')
        + '<button class="t92btn" data-a="t92Meet">' + esc(L('Call a meeting', 'Svolat meeting')) + '</button><span class="p7note">' + esc(L('Inviting people comes later.', 'Zvaní lidí přijde později.')) + '</span></div>' });
  };
  ACT.t97Mem = el => { V.t92mem = el.dataset.k || null; V.t97fold = null; try { haptic(); } catch (e) {} run(true); };
  ACT.t97Fold = el => { V.t97fold = V.t97fold === el.dataset.k ? null : el.dataset.k; run(true); };
  ACT.t97Go = el => { V.t92seg = el.dataset.k; run(true); setTimeout(() => { const b = document.querySelector('#s-spaces .t97seg'); if (b) b.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); };
  let tWho = 'me', tDay = '';
  const pickIn = (el, sel) => el.parentElement.querySelectorAll(sel || 'button').forEach(b => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  ACT.t97Who = el => { tWho = el.dataset.k; pickIn(el); const n = document.getElementById('t97st'); if (n) n.textContent = whoNote(); };
  ACT.t97Day = el => { tDay = el.dataset.k; pickIn(el); };
  const whoNote = () => { if (tWho === 'me') return L('It lands in your Plan as a team task.', 'Padne ti do Plánu jako úkol týmu.'); { const k = cardById(tWho); if (k && window.T98 && T98.cloudRole(k.team)) return L('Runs in the cloud. You can close Aurora.', 'Běží v cloudu. Auroru můžeš zavřít.'); } const sl = window.T83 && T83.stationLine ? T83.stationLine() : ''; return sl || L('Your PC picks it up within half a minute. You can close Aurora.', 'Tvoje PC to zvedne do půl minuty. Auroru můžeš zavřít.'); };
  ACT.t97Task = el => {
    const w = el && el.dataset && el.dataset.w, mo = el && el.dataset && el.dataset.m && S.moments.find(x => x.id === el.dataset.m); const pre = el && el.dataset && el.dataset.x || '';
    tWho = w === 'me' ? 'me' : (w && cardById(w) ? w : (memOf() || (team()[0] || {}).id || 'me')); tDay = '';
    const ch = (k, inner, on, a) => '<button data-a="' + a + '" data-k="' + k + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + !!on + '">' + inner + '</button>';
    openSheet({ title: L('New task', 'Nový úkol'), cls: 'r7sheet', right: L('Give', 'Zadat'),
      body: '<div class="p7s t97sh"><span class="t97lb">' + esc(L('Who', 'Komu')) + '</span><div class="p7chips t83pick t97ch">' + ch('me', av(null) + esc(L('You', 'Ty')), tWho === 'me', 't97Who') + team().map(c => ch(c.id, av(c) + esc(c.name), tWho === c.id, 't97Who')).join('') + '</div>'
        + '<span class="t97lb">' + esc(L('What', 'Co')) + '</span><textarea id="t97t" class="p8ta" rows="2" maxlength="300" placeholder="' + esc(L('e.g. 3 texts for the App Store', 'např. 3 texty pro App Store')) + '">' + esc(mo ? ((mo.note || '') + '').slice(0, 300) : pre) + '</textarea>'
        + '<span class="t97lb">' + esc(L('Note', 'Poznámka')) + '</span><textarea id="t97n" class="p8ta" rows="2" maxlength="300" placeholder="' + esc(L('one sentence, optional', 'jedna věta, nemusí být')) + '"></textarea>'
        + '<span class="t97lb">' + esc(L('By when', 'Do kdy')) + '</span><div class="p7chips t83pick">' + ch(T(), esc(L('Today', 'Dnes')), false, 't97Day') + ch(addD(T(), 1), esc(L('Tomorrow', 'Zítra')), false, 't97Day') + ch(addD(T(), 7), esc(L('In a week', 'Za týden')), false, 't97Day') + ch('', esc(L('No day', 'Bez dne')), true, 't97Day') + '</div>'
        + '<span class="p7note" id="t97st">' + esc(whoNote()) + '</span></div>',
      onSave: () => {
        const v = (document.getElementById('t97t').value || '').trim(), n = (document.getElementById('t97n').value || '').trim();
        if (!v) return toast(esc(L('Write what to do.', 'Napiš, co se má udělat.')));
        closeSheet(true);
        if (tWho === 'me') { const home = byRole('vedouci') || team()[0]; S.items.push({ id: uid(), t: v.slice(0, 120), card: home ? home.id : null, date: tDay || null, time: '', created: T(), src: 'team', note: n || undefined }); save(); try { haptic(); } catch (e) {} toast(esc(L('Added to your tasks', 'Přidáno mezi tvoje úkoly'))); V.t92seg = 'tasks'; run(true); try { render(); } catch (e) {} return; }
        const c = cardById(tWho); if (!c) return;
        const text = v + (n ? ' Poznámka: ' + n : '') + (tDay ? ' Termín: ' + tDay + '.' : '');
        V.t92seg = 'tasks';
        if (window.T83 && T83.call) T83.call({ role: c.team, text }, L('Given to ', 'Zadáno: ') + c.name); else toast(esc(L('The team server is not set up.', 'Server týmu není nastavený.')));
        run(true);
      } });
  };
  ACT.t92Call = el => { closeSheet(true); setTimeout(() => ACT.t83Call(el), 260); };
  ACT.t92Meet = () => { closeSheet(true); setTimeout(() => ACT.t83Meet(), 260); };
  let ideaFor = null;
  ACT.t92Pick = el => { ideaFor = el.dataset.id; el.parentElement.querySelectorAll('button').forEach(b => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
  ACT.t92Idea = el => {
    ideaFor = (el && el.dataset && el.dataset.w && cardById(el.dataset.w) ? el.dataset.w : (team()[0] || {}).id);
    openSheet({ title: L('New idea', 'Nový nápad'), cls: 'r7sheet', right: L('Add', 'Přidat'),
      body: '<div class="p7s"><textarea id="t92i" class="p8ta" rows="3" maxlength="400" placeholder="' + esc(L('What is the idea?', 'Jaký je nápad?')) + '"></textarea><span class="p7note">' + esc(L('Who is it for?', 'Komu patří?')) + '</span><div class="p7chips t83pick">' + team().map(c => '<button data-a="t92Pick" data-id="' + c.id + '" class="' + (c.id === ideaFor ? 'on' : '') + '" aria-pressed="' + (c.id === ideaFor) + '">' + esc(c.name) + '</button>').join('') + '</div></div>',
      onSave: () => { const v = (document.getElementById('t92i').value || '').trim(); if (!v) return toast(esc(L('Write the idea.', 'Napiš nápad.'))); closeSheet(true); S.moments.push({ id: uid(), note: v, card: ideaFor, d: T(), ts: Date.now() }); save(); if (!isDesk()) V.t92seg = 'ideas'; try { haptic(); } catch (e) {} run(true); } });
  };
  ACT.k91Role = el => openCard(el.dataset.id);

  let busy = false;
  function run(force) {
    if (busy || typeof S === 'undefined' || !S || !S.cards) return; busy = true;
    try { if (force) { const m = document.querySelector('#desk main.dmain'); if (m) delete m.dataset.k91t; const sp = document.getElementById('s-spaces'); if (sp && sp.dataset.k91t) sp.dataset.k91t = 'x'; } phone(); desk(); } catch (e) { console.error('tm91', e); } finally { busy = false; }
  }
  function start() {
    if (typeof S === 'undefined' || !S || typeof ACT === 'undefined' || !window.A3 || !A3.calm) return setTimeout(start, 300);
    let raf = 0; const kick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; run(); }); };
    new MutationObserver(muts => { for (const m of muts) { if (m.target && m.target.closest && m.target.closest('.t92room, .t92z3')) continue; kick(); return; } }).observe(document.body, { childList: true, subtree: true });
    setInterval(() => { if (!document.hidden && V.deckFilter === 'team') run(); }, 10000);
    kick();
  }
  window.TM91 = { run }; (window.SETTLE = window.SETTLE || {}).team91 = () => run(); 
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
