/* Aurora Lab · v2114 · Home, the top block.
   1. News lives with Astro: a star on him when there is something new; a tap and he offers the video or the text.
   2. The Today block knows the card: the next step's card gives it its cover (or stays in the mood colour) and a tag with progress.
   3. The pages under Today when you scroll the block: Astro suggests (only when there is something), shortcuts, a tip (each once).
   Everything is counted in the app, nothing is sent anywhere. */
(function () {
  'use strict';
  if (window.H114) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const q = (s, r) => (r || document).querySelector(s);
  const rerender = () => { try { if (document.body.classList.contains('desk') && typeof deskRender === 'function') deskRender(); else render(); } catch (e) {} };
  const tap = () => { try { haptic(); } catch (e) {} };

  /* ---------- 1 · Astro's star ---------- */
  const NEWS = () => (window.R107 && R107.NEWS) || '';
  function pending() {
    if (typeof S === 'undefined' || !S || !S.onboarded) return null;
    if (!S.u104intro) return 'intro';
    if (NEWS() && S.newsSeen !== NEWS()) return 'news';
    return null;
  }
  function star() {
    const want = !!pending() && !q('#h114b');
    document.querySelectorAll('.aorb').forEach(o => { const s = o.querySelector(':scope > .h114star'); if (want && !s) o.insertAdjacentHTML('beforeend', '<span class="h114star" aria-hidden="true">★</span>'); else if (!want && s) s.remove(); });
  }
  const closeB = () => { const b = q('#h114b'); if (b) { b.classList.remove('on'); setTimeout(() => b.remove(), 220); } };
  function seen(k) { if (k === 'intro') { if (!S.u104intro) S.u104intro = T(); } else S.newsSeen = NEWS(); try { save(); } catch (e) {} star(); }
  function bubble(k) {
    closeB();
    const intro = k === 'intro';
    const b = document.createElement('div'); b.id = 'h114b'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', L('Astro has news', 'Astro má novinku'));
    b.innerHTML = '<button class="h114x" data-a="h114X" data-k="' + k + '" aria-label="' + esc(L('Hide', 'Skrýt')) + '">×</button><small>' + esc(L('Astro · news', 'Astro · novinka')) + '</small><b>' + esc(intro ? L('I will show you how Aurora works.', 'Ukážu ti, jak Aurora funguje.') : L('There is something new in Aurora.', 'V Auroře je něco nového.')) + '</b>'
      + '<p>' + esc(intro ? L('35 seconds of video, or I write it down in five points.', '35 vteřin videa, nebo ti to napíšu v pěti bodech.') : L('A short video, or the list of what changed.', 'Krátké video, nebo seznam, co se změnilo.')) + '</p>'
      + '<div><button data-a="h114Video" data-k="' + k + '">' + esc(L('Play the video', 'Pustit video')) + '</button><button data-a="h114Text" data-k="' + k + '">' + esc(L('Write it down', 'Napiš mi to')) + '</button></div>';
    document.body.appendChild(b); requestAnimationFrame(() => requestAnimationFrame(() => b.classList.add('on'))); star();
  }
  ACT.h114X = el => { tap(); seen(el.dataset.k); closeB(); };
  ACT.h114Video = el => { const k = el.dataset.k; tap(); seen(k); closeB(); setTimeout(() => { try { if (window.U105 && U105.video) U105.video(() => {}, () => { if (window.U104 && U104.cards) U104.cards(); }); else if (window.U104 && U104.cards) U104.cards(); } catch (e) {} }, 240); };
  ACT.h114Text = el => { const k = el.dataset.k; tap(); seen(k); closeB(); setTimeout(() => { try { if (k === 'news' && window.R107 && R107.news) R107.news(); else if (window.U104 && U104.cards) U104.cards(); } catch (e) {} }, 240); };
  /* the orb asks before it opens: with a star, the tap shows the news instead */
  function eat() { if (q('#h114b')) { closeB(); return true; } const k = pending(); if (!k) return false; tap(); bubble(k); return true; }
  document.addEventListener('click', e => { const b = q('#h114b'); if (b && !e.target.closest('#h114b') && !e.target.closest('.aorb')) closeB(); }, true);

  /* ---------- 2 · the Today block knows the card ---------- */
  function hero(h) {
    try {
      if (!h) return; const big = q('.a3big[data-id]', h), fm = q('.a3fm', h);
      if (big) big.classList.toggle('long', (big.textContent || '').trim().length > 26);
      const i = big && S.items.find(x => x.id === big.dataset.id), c = i && i.card && cardById(i.card);
      h.classList.toggle('h114hc', !!(c && c.bgImg));
      if (c && c.bgImg) h.style.setProperty('background', 'linear-gradient(170deg, rgb(0 0 0 / .18), rgb(0 0 0 / .7)), url(' + c.bgImg + ') center / cover no-repeat', 'important'); else h.style.removeProperty('background');
      if (!c || !fm || c.team) return;
      const its = S.items.filter(x => x.card === c.id && !x.repeat), dn = its.filter(x => x.done).length;
      const prog = c.type === 'project' && its.length ? ' · ' + dn + ' / ' + its.length : '';
      fm.innerHTML = (i.time ? '<span>' + esc(i.time) + '</span>' : '') + '<button class="h114chip" style="--c:' + c.color + '" data-a="openCard" data-id="' + c.id + '"><i></i>' + esc(c.name) + esc(prog) + '</button>';
    } catch (e) { console.error(e); }
  }

  /* ---------- 3 · pages under Today ---------- */
  const page = (k, html) => { const d = document.createElement('div'); d.className = 'hcard a2-glass h114pg'; d.dataset.k = k; d.innerHTML = '<div class="h114in">' + html + '</div>'; return d; };
  const dt = x => new Date(String(x).slice(0, 10) + 'T12:00');
  const days = (a, b) => Math.round((dt(b) - dt(a)) / 864e5);
  /* B · one suggestion from the person's own data */
  function suggest() {
    const td = T(); if (S.h114no === td) return null;
    const own = S.cards.filter(c => c.type === 'project' && !c.team && !c.sh && !c.serOld && !c.archived);
    let best = null;
    own.forEach(c => {
      const its = S.items.filter(i => i.card === c.id && !i.repeat), open = its.filter(i => !i.done); if (!open.length) return;
      if (open.some(i => i.date === td)) return;
      const last = its.filter(i => i.done && i.doneOn).map(i => i.doneOn).sort().pop() || c.created || td, idle = days(last, td);
      if (idle < 3) return;
      const left = c.deadline ? days(td, c.deadline) : null; if (left != null && left < 0) return;
      const sc = idle + (left != null ? Math.max(0, 14 - left) : 0);
      if (!best || sc > best.sc) best = { sc, c, idle, left, next: open.slice().sort((a, b) => String(a.date || '9').localeCompare(String(b.date || '9')))[0] };
    });
    if (best) return { t: L(best.c.name + ' has been still for ' + best.idle + ' days.', best.c.name + ' stojí ' + best.idle + ' ' + (best.idle < 5 ? 'dny' : 'dní') + '.'),
      s: (best.left != null ? L('The deadline is in ' + best.left + ' days. ', 'Termín je za ' + best.left + ' ' + (best.left === 1 ? 'den' : best.left > 1 && best.left < 5 ? 'dny' : 'dní') + '. ') : '') + L('Next step: ', 'Další krok: ') + best.next.t,
      yes: L('Put it on today', 'Dát na dnešek'), act: 'h114Today', id: best.next.id };
    const nd = S.items.filter(i => !i.done && !i.date && !i.repeat && !i.sys && (!i.card || cardById(i.card)));
    if (nd.length >= 2) return { t: L(nd.length + ' things have no day.', nd.length + ' ' + (nd.length < 5 ? 'věci nemají' : 'věcí nemá') + ' den.'), s: L('Give them a day in Plan, or they stay forgotten.', 'Dej jim v Plánu den, jinak zapadnou.'), yes: L('Open Plan', 'Otevřít Plán'), act: 'u104Plan', id: '' };
    return null;
  }
  ACT.h114Today = el => { const i = S.items.find(x => x.id === el.dataset.id); if (!i) return; const was = i.date; i.date = T(); try { save(); } catch (e) {} tap(); rerender();
    try { toast(esc(L('On today: ', 'Na dnešku: ') + i.t), { label: L('Undo', 'Zpět'), fn: () => { i.date = was; save(); rerender(); } }); } catch (e) {} };
  ACT.h114No = () => { S.h114no = T(); try { save(); } catch (e) {} tap(); rerender(); };
  /* A · shortcuts */
  ACT.h114Go = el => { const k = el.dataset.k; tap();
    if (k === 'task') return ACT.add({ dataset: { date: T() } });
    if (k === 'idea') return ACT.add({ dataset: { mode: 'note' } });
    if (k === 'card') return ACT.newCard && ACT.newCard();
    if (k === 'tom') { V.planDay = addD(T(), 1); V.planMode = 'list'; return go('plan'); } };
  /* C · tips, each once */
  const TIPS = () => [
    [L('Swipe a step right.', 'Švihni krok doprava.'), L('Done without tapping. Left sends it to tomorrow.', 'Hotovo bez ťukání. Doleva ho pošleš na zítřek.'), L('done →', 'hotovo →')],
    [L('Hold Astro and drop him.', 'Podrž Astra a pusť ho.'), L('On a card, a step or a day. He offers what he can do with it.', 'Na kartu, krok nebo den. Nabídne, co s tím umí.'), L('hold', 'podrž')],
    [L('Write the time into the step.', 'Čas napiš rovnou do kroku.'), L('“Call the garage 13:00” lands at one o’clock.', '„Zavolat do servisu 13:00“ se zařadí na jednu.'), '13:00'],
    [L('The Board has a canvas.', 'Board má plátno.'), L('Switch Grid to Canvas and move things freely.', 'Přepni Mřížku na Plátno a rozlož si věci volně.'), L('Canvas', 'Plátno')],
    [L('A card can have a cover.', 'Karta může mít obal.'), L('In the card: ⋯ → Background. Home takes it over.', 'V kartě: ⋯ → Pozadí. Domů si ho převezme.'), '⋯']];
  ACT.h114Tip = () => { S.h114tip = (S.h114tip || 0) + 1; try { save(); } catch (e) {} tap(); rerender(); };
  const IC = (n, c) => '<span class="h114ic" style="--k:' + c + '">' + ico(n, 18, 2.2) + '</span>';
  /* v2116 · quick add row under the tiles (was a page in the block) */
  function quick() {
    return '<div class="a2-glass h116q a2-in" style="--i:4"><span class="a2-lab">' + esc(L('Quick add', 'Rychle přidat')) + '</span><div class="h116g">'
      + [['task', 'plus', '#9a83f6', L('Task', 'Úkol')], ['idea', 'photo', '#5fb2d4', L('Idea', 'Nápad')], ['card', 'repeat', '#3fc483', L('Card', 'Karta')], ['tom', 'cal', '#f2a541', L('Tomorrow', 'Na zítra')]]
        .map(x => '<button data-a="h114Go" data-k="' + x[0] + '">' + IC(x[1], x[2]) + '<span>' + esc(x[3]) + '</span></button>').join('') + '</div></div>';
  }
  function pages() {
    const out = [];
    try { const s = suggest(); if (s) out.push(page('h114b', '<span class="h114h">' + (window.M100 ? M100.html('astro', 'idle') : '') + '<span class="a2-lab">' + esc(L('Astro suggests', 'Astro navrhuje')) + '</span></span><b class="a2-d">' + esc(s.t) + '</b><span class="h114s">' + esc(s.s) + '</span>'
      + '<div class="h114row"><button data-a="' + s.act + '" data-id="' + esc(s.id) + '">' + esc(s.yes) + '</button><button data-a="h114No">' + esc(L('Not now', 'Teď ne')) + '</button></div>')); } catch (e) { console.error(e); }
    const T0 = TIPS(), n = S.h114tip || 0;
    if (n < T0.length) out.push(page('h114c', '<span class="a2-lab">' + esc(L('Tip · ', 'Tip · ') + (n + 1) + L(' of ', ' z ') + T0.length) + '</span><b class="a2-d">' + esc(T0[n][0]) + '</b><span class="h114s">' + esc(T0[n][1]) + '</span>'
      + '<div class="h114row"><span class="h114demo">' + esc(T0[n][2]) + '</span><button data-a="h114Tip">' + esc(L('Got it', 'Rozumím')) + '</button></div>'));
    return out;
  }

  window.H114 = { eat, hero, pages, star, pending, quick };
  setInterval(star, 1200);
})();
