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
    { id: 'vedouci', name: 'Vito', role: L('lead', 'vedoucí'), does: L('Plans, pushes back, delegates', 'Řídí, kritizuje, deleguje'), ex: [L('Plan my open work for this week', 'Rozplánuj mi rozdělané na tento týden'), L('What is stuck on my cards?', 'Co na mých kartách stojí?')] },
    { id: 'marketing', name: 'Momo', role: 'marketing', does: L('Copy, content, ideas', 'Texty, obsah, nápady'), ex: [L('Write my Instagram bio, 3 options', 'Napiš mi bio na Instagram, 3 varianty'), L('3 post ideas from what I finished', '3 nápady na posty z toho, co mám hotové')] }
  ];
  const TONES = () => [['short', L('Short', 'Krátce')], ['expert', L('Expert', 'Odborně')], ['cheeky', L('A bit cheeky', 'Trochu drze')], ['formal', L('Formal', 'Formálně')]];
  let ST = {}; try { ST = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { ST = {}; }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} };
  const owner = () => { try { const c = JSON.parse(localStorage.getItem('claude82') || '{}'); return !!(c.url && c.key); } catch (e) { return false; } };
  const has = () => owner() || !!ST.key;
  const isOn = () => !!(window.T83 && T83.state().on && has());
  const img = r => IMG[r] || '';
  /* v2099: four faces per member; Lead has no smile, Marketing has no shocked one */
  const FACE = { vedouci: { idle: 'idle', work: 'work', wait: 'wait', bad: 'bad', ok: 'idle' }, marketing: { idle: 'idle', work: 'work', wait: 'wait', bad: 'work', ok: 'ok' } };
  const face = (r, mood) => 'img/team/' + r + '-' + ((FACE[r] || {})[mood || 'idle'] || 'idle') + '.webp';
  const av = (r, cls, mood) => '<span class="t92av t98av ' + (cls || '') + '">' + (window.M100 ? M100.html(r, mood) : '<img src="' + face(r, mood) + '" alt="" draggable="false">') + '</span>';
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
    const WN = { morning: 'ráno', day: 'přes den', evening: 'večer', weekend: 'o víkendu' }, LD = { low: 'málo, 1 až 2 věci', mid: 'středně, 2 až 3 věci', high: 'hodně, 4 a víc věcí' };
    if (p.city) profile.push('Město: ' + p.city); if ((p.when || []).length) profile.push('Pracuje: ' + p.when.map(k => WN[k]).filter(Boolean).join(', '));
    if (LD[p.load]) profile.push('Za den zvládne: ' + LD[p.load]); if (p.focus) profile.push('Teď řeší hlavně: ' + p.focus);
    const card = S.cards.find(c => c.team === role && !c.archived), res = (card && card.tm && card.tm.res) || [];
    return Object.assign({ today: T(), profile,
      accepted: res.filter(r => r.acc === 'ok').slice(0, 3).map(r => r.title + ': ' + (r.lines || []).slice(0, 2).join(' / ')),
      returned: res.filter(r => r.acc === 'ret').slice(0, 3).map(r => r.title + (r.why ? ' — ' + r.why : '')), notes: (S.teamNotes || []).slice(0, 8) }, extra || {});
  }
  const verdict = (role, ok, title, why, id) => { try { if (window.T83 && T83.has()) T83.api('/lab/team/verdict', { role, ok: !!ok, title: title || '', why: why || '', id: id || '' }).catch(() => {}); } catch (e) {} };
  const examples = () => { const out = []; MEM().forEach(m => out.push({ role: m.id, text: m.ex[0] })); MEM().forEach(m => out.push({ role: m.id, text: m.ex[1] })); return out; };

  /* ---------- sheets: meet the team → invite (only without a key) → profile → members ---------- */
  const step = (n, t) => '<span class="t98k">' + esc(L('Step ' + n + ' of 2', 'Krok ' + n + ' ze 2')) + '</span><b class="t98h">' + esc(t) + '</b>';
  const li = (n, a, b) => '<div class="t98li"><i>' + n + '</i><span><b>' + esc(a) + '</b><small>' + esc(b) + '</small></span></div>';
  const WHY = () => [[L('Give a task in one sentence', 'Zadáš úkol jednou větou'), L('in Team, later from any card', 'v Týmu, později z každé karty')], [L('They work in the cloud', 'Odvedou práci v cloudu'), L('you can close the app', 'appku můžeš zavřít')], [L('Accept it or send it back', 'Přijmeš, nebo vrátíš'), L('nothing is added on its own', 'nic se nepřidá samo')]];
  function intro() { if (window.M100 && M100.onboard) return M100.onboard(() => has() ? profile(true) : invite()); return intro0(); }
  function intro0() {
    openSheet({ title: L('Team', 'Tým'), cls: 'r7sheet t98sheet', right: L('Continue', 'Pokračovat'),
      body: '<div class="p7s t98s"><b class="t98h c">' + esc(L('The people you were missing', 'Lidi, co ti chyběli')) + '</b>'
        + MEM().map((m, i) => '<div class="t98who">' + av(m.id, 'lg', i ? 'ok' : 'idle') + '<span><b>' + esc(m.name) + '</b><small>' + esc(m.id === 'vedouci' ? L('Plans your week, tells you what is weak, hands work on.', 'Naplánuje týden, řekne, co je slabé, a předá práci dál.') : L('Writes copy, post ideas and content from what you did.', 'Píše texty, nápady na posty a obsah z toho, co jsi udělal.')) + '</small></span></div>').join('') + '</div>',
      onSave: () => intro2() });
  }
  function intro2() {
    openSheet({ title: L('Team', 'Tým'), cls: 'r7sheet t98sheet', right: L('Continue', 'Pokračovat'),
      body: '<div class="p7s t98s"><b class="t98h">' + esc(L('How you use it', 'Jak ho použiješ')) + '</b><div class="t98list">' + WHY().map((x, i) => li(i + 1, x[0], x[1])).join('') + '</div>'
        + '<b class="t98h2">' + esc(L('What they see', 'Co o tobě vidí')) + '</b><span class="p7note">' + esc(L('Your short profile and what you last accepted or returned from that member. Not your cards, not your notes, no amounts.', 'Tvůj krátký profil a co jsi tomu členovi naposledy přijal nebo vrátil. Ne tvoje karty, ne poznámky, žádné částky.')) + '</span></div>',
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
  let tone = new Set(), when = new Set(), load = '';
  function profile(first) {
    const p = prof(); tone = new Set(p.tone || []); when = new Set(p.when || []); load = p.load || '';
    const chips = (act, arr, has) => '<div class="p7chips t83pick">' + arr.map(t => '<button data-a="' + act + '" data-k="' + t[0] + '" class="' + (has(t[0]) ? 'on' : '') + '" aria-pressed="' + has(t[0]) + '">' + esc(t[1]) + '</button>').join('') + '</div>';
    const f = (id, lab, ph, v) => '<label class="t98lb" for="' + id + '">' + esc(lab) + '</label><input id="' + id + '" class="p8ta t98in" maxlength="120" autocomplete="off" placeholder="' + esc(ph) + '" value="' + esc(v || '') + '">';
    openSheet({ title: L('Your profile', 'Tvůj profil'), cls: 'r7sheet t98sheet', right: first ? L('Continue', 'Pokračovat') : L('Save', 'Uložit'),
      body: '<div class="p7s t98s">' + (first ? step(1, L('Tell them what you do', 'Řekni jim, co děláš')) : '')
        + f('t98a', L('What you do', 'Co děláš'), L('e.g. design and short videos for small brands', 'např. grafika a krátká videa pro malé firmy'), p.what)
        + f('t98b', L('Who it is for', 'Pro koho'), L('e.g. cafés, studios, local labels', 'např. kavárny, studia, lokální značky'), p.who)
        + '<span class="t98lb">' + esc(L('How you sound', 'Jak mluvíš')) + '</span><div class="p7chips t83pick t98tone">' + TONES().map(t => '<button data-a="t98Tone" data-k="' + t[0] + '" class="' + (tone.has(t[0]) ? 'on' : '') + '" aria-pressed="' + tone.has(t[0]) + '">' + esc(t[1]) + '</button>').join('') + '</div>'
        + f('t98d', L('What to avoid', 'Čemu se vyhnout'), L('e.g. exclamation marks, buzzwords', 'např. vykřičníky, anglicismy'), p.avoid)
        + (first ? '' : f('t98c2', L('City', 'Město'), L('so Astro can name the nearest shop', 'aby Astro uměl říct nejbližší obchod'), p.city)
          + '<span class="t98lb">' + esc(L('When you work', 'Kdy pracuješ')) + '</span>' + chips('t98When', [['morning', L('Morning', 'Ráno')], ['day', L('Daytime', 'Přes den')], ['evening', L('Evening', 'Večer')], ['weekend', L('Weekends', 'Víkendy')]], k => when.has(k))
          + '<span class="t98lb">' + esc(L('How much fits in a day', 'Kolik zvládneš za den')) + '</span>' + chips('t98Load', [['low', L('A little', 'Málo')], ['mid', L('Medium', 'Středně')], ['high', L('A lot', 'Hodně')]], k => load === k)
          + f('t98f', L('What matters most right now', 'Co teď řešíš hlavně'), L('one sentence', 'jedna věta'), p.focus))
        + '<span class="p7note">' + esc(L('All optional except the first line. Saved with your account, sent only together with a task. No address, no birth date, no money.', 'Vše kromě prvního řádku je nepovinné. Uloží se k tvému účtu, posílá se jen spolu s úkolem. Žádná adresa, datum narození ani peníze.')) + '</span>'
        + (first ? '' : '<div class="t98grp"><button class="t98r" data-a="t98Export"><span><b>' + esc(L('Export my data', 'Exportovat moje data')) + '</b><small>' + esc(L('profile, notebook and team results as a file', 'profil, zápisník a výsledky party jako soubor')) + '</small></span><i>›</i></button><button class="t98r" data-a="t98ProfDel"><span><b class="red">' + esc(L('Delete my profile', 'Smazat můj profil')) + '</b><small>' + esc(L('here and on the server', 'tady i na serveru')) + '</small></span><i>›</i></button></div>') + '</div>',
      onSave: () => {
        const g = id => (document.getElementById(id).value || '').trim().slice(0, 120), what = g('t98a');
        if (!what) return toast(esc(L('Write at least what you do.', 'Napiš aspoň, co děláš.')));
        const o = prof(); S.teamProfile = { what, who: g('t98b'), tone: [...tone], avoid: g('t98d'), city: first ? (o.city || '') : g('t98c2').slice(0, 40), focus: first ? (o.focus || '') : g('t98f'), when: first ? (o.when || []) : [...when], load: first ? (o.load || '') : load }; save(); try { T83.pushState(); } catch (e) {}
        if (first) members(true); else { closeSheet(true); toast(esc(L('Profile saved', 'Profil uložen'))); }
      } });
  }
  let pick = new Set();
  const memRow = m => '<button class="t98mc' + (pick.has(m.id) ? ' on' : '') + '" data-a="t98Pick" data-k="' + m.id + '" role="switch" aria-checked="' + pick.has(m.id) + '">' + av(m.id, 'lg') + '<span><b>' + esc(m.name + ' · ' + m.role) + '</b><small>' + esc(m.does) + '</small><em>„' + esc(m.ex[0]) + '“</em></span><i class="t98tg"></i></button>';
  function members(first) {
    pick = new Set(MEM().map(m => m.id).filter(id => !offMap()[id]));
    openSheet({ title: L('Team', 'Tým'), cls: 'r7sheet t98sheet', right: first ? L('Turn on', 'Zapnout') : L('Save', 'Uložit'),
      body: '<div class="p7s t98s">' + (first ? step(2, L('Pick your team', 'Vyber si tým')) : '') + '<div id="t98m">' + MEM().map(memRow).join('') + '</div>'
        + '<span class="t98lb">' + esc(L('Coming soon', 'Další brzy')) + '</span><div class="t98soon"><span>Finance</span><span>' + esc(L('Support', 'Podpora')) + '</span></div></div>',
      onSave: () => {
        if (!pick.size) return toast(esc(L('Pick at least one.', 'Vyber aspoň jednoho.')));
        S.teamOff = {}; MEM().forEach(m => { if (!pick.has(m.id)) S.teamOff[m.id] = true; else if (window.T83) T83.make(m.id); }); save();
        closeSheet(true);
        if (first) { if (window.T83) T83.setOn(true); try { haptic(); } catch (e) {} try { if (V.settingsOpen) closeSettings(true); V.deckFilter = 'team'; go('spaces'); render(); } catch (e) { try { render(); } catch (e2) {} }
          /* the first task for real: the sheet opens filled in, one tap sends it */
          setTimeout(() => { try { const m = MEM().find(x => pick.has(x.id)), c = m && S.cards.find(k => k.team === m.id); if (c && ACT.t97Task) { ACT.t97Task({ dataset: { w: c.id, x: m.ex[0] } }); toast(esc(L('Team is on. Send your first task.', 'Tým je zapnutý. Pošli první úkol.'))); } } catch (e) {} }, 900); }
        else { try { T83.pushState(); } catch (e) {} try { render(); } catch (e) {} toast(esc(L('Saved', 'Uloženo'))); }
      } });
  }
  function manage() {
    const c = window.T83 && T83.cloud ? T83.cloud() : null, left = window.T83 ? T83.left() : null, m = c && c.month && c.month.cap != null ? c.month : null;
    const use = m ? '<div class="t98use"><span>' + esc(L('This month', 'Tento měsíc')) + '</span><b>' + esc(m.left + ' ' + L('tasks left', plural(m.left, 'úkol zbývá', 'úkoly zbývají', 'úkolů zbývá'))) + '</b><div class="t98bar"><i style="width:' + Math.round(100 * m.used / Math.max(1, m.cap)) + '%"></i></div></div>'
      : '<div class="t98use"><span>' + esc(L('Today', 'Dnes')) + '</span><b>' + esc(left == null ? L('Connecting…', 'Připojuji…') : left + ' ' + L('tasks left', plural(left, 'úkol zbývá', 'úkoly zbývají', 'úkolů zbývá'))) + '</b></div>';
    const row = (a, t, s, red) => '<button class="t98r" data-a="' + a + '"><span><b' + (red ? ' class="red"' : '') + '>' + esc(t) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</span><i>›</i></button>';
    openSheet({ title: L('Crew', 'Parta'), cls: 'r7sheet t98sheet', right: L('Done', 'Hotovo'),
      body: '<div class="p7s t98s">' + (window.M100 && M100.fig ? '<div class="t98meet sm u105cast">' + M100.fig('vedouci') + M100.fig('astro') + M100.fig('marketing') + '</div>' : '<div class="t98meet sm">' + av('vedouci', 'lg') + av('marketing', 'lg') + '</div>') + use + '<span class="t98lb">' + esc(L('What it is for', 'K čemu to je')) + '</span><div class="t98list">' + WHY().map((x, i) => li(i + 1, x[0], x[1])).join('') + '</div><div class="t98grp">' + row('t98How', L('How it works', 'Jak to funguje'), L('five short cards', 'pět krátkých karet')) + row('t98Members', L('Members', 'Členové'), MEM().filter(x => !offMap()[x.id]).map(x => x.name).join(', '))
        + row('t98Profile', L('Your profile', 'Tvůj profil'), prof().what || L('not filled in', 'nevyplněno')) + row('t98Notes', L('Team notebook', 'Zápisník party'), (S.teamNotes || []).length ? (S.teamNotes.length + ' ' + L('rules', plural(S.teamNotes.length, 'pravidlo', 'pravidla', 'pravidel'))) : L('rules that always apply', 'pravidla, která platí vždy')) + row('t98Forget', L('Clear team memory', 'Smazat deník týmu'), L('what the roles remember on the server', 'co si role pamatují na serveru')) + '</div>'
        + '<div class="t98grp">' + row('t98Reset', L('Start over', 'Začít znovu'), L('removes every old role and its results', 'smaže všechny staré role i jejich výsledky'), true) + row('t98Off', L('Turn off Team', 'Vypnout tým'), L('on all your devices', 'na všech tvých zařízeních'), true) + (ST.key ? row('t98Leave', L('Leave and delete my team data', 'Odejít a smazat moje data týmu'), '', true) : '') + '</div>'
        + '<span class="p7note">' + esc(L('With a task we send your profile and what you accepted or returned from that role. Nothing else.', 'S úkolem se posílá tvůj profil a co jsi té roli naposledy přijal nebo vrátil. Nic jiného.')) + '</span></div>',
      onSave: () => closeSheet(true) });
  }
  ACT.t98Open = () => { try { haptic(); } catch (e) {} if (isOn()) manage(); else intro(); };   /* v2100: adding the team always starts with the five cards */
  ACT.t98Tone = el => { const k = el.dataset.k; if (tone.has(k)) tone.delete(k); else tone.add(k); el.classList.toggle('on', tone.has(k)); el.setAttribute('aria-pressed', tone.has(k)); };
  ACT.t98Pick = el => { const k = el.dataset.k; if (pick.has(k)) pick.delete(k); else pick.add(k); el.classList.toggle('on', pick.has(k)); el.setAttribute('aria-checked', pick.has(k)); try { haptic(); } catch (e) {} };
  ACT.t98When = el => { const k = el.dataset.k; if (when.has(k)) when.delete(k); else when.add(k); el.classList.toggle('on', when.has(k)); el.setAttribute('aria-pressed', when.has(k)); };
  ACT.t98Load = el => { load = load === el.dataset.k ? '' : el.dataset.k; el.parentElement.querySelectorAll('button').forEach(b => { const on = b.dataset.k === load; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
  ACT.t98ProfDel = () => { S.teamProfile = {}; S.teamNotes = []; save(); try { T83.pushState(); } catch (e) {} closeSheet(true); toast(esc(L('Profile and notebook deleted', 'Profil a zápisník smazány'))); };
  ACT.t98Export = () => {
    const data = { exported: new Date().toISOString(), profile: prof(), notebook: S.teamNotes || [], members: MEM().filter(m => !offMap()[m.id]).map(m => m.name), results: S.cards.filter(c => c.team).flatMap(c => ((c.tm && c.tm.res) || []).map(r => ({ from: c.name, title: r.title, summary: r.sum || '', parts: r.parts || [], lines: r.lines || [], next: r.next || '', verdict: r.acc || '', why: r.why || '' }))) };
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = 'aurora-parta-' + T() + '.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast(esc(L('File saved', 'Soubor uložen'))); } catch (e) { toast(esc(L('Export did not work here.', 'Export tady nejde.'))); }
  };
  const note = t => { t = String(t || '').replace(/\s+/g, ' ').trim().slice(0, 120); if (!t) return; S.teamNotes = (S.teamNotes || []).filter(x => x !== t).concat([t]).slice(-8); save(); try { T83.pushState(); } catch (e) {} toast(esc(L('In the notebook', 'V zápisníku'))); };
  ACT.t98Notes = () => openSheet({ title: L('Team notebook', 'Zápisník party'), cls: 'r7sheet t98sheet', right: L('Save', 'Uložit'),
    body: '<div class="p7s t98s"><b class="t98h">' + esc(L('Rules that always apply', 'Pravidla, která platí vždy')) + '</b><textarea id="t98n" class="p8ta" rows="8" maxlength="1000" placeholder="' + esc(L('One rule per line, up to 8.\nNo exclamation marks\nClients are small local firms', 'Jedno pravidlo na řádek, nejvýš 8.\nBez vykřičníků\nKlienti jsou malé místní firmy')) + '">' + esc((S.teamNotes || []).join('\n')) + '</textarea><span class="p7note">' + esc(L('Sent with every task to Vito and Momo. No amounts, no passwords.', 'Posílá se s každým úkolem Vitovi a Momovi. Žádné částky ani hesla.')) + '</span></div>',
    onSave: () => { S.teamNotes = (document.getElementById('t98n').value || '').split('\n').map(x => x.replace(/\s+/g, ' ').trim().slice(0, 120)).filter(Boolean).slice(0, 8); save(); try { T83.pushState(); } catch (e) {} closeSheet(true); toast(esc(L('Notebook saved', 'Zápisník uložen'))); } });
  ACT.t98How = () => window.M100 && M100.onboard(() => closeSheet(true), true);
  ACT.t98Members = () => members(false);
  ACT.t98Profile = () => profile(false);
  ACT.t98Forget = async () => { try { await T83.api('/lab/team/forget', {}); toast(esc(L('Team memory cleared', 'Deník týmu smazán'))); } catch (e) { toast(esc(L('The server is not reachable.', 'Server nejde.'))); } };
  ACT.t98Reset = () => {
    const old = S.cards.filter(c => c.team), n = old.length;
    openSheet({ title: L('Start over', 'Začít znovu'), cls: 'r7sheet t98sheet', right: L('Delete and start', 'Smazat a začít'),
      body: '<div class="p7s t98s"><b class="t98h">' + esc(L('Delete ' + n + ' team roles?', 'Smazat ' + n + ' ' + plural(n, 'roli týmu', 'role týmu', 'rolí týmu') + '?')) + '</b><span class="p7note">' + esc(L('Their results, decisions and team tasks go with them. Lead and Marketing are created fresh. This cannot be undone.', 'S nimi zmizí jejich výsledky, rozhodnutí a úkoly týmu. Vito a Momo se založí nanovo. Nejde to vrátit.')) + '</span></div>',
      onSave: () => {
        const ids = new Set(old.map(c => c.id));
        S.cards = S.cards.filter(c => !ids.has(c.id)); S.items = S.items.filter(i => !ids.has(i.card) && i.src !== 'team'); S.moments = S.moments.filter(m => !ids.has(m.card));
        S.teamOff = {}; save(); MEM().forEach(m => window.T83 && T83.make(m.id)); if (window.T83) T83.setOn(true);
        try { T83.api('/lab/team/forget', { all: true }).catch(() => {}); T83.pushState(); } catch (e) {}
        closeSheet(true); toast(esc(L('Fresh team: Vito and Momo', 'Nový tým: Vito a Momo'))); try { render(); } catch (e) {}
      } });
  };
  ACT.t98Off = () => { if (window.T83) T83.setOn(false); closeSheet(true); toast(esc(L('Team is off on all devices. Results stay saved.', 'Tým je vypnutý na všech zařízeních.'))); try { render(); } catch (e) {} };
  ACT.t98Leave = async () => {
    try { await T83.api('/u/leave', {}); } catch (e) { return toast(esc(L('The server is not reachable.', 'Server nejde.'))); }
    ST = {}; keep(); if (window.T83) T83.setOn(false); closeSheet(true); toast(esc(L('Your team data is deleted from the server.', 'Tvoje data týmu jsou ze serveru smazaná.'))); try { render(); } catch (e) {}
  };

  window.T98 = { img, av, duo, mem: MEM, note, owner, has, isOn, pack, verdict, examples, cloudRole, state: () => ({ key: !!ST.key, plan: ST.plan || '' }) };
})();
