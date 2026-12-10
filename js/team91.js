/* Aurora Lab · v2091 · the team as one control room.
   The Team folder in Spaces opens one screen instead of six cards: what waits for you on top (decisions),
   the roles with a live dot, and today's results in their own scrolling window. On the computer: three columns.
   Everything here reads what team83.js already keeps (cards with .team and .tm, the calls from the server). */
(function () {
  'use strict';
  if (window.TM91) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const calm = () => !!(window.A3 && A3.calm && A3.calm());
  const isDesk = () => typeof DESK !== 'undefined' && DESK.on;
  const team = () => S.cards.filter(c => c.team && !c.serOld);
  const order = ['vedouci', 'finance', 'marketing', 'podpora', 'release', 'pravo'];
  const sorted = () => team().sort((a, b) => order.indexOf(a.team) - order.indexOf(b.team));
  const calls = () => (window.T83 && T83.calls ? T83.calls() : []);
  const running = c => calls().some(x => (x.role === c.team || (x.kind === 'meeting' && (x.roles || []).includes(c.team)) || (x.kind === 'meeting' && c.team === 'vedouci')) && (x.state === 'running' || x.state === 'queued'));
  const openDec = c => ((c.tm && c.tm.dec) || []).filter(d => !d.ans);
  const ago = ts => { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? L('now', 'teď') : m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : dayShort(ds(new Date(ts))); };
  function station() {
    const seen = window.T83 && T83.seen ? T83.seen() : 0, left = window.T83 && T83.left ? T83.left() : null;
    const on = seen && Date.now() - seen < 150000;
    return '<span class="k91st' + (on ? ' on' : '') + '"><i></i>' + esc(on ? 'PC' + (left != null ? ' · ' + left + '/10' : '') : L('PC asleep', 'PC spí')) + '</span>';
  }
  function decisions() {
    const out = []; sorted().forEach(c => openDec(c).forEach(d => out.push({ c, d })));
    return out;
  }
  const decCard = ({ c, d }) => '<div class="k91dec" style="--c:' + c.color + '"><span class="k91who"><i></i>' + esc(c.name) + '</span><b>' + esc(d.q) + '</b><div class="k91ab">' + d.opts.map((o, k) => '<button class="' + (k === 0 ? 'pri' : '') + '" data-a="t83Ans" data-c="' + c.id + '" data-d="' + d.id + '" data-k="' + k + '"><i>' + 'ABC'[k] + '</i>' + esc(o) + '</button>').join('') + '</div></div>';
  function results() {
    const out = []; sorted().forEach(c => ((c.tm && c.tm.res) || []).forEach(r => out.push({ c, r })));
    return out.sort((a, b) => (b.r.ts || 0) - (a.r.ts || 0)).slice(0, 20);
  }
  const resRow = ({ c, r }) => '<button class="k91res" data-a="k91Role" data-id="' + c.id + '"><i style="background:' + c.color + '"></i><span><b>' + esc(r.title) + '</b><small>' + esc(c.name + ' · ' + ago(r.ts || Date.now())) + '</small></span><em>›</em></button>';
  const pip = c => running(c) ? '<em class="run"></em>' : openDec(c).length ? '<em class="wait"></em>' : '';
  const stateTxt = c => running(c) ? L('working', 'pracuje') : openDec(c).length ? L('waits for you', 'čeká na tebe') : ((c.tm && c.tm.res && c.tm.res[0]) ? L('done ', 'hotovo ') + ago(c.tm.res[0].ts) : L('calm', 'v klidu'));
  const forYou = () => S.items.filter(i => i.src === 'team' && !i.done).slice(0, 8);

  /* ---------- phone ---------- */
  function phone() {
    const sp = document.getElementById('s-spaces'); if (!sp) return;
    const on = calm() && !isDesk() && V.deckFilter === 'team' && team().length;
    if (!on) { if (sp.dataset.k91t) { delete sp.dataset.k91t; } return; }
    const dec = decisions(), res = results();
    const sig = [lang(), dec.map(x => x.d.id).join(), res.map(x => x.r.id).join(), team().map(c => c.id + running(c)).join(), station()].join('~');
    if (sp.dataset.k91t === sig && sp.querySelector('.k91room')) return;
    sp.dataset.k91t = sig;
    try { sp._walOff && sp._walOff(); } catch (e) {} sp._walHtml = '';
    sp.innerHTML = '<div class="k91room"><div class="k91rt"><div><button class="k91bk" data-a="deckFilter" data-k="all">‹ Spaces</button><b>' + esc(L('Team', 'Tým')) + '</b></div><span class="k91rr">' + station() + '<button class="k91pl" data-a="t83Meet" aria-label="' + esc(L('Call a meeting', 'Svolat meeting')) + '">+</button></span></div>'
      + (dec.length ? '<span class="lab">' + esc(L('Waiting for you · ', 'Čeká na tebe · ') + dec.length) + '</span><div class="k91decw">' + dec.map(decCard).join('') + '</div>' + (dec.length > 1 ? '<div class="k91pg">' + dec.map((x, i) => '<i class="' + (i ? '' : 'on') + '"></i>').join('') + '</div>' : '') : '')
      + '<span class="lab">' + esc(L('Roles', 'Role')) + '</span><div class="k91rq">' + sorted().map(c => '<button data-a="openCard" data-id="' + c.id + '"><i style="background:' + c.color + '"></i><b>' + esc(c.name) + '</b>' + pip(c) + '</button>').join('') + '</div>'
      + '<div class="k91w k91rw"><div class="k91h"><span class="lab">' + esc(L('Results', 'Výsledky')) + '</span><small>' + res.length + '</small></div><div class="k91wb">' + (res.length ? res.map(resRow).join('') : '<div class="k91em">' + esc(L('Nothing yet. Open a role and call it.', 'Zatím nic. Otevři roli a zavolej ji.')) + '</div>') + '</div></div></div>';
    const w = sp.querySelector('.k91decw'), pg = sp.querySelector('.k91pg');
    if (w && pg) w.addEventListener('scroll', () => { const i = Math.round(w.scrollLeft / Math.max(1, w.clientWidth)); pg.querySelectorAll('i').forEach((x, k) => x.classList.toggle('on', k === i)); }, { passive: true });
  }
  ACT.k91Role = el => { if (isDesk()) { V.k91role = el.dataset.id; run(true); } else openCard(el.dataset.id); };

  /* ---------- computer ---------- */
  function desk() {
    if (!isDesk() || !calm() || V.card || V.tab !== 'spaces' || V.deckFilter !== 'team' || !team().length) return;
    const main = document.querySelector('#desk main.dmain'); if (!main) return;
    const list = sorted(); let cur = cardById(V.k91role); if (!cur || !cur.team) cur = list[0];
    const dec = decisions(), mine = forYou();
    const panel = window.T83 && T83.panel ? T83.panel(cur) : '';
    const sig = [lang(), cur.id, dec.map(x => x.d.id).join(), panel.length, list.map(c => c.id + running(c) + openDec(c).length).join(), mine.map(i => i.id).join(), station()].join('~');
    if (main.dataset.k91t === sig && main.querySelector('.k91tr3')) return;
    main.dataset.k91t = sig; main.classList.add('k91tm');
    main.innerHTML = '<div class="k91tr3"><div class="k91c1"><div class="k91rt"><div><button class="k91bk" data-a="dDeck" data-k="all">‹ Spaces</button><b>' + esc(L('Team', 'Tým')) + '</b></div></div>'
      + '<div class="k91stc">' + station() + '<small>' + esc((window.T83 && T83.stationLine && T83.stationLine()) || L('Runs on your PC', 'Běží na tvém PC')) + '</small></div>'
      + '<div class="k91rl">' + list.map(c => '<button class="' + (c.id === cur.id ? 'on' : '') + '" data-a="k91Role" data-id="' + c.id + '"><span class="k91rd" style="background:' + c.color + '"></span><span><b>' + esc(c.name) + '</b><small>' + esc(stateTxt(c)) + '</small></span>' + pip(c) + '</button>').join('') + '</div>'
      + '<button class="k91btn" data-a="t83Meet">' + esc(L('Call a meeting', 'Svolat meeting')) + '</button></div>'
      + '<div class="k91c2"><div class="k91hd"><span class="k91rd l" style="background:' + cur.color + '"></span><div><b>' + esc(cur.name) + '</b><small>' + esc(stateTxt(cur)) + '</small></div><button class="k91btn sec" data-a="openCard" data-id="' + cur.id + '">' + esc(L('Open card', 'Otevřít kartu')) + '</button></div><div class="k91feed">' + panel + '</div></div>'
      + '<div class="k91c3"><span class="lab">' + esc(L('Waiting for you · ', 'Čeká na tebe · ') + dec.length) + '</span>' + (dec.length ? dec.map(decCard).join('') : '<div class="k91em">' + esc(L('Nothing waits for you.', 'Nic na tebe nečeká.')) + '</div>')
      + '<span class="lab">' + esc(L('For you · in Plan', 'Pro tebe · v Plánu')) + '</span>' + (mine.length ? '<div class="k91fy">' + mine.map(i => { const c = cardById(i.card); return '<div class="k91fr"><span class="k91ed" style="background:' + (c ? c.color : '#888') + '"></span><button data-a="openItem" data-id="' + i.id + '"><b>' + esc(i.t) + '</b><small>' + esc(i.date ? dayShort(i.date) : L('no day', 'bez dne')) + '</small></button><button class="a2-check a3ck" data-a="toggle" data-id="' + i.id + '" data-d="' + (i.date || T()) + '" aria-label="' + esc(L('Done', 'Hotovo')) + '"></button></div>'; }).join('') + '</div>' : '<div class="k91em">' + esc(L('No tasks from the team.', 'Od týmu žádné úkoly.')) + '</div>') + '</div></div>';
  }

  let busy = false;
  function run(force) {
    if (busy || typeof S === 'undefined' || !S || !S.cards) return; busy = true;
    try { if (force) { const m = document.querySelector('#desk main.dmain'); if (m) delete m.dataset.k91t; } phone(); desk(); } catch (e) { console.error('tm91', e); } finally { busy = false; }
  }
  function start() {
    if (typeof S === 'undefined' || !S || typeof ACT === 'undefined' || !window.A3 || !A3.calm) return setTimeout(start, 300);
    let raf = 0; const kick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; run(); }); };
    new MutationObserver(muts => { for (const m of muts) { if (m.target && m.target.closest && m.target.closest('.k91room, .k91tr3')) continue; kick(); return; } }).observe(document.body, { childList: true, subtree: true });
    setInterval(() => { if (!document.hidden && V.deckFilter === 'team') run(); }, 10000);
    kick();
  }
  window.TM91 = { run };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
