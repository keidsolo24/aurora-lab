/* Aurora Lab · v2099 · Settings in one shape for phone and computer:
   a row of basics, what is ON (add-ons and connectors), what you can ADD. No test blocks, no long list.
   It only re-arranges the main page: every row still opens the page or section the app already has. */
(function () {
  'use strict';
  if (window.S99) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const plural = (n, one, few, many) => n === 1 ? one : n > 1 && n < 5 ? few : many;
  const IC = {
    look: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor" stroke="none"/></svg>',
    notif: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>',
    ai: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2 6.5 6.5 2-6.5 2-2 6.5-2-6.5-6.5-2 6.5-2z"/></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor"/></svg>',
    src: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
  };
  const SEC = { acc: 0, ai: 1, notif: 2, tools: 3, help: 4 };
  const desk = () => document.body.classList.contains('desk') || !!document.querySelector('#s-settings .a3smenu');
  const claude = () => { try { const s = window.C82 ? C82.state() : null; return !!(s && s.on && s.url && s.key); } catch (e) { return false; } };
  const teamOn = () => !!(window.T98 && T98.isOn());
  /* v2113: inside the iPhone app the owner-only tools stay hidden (5 taps on the version line show them) */
  const nat = () => !!window.NATIVE && !document.documentElement.classList.contains('ndev');
  const teamSub = () => { try { const c = T83.cloud(), m = c && c.month, n = m && m.left != null ? m.left : T83.left(); return n == null ? 'Vito · Momo' : n + ' ' + L(n === 1 ? 'task left' : 'tasks left', plural(n, 'úkol zbývá', 'úkoly zbývají', 'úkolů zbývá')); } catch (e) { return ''; } };

  const onRow = (ic, t, s, act) => '<button class="s99r" data-a="' + act + '"><span class="s99ic">' + ic + '</span><span class="s99t"><b>' + esc(t) + '</b><small>' + esc(s) + '</small></span><span class="s99p q">' + esc(L('Manage', 'Spravovat')) + '</span></button>';
  const card = (ic, t, s, btn, act) => '<button class="s99c" data-a="' + act + '"><span class="s99ci">' + ic + '</span><b>' + esc(t) + '</b><small>' + esc(s) + '</small><span class="s99p">' + esc(btn) + '</span></button>';
  const CL = '<span class="s99cl">C</span>';
  function shelf() {
    const on = [], add = [];
    if (teamOn()) on.push(onRow(T98.duo(''), L('Team', 'Tým'), teamSub(), 't98Open')); else if (window.T98) add.push(card(T98.duo(''), L('Team', 'Tým'), L('AI teammates who do a piece of work for you', 'AI členové, kteří udělají kus práce za tebe'), L('Add', 'Přidat'), 't98Open'));
    if (claude()) on.push(onRow(CL, 'Claude', L('connected', 'připojeno'), 's99Claude')); else if (window.C82 && !nat()) add.push(card(CL, 'Claude', L('your own Claude writes into Aurora', 'tvůj vlastní Claude píše do Aurory'), L('Connect', 'Připojit'), 's99Claude'));
    add.push(card(IC.src, L('Sources', 'Zdroje'), L('links, automation, cards from outside', 'odkazy, automatizace, karty zvenku'), L('Open', 'Otevřít'), 'b7Addons'));
    if (ACT.pxPlans) add.push(card(IC.plus, 'Plus', L('more AI and more space', 'víc AI a víc místa'), L('See plans', 'Zobrazit'), 'pxPlans'));
    return (on.length ? '<span class="s99lab">' + esc(L('On', 'Zapnuto')) + '</span><div class="s99grp">' + on.join('') + '</div>' : '')
      + '<span class="s99lab">' + esc(L('Add', 'Přidat')) + '</span><div class="s99shelf n' + add.length + '">' + add.join('') + '</div>';
  }
  const quick = () => '<div class="s99q">' + [['look', L('Look', 'Vzhled')], ['notif', L('Alerts', 'Notifikace')], ['ai', 'AI'], ['more', L('More', 'Další')]].map(([k, t]) => '<button data-a="s99Go" data-k="' + k + '">' + IC[k] + '<span>' + esc(t) + '</span></button>').join('') + '</div>';
  const sig = () => [lang(), teamOn(), teamOn() ? teamSub() : '', claude(), !!ACT.pxPlans, nat()].join('|');

  function paint() {
    try {
      const st = document.getElementById('s-settings'); if (!st || !V.settingsOpen) { V.s99desk = false; return; }
      if ((V.settingsPage || 'main') !== 'main') return;
      const dm = st.querySelector('.a3smenu');
      if (dm) {   /* computer: one more item in the side list, its panel is the same shelf */
        let mi = dm.querySelector('.s99mi');
        if (!mi) { const after = dm.querySelector('.a3mi[data-k="ai"]') || dm.querySelector('.a3mi'); if (!after) return; after.insertAdjacentHTML('afterend', '<button class="a3mi s99mi" data-a="s99Desk"><span>' + esc(L('Add-ons', 'Doplňky')) + '</span><span class="a2-t3 a2-num s99n"></span></button>'); mi = dm.querySelector('.s99mi'); }
        const n = (teamOn() ? 1 : 0) + (claude() ? 1 : 0), nb = mi.querySelector('.s99n'); if (nb && nb.textContent !== String(n || '')) nb.textContent = n || '';
        const pan = st.querySelector('.a3spanel');
        if (V.s99desk && pan) {
          dm.querySelectorAll('.a3mi.on').forEach(b => { if (b !== mi) b.classList.remove('on'); }); mi.classList.add('on');
          const h = 'd|' + sig(); if (pan.dataset.s99 !== h) { pan.dataset.s99 = h; pan.innerHTML = '<b class="a2-d" style="font-size:32px">' + esc(L('Add-ons and connectors', 'Doplňky a napojení')) + '</b><div class="s99 s99d">' + shelf() + '</div>'; }
        } else mi.classList.remove('on');
        return;
      }
      const root = st.querySelector('.a3setp'), first = root && root.querySelector(':scope > .b7set'); if (!first) return;
      const cur = root.querySelector(':scope > .s99'), inside = !!root.querySelector('.s85b');
      if (inside) { if (cur) cur.remove(); return; }
      const h = sig();
      if (!cur || cur.dataset.h !== h || cur.previousElementSibling !== first) {
        if (cur) cur.remove();
        first.insertAdjacentHTML('afterend', '<div class="s99 t98-set" data-h="' + esc(h) + '">' + quick() + shelf() + '<button class="s99ver" data-a="s99Ver">' + esc(window.NATIVE ? 'Aurora · ' + ((window.N113 && N113.ver) || '') : 'Aurora Lab · ' + L('tools', 'nástroje')) + '</button></div>');
      }
    } catch (e) { console.error(e); }
  }
  const openSec = k => { const st = document.getElementById('s-settings'); const b = k === 'labs' ? st.querySelector('.s85 .s85r[data-k="labs"]') : st.querySelectorAll('.s85 .s85r')[SEC[k]]; if (b) { b.click(); st.scrollTop = 0; } };
  const row = (a, t, s, attr) => '<button class="t98r" data-a="' + a + '"' + (attr || '') + '><span><b>' + esc(t) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</span><i>›</i></button>';
  ACT.s99Go = el => {
    const k = el.dataset.k; try { haptic(); } catch (e) {}
    if (k === 'look') return ACT.lookPage && ACT.lookPage(el);
    if (k !== 'more') { closeSheet(true); return openSec(k); }
    openSheet({ title: L('More', 'Další'), cls: 'r7sheet t98sheet', right: L('Done', 'Hotovo'),
      body: '<div class="p7s t98s"><div class="t98grp">' + row('s99Go', L('Account', 'Účet'), L('phone and computer, card invitation', 'telefon a počítač, pozvánka do karty'), ' data-k="acc"') + (nat() ? '' : row('s99Go', L('Tools', 'Nástroje'), L('sources, automation', 'zdroje, automatizace'), ' data-k="tools"')) + row('s99Go', L('Help', 'Pomoc'), L('language, backup, feedback', 'jazyk, záloha, feedback'), ' data-k="help"') + '</div>'
        + '<div class="t98grp">' + row('s99Prof', L('Profile for AI', 'Profil pro AI'), L('city, what you do, how you sound', 'město, co děláš, jak mluvíš')) + '</div>'
        + '<div class="t98grp">' + row('s99Week', L('Sunday summary', 'Nedělní shrnutí'), S.weekly !== false ? L('on', 'zapnuto') : L('off', 'vypnuto')) + (window.U104 ? row('u104Story', L('Your week', 'Tvůj týden'), L('one picture to save or send', 'jeden obrázek k uložení nebo poslání')) + row('u104Intro', L('How Aurora works', 'Jak Aurora funguje'), L('five cards, one minute', 'pět kartiček, jedna minuta')) : '') + '</div></div>',
      onSave: () => closeSheet(true) });
  };
  ACT.s99Prof = el => { if (ACT.t98Profile) ACT.t98Profile(el); };
  ACT.s99Week = el => { closeSheet(true); if (ACT.toggleWeekly) ACT.toggleWeekly(el); };
  ACT.s99Desk = () => { V.s99desk = true; const p = document.querySelector('#s-settings .a3spanel'); if (p) delete p.dataset.s99; paint(); };
  let taps = 0, tapT = 0;
  ACT.s99Ver = el => { const now = Date.now(); taps = now - tapT < 900 ? taps + 1 : 1; tapT = now; if (taps >= 5) { taps = 0; if (window.NATIVE && window.N113) return N113.dev(); return openSec('labs'); } if (window.NATIVE && !document.documentElement.classList.contains('ndev')) return; setTimeout(() => { if (taps === 1 && Date.now() - tapT >= 850) { taps = 0; if (ACT.a3LabPage) ACT.a3LabPage(el); } }, 900); };
  ACT.s99Claude = () => {
    const on = claude(), s = window.C82 ? C82.state() : {};
    const li = (n, a, b) => '<div class="t98li"><i>' + n + '</i><span><b>' + esc(a) + '</b><small>' + esc(b) + '</small></span></div>';
    openSheet({ title: 'Claude', cls: 'r7sheet t98sheet', right: L('Done', 'Hotovo'),
      body: '<div class="p7s t98s"><div class="t98use' + (on ? '' : ' off') + '"><span>' + esc(L('Connector', 'Connector')) + '</span><b>' + esc(on ? L('Connected', 'Připojeno') : s.url && s.key ? L('Paused', 'Pozastaveno') : L('Not connected', 'Nepřipojeno')) + '</b></div>'
        + '<span class="t98lb">' + esc(L('What it is for', 'K čemu to je')) + '</span><div class="t98list">' + li(1, L('Say “put it in Aurora” in Claude', 'V Claudovi řekni „hoď to do Aurory“'), L('a plan, steps, a summary', 'plán, kroky, shrnutí')) + li(2, L('It lands here as a card', 'Přistane to tady jako karta'), L('you see it the next time you open Aurora', 'uvidíš to při dalším otevření')) + li(3, L('It only adds', 'Jen přidává'), L('it never rewrites or deletes your things', 'nic tvého nepřepíše ani nesmaže')) + '</div>'
        + '<div class="t98grp">' + row('s99C', L('Server and key', 'Server a klíč'), s.url && s.key ? L('filled in on this device', 'vyplněno na tomhle zařízení') : L('not filled in', 'nevyplněno'), ' data-k="c82Edit"') + (s.url && s.key ? row('s99C', L('Check now', 'Zkontrolovat teď'), '', ' data-k="c82Now"') + row('s99C', on ? L('Pause the connector', 'Pozastavit connector') : L('Turn the connector on', 'Zapnout connector'), '', ' data-k="c82Toggle"') : '') + '</div>'
        + '<span class="p7note">' + esc(L('The address and key stay on this device only.', 'Adresa a klíč zůstávají jen na tomhle zařízení.')) + '</span></div>',
      onSave: () => closeSheet(true) });
  };
  ACT.s99C = el => { const k = el.dataset.k; closeSheet(true); if (ACT[k]) ACT[k](el); setTimeout(paint, 300); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#s-settings .a3smenu .a3mi:not(.s99mi), #s-settings .a3smenu .a3acc'); if (b) V.s99desk = false; }, true);
  window.S99 = { paint };
  (window.SETTLE = window.SETTLE || {}).set99 = paint; 
  setInterval(paint, 500);
})();
