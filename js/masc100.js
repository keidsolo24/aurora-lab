/* Aurora Lab · v2100 (figures v2105) · Astro, Vito and Momo.
   One animated mascot (frame + inner light), Astro inside the orb, handing a card over from the orb's bubble,
   the result back in that same card, and the five onboarding cards. */
(function () {
  'use strict';
  if (window.M100) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  /* v2105: the crew are the three figures. Small places show the head, big ones the whole figure; the glow behind tells the state. */
  const WHO = { vedouci: 'vito', marketing: 'momo', astro: 'astro' }, MOODS = ['idle', 'work', 'wait', 'ok', 'bad'];
  const html = (who, mood, cls) => { const k = WHO[who] || 'astro', m = MOODS.includes(mood) ? mood : 'idle';
    return '<span class="mx mx-fig mx-' + k + ' m-' + m + (cls ? ' ' + cls : '') + '" aria-hidden="true"><i class="mxh"></i><span class="mxr"><img src="img/fig/' + k + '-head.webp" alt="" draggable="false"></span></span>'; };
  const fig = (who, cls) => '<img class="mxfull' + (cls ? ' ' + cls : '') + '" src="img/fig/' + (WHO[who] || 'astro') + '.webp" alt="" draggable="false">';
  const NAME = { vedouci: 'Vito', marketing: 'Momo' }, DAT = () => ({ vedouci: L('Vito', 'Vitovi'), marketing: L('Momo', 'Momovi') });
  const ROLE = () => ({ vedouci: L('lead', 'vedoucí'), marketing: 'marketing' });
  const teamOn = () => !!(window.T98 && T98.isOn());
  const roleCard = r => S.cards.find(c => c.team === r && !c.serOld);
  const active = r => teamOn() && !(S.teamOff && S.teamOff[r]) && !!roleCard(r);

  /* ---------- a result with its skeleton: summary, parts, your next step ---------- */
  const body = r => '<div class="m100b">' + (r.sum ? '<p class="m100s">' + esc(r.sum) + '</p>' : '')
    + (r.parts || []).map(p => '<div class="m100p">' + (p.h ? '<h4>' + esc(p.h) + '</h4>' : '') + '<ul>' + (p.l || []).map(l => '<li>' + esc(l) + '</li>').join('') + '</ul></div>').join('')
    + (r.next ? '<div class="m100n"><small>' + esc(L('Your step', 'Tvůj krok')) + '</small>' + esc(r.next) + '</div>' : '') + '</div>';

  /* ---------- Astro lives in the orb ---------- */
  function astro() {
    const mood = document.body.classList.contains('thinking') ? 'work' : 'idle';
    document.querySelectorAll('.orbv').forEach(v => { const a = v.querySelector(':scope > .astro'); if (a && a.dataset.m === mood) return; if (a) a.remove(); v.insertAdjacentHTML('beforeend', '<span class="astro" data-m="' + mood + '">' + html('astro', mood) + '</span>'); });
  }

  /* ---------- the orb's bubble on a card: hand it to Vito or Momo ---------- */
  function bubble(el, t, close) {
    let cid = t && (t.type === 'card' || t.type === 'block') ? t.card : null, iid = null;
    if (t && t.type === 'task') { const i = S.items.find(x => x.id === t.id); if (i) { cid = i.card; iid = i.id; } }
    if (!cid && V.card) cid = V.card;
    const c = cid && cardById(cid); if (!c || c.team || c.sh) return;
    const f = el.querySelector('.obf'); if (!f) return;
    const rows = ['vedouci', 'marketing'].filter(active).map(r => '<button class="m100r" data-r="' + r + '">' + html(r, 'idle') + '<span><b>' + esc(NAME[r]) + '</b><small>' + esc(ROLE()[r] + ' · ' + (r === 'vedouci' ? L('order, what is stuck, critique', 'pořadí, co stojí, kritika') : L('caption, hooks, ideas', 'popisek, hooky, nápady'))) + '</small></span><i>›</i></button>').join('');
    f.insertAdjacentHTML('beforebegin', '<div class="m100t"><span class="m100l">' + esc(L('Hand over', 'Předat')) + '</span>' + (rows || '<button class="m100r" data-r="add">' + html('vedouci', 'idle') + html('marketing', 'idle') + '<span><b>' + esc(L('Add Vito and Momo', 'Přidat Vita a Moma')) + '</b><small>' + esc(L('they take the bigger work', 'vezmou si větší práci')) + '</small></span><i>›</i></button>') + '</div>');
    el.querySelector('.m100t').addEventListener('click', e => { const b = e.target.closest('.m100r'); if (!b) return; close(); setTimeout(() => b.dataset.r === 'add' ? ACT.t98Open() : hand(b.dataset.r, cid, iid), 200); });
  }
  const PRE = r => r === 'vedouci'
    ? [[L('What is stuck', 'Co stojí'), L('What is stuck on this card and what to do about it?', 'Co na téhle kartě stojí a co s tím?')], [L('Break it down', 'Rozdělit na kroky'), L('Break this card into steps in the right order', 'Rozděl tuhle kartu na kroky ve správném pořadí')], [L('Plan my week', 'Plán týdne'), L('Plan my open work for this week', 'Rozplánuj mi rozdělané na tento týden')], [L('Critique', 'Kritika'), L('What is weak on this card and how to fix it?', 'Co je na téhle kartě slabé a jak to opravit?')]]
    : [[L('Caption + hooks', 'Popisek + hooky'), L('Caption and 3 hooks for this', 'Popisek a 3 hooky k tomuhle')], [L('Post ideas', 'Nápady na posty'), L('Post ideas from what is done on this card', 'Nápady na posty z toho, co je na téhle kartě hotové')], [L('Content plan', 'Plán obsahu'), L('Content plan for next week from this card', 'Plán obsahu na příští týden z téhle karty')]];
  const steps = (c, done) => S.items.filter(i => i.card === c.id && !!i.done === done && i.src !== 'team').map(i => String(i.t || '').slice(0, 120)).filter(Boolean);
  function hand(role, cid, iid) {
    const c = cardById(cid); if (!c) return; const it = iid && S.items.find(x => x.id === iid), pre = PRE(role);
    const txt0 = it ? (role === 'marketing' ? pre[0][1] + ': ' + it.t : it.t) : pre[0][1];
    openSheet({ title: L('Hand to ', 'Předat ') + DAT()[role], cls: 'r7sheet t98sheet', right: L('Send', 'Zadat'),
      body: '<div class="p7s t98s"><div class="t98who">' + T98.av(role, 'lg', 'idle') + '<span><b>' + esc(NAME[role]) + '</b><small>' + esc(ROLE()[role] + ' · ' + c.name) + '</small></span></div>'
        + '<label class="t98lb" for="m100x">' + esc(L('What to do', 'Co má udělat')) + '</label><textarea id="m100x" class="p8ta" rows="3" maxlength="500">' + esc(txt0) + '</textarea>'
        + '<div class="p7chips t83pick m100q">' + pre.map((p, i) => '<button data-a="m100Pre" data-i="' + i + '" data-r="' + role + '">' + esc(p[0]) + '</button>').join('') + '</div>'
        + '<span class="t98lb">' + esc(L('What is sent', 'Posílá se')) + '</span><div class="m100send"><span>✓ ' + esc(L('this card: its name and steps', 'tahle karta: název a kroky')) + '</span><span>✓ ' + esc(L('your profile', 'tvůj profil')) + '</span><span>✓ ' + esc(L('what you accepted and returned from ', 'co jsi přijal a vrátil od: ') + NAME[role]) + '</span><span class="m100plan" hidden>✓ ' + esc(L('names and open steps of your other cards (for the week plan)', 'názvy a otevřené kroky ostatních karet (kvůli plánu týdne)')) + '</span><span class="no">✕ ' + esc(L('notes, amounts, shared cards', 'poznámky, částky, sdílené karty')) + '</span></div>'
        + '<span class="p7note">' + esc(L('Runs in the cloud. You can close Aurora.', 'Běží v cloudu. Auroru můžeš zavřít.')) + '</span></div>',
      mount: el => { const x = el.querySelector('#m100x'), f = () => { const w = el.querySelector('.m100plan'); if (w) w.hidden = !isPlan(role, x.value); }; x.addEventListener('input', f); f(); },
      onSave: () => {
        const text = (document.getElementById('m100x').value || '').trim(); if (!text) return toast(esc(L('Write what to do.', 'Napiš, co má udělat.')));
        const pk = { card: { name: c.name, type: c.type, open: steps(c, false).slice(0, 12), done: steps(c, true).slice(-8), item: it ? String(it.t).slice(0, 160) : '' } };
        if (isPlan(role, text)) pk.cards = S.cards.filter(k => !k.team && !k.sh && !k.serOld && !k.archived && k.id !== c.id).slice(0, 11).map(k => ({ name: k.name, open: steps(k, false).slice(0, 6) }));
        closeSheet(true); T83.call({ role, text, from: c.id, fi: it ? it.id : '', pack: pk }, L('Handed to ', 'Předáno ') + DAT()[role]); setTimeout(paint, 600);
      } });
  }
  const isPlan = (role, t) => role === 'vedouci' && /t[ýy]den|week|pl[áa]n/i.test(t || '');
  ACT.m100Pre = el => { const x = document.getElementById('m100x'); if (!x) return; x.value = PRE(el.dataset.r)[+el.dataset.i][1]; x.dispatchEvent(new Event('input')); try { haptic(); } catch (e) {} };

  /* ---------- back in the card: working, failed, handed in ---------- */
  const calls = () => (window.T83 ? T83.calls() : []);
  function strip(c) {
    if (!teamOn()) return '';
    let h = '';
    calls().filter(x => x.from === c.id && (x.state === 'running' || x.state === 'queued')).forEach(x => { h += '<div class="m100w">' + T98.av(x.role, 'md', 'work') + '<span><b>' + esc((NAME[x.role] || '') + ' ' + L('is working', 'pracuje')) + '</b><small>' + esc(String(x.text || '').slice(0, 70)) + '</small></span><i class="t92pip"></i></div>'; });
    let hid = []; try { hid = JSON.parse(localStorage.getItem('team99x') || '[]'); } catch (e) {}
    calls().filter(x => x.from === c.id && x.state === 'error' && !hid.includes(x.id) && Date.now() - (x.doneAt || x.ts || 0) < 86400000).forEach(x => { h += '<div class="m100w bad">' + T98.av(x.role, 'md', 'bad') + '<span><b>' + esc((NAME[x.role] || '') + ' · ' + L('did not finish', 'nedoběhlo')) + '</b><small>' + esc(String(x.err || '').slice(0, 90)) + '</small><span class="t99ba"><button data-a="t99Retry" data-id="' + esc(x.id) + '">' + esc(L('Try again', 'Zkusit znovu')) + '</button><button class="q" data-a="t99Hide" data-id="' + esc(x.id) + '">' + esc(L('Dismiss', 'Zahodit')) + '</button></span></span></div>'; });
    S.cards.filter(k => k.team).forEach(k => ((k.tm && k.tm.res) || []).filter(r => r.from === c.id && !r.acc).forEach(r => {
      h += '<div class="m100res"><div class="m100k">' + T98.av(k.team, 'md', 'wait') + '<span>' + esc((NAME[k.team] || k.name) + ' ' + L('handed in', 'odevzdal')) + '</span></div><b class="m100ti">' + esc(r.title) + '</b>' + ((r.parts || []).length ? body(r) : '<div class="m100b"><div class="m100p"><ul>' + (r.lines || []).map(l => '<li>' + esc(l) + '</li>').join('') + '</ul></div></div>')
        + '<div class="t92ab"><button class="pri" data-a="t92Acc" data-c="' + k.id + '" data-id="' + r.id + '">' + esc(L('Accept', 'Přijmout')) + '</button><button data-a="t92Ret" data-c="' + k.id + '" data-id="' + r.id + '">' + esc(L('Return', 'Vrátit')) + '</button></div></div>'; }));
    const done = []; S.cards.filter(k => k.team).forEach(k => ((k.tm && k.tm.res) || []).filter(r => r.from === c.id && r.acc === 'ok').forEach(r => done.push({ k, r })));
    if (done.length) h += '<div class="m100done"><small>' + esc(L('Accepted from the team', 'Přijato od party')) + '</small>' + done.slice(0, 3).map(({ k, r }) => '<details><summary>' + esc((NAME[k.team] || k.name) + ' · ' + r.title) + '</summary>' + ((r.parts || []).length ? body(r) : '<ul>' + (r.lines || []).map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>') + '</details>').join('') + '</div>';
    return h;
  }
  function paint() {
    try {
      astro();
      const c = V.card && cardById(V.card), old = document.querySelector('.m100c');
      if (!c || c.team) { if (old) old.remove(); return; }
      const head = document.querySelector('#s-card.on .a3cti, #desk .a3ctit'); if (!head) return;
      const h = strip(c), sig = c.id + '|' + h.length + '|' + lang();
      if (old && old.dataset.h === sig && old.previousElementSibling === head) return;
      if (old) old.remove(); if (h) head.insertAdjacentHTML('afterend', '<div class="m100c" data-h="' + esc(sig) + '">' + h + '</div>');
    } catch (e) { console.error(e); }
  }

  /* ---------- the five cards ---------- */
  const ONB = () => [
    [L('Your crew', 'Tvoje parta'), L('Astro, Vito and Momo take a piece of work off you.', 'Astro, Vito a Momo ti vezmou kus práce.')],
    [L('Astro does it now', 'Astro to udělá hned'), L('Add a step, break it down, sum it up. Hold Astro on a card.', 'Přidat krok, rozdělit, shrnout. Podrž Astra na kartě.')],
    [L('Hand over the bigger work', 'Větší práci předej'), L('Vito plans and pushes back. Momo writes.', 'Vito plánuje a kritizuje. Momo píše.')],
    [L('It comes back to the card', 'Vrátí se to do karty'), L('You can close the app. The result waits where it belongs.', 'Appku můžeš zavřít. Výsledek čeká tam, kde má být.')],
    [L('You have the last word', 'Poslední slovo máš ty'), L('Accept it or send it back. Nothing is added on its own.', 'Přijmeš, nebo vrátíš. Nic se nepřidá samo.')]];
  let oi = 0, oDone = null, oAgain = false;
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches || (S.motion === 'off'); } catch (e) { return false; } };
  function onbBody() {
    const o = ONB()[oi];
    const cast = [['astro', 'vedouci', 'marketing'], ['astro'], ['vedouci', 'marketing'], ['marketing'], ['vedouci']][oi];
    return '<div class="p7s t98s m100o"><div class="m100v m105v n' + cast.length + '">' + cast.map(w => fig(w)).join('') + '</div>'
      + '<b class="t98h c">' + esc(o[0]) + '</b><p class="m100ot">' + esc(o[1]) + '</p><div class="m100dots" role="tablist">' + ONB().map((x, i) => '<button data-a="m100Dot" data-i="' + i + '" aria-label="' + (i + 1) + '" aria-selected="' + (i === oi) + '" class="' + (i === oi ? 'on' : '') + '"></button>').join('') + '</div></div>';
  }
  function onbShow() {
    const last = oi === ONB().length - 1;
    openSheet({ title: L('Team', 'Parta'), cls: 'r7sheet t98sheet m100sh', right: last ? (oAgain ? L('Done', 'Hotovo') : L('Set up', 'Nastavit')) : L('Continue', 'Pokračovat'), body: onbBody(),
      onSave: () => { if (!last) { oi++; return onbShow(); } const f = oDone; oDone = null; if (f) f(); } });
  }
  function cards(done, again) { oi = 0; oDone = done; oAgain = !!again; onbShow(); }
  /* v2105: the crew is introduced by the video; the five cards stay as the fallback */
  function onboard(done, again) { if (window.U105 && U105.video) U105.video(done, () => cards(done, again)); else cards(done, again); }
  ACT.m100Dot = el => { oi = +el.dataset.i; onbShow(); };

  window.M100 = { html, fig, body, bubble, hand, onboard, paint, active };
  (window.SETTLE = window.SETTLE || {}).masc100 = paint; 
  setInterval(paint, 700);
})();
