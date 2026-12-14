/* Aurora Lab · v2098 · the team as a person gets it: one row in Settings, two steps, their own key.
   Nobody types a server address. The owner (Claude · test filled in) keeps working with the old key; anybody else joins with
   an invite and the server gives the app a key of its own. The profile lives in the app's data and travels only with a task. */
(function () {
  'use strict';
  if (window.T98) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const plural = (n, one, few, many) => n === 1 ? one : n > 1 && n < 5 ? few : many;
  const KEY = 'team98', URL0 = 'https://aurora-connect.keidaurora.workers.dev';
  const IMG = { vedouci: 'img/team/vedouci.webp', marketing: 'img/team/marketing.webp' };
  const MEM = () => [
    { id: 'vedouci', name: L('Lead', 'Vedoucí'), does: L('Plans, pushes back, delegates', 'Řídí, kritizuje, deleguje'), ex: [L('Plan my open work for this week', 'Rozplánuj mi rozdělané na tento týden'), L('What is stuck on my cards?', 'Co na mých kartách stojí?')] },
    { id: 'marketing', name: 'Marketing', does: L('Copy, content, ideas', 'Texty, obsah, nápady'), ex: [L('Write my Instagram bio, 3 options', 'Napiš mi bio na Instagram, 3 varianty'), L('3 post ideas from what I finished', '3 nápady na posty z toho, co mám hotové')] }
  ];
  const TONES = () => [['short', L('Short', 'Krátce')], ['expert', L('Expert', 'Odborně')], ['cheeky', L('A bit cheeky', 'Trochu drze')], ['formal', L('Formal', 'Formálně')]];
  let ST = {}; try { ST = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { ST = {}; }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} };
  const owner = () => { try { const c = JSON.parse(localStorage.getItem('claude82') || '{}'); return !!(c.url && c.key); } catch (e) { return false; } };
  const has = () => owner() || !!ST.key;
  const isOn = () => !!(window.T83 && T83.state().on && has());
  const img = r => IMG[r] || '';
  const av = (r, cls) => '<span class="t92av t98av ' + (cls || '') + '"><img src="' + IMG[r] + '" alt="" draggable="false"></span>';
  const duo = cls => '<span class="t98duo">' + av('vedouci', cls) + av('marketing', cls) + '</span>';
  const cloudRole = r => { const c = window.T83 && T83.cloud ? T83.cloud() : null; return !!(c && c.on && c.roles.includes(r)); };
  const prof = () => S.teamProfile || {};
  const offMap = () => S.teamOff || {};

  /* what travels with a task: the profile and what happened to this role's last hand-ins. Nothing else. */
  function pack(role, extra) {
    const p = prof(), TN = { short: 'krátce', expert: 'odborně', cheeky: 'trochu drze', formal: 'formálně' }, tn = (p.tone || []).map(k => TN[k]).filter(Boolean).join(', '), profile = [];
    if ((S.name || '').trim()) profile.push('Jméno: ' + S.name.trim());
    if (p.what) profile.push('Co dělá: ' + p.what); if (p.who) profile.push('Pro koho: ' + p.who);
    if (tn) profile.push('Jak mluví: ' + tn); if (p.avoid) profile.push('Vyhnout se: ' + p.avoid);
    const card = S.cards.find(c => c.team === role && !c.archived), res = (card && card.tm && card.tm.res) || [];
    return Object.assign({ today: T(), profile,
      accepted: res.filter(r => r.acc === 'ok').slice(0, 3).map(r => r.title + ': ' + (r.lines || []).slice(0, 2).join(' / ')),
      returned: res.filter(r => r.acc === 'ret').slice(0, 3).map(r => r.title + (r.why ? ' — ' + r.why : '')) }, extra || {});
  }
  const verdict = (role, ok, title, why) => { try { if (window.T83 && T83.has() && cloudRole(role)) T83.api('/lab/team/verdict', { role, ok: !!ok, title: title || '', why: why || '' }).catch(() => {}); } catch (e) {} };
  const examples = () => { const out = []; MEM().forEach(m => out.push({ role: m.id, text: m.ex[0] })); MEM().forEach(m => out.push({ role: m.id, text: m.ex[1] })); return out; };

  /* ---------- the row in Settings ---------- */
  function setBlock(h) {
    const on = isOn();
    return '<div class="t98-set" data-h="' + esc(h) + '"><button class="t98row" data-a="t98Open">' + duo('sm') + '<span class="t98rt"><b>' + esc(L('Team', 'Tým')) + '</b><small>' + esc(on ? L('Lead and Marketing work for you', 'Vedoucí a Marketing pracují pro tebe') : L('AI teammates who take work off your plate', 'AI členové, kteří udělají kus práce za tebe')) + '</small></span><span class="t98go' + (on ? ' q' : '') + '">' + esc(on ? L('Manage', 'Spravovat') : L('Add', 'Přidat')) + '</span></button></div>';
  }
  function paint() {
    try {
      const st = document.getElementById('s-settings'); if (!st || !V.settingsOpen || (V.settingsPage || 'main') !== 'main') return;
      const dm = st.querySelector('.a3smenu');   /* desktop: the row sits in the side list under the profile */
      const root = dm || st.querySelector('.a3setp') || st, first = dm ? dm.firstElementChild : (root.querySelector(':scope > .b7set') || root.querySelector('.b7set')); if (!first) return;
      const cur = root.querySelector('.t98-set'), inside = !!root.querySelector('.s85b'), h = [isOn(), lang(), inside].join('|');
      if (inside) { if (cur) cur.remove(); return; }
      const anchor = first;
      if (!cur || cur.dataset.h !== h || cur.previousElementSibling !== anchor) { if (cur) cur.remove(); anchor.insertAdjacentHTML('afterend', setBlock(h)); }
    } catch (e) { console.error(e); }
  }

  /* ---------- sheets: meet the team → invite (only without a key) → profile → members ---------- */
  const step = (n, t) => '<span class="t98k">' + esc(L('Step ' + n + ' of 2', 'Krok ' + n + ' ze 2')) + '</span><b class="t98h">' + esc(t) + '</b>';
  function intro() {
    openSheet({ title: L('Team', 'Tým'), cls: 'r7sheet t98sheet', right: L('Continue', 'Pokračovat'),
      body: '<div class="p7s t98s"><div class="t98meet">' + av('vedouci', 'xl') + av('marketing', 'xl') + '</div><b class="t98h c">' + esc(L('The people you were missing', 'Lidi, co ti chyběli')) + '</b>'
        + '<div class="t98list">' + [[L('Give a task', 'Zadáš úkol'), L('from Team, in one sentence', 'v Týmu, jednou větou')], [L('They work in the cloud', 'Pracují v cloudu'), L('you can close the app', 'appku můžeš zavřít')], [L('Accept it or send it back', 'Přijmeš, nebo vrátíš'), L('nothing is added on its own', 'nic se nepřidá samo')]].map((x, i) => '<div class="t98li"><i>' + (i + 1) + '</i><span><b>' + esc(x[0]) + '</b><small>' + esc(x[1]) + '</small></span></div>').join('') + '</div></div>',
      onSave: () => has() ? profile(true) : invite() });
  }
  function invite() {
    if (typeof accOn === 'function' && !accOn()) { closeSheet(true); toast(esc(L('Create your Aurora account first.', 'Nejdřív si založ účet v Auroře.'))); return; }
    openSheet({ title: L('Invite', 'Pozvánka'), cls: 'r7sheet t98sheet', right: L('Join', 'Přidat se'),
      body: '<div class="p7s t98s"><b class="t98h">' + esc(L('Enter your invite', 'Zadej pozvánku')) + '</b><input id="t98c" class="p8ta t98in" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" placeholder="' + esc(L('8 characters', '8 znaků')) + '">'
        + '<span class="p7note">' + esc(L('Team is in a closed test. The invite comes from the person who runs it.', 'Tým je v uzavřeném testu. Pozvánku dostaneš od toho, kdo ho vede.')) + '</span></div>',
      onSave: async () => {
        const code = (document.getElementById('t98c').value || '').trim(); if (code.length < 6) return toast(esc(L('Enter the invite.', 'Zadej pozvánku.')));
        try {
          const r = await fetch(URL0 + '/u/join', { method: 'POST', headers: { 'content-type': 'application/json' }, cache: 'no-store', body: JSON.stringify({ invite: code, login: (S.acc && S.acc.login) || '', name: (S.name || '').trim() }) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || !j.key) return toast(esc(r.status === 403 ? L('This invite is not valid.', 'Tahle pozvánka neplatí.') : L('The server is not reachable.', 'Server nejde.')));
          ST.key = j.key; ST.id = j.id; ST.plan = j.plan; keep(); try { haptic(); } catch (e) {} profile(true);
        } catch (e) { toast(esc(L('The server is not reachable.', 'Server nejde.'))); }
      } });
  }
  let tone = new Set();
  function profile(first) {
    const p = prof(); tone = new Set(p.tone || []);
    const f = (id, lab, ph, v) => '<label class="t98lb" for="' + id + '">' + esc(lab) + '</label><input id="' + id + '" class="p8ta t98in" maxlength="120" autocomplete="off" placeholder="' + esc(ph) + '" value="' + esc(v || '') + '">';
    openSheet({ title: L('Your profile', 'Tvůj profil'), cls: 'r7sheet t98sheet', right: first ? L('Continue', 'Pokračovat') : L('Save', 'Uložit'),
      body: '<div class="p7s t98s">' + (first ? step(1, L('Tell them what you do', 'Řekni jim, co děláš')) : '')
        + f('t98a', L('What you do', 'Co děláš'), L('e.g. design and short videos for small brands', 'např. grafika a krátká videa pro malé firmy'), p.what)
        + f('t98b', L('Who it is for', 'Pro koho'), L('e.g. cafés, studios, local labels', 'např. kavárny, studia, lokální značky'), p.who)
        + '<span class="t98lb">' + esc(L('How you sound', 'Jak mluvíš')) + '</span><div class="p7chips t83pick t98tone">' + TONES().map(t => '<button data-a="t98Tone" data-k="' + t[0] + '" class="' + (tone.has(t[0]) ? 'on' : '') + '" aria-pressed="' + tone.has(t[0]) + '">' + esc(t[1]) + '</button>').join('') + '</div>'
        + f('t98d', L('What to avoid', 'Čemu se vyhnout'), L('e.g. exclamation marks, buzzwords', 'např. vykřičníky, anglicismy'), p.avoid)
        + '<span class="p7note">' + esc(L('Saved with your Aurora data. It is sent only together with a task.', 'Uloží se k tvým datům v Auroře. Posílá se jen spolu s úkolem.')) + '</span></div>',
      onSave: () => {
        const g = id => (document.getElementById(id).value || '').trim().slice(0, 120), what = g('t98a');
        if (!what) return toast(esc(L('Write at least what you do.', 'Napiš aspoň, co děláš.')));
        S.teamProfile = { what, who: g('t98b'), tone: [...tone], avoid: g('t98d') }; save();
        if (first) members(true); else { closeSheet(true); toast(esc(L('Profile saved', 'Profil uložen'))); }
      } });
  }
  let pick = new Set();
  const memRow = m => '<button class="t98mc' + (pick.has(m.id) ? ' on' : '') + '" data-a="t98Pick" data-k="' + m.id + '" role="switch" aria-checked="' + pick.has(m.id) + '">' + av(m.id, 'lg') + '<span><b>' + esc(m.name) + '</b><small>' + esc(m.does) + '</small><em>„' + esc(m.ex[0]) + '“</em></span><i class="t98tg"></i></button>';
  function members(first) {
    pick = new Set(MEM().map(m => m.id).filter(id => !offMap()[id]));
    openSheet({ title: L('Team', 'Tým'), cls: 'r7sheet t98sheet', right: first ? L('Turn on', 'Zapnout') : L('Save', 'Uložit'),
      body: '<div class="p7s t98s">' + (first ? step(2, L('Pick your team', 'Vyber si tým')) : '') + '<div id="t98m">' + MEM().map(memRow).join('') + '</div>'
        + '<span class="t98lb">' + esc(L('Coming soon', 'Další brzy')) + '</span><div class="t98soon"><span>Finance</span><span>' + esc(L('Support', 'Podpora')) + '</span></div></div>',
      onSave: () => {
        if (!pick.size) return toast(esc(L('Pick at least one.', 'Vyber aspoň jednoho.')));
        S.teamOff = {}; MEM().forEach(m => { if (!pick.has(m.id)) S.teamOff[m.id] = true; else if (window.T83) T83.make(m.id); }); save();
        closeSheet(true);
        if (first) { if (window.T83) T83.setOn(true); try { haptic(); } catch (e) {} toast(esc(L('Team is on', 'Tým je zapnutý'))); try { if (V.settingsOpen) closeSettings(true); V.deckFilter = 'team'; go('spaces'); render(); } catch (e) { try { render(); } catch (e2) {} } }
        else { try { render(); } catch (e) {} toast(esc(L('Saved', 'Uloženo'))); }
      } });
  }
  function manage() {
    const c = window.T83 && T83.cloud ? T83.cloud() : null, left = window.T83 ? T83.left() : null, m = c && c.month && c.month.cap != null ? c.month : null;
    const use = m ? '<div class="t98use"><span>' + esc(L('This month', 'Tento měsíc')) + '</span><b>' + esc(m.left + ' ' + L('tasks left', plural(m.left, 'úkol zbývá', 'úkoly zbývají', 'úkolů zbývá'))) + '</b><div class="t98bar"><i style="width:' + Math.round(100 * m.used / Math.max(1, m.cap)) + '%"></i></div></div>'
      : '<div class="t98use"><span>' + esc(L('Today', 'Dnes')) + '</span><b>' + esc(left == null ? L('Connecting…', 'Připojuji…') : left + ' ' + L('tasks left', plural(left, 'úkol zbývá', 'úkoly zbývají', 'úkolů zbývá'))) + '</b></div>';
    const row = (a, t, s, red) => '<button class="t98r" data-a="' + a + '"><span><b' + (red ? ' class="red"' : '') + '>' + esc(t) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</span><i>›</i></button>';
    openSheet({ title: L('Team', 'Tým'), cls: 'r7sheet t98sheet', right: L('Done', 'Hotovo'),
      body: '<div class="p7s t98s">' + use + '<div class="t98grp">' + row('t98Members', L('Members', 'Členové'), MEM().filter(x => !offMap()[x.id]).map(x => x.name).join(', '))
        + row('t98Profile', L('Your profile', 'Tvůj profil'), prof().what || L('not filled in', 'nevyplněno')) + row('t98Forget', L('Clear team memory', 'Smazat deník týmu'), L('what the roles remember on the server', 'co si role pamatují na serveru')) + '</div>'
        + '<div class="t98grp">' + row('t98Off', L('Turn off Team', 'Vypnout tým'), '', true) + (ST.key ? row('t98Leave', L('Leave and delete my team data', 'Odejít a smazat moje data týmu'), '', true) : '') + '</div>'
        + '<span class="p7note">' + esc(L('With a task we send your profile and what you accepted or returned from that role. Nothing else.', 'S úkolem se posílá tvůj profil a co jsi té roli naposledy přijal nebo vrátil. Nic jiného.')) + '</span></div>',
      onSave: () => closeSheet(true) });
  }
  ACT.t98Open = () => { try { haptic(); } catch (e) {} if (isOn()) manage(); else if (has() && prof().what && S.cards.some(c => c.team)) { if (window.T83) T83.setOn(true); manage(); } else intro(); };
  ACT.t98Tone = el => { const k = el.dataset.k; if (tone.has(k)) tone.delete(k); else tone.add(k); el.classList.toggle('on', tone.has(k)); el.setAttribute('aria-pressed', tone.has(k)); };
  ACT.t98Pick = el => { const k = el.dataset.k; if (pick.has(k)) pick.delete(k); else pick.add(k); el.classList.toggle('on', pick.has(k)); el.setAttribute('aria-checked', pick.has(k)); try { haptic(); } catch (e) {} };
  ACT.t98Members = () => members(false);
  ACT.t98Profile = () => profile(false);
  ACT.t98Forget = async () => { try { await T83.api('/lab/team/forget', {}); toast(esc(L('Team memory cleared', 'Deník týmu smazán'))); } catch (e) { toast(esc(L('The server is not reachable.', 'Server nejde.'))); } };
  ACT.t98Off = () => { if (window.T83) T83.setOn(false); closeSheet(true); toast(esc(L('Team is off. Your results stay in the cards.', 'Tým je vypnutý. Výsledky zůstaly v kartách.'))); try { render(); } catch (e) {} };
  ACT.t98Leave = async () => {
    try { await T83.api('/u/leave', {}); } catch (e) { return toast(esc(L('The server is not reachable.', 'Server nejde.'))); }
    ST = {}; keep(); if (window.T83) T83.setOn(false); closeSheet(true); toast(esc(L('Your team data is deleted from the server.', 'Tvoje data týmu jsou ze serveru smazaná.'))); try { render(); } catch (e) {}
  };

  window.T98 = { img, av, owner, has, isOn, pack, verdict, examples, cloudRole, paint, state: () => ({ key: !!ST.key, plan: ST.plan || '' }) };
  setInterval(paint, 600);
})();
