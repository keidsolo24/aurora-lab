/* Aurora Lab · v2080 · the subscription road, as a TEST.
   Off until someone turns it on in Settings. Nothing is charged, there is no server behind it yet: the plan and the counters live on this
   device only (localStorage), so this shows how the road feels, not who has paid.
   Free: the whole app, 15 AI actions once, AI does steps from a picture and link summaries.
   Start: the same two, 30 a month. Plus and Pro: everything (find by meaning, voice, day and week in its words).
   The offer comes up in three places only: the AI actions ran out, a locked thing was tapped, or Settings. Never on opening the app. */
(function () {
  'use strict';
  if (window.PLUS) return;
  const cs = () => lang() === 'cs';
  const L = (en, cz) => cs() ? cz : en;
  const KEY = 'plus80', FREE = 15, START = 30;
  const BASIC = { shot: 1, sum: 1 }, LOCK = { find: 1, say: 1, talk: 1, hear: 1 };
  const GATE = { a75Shot: 'shot', a75Sum: 'sum', a75Find: 'find', a75Say: 'say', a75Talk: 'talk', a75Mic: 'hear' };
  const PL = () => ({
    pro: { n: 'Pro', m: '19,99 $', y: '159,99 $', ym: '13,33 $', one: L('Everything in Plus, twice the AI, a smarter model, 50 GB.', 'Všechno z Plus, 2× víc AI, chytřejší model, 50 GB.') },
    plus: { n: 'Plus', m: '9,99 $', y: '79,99 $', ym: '6,67 $', day: L('$0.33 a day', '0,33 $ denně'), list: [L('Steps from a picture, links in short', 'Kroky z fotky, shrnutí odkazů'), L('Also: talk to the orb, find by meaning', 'Navíc: mluv na orb, najdi podle smyslu'), L('Also: your day and week in a few lines', 'Navíc: shrnutí dne a týdne'), L('25 GB for pictures and files', '25 GB na fotky a soubory')] },
    start: { n: 'Start', m: '4,99 $', y: '39,99 $', ym: '3,33 $', one: L('Steps from a picture and links in short, 30 a month. 5 GB.', 'Kroky z fotky a shrnutí odkazů, 30× za měsíc. 5 GB.') }
  });
  const def = () => ({ on: false, plan: 'free', bill: 'y', used: 0, mon: '', mUsed: 0, steps: 0, sums: 0 });
  let ST = def();
  const load = () => { try { ST = Object.assign(def(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { ST = def(); } lockClass(); return ST; };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} lockClass(); };
  const on = () => !!ST.on;
  const paid = () => ST.plan === 'plus' || ST.plan === 'pro';
  const month = () => T().slice(0, 7);
  const left = () => ST.plan === 'free' ? Math.max(0, FREE - ST.used) : ST.plan === 'start' ? (ST.mon === month() ? Math.max(0, START - ST.mUsed) : START) : Infinity;
  const check = f => !on() || paid() ? '' : LOCK[f] ? 'lock' : BASIC[f] && left() <= 0 ? 'out' : '';
  function lockClass() { try { document.body.classList.toggle('px-lock', on() && !paid()); } catch (e) {} }
  const orb = cls => '<i class="px-orb ' + (cls || '') + '"></i>';
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('a2-off'); } catch (e) { return false; } };
  const leftText = () => { const n = left(); return ST.plan === 'free' ? L(n + ' of ' + FREE + ' free AI actions left', 'Zbývá ' + n + ' z ' + FREE + ' AI akcí zdarma') : L(n + ' of ' + START + ' AI actions left this month', 'Zbývá ' + n + ' z ' + START + ' AI akcí na tenhle měsíc'); };

  /* ---------- the reader asks before and tells after ---------- */
  const fOf = path => String(path || '').slice(1).split('?')[0];
  function block(path) { const w = check(fOf(path)); return w ? L('AI is waiting for you in Plus.', 'AI na tebe počká v Plusu.') : ''; }
  function used(path, body, j) {
    const f = fOf(path); if (!on() || paid() || !BASIC[f]) return;
    if (ST.plan === 'free') ST.used++; else { if (ST.mon !== month()) { ST.mon = month(); ST.mUsed = 0; } ST.mUsed++; }
    if (f === 'shot') ST.steps += j && Array.isArray(j.items) ? j.items.length : 0; else ST.sums++;
    keep(); setTimeout(decorate, 60);
  }

  /* ---------- the offer ---------- */
  let O = null;
  const LOCKT = () => ({
    find: [L('Find by meaning', 'Najdi podle smyslu'), L('Type "that link about cutting video" and Aurora finds it, even when it is called something else.', 'Napíšeš „ten odkaz o střihu videa“ a Aurora ho najde, i když se jmenuje jinak.')],
    say: [L('Your day and week in a few lines', 'Den a týden ve třech větách'), L('Aurora reads your week and tells you what happened, what is stuck and where to start.', 'Aurora si projde tvůj týden a řekne, co se stalo, co stojí a čím začít.')],
    talk: [L('Set it up by talking', 'Nastav to rozhovorem'), L('Tell Aurora what you want under control. It builds the cards and the first steps.', 'Řekneš Auroře, co chceš mít pod kontrolou. Postaví karty a první kroky.')],
    hear: [L('Talk to the orb', 'Mluv na orb'), L('Say it out loud. Aurora writes it down and turns it into a step.', 'Řekneš to nahlas. Aurora to zapíše a udělá z toho krok.')]
  });
  const btns = (go, goL, no, noL, hint) => '<button class="px-btn' + (hint ? ' px-hint' : '') + '" data-x="' + go + '">' + esc(goL) + '</button><button class="px-ghost" data-x="' + no + '">' + esc(noL) + '</button>';
  const VIEW = {
    wall() {
      let top, h, body = '';
      if (O.why === 'lock') { const t = LOCKT()[O.f] || LOCKT().find; top = orb() + '<span class="px-lab">' + esc(L('From Plus', 'Od Plusu')) + '</span>'; h = t[0]; body = '<p>' + esc(t[1]) + '</p>'; }
      else if (ST.plan === 'start') { top = orb('dim') + '<span class="px-lab">' + esc(L('AI used up', 'AI vyčerpaná')) + '</span>'; h = L('That was this month’s last AI action', 'Tohle byla poslední AI akce na tenhle měsíc'); body = '<p>' + esc(L('Start has 30 a month, they come back on the 1st. Plus does not count them.', 'Start jich má 30 měsíčně, obnoví se prvního. Plus je nepočítá.')) + '</p>'; }
      else {
        top = orb('dim') + '<span class="px-lab">' + esc(L('Free AI used up', 'AI zdarma došla')) + '</span>'; h = L('That was your last free AI action', 'Tohle byla tvoje poslední AI akce zdarma');
        const rc = [[ST.used, L('AI actions', 'AI akcí')], [ST.steps, L('steps from pictures', 'kroků z fotek')], [ST.sums, L('links in short', 'shrnutí')]].filter(x => x[0] > 0);
        if (ST.used >= 3 && rc.length > 1) body = '<div class="px-recap">' + rc.map(x => '<div><b data-n="' + x[0] + '">0</b><span>' + esc(x[1]) + '</span></div>').join('') + '</div>';
        body += '<p>' + esc(L('Everything you made stays. Aurora keeps running for free, only without AI.', 'Všechno, co jsi udělal, ti zůstává. Aurora běží dál zdarma, jen bez AI.')) + '</p>';
      }
      return '<div class="px-sheet"><div class="px-grab"></div><div class="px-top">' + top + '</div><h3>' + esc(h) + '</h3>' + body + btns('plans', L('Show the plans', 'Ukázat plány'), 'no', L('Not now', 'Teď ne'), 1) + '</div>';
    },
    plans() {
      const P = PL(), card = k => { const p = P[k], sel = O.plan === k;
        return '<button class="px-plan' + (k === 'plus' ? ' plus' : '') + '" role="radio" aria-checked="' + sel + '" data-x="plan" data-p="' + k + '">' + (k === 'plus' ? '<span class="px-tag">' + esc(L('We recommend', 'Doporučujeme')) + '</span>' : '')
          + '<span class="px-tp"><span class="px-nm">' + p.n + '</span><span class="px-pr">' + p.m + ' <small>' + esc(L('a month', 'měsíčně')) + '</small></span></span><span class="px-yr">' + esc(L('or ', 'nebo ') + p.y + L(' a year', ' ročně') + (p.day ? ' · ' + p.day : '')) + '</span>'
          + (p.list ? '<span class="px-ul">' + p.list.map(x => '<span>' + esc(x) + '</span>').join('') + '</span>' : '<span class="px-one">' + esc(p.one) + '</span>') + '</button>'; };
      return '<div class="px-sheet tall"><div class="px-grab"></div><h3>' + esc(L('Aurora that takes the first step for you', 'Aurora, která za tebe udělá první krok')) + '</h3><div class="px-plans" role="radiogroup">' + card('pro') + card('plus') + card('start') + '</div>'
        + btns('bill', L('Continue with ', 'Pokračovat s ') + P[O.plan].n, 'no', L('Stay with free Aurora', 'Zůstat u Aurory zdarma'), 1) + '</div>';
    },
    bill() {
      const p = PL()[O.plan], y = O.bill === 'y';
      return '<div class="px-sheet"><div class="px-grab"></div><h3>' + esc(p.n + L(': how do you want to pay?', ': jak chceš platit?')) + '</h3>'
        + '<button class="px-bill" role="radio" aria-checked="' + y + '" data-x="billp" data-b="y"><span class="px-save">' + esc(L('4 months free', '4 měsíce zdarma')) + '</span><i></i><span><b>' + esc(L('Yearly', 'Ročně')) + '</b><small>' + esc(p.y + L(' once a year', ' jednou za rok')) + '</small></span><em>' + p.ym + '</em></button>'
        + '<button class="px-bill" role="radio" aria-checked="' + !y + '" data-x="billp" data-b="m"><i></i><span><b>' + esc(L('Monthly', 'Měsíčně')) + '</b><small>' + esc(L('no commitment', 'bez závazku')) + '</small></span><em>' + p.m + '</em></button>'
        + '<div class="px-tl"><b>' + esc(L('Today', 'Dnes')) + '</b><span>' + esc(L('You pay ', 'Strhne se ') + (y ? p.y : p.m) + L(' and everything unlocks.', ' a odemkne se všechno.')) + '</span><b>' + esc(L('Cancel', 'Zrušení')) + '</b><span>' + esc(L('Any time in Settings.', 'Kdykoli v Nastavení.')) + '</span></div>'
        + btns('pay', L('Continue to payment', 'Pokračovat k platbě'), 'plans', L('Back', 'Zpět'), 1) + '</div>';
    },
    pay() {
      const p = PL()[O.plan], y = O.bill === 'y';
      return '<div class="px-sheet"><div class="px-grab"></div><div class="px-top"><span class="px-lab">' + esc(L('Test in Lab', 'Test v Labu')) + '</span></div><div class="px-payrow"><span>Aurora ' + p.n + ' · ' + esc(y ? L('yearly', 'ročně') : L('monthly', 'měsíčně')) + '</span><b>' + (y ? p.y : p.m) + '</b></div>'
        + '<p>' + esc(L('Nothing is charged here. The plan only switches on this device, so you can try what comes next. In the App Store this is where Apple’s payment opens.', 'Tady se nic neplatí. Plán se jen přepne na tomhle zařízení, abys viděl, co bude dál. V App Storu se tady otevře platba Applu.')) + '</p>'
        + btns('confirm', L('Switch to ', 'Přepnout na ') + p.n, 'bill', L('Back', 'Zpět'), 1) + '</div>';
    },
    win() {
      let sp = ''; for (let k = 0; k < 14; k++) sp += '<i class="px-spark" style="--a:' + (k * 360 / 14) + 'deg"></i>';
      return '<div class="px-win" aria-live="polite"><div class="px-big"><i class="px-ring"></i><i class="px-ring"></i><i class="px-ring"></i>' + orb() + sp + '</div><h3>' + esc(PL()[O.plan].n + L(' is yours', ' je tvoje')) + '</h3><p>' + esc(O.done ? L('I no longer count AI. Finishing what you wanted.', 'AI už nepočítám. Dodělám, co jsi chtěl.') : L('I no longer count AI.', 'AI už nepočítám.')) + '</p></div>';
    }
  };
  function roll(el, to) { if (still()) { el.textContent = to; return; } const t0 = performance.now(); (function f(t) { const p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(to * e); if (p < 1 && document.body.contains(el)) requestAnimationFrame(f); })(t0); }
  function show(step) {
    if (!O) return; O.step = step; const h = O.el.querySelector('.px-host'); h.innerHTML = VIEW[step](); const sh = h.firstElementChild;
    requestAnimationFrame(() => requestAnimationFrame(() => { sh.classList.add('on'); h.querySelectorAll('.px-recap b').forEach(b => setTimeout(() => roll(b, +b.dataset.n), 320)); }));
    sh.setAttribute('tabindex', '-1'); sh.setAttribute('role', 'dialog'); setTimeout(() => { try { sh.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  function close() { if (!O) return; const el = O.el; clearTimeout(O.t); O = null; document.removeEventListener('keydown', onKey, true); el.classList.remove('on'); setTimeout(() => el.remove(), 320); }
  function onKey(e) { if (e.key === 'Escape' && O && O.step !== 'win') { e.stopPropagation(); close(); } }
  function onClick(e) {
    if (!O || O.step === 'win') return; const b = e.target.closest('[data-x]'); if (!b) { if (e.target.classList.contains('px-scrim')) close(); return; }
    const x = b.dataset.x; try { haptic(); } catch (er) {}
    if (x === 'no') return close();
    if (x === 'plan') { O.plan = b.dataset.p; return show('plans'); }
    if (x === 'billp') { O.bill = b.dataset.b; return show('bill'); }
    if (x === 'plans' || x === 'bill' || x === 'pay') { if (x === 'bill' && O.step === 'plans') O.bill = 'y'; return show(x); }
    if (x === 'confirm') { ST.plan = O.plan; ST.bill = O.bill; keep(); show('win'); const done = O.done; O.t = setTimeout(() => { close(); try { render(); } catch (er) {} decorate(); if (done) { try { done(); } catch (er) { console.error(er); } } else toast(esc(PL()[ST.plan].n + L(' is on (test).', ' je zapnutý (test).'))); }, still() ? 900 : 2700); }
  }
  function offer(why, f, done) {
    if (O) close(); const el = document.createElement('div'); el.className = 'px'; el.id = 'px'; el.innerHTML = '<div class="px-scrim"></div><div class="px-host"></div>'; document.body.appendChild(el);
    O = { el, why, f, done, plan: paid() || ST.plan === 'start' ? (ST.plan === 'pro' ? 'pro' : 'plus') : 'plus', bill: ST.bill || 'y' };
    el.addEventListener('click', onClick); document.addEventListener('keydown', onKey, true);
    requestAnimationFrame(() => el.classList.add('on')); show(why === 'plans' ? 'plans' : 'wall');
  }

  /* ---------- where it shows up ---------- */
  function wrap() {
    Object.keys(GATE).forEach(k => { const f = ACT[k]; if (!f || f.px) return;
      const g = function (el) { const a = arguments, me = this; if (!on()) return f.apply(me, a);
        const kind = GATE[k]; let w = check(kind);
        if (w === 'out' && el && el.dataset && el.dataset.id) { const m = S.moments.find(x => x.id === el.dataset.id); if (m && m.ai && m.ai[kind]) w = ''; }   /* what is already read stays readable */
        if (!w) return f.apply(me, a);
        try { haptic(); } catch (e) {} offer(w, kind, () => f.apply(me, a)); };
      g.px = 1; ACT[k] = g; });
  }
  const statusText = () => !on() ? '' : paid() ? PL()[ST.plan].n + ' · ' + L('AI is not counted', 'AI se nepočítá') : (ST.plan === 'start' ? 'Start · ' : L('Free · ', 'Zdarma · ')) + L(left() + ' of ' + (ST.plan === 'start' ? START : FREE) + ' AI actions left', 'zbývá ' + left() + ' z ' + (ST.plan === 'start' ? START : FREE) + ' AI akcí');
  const setBlock = key => '<div class="p7setg px-set" data-h="' + key + '"><div class="k7aih">' + orb('s') + '<span><b>' + esc(L('Subscription · test', 'Předplatné · test')) + '</b><span class="a2-t2">' + esc(L('Only on this device. Nothing is charged.', 'Jen na tomhle zařízení. Nic se neplatí.')) + '</span></span></div>'
    + '<button class="p7setr" data-a="pxToggle" role="switch" aria-checked="' + on() + '"><span>' + esc(L('Try the subscription', 'Vyzkoušet předplatné')) + '</span><span class="p7bd' + (on() ? ' px-on' : '') + '">' + esc(on() ? L('on', 'zapnuto') : L('off', 'vypnuto')) + '</span></button>'
    + (on() ? '<button class="p7setr" data-a="pxPlans"><span>' + esc(L('Plan', 'Plán')) + '</span><span class="a2-t2">' + esc(statusText()) + ' ›</span></button><button class="p7setr" data-a="pxReset"><span>' + esc(L('Start the test again', 'Začít test znovu')) + '</span><span class="a2-t2">' + esc(L('free, 15 actions', 'zdarma, 15 akcí')) + ' ›</span></button>' : '') + '</div>';
  function decorate() {
    try {
      wrap();
      const st = document.getElementById('s-settings');
      if (st && V.settingsOpen && (V.settingsPage || 'main') === 'main') { const anchor = st.querySelector('.lab84') || st.querySelector('.p7setg:not(.px-set)') || st.querySelector('.k7aig'), cur = st.querySelector('.px-set'), key = [ST.on, ST.plan, ST.used, ST.mUsed, lang()].join('|');
        if (anchor && (!cur || cur.dataset.h !== key || cur.previousElementSibling !== anchor)) { if (cur) cur.remove(); anchor.insertAdjacentHTML('afterend', setBlock(key)); } }
      /* how many are left, under an AI answer */
      const sh = document.querySelector('#sheet .p8s'); if (sh) { let c = sh.querySelector('.px-left'); const want = on() && !paid() && !sh.querySelector('.p8busy') ? leftText() : '';
        if (!want) { if (c) c.remove(); } else { if (!c) { c = document.createElement('span'); c.className = 'px-left'; sh.appendChild(c); } if (c.dataset.t !== want) { c.dataset.t = want; c.innerHTML = orb('s' + (left() ? '' : ' dim')) + esc(want); c.classList.toggle('low', left() <= 1); } } }
    } catch (e) { console.error(e); }
  }
  ACT.pxToggle = () => { ST.on = !ST.on; keep(); try { haptic(); } catch (e) {} decorate(); toast(esc(ST.on ? L('Subscription test is on. AI is counted now.', 'Test předplatného je zapnutý. AI se teď počítá.') : L('Subscription test is off. Everything works as before.', 'Test předplatného je vypnutý. Všechno funguje jako dřív.'))); };
  ACT.pxPlans = () => offer('plans');
  ACT.pxReset = () => { const o = ST.on; ST = def(); ST.on = o; keep(); decorate(); toast(esc(L('Back to free, 15 actions.', 'Zpět na Zdarma, 15 akcí.'))); };

  (window.SETTLE = window.SETTLE || {}).plus80 = decorate; 
  window.PLUS = { on, check, block, used, offer, left, state: () => Object.assign({}, ST), reload: () => { load(); decorate(); } };
  function start() {
    if (typeof S === 'undefined' || !S || !S.cards || !window.A75) return setTimeout(start, 200);
    load(); decorate(); let t = 0; try { new MutationObserver(() => { clearTimeout(t); t = setTimeout(decorate, 90); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }
  start();
})();
