/* Aurora Lab · v2082–83 · Tým z Aurory (test, only for Matej, off by default)
   Role cards (ordinary project / habit / monthly cards with a team role) get a panel: Call, Meeting, what the role is doing now,
   decisions for Matej (A/B) and the latest results. The call goes to the "aurora-connect" server, the Station on Matej's PC runs
   the role in Claude Code inside the vault, and the role reports back in four shapes: stav, výsledek, rozhodnutí, úkol.
   Tasks for Matej become ordinary steps in the role's card, so they show in Plán with "od <role>". Uses the address and key
   from "Claude · test". */
(function () {
  'use strict';
  if (window.T83) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const KEY = 'team83';
  const ROLES = [
    { r: 'vedouci', n: 'Vito', of: 'od Vita', type: 'project', color: '#6f5bd0', quick: ['Jak na tom jsme', 'Co je tento týden nejdůležitější'] },
    { r: 'finance', n: 'Finance', of: 'od Finance', type: 'month', color: '#2fa463', quick: ['Měsíční přehled', 'Propočet ceny', 'Kontrola nákladů na AI'] },
    { r: 'marketing', n: 'Momo', of: 'od Moma', type: 'project', color: '#5b7ff0', quick: ['Plán postů na týden', 'Texty na App Store'] },
    { r: 'podpora', n: 'Podpora', of: 'od Podpory', type: 'habit', color: '#d4537e', quick: ['Projdi zpětnou vazbu'] },
    { r: 'release', n: 'Release', of: 'od Release', type: 'project', color: '#c96442', quick: ['Co chybí do vydání'] },
    { r: 'pravo', n: 'Právo', of: 'od Práva', type: 'month', color: '#4f6475', quick: ['Co hlídat před App Store'] },
  ];
  const RB = r => ROLES.find(x => x.r === r);
  const rer = () => { try { render(); } catch (e) {} try { if (typeof DESK !== 'undefined' && DESK.on && typeof deskRender === 'function') deskRender(); } catch (e) {} };
  let ON = false, CALLS = [], LEFT = null, SEEN = 0, busy = false, last = 0, err = '', CLOUD = { on: false, roles: [], plan: '', month: null }; const OPEN = new Set();
  const URL0 = 'https://aurora-connect.keidaurora.workers.dev';   /* v2098: a person who joined the team has their own key and needs no address */
  const mine = () => { try { return JSON.parse(localStorage.getItem('team98') || '{}'); } catch (e) { return {}; } };
  /* v2099: on/off lives in the person's data, so it is the same on every device; the local copy is only the start value */
  const synced = () => typeof S !== 'undefined' && S && typeof S.teamOn === 'boolean' ? S.teamOn : null;
  function load() { try { ON = !!(JSON.parse(localStorage.getItem(KEY) || '{}').on); } catch (e) {} const s = synced(); if (s !== null) ON = s; }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify({ on: ON })); } catch (e) {} try { if (typeof S !== 'undefined' && S && S.teamOn !== ON) { S.teamOn = ON; save(); } } catch (e) {} try { pushState(); } catch (e) {} }
  function conn() {
    let o = { url: '', key: '' };
    try { const c = JSON.parse(localStorage.getItem('claude82') || '{}'); o = { url: String(c.url || '').trim().replace(/\/+$/, '').replace(/\/mcp\/.*$/, ''), key: c.key || '' }; } catch (e) {}
    if (o.url && o.key) return o;
    const m = mine(); return m.key ? { url: URL0, key: m.key } : o;
  }
  const ready = () => { const c = conn(); return ON && c.url && c.key; };
  async function req(path, body) {
    const c = conn();
    const r = await fetch(c.url + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'x-aurora-key': c.key }, body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) throw new Error('key'); if (!r.ok) { const e = new Error(j.message || ('http ' + r.status)); e.msg = j.message; throw e; } return j;
  }
  const roleCard = r => S.cards.find(c => c.team === r && !c.archived);
  const clip = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
  const okDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : null;
  const ago = ts => { const m = Math.max(0, Math.round((Date.now() - ts) / 60000)); return m < 1 ? L('now', 'teď') : m < 60 ? m + ' min' : Math.round(m / 60) + ' h'; };

  /* items from the team → into Aurora */
  const SEENK = 'team101seen', TSK = 'team101ts';
  const seenSet = () => { try { return new Set(JSON.parse(localStorage.getItem(SEENK) || '[]')); } catch (e) { return new Set(); } };
  const keepSeen = s => { try { localStorage.setItem(SEENK, JSON.stringify([...s].slice(-400))); } catch (e) {} };
  const myTs = () => { try { return +localStorage.getItem(TSK) || 0; } catch (e) { return 0; } };
  const setTs = t => { try { localStorage.setItem(TSK, String(t || 0)); } catch (e) {} };
  /* the switch, the profile and the chosen members live on the server with the key: the newest write wins on every device */
  async function pushState() { const c = conn(); if (!(c.url && c.key) || typeof S === 'undefined' || !S) return; try { const j = await req('/lab/team/state', { on: ON, off: S.teamOff || {}, profile: S.teamProfile || {}, notes: S.teamNotes || [] }); if (j && j.state) setTs(j.state.ts); } catch (e) {} }
  function takeState(st) {
    if (st === undefined) return;   /* an older server knows no state */
    if (!st) { if (ON && !myTs()) pushState(); return; }
    if (!(st.ts > myTs())) return; setTs(st.ts);
    const p = st.profile || {}; S.teamProfile = { what: p.what || '', who: p.who || '', tone: p.tone || [], avoid: p.avoid || '', city: p.city || '', focus: p.focus || '', load: p.load || '', when: p.when || [] }; if (Array.isArray(st.notes)) S.teamNotes = st.notes.slice(0, 8);
    S.teamOff = st.off || {}; if (st.on) (st.off && st.off.vedouci ? [] : ['vedouci']).concat(st.off && st.off.marketing ? [] : ['marketing']).forEach(r => { if (!roleCard(r) && window.T83) T83.make(r); });
    const was = ON; ON = !!st.on; S.teamOn = ON; try { localStorage.setItem(KEY, JSON.stringify({ on: ON })); } catch (e) {} save(); if (was !== ON) { try { render(); } catch (e) {} }
  }
  function apply(items) {
    let res = 0, dec = 0, task = 0, upd = 0; const toastRoles = new Set(), seen = seenSet();
    items.forEach(x => {
      const card = roleCard(x.role) || roleCard('vedouci'); if (!card) return;
      const tm = card.tm = card.tm || { res: [], dec: [] };
      if (x.kind === 'result') {
        const old = tm.res.find(r => r.id === x.id);   /* v2101: the server keeps results for every device, and tells what the other device did with them */
        if (old) { if (x.acc && !old.acc) { old.acc = x.acc; old.why = clip(x.why, 300); old.accAt = x.accAt || Date.now(); upd++; } return; }
        if (seen.has(x.id)) return; seen.add(x.id);
        tm.res.unshift({ id: x.id, title: clip(x.title, 60), lines: (x.lines || []).slice(0, 6).map(l => clip(l, 140)), vault: clip(x.vault, 120), ts: x.ts || Date.now(), acc: x.acc === 'ok' || x.acc === 'ret' ? x.acc : undefined, why: x.acc ? clip(x.why, 300) : undefined, sum: clip(x.sum, 200), next: clip(x.next, 160), from: clip(x.from, 40), fi: clip(x.fi, 40), parts: (Array.isArray(x.parts) ? x.parts : []).slice(0, 3).map(p => ({ h: clip(p && p.h, 40), l: ((p && p.l) || []).slice(0, 5).map(l => clip(l, 160)) })) }); tm.res = tm.res.slice(0, 8);
        if (x.acc) { upd++; return; } res++; toastRoles.add(x.role);
      } else if (x.kind === 'decision') {
        const od = tm.dec.find(d => d.id === x.id); if (od) { if (x.ans && !od.ans) { od.ans = clip(x.ans, 60); upd++; } return; }
        if (seen.has(x.id)) return; seen.add(x.id);
        tm.dec.unshift({ id: x.id, q: clip(x.q, 120), opts: (x.opts || []).slice(0, 3).map(o => clip(o, 60)), ts: x.ts || Date.now(), ans: x.ans ? clip(x.ans, 60) : null }); tm.dec = tm.dec.slice(0, 8);
        if (x.ans) { upd++; return; } dec++; toastRoles.add(x.role);
      } else if (x.kind === 'task') {
        if (S.items.some(i => i.tid === x.id) || seen.has(x.id)) return; seen.add(x.id);
        S.items.push({ id: uid(), tid: x.id, t: clip(x.t, 120), card: card.id, date: okDate(x.date) || T(), time: '', created: T(), src: 'team', role: x.role });
        task++; toastRoles.add(x.role);
      }
    });
    keepSeen(seen);
    if (!res && !dec && !task) { if (upd) { save(); rer(); } return; }
    save(); rer(); try { haptic(); } catch (e) {}
    const who = [...toastRoles].map(r => (RB(r) || {}).n || r).join(', ');
    const what = [res ? L('result', 'výsledek') : '', dec ? L(dec + ' to decide', dec === 1 ? '1 rozhodnutí' : dec + ' rozhodnutí') : '', task ? L(task + ' task', task === 1 ? '1 úkol' : task + ' úkoly') : ''].filter(Boolean).join(', ');
    toast('<i class="orb s" style="width:14px;height:14px;margin-right:8px;vertical-align:-2px"></i>' + esc(who + ': ' + what));
  }

  async function poll(force) {
    const cn = conn(); if (!(cn.url && cn.key) || busy || (document.hidden && !force) || typeof S === 'undefined' || !S || !S.cards) return;
    const running = CALLS.some(c => c.state === 'running' || c.state === 'queued');
    if (!force && Date.now() - last < (!ON ? 60000 : running ? 10000 : 30000)) return;
    busy = true; last = Date.now();
    try {
      const j = await req('/lab/team');
      CALLS = Array.isArray(j.calls) ? j.calls : []; LEFT = j.left; SEEN = j.station || 0;
      CLOUD = { known: true, on: !!j.cloud, roles: Array.isArray(j.cloudRoles) ? j.cloudRoles : [], plan: j.plan || '', month: j.month || null };
      takeState(j.state === undefined ? undefined : j.state);
      const items = Array.isArray(j.items) ? j.items : [];
      if (ON && items.length) apply(items);
      err = '';
    } catch (e) { err = e.message === 'key' ? 'key' : 'net'; }
    busy = false; paint(true);
  }

  async function call(body, okMsg) {
    try { if (body && body.role && CLOUD.on && CLOUD.roles.includes(body.role) && window.T98 && T98.pack) body = Object.assign({}, body, { pack: T98.pack(body.role, body.pack) });
      await req('/lab/team/call', body); toast(esc(okMsg)); try { haptic(); } catch (e) {} last = 0; await poll(true); }
    catch (e) { toast(esc(e.msg || (e.message === 'key' ? L('Wrong key.', 'Špatný klíč.') : L('The server is not reachable.', 'Server nejde.')))); }
  }

  /* the panel in a role card */
  function stationLine() {
    if (!SEEN) return L('The Station has not been seen yet. Start it on your PC.', 'Stanici jsem ještě neviděla. Spusť ji na PC.');
    return Date.now() - SEEN > 150000 ? L('The Station is asleep (', 'Stanice spí (') + ago(SEEN) + L('). The call will wait.', '). Volání počká.') : '';
  }
  function panel(card) {
    const R = RB(card.team) || { r: card.team, n: card.name, quick: [] };
    const mine = CALLS.filter(c => c.role === R.r || (c.kind === 'meeting' && card.team === 'vedouci')).slice(-3).reverse();
    const run = mine.find(c => c.state === 'running' || c.state === 'queued');
    const tm = card.tm || { res: [], dec: [] }; const open = (tm.dec || []).filter(d => !d.ans);
    let h = '<div class="t83 a2-in" style="--c:' + card.color + '"><div class="t83btn"><button class="t83p" data-a="t83Call" data-r="' + R.r + '">' + esc(L('Call', 'Zavolat')) + '</button><button data-a="t83Meet">' + esc(L('Meeting', 'Meeting')) + '</button>'
      + (LEFT != null ? '<span class="a2-t2">' + esc(L(LEFT + ' calls left today', 'dnes zbývá ' + LEFT)) + '</span>' : '') + '</div>';
    if (run) {
      const st = run.state === 'running' ? R.n + ' ' + L('is working', 'pracuje') + ' · ' + ago(run.startedAt || run.ts) : L('Waiting for the Station', 'Čeká na stanici');
      const sl = run.state === 'queued' ? stationLine() : '';
      h += '<div class="t83run"><i class="t83o"></i><span><b>' + esc(st) + '</b><small>' + esc(clip(run.text, 90)) + '</small>' + (run.progress && run.progress.length ? '<em>' + run.progress.slice(-3).map(p => '· ' + esc(p)).join('<br>') + '</em>' : '') + (sl ? '<em class="w">' + esc(sl) + '</em>' : '') + '</span></div>';
    } else {
      const bad = mine[0] && mine[0].state === 'error' && Date.now() - (mine[0].doneAt || 0) < 86400000 ? mine[0] : null;
      if (bad) h += '<div class="t83err">' + esc(L('Last call failed: ', 'Poslední volání selhalo: ') + clip(bad.err, 120)) + '</div>';
    }
    if (open.length) h += '<span class="t83sec">' + esc(L('For you · ', 'Pro tebe · ') + open.length) + '</span>' + open.map(d => '<div class="t83dec"><span class="t83k">' + esc(L('Decision', 'Rozhodnutí')) + '</span><b>' + esc(d.q) + '</b>'
      + d.opts.map((o, k) => '<button data-a="t83Ans" data-c="' + card.id + '" data-d="' + d.id + '" data-k="' + k + '"><i>' + 'ABC'[k] + '</i>' + esc(o) + '</button>').join('') + '</div>').join('');
    const res = (tm.res || []).slice(0, 4);
    if (res.length) h += '<span class="t83sec">' + esc(L('Results', 'Výsledky')) + '</span><div class="t83list">' + res.map(r => { const o = OPEN.has(r.id); return '<button class="t83row" data-a="t83Open" data-id="' + r.id + '" aria-expanded="' + o + '"><b>' + esc(r.title) + '</b><span>' + esc(dayShort(new Date(r.ts).toISOString().slice(0, 10))) + (o ? ' ⌃' : ' ›') + '</span></button>'
      + (o ? '<div class="t83body"><ul>' + r.lines.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>' + (r.vault ? '<span class="a2-t2">' + esc(r.vault) + '</span>' : '') + '<button data-a="t83Back" data-c="' + card.id + '" data-id="' + r.id + '">' + esc(L('Send back', 'Vrátit s poznámkou')) + '</button></div>' : ''); }).join('') + '</div>';
    if (!run && !open.length && !res.length) h += '<span class="a2-t2 t83empty">' + esc(L('Nothing yet. Call ' + R.n + ' and the result lands here.', 'Zatím nic. Zavolej ' + R.n + ' a výsledek přistane tady.')) + '</span>';
    return h + '</div>';
  }
  function paint(force) {
    try {
      /* v2100: the two members have names; cards made before that are renamed once */
      try { let ch = 0; S.cards.forEach(c => { if (c.team === 'vedouci' && (c.name === 'Vedoucí' || c.name === 'Lead')) { c.name = 'Vito'; ch++; } if (c.team === 'marketing' && c.name === 'Marketing') { c.name = 'Momo'; ch++; } }); if (ch) save(); } catch (e) {}
      { const s = synced(); if (s !== null && s !== ON) { ON = s; try { localStorage.setItem(KEY, JSON.stringify({ on: ON })); } catch (e) {} if (ON) { last = 0; poll(true); } try { render(); } catch (e) {} } }
      /* settings block */
      const st = document.getElementById('s-settings');
      if (st && V.settingsOpen && (V.settingsPage || 'main') === 'main') {
        const anchor = st.querySelector('.c82-set'), cur = st.querySelector('.t83-set'), hh = [ON, !!conn().key, S.cards.filter(c => c.team).length, lang()].join('|');
        if (cur) cur.remove();   /* v2099: the old test block is gone, Team lives in Add-ons */
      }
      /* role card */
      const card = V.card && cardById(V.card); const isT = !!(card && card.team && ON);
      if (document.body.classList.contains('t83c') !== isT) document.body.classList.toggle('t83c', isT);
      if (isT) {
        const head = document.querySelector('#s-card.on .a3cti, #desk .a3ctit'); const sc = head && head.parentElement; let p = sc && sc.querySelector('.t83');
        const html = panel(card);
        if (head && (!p || force || p.dataset.h !== String(html.length) + [...OPEN].join())) { if (p) p.remove(); head.insertAdjacentHTML('afterend', html); p = sc.querySelector('.t83'); if (p) p.dataset.h = String(html.length) + [...OPEN].join(); }
      }
      /* "od Finance" on team steps */
      document.querySelectorAll('[data-a="openItem"][data-id]:not([data-t83]),[data-a="toggle"][data-id]:not([data-t83])').forEach(el => { el.dataset.t83 = '1';
        const i = S.items.find(x => x.id === el.dataset.id); if (!i || i.src !== 'team') return; const R = RB(i.role); if (!R) return;
        let row = el; const want = String(i.t).toLowerCase(); for (let k = 0; k < 5 && row && !row.textContent.toLowerCase().includes(want); k++) row = row.parentElement;
        if (!row || row.querySelector('.t83b')) return;
        const t = row.querySelector('.v-rt') || [row, ...row.querySelectorAll('*')].filter(x => x.textContent.trim().toLowerCase() === want).pop();
        if (t) t.insertAdjacentHTML('beforeend', '<i class="t83b" style="--c:' + R.color + '"><i class="orb"></i>' + esc(R.of) + '</i>'); });
    } catch (e) { console.error(e); }
  }
  const setBlock = h => '<div class="p7setg t83-set" data-h="' + esc(h) + '"><div class="k7aih"><i class="px-orb s"></i><span><b>' + esc(L('Team · test', 'Tým · test')) + '</b><span class="a2-t2">' + esc(L('Only for you. Your PC runs the team in the vault.', 'Jen pro tebe. Tým běží na tvém PC ve vaultu.')) + '</span></span></div>'
    + '<button class="p7setr" data-a="t83Toggle" role="switch" aria-checked="' + ON + '"><span>' + esc(L('Team from Aurora', 'Tým z Aurory')) + '</span><span class="p7bd' + (ON ? ' px-on' : '') + '">' + esc(ON ? L('on', 'zapnuto') : L('off', 'vypnuto')) + '</span></button>'
    + (ON ? '<button class="p7setr" data-a="t83Make"><span>' + esc(L('Team cards', 'Karty týmu')) + '</span><span class="a2-t2">' + esc(S.cards.some(c => c.team) ? L('ready', 'hotové') + ' ›' : L('create 6', 'vytvořit 6') + ' ›') + '</span></button>' : '') + '</div>';

  ACT.t83Open = el => { const id = el.dataset.id; if (OPEN.has(id)) OPEN.delete(id); else OPEN.add(id); try { haptic(); } catch (e) {} paint(true); };
  ACT.t83Toggle = () => { ON = !ON; keep(); try { haptic(); } catch (e) {} paint(true); if (ON) { if (!conn().key) toast(esc(L('Set up Claude · test first (address and key).', 'Nejdřív nastav Claude · test (adresa a klíč).'))); else poll(true); } };
  ACT.t83Make = () => {
    let n = 0;
    ROLES.forEach((R, k) => { if (roleCard(R.r)) return; const c = { id: uid(), name: R.n, type: R.type, color: R.color, deadline: null, note: L('Team role. Call it from here.', 'Role týmu. Voláš ji odsud.'), created: T(), ms: [], team: R.r, tm: { res: [], dec: [] } }; if (R.type === 'habit') c.goal = 5; S.cards.push(c); n++; });
    save(); rer(); paint(true);
    toast(esc(n ? L(n + ' team cards in Spaces.', 'Ve Spaces je ' + n + ' karet týmu.') : L('The team cards are already there.', 'Karty týmu už tam jsou.')));
  };
  ACT.t83Call = el => {
    const R = RB(el.dataset.r); if (!R) return;
    openSheet({ title: L('Call ', 'Zavolat ') + R.n, cls: 'r7sheet', right: L('Call', 'Zavolat'),
      body: '<div class="p7s"><div class="p7chips">' + R.quick.map(q => '<button data-a="t83Q" data-q="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div>'
        + '<textarea id="t83t" class="p8ta" rows="4" placeholder="' + esc(L('What should they do?', 'Co má udělat?')) + '"></textarea>'
        + '<span class="p7note">' + esc(L('Your PC picks it up within half a minute. You can close Aurora.', 'Tvoje PC to zvedne do půl minuty. Auroru můžeš zavřít.')) + '</span></div>',
      onSave: () => { const v = (document.getElementById('t83t').value || '').trim(); if (!v) return toast(esc(L('Write what they should do.', 'Napiš, co má udělat.'))); closeSheet(true); call({ role: R.r, text: v }, L('Called ', 'Zavoláno: ') + R.n); } });
  };
  ACT.t83Q = el => { const t = document.getElementById('t83t'); if (t) { t.value = el.dataset.q; t.focus(); } };
  let pick = new Set(['finance', 'marketing']);
  ACT.t83Meet = () => {
    const chips = () => ROLES.filter(R => R.r !== 'vedouci').map(R => '<button data-a="t83Pick" data-r="' + R.r + '" aria-pressed="' + pick.has(R.r) + '" class="' + (pick.has(R.r) ? 'on' : '') + '">' + esc(R.n) + '</button>').join('');
    openSheet({ title: L('Meeting', 'Svolat meeting'), cls: 'r7sheet', right: L('Call', 'Svolat'),
      body: '<div class="p7s"><div class="p7chips t83pick">' + chips() + '</div><textarea id="t83m" class="p8ta" rows="4" placeholder="' + esc(L('The question for the meeting', 'Otázka pro meeting')) + '"></textarea><span class="p7note">' + esc(L('The lead runs it, two rounds, minutes in the vault.', 'Vedoucí řídí, dvě kola, zápis do vaultu.')) + '</span></div>',
      onSave: () => { const v = (document.getElementById('t83m').value || '').trim(); if (!v) return toast(esc(L('Write the question.', 'Napiš otázku.'))); if (!pick.size) return toast(esc(L('Pick at least one role.', 'Vyber aspoň jednu roli.'))); closeSheet(true); call({ roles: [...pick], text: v }, L('Meeting called', 'Meeting svolán')); } });
  };
  ACT.t83Pick = el => { const r = el.dataset.r; if (pick.has(r)) pick.delete(r); else pick.add(r); el.classList.toggle('on', pick.has(r)); el.setAttribute('aria-pressed', pick.has(r)); };
  ACT.t83Ans = async el => {
    const card = cardById(el.dataset.c); const d = card && card.tm && card.tm.dec.find(x => x.id === el.dataset.d); if (!d || d.ans) return;
    const choice = d.opts[+el.dataset.k]; if (!choice) return;
    try { await req('/lab/team/answer', { q: d.q, choice, role: card.team }); d.ans = choice; d.at = Date.now(); save(); paint(true); try { haptic(); } catch (e) {} toast(esc(L('Sent: ', 'Posláno: ') + choice + L('. The lead writes it down.', '. Vedoucí to zapíše.'))); last = 0; poll(true); }
    catch (e) { toast(esc(L('The server is not reachable.', 'Server nejde.'))); }
  };
  ACT.t83Back = el => {
    const card = cardById(el.dataset.c); const r = card && card.tm && card.tm.res.find(x => x.id === el.dataset.id); if (!r) return;
    openSheet({ title: L('Send back', 'Vrátit s poznámkou'), cls: 'r7sheet', right: L('Send', 'Poslat'),
      body: '<div class="p7s"><div class="p7ans q"><b>' + esc(r.title) + '</b></div><textarea id="t83b" class="p8ta" rows="4" placeholder="' + esc(L('What is wrong?', 'Co nesedí?')) + '"></textarea></div>',
      onSave: () => { const v = (document.getElementById('t83b').value || '').trim(); if (!v) return toast(esc(L('Write what is wrong.', 'Napiš, co nesedí.'))); closeSheet(true); call({ role: card.team, text: 'Matej vrací „' + r.title + '“: ' + v + ' Oprav to a zapiš do Co Matej opravil.' }, L('Sent back', 'Vráceno')); } });
  };

  (window.SETTLE = window.SETTLE || {}).team83 = () => paint(false); 
  window.T83 = { poll, apply, call: (b, m) => call(b, m), roles: ROLES, calls: () => CALLS.slice(), left: () => LEFT, seen: () => SEEN, panel: c => panel(c), stationLine, state: () => ({ on: ON, calls: CALLS.length, err }), cloud: () => CLOUD, pushState: () => pushState(), api: (p, b) => req(p, b), has: () => { const c = conn(); return !!(c.url && c.key); }, setOn: v => { ON = !!v; keep(); paint(true); if (ON) { last = 0; poll(true); } },
    make: r => { const R = RB(r); if (!R || roleCard(R.r)) return roleCard(r); const c = { id: uid(), name: R.n, type: R.type, color: R.color, deadline: null, note: L('Team role. Give it a task from Team.', 'Role týmu. Úkol jí zadáš v Týmu.'), created: T(), ms: [], team: R.r, tm: { res: [], dec: [] } }; if (R.type === 'habit') c.goal = 5; S.cards.push(c); save(); return c; }, reload: () => { load(); paint(true); }, _set: (c, l, s) => { CALLS = c; LEFT = l; SEEN = s; paint(true); } };
  function start() {
    if (typeof S === 'undefined' || !S || !S.cards || typeof ACT === 'undefined' || !window.C82) return setTimeout(start, 250);
    load(); paint(true); let t = 0;
    try { new MutationObserver(() => { if (t) return; t = setTimeout(() => { t = 0; paint(false); }, 140); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
    setInterval(() => poll(), 10000); setTimeout(() => poll(true), 2500);
  }
  start();
})();
