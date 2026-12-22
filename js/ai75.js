/* Aurora Lab · v2075 · the AI layer of the orb
   Everything here talks to the link reader (v6+) and only lights up when the reader says it can do it.
   Nothing is applied by itself: every answer is a preview the person confirms. Money never leaves the phone. */
(function () {
  'use strict';
  if (window.A75) return;
  const A = window.A75 = {};
  const cs = () => lang() === 'cs';
  const L = (en, cz) => cs() ? cz : en;
  const X = () => window.LABX || {};
  const on = () => !!(window.O74 && O74.on && O74.on());
  const cfg = () => { try { return X().askCfg ? X().askCfg() : { pin: '' }; } catch (e) { return { pin: '' }; } };
  const orb = cls => '<span class="k7orb ' + (cls || '') + '"></span>';
  const rer = () => { try { render(); } catch (e) {} try { if (typeof DESK !== 'undefined' && DESK.on && typeof deskRender === 'function') deskRender(); } catch (e) {} };
  const sheet = (title, body, o) => { o = o || {}; openSheet({ title, right: o.right || '', cls: 'r7sheet', body: '<div class="p7s p8s"' + (o.k ? ' data-k="' + o.k + '"' : '') + '>' + body + '</div>', mount: o.mount, onSave: o.onSave }); };
  const AIN = () => '<span class="p7note">' + esc(L('Written by AI from what you see here. Check it before you use it.', 'Napsala AI z toho, co tu vidíš. Než to použiješ, zkontroluj to.')) + '</span>';
  const COLORS = ['#6f8cf0', '#3fc483', '#f2577a', '#e0843a', '#5fb2d4', '#9a83f6'];

  /* ---------- what the reader can do ---------- */
  let FEATS = null, PINGED = 0;
  try { const c = JSON.parse(sessionStorage.getItem('a75feats') || 'null'); if (c && Date.now() - c.at < 6e5) { FEATS = c.f; PINGED = c.at; } } catch (e) {}
  async function ping(force) {
    if (!force && Date.now() - PINGED < 6e5) return FEATS; PINGED = Date.now();
    try { const j = await (await fetch(X().srcBase() + '/ping', { cache: 'no-store' })).json(); FEATS = j && j.ok && j.v >= 6 && Array.isArray(j.ai) ? j.ai : []; }
    catch (e) { FEATS = FEATS || []; }
    try { sessionStorage.setItem('a75feats', JSON.stringify({ at: PINGED, f: FEATS })); } catch (e) {}
    setTimeout(decorate, 30); return FEATS;
  }
  const can = f => on() && !!cfg().pin && !!FEATS && FEATS.includes(f);
  A.can = can;
  /* v2088: the card mirror asks for the same counted facts in human words */
  A.say = (kind, counted) => call('/say', { kind, facts: { counted: String(counted || '').slice(0, 3000) } });
  const errText = (j, st) => j && j.error === 'limit' ? L('Today’s AI limit is used up (' + j.limit + '). Everything else works, it resets tomorrow.', 'Dnešní AI limit je vyčerpaný (' + j.limit + '). Všechno ostatní funguje, zítra se obnoví.')
    : j && j.error === 'pin' ? L('Wrong PIN, check Settings → Link reader.', 'Špatný PIN, zkontroluj Nastavení → Čtečka odkazů.')
    : j && j.error === 'unsupported' ? L('This service does not let anyone read its pages.', 'Tahle služba nedovolí své stránky číst.')
    : j && (j.error === 'empty' || j.error === 'notfound') ? L('There is nothing to read at that link.', 'Na tom odkazu není co číst.')
    : j && j.error === 'big' ? L('That is too big to send.', 'To je moc velké na odeslání.')
    : st ? L('It did not work this time. Try again in a moment.', 'Tentokrát to nevyšlo. Zkus to za chvíli znovu.') : L('The link reader is not reachable.', 'Čtečka odkazů není dostupná.');
  async function call(path, body, raw) {
    /* v2080: the subscription test may say no before the reader is asked */
    try { const no = window.PLUS && PLUS.block(path); if (no) return { err: no }; } catch (e) {}
    const c = cfg(); let r, j = null;
    try { r = await fetch(X().srcBase() + path, { method: 'POST', headers: Object.assign({ 'content-type': raw ? raw.type : 'text/plain', 'x-aurora-pin': c.pin, 'x-aurora-user': X().aiUser() }), body: raw ? raw.body : JSON.stringify(Object.assign({ lang: lang(), today: T(), model: c.model, effort: c.effort }, body)) }); }
    catch (e) { return { err: errText(null, 0) }; }
    j = await r.json().catch(() => null); try { X().aiSeen(j); } catch (e) {}
    if (!r.ok || !j || j.error) return { err: errText(j, r.status) };
    try { window.PLUS && PLUS.used(path, body, j); } catch (e) {}
    return j;
  }
  let SEQ = 0;
  const busy = (title, text) => { const k = ++SEQ; sheet(title, '<div class="p8busy">' + orb('think') + '<b>' + esc(text) + '</b></div>', { k }); return k; };
  const alive = k => { const e = document.querySelector('.p8s'); return k === SEQ && !!e && +e.dataset.k === k; };
  const fail = (title, k, msg) => { if (alive(k)) sheet(title, '<div class="p7ans q">' + esc(msg) + '</div><button class="p7vb" data-a="sheetCancel">' + esc(L('OK', 'Dobře')) + '</button>'); else toast(esc(msg)); };

  /* ---------- steps as a preview you tick ---------- */
  let PICK = null;
  const stepRows = items => items.map((x, n) => '<button class="p7row p8ck on" data-a="a75Tick" data-n="' + n + '"><i></i><b>' + esc(x.t) + '</b>' + (x.date ? '<span class="p7bd nv">' + esc(dayShort(x.date)) + '</span>' : '') + '</button>').join('');
  const addBtn = () => { const n = PICK ? PICK.items.filter(x => x.on).length : 0; return '<button class="p7vb" data-a="a75Add"' + (n ? '' : ' disabled') + '>' + esc(n ? L('Add ' + n + (n === 1 ? ' step' : ' steps'), 'Přidat ' + n + (n === 1 ? ' krok' : n < 5 ? ' kroky' : ' kroků')) : L('Nothing picked', 'Nic nevybráno')) + '</button>'; };
  const cardPick = () => !S.cards.length ? '' : '<div class="p7chips p8cards"><button class="' + (!PICK.card ? 'v' : '') + '" data-a="a75Card" data-c="">' + esc(L('No card', 'Bez karty')) + '</button>' + S.cards.filter(c => c.type !== 'month').slice(0, 8).map(c => '<button class="' + (PICK.card === c.id ? 'v' : '') + '" data-a="a75Card" data-c="' + c.id + '">' + esc(c.name) + '</button>').join('') + '</div>';
  ACT.a75Tick = el => { if (!PICK) return; const x = PICK.items[+el.dataset.n]; if (!x) return; x.on = !x.on; el.classList.toggle('on', x.on); haptic(); const b = el.closest('.p8s').querySelector('[data-a="a75Add"]'); if (b) b.outerHTML = addBtn(); };
  ACT.a75Card = el => { if (!PICK) return; PICK.card = el.dataset.c || null; el.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('v', b === el)); haptic(); };
  ACT.a75Add = () => { const p = PICK; PICK = null; closeSheet(true); if (!p) return; const made = [];
    p.items.filter(x => x.on).forEach(x => { const it = { id: uid(), t: x.t, card: p.card || null, date: x.date || null, created: T() }; S.items.push(it); made.push(it); });
    if (!made.length) return; const m = p.mid && S.moments.find(y => y.id === p.mid), oc = m ? m.card : null; if (m && p.card && !m.card) m.card = p.card;
    save(); haptic(); rer();
    toast(esc(L(made.length + (made.length === 1 ? ' step added' : ' steps added'), made.length === 1 ? 'Krok přidán' : 'Přidáno kroků: ' + made.length)), { label: L('Undo', 'Zpět'), fn: () => { S.items = S.items.filter(i => !made.includes(i)); if (m) m.card = oc; save(); rer(); } }); };

  /* ---------- 1 · screenshot → steps ---------- */
  async function picture(m) {
    const u = await mediaURL(m.kind === 'video' ? m.thumb : (m.img || m.thumb)); if (!u) throw new Error('nomedia');
    const im = await new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = u; });
    const k = Math.min(1, 1500 / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k));
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', .84);
  }
  function showShot(m) { const a = m.ai && m.ai.shot; if (!a) return; const g = a.card && S.cards.find(c => c.name === a.card);
    PICK = { mid: m.id, card: m.card || (g && g.id) || null, items: a.items.map(x => ({ t: x.t, date: x.date || null, on: true })) };
    sheet(L('Steps from the picture', 'Kroky z obrázku'), '<div class="p7ans">' + esc(a.line || '') + '</div>' + (PICK.items.length ? stepRows(PICK.items) + '<span class="p7lab">' + esc(L('Where to', 'Kam')) + '</span>' + cardPick() + addBtn() : '<button class="p7vb" data-a="sheetCancel">' + esc(L('OK', 'Dobře')) + '</button>') + AIN()); }
  ACT.a75Shot = async (el, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); const m = S.moments.find(x => x.id === el.dataset.id); if (!m) return;
    if (m.ai && m.ai.shot && !el.dataset.again) return showShot(m);
    const title = L('Steps from the picture', 'Kroky z obrázku'), k = busy(title, L('Reading the picture…', 'Čtu obrázek…'));
    let img; try { img = await picture(m); } catch (e) { return fail(title, k, L('I could not open that picture.', 'Ten obrázek se mi nepodařilo otevřít.')); }
    const j = await call('/shot', { img, note: m.note || '', cards: S.cards.filter(c => c.type !== 'month').map(c => c.name) });
    if (j.err) return fail(title, k, j.err);
    m.ai = Object.assign(m.ai || {}, { shot: { line: (j.lines || [])[0] || '', items: j.items || [], card: j.card || '', at: T() } }); save();
    if (alive(k)) showShot(m); else toast(esc(L('The steps from the picture are ready', 'Kroky z obrázku jsou připravené')), { label: L('Show', 'Ukázat'), fn: () => showShot(m) }); };

  /* ---------- 2 · a link in three lines ---------- */
  function showSum(m) { const a = m.ai && m.ai.sum; if (!a) return;
    PICK = { mid: m.id, card: m.card || null, items: (a.steps || []).map(t => ({ t, date: null, on: false })) };
    sheet(L('In short', 'Ve zkratce'), '<div class="p7ans q"><b>' + esc(a.title || m.title || m.site || '') + '</b>' + (a.by ? '<br><small>' + esc(a.by) + '</small>' : '') + '</div>'
      + (a.lines.length ? '<div class="p7ans">' + a.lines.map(x => '<p>' + esc(x) + '</p>').join('') + '</div>' : '<div class="p7ans q">' + esc(L('This link gave me only its name, there was nothing to sum up.', 'Tenhle odkaz mi dal jen svůj název, nebylo co shrnout.')) + '</div>')
      + (a.thin && a.lines.length ? '<span class="p7note">' + esc(a.kind === 'video' ? L('Only from the title and the description; YouTube did not give out what is said in the video.', 'Jen z názvu a popisu; co se ve videu říká, YouTube nevydal.') : '') + '</span>' : '')
      + (PICK.items.length ? '<span class="p7lab">' + esc(L('Worth trying · tick what you want', 'Stojí za zkoušku · zaškrtni, co chceš')) + '</span>' + stepRows(PICK.items).replace(/p8ck on/g, 'p8ck') + cardPick() + addBtn() : '')
      + '<div class="p7chips"><button data-a="a75Open" data-u="' + esc(m.url || '') + '">' + esc(L('Open the link', 'Otevřít odkaz')) + '</button></div>' + AIN()); }
  ACT.a75Open = el => { const u = safeHref(el.dataset.u); if (u !== '#') try { window.open(u, '_blank', 'noopener'); } catch (e) {} };
  ACT.a75Sum = async (el, ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); const m = S.moments.find(x => x.id === el.dataset.id); if (!m || !m.url) return;
    if (m.ai && m.ai.sum) return showSum(m);
    const title = L('In short', 'Ve zkratce'), k = busy(title, L('Reading the link…', 'Čtu odkaz…')); const c = m.card && cardById(m.card);
    const j = await call('/sum', { url: m.url, about: c ? c.name : '' }); if (j.err) return fail(title, k, j.err);
    m.ai = Object.assign(m.ai || {}, { sum: { title: j.title || '', by: j.by || '', kind: j.kind, lines: j.lines || [], steps: j.steps || [], thin: !!j.thin, at: T() } });
    if (j.title && (!m.title || /^https?:|^[\w.-]+\.[a-z]{2,}$/i.test(m.title))) m.title = j.title; if (j.image && !m.image) m.image = j.image; save();
    if (alive(k)) showSum(m); else toast(esc(L('The summary is ready', 'Shrnutí je připravené')), { label: L('Show', 'Ukázat'), fn: () => showSum(m) }); };

  /* ---------- 3 · find by meaning ---------- */
  const mText = m => { const c = m.card && cardById(m.card); return [m.kind === 'link' ? L('link', 'odkaz') : m.kind === 'note' ? L('note', 'poznámka') : m.kind === 'video' ? 'video' : L('picture', 'obrázek'), m.title, m.note, m.site, m.ai && m.ai.sum && m.ai.sum.lines[0], m.ai && m.ai.shot && m.ai.shot.line, c && c.name].filter(Boolean).join(' · ').slice(0, 140); };
  ACT.a75Find = async el => { const q = String((el && el.dataset && el.dataset.q) || V.boardQ || '').trim(); if (q.length < 3) return toast(esc(L('Write what you are looking for first.', 'Nejdřív napiš, co hledáš.')));
    const title = L('Found by meaning', 'Nalezeno podle smyslu'), k = busy(title, L('Looking through your board…', 'Procházím tvůj board…'));
    const ms = S.moments.filter(m => !m.sys).slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 250);
    const j = await call('/find', { q, items: ms.map(m => ({ id: m.id, t: mText(m) })) }); if (j.err) return fail(title, k, j.err);
    const hit = (j.ids || []).map(id => ms.find(m => m.id === id)).filter(Boolean);
    const body = '<div class="p7ans q">„' + esc(q) + '“</div>' + (hit.length ? (j.line ? '<div class="p7ans">' + esc(j.line) + '</div>' : '') + hit.map(m => '<button class="p7row p8hit" data-a="a75Go" data-id="' + m.id + '"><b>' + esc((m.title || m.note || m.site || L('Picture', 'Obrázek')).slice(0, 90)) + '</b><span class="p7bd">' + esc(dayShort(m.d || T())) + '</span></button>').join('') : '<div class="p7ans">' + esc(L('Nothing on your board fits that.', 'Nic na boardu tomu neodpovídá.')) + '</div>') + AIN();
    if (alive(k)) sheet(title, body); };
  ACT.a75Go = el => { const id = el.dataset.id; closeSheet(true); setTimeout(() => { try { openViewer(id); } catch (e) {} }, 260); };

  /* ---------- 4 · the same facts in human words ---------- */
  const SAYK = { weekly: 'week', evening: 'evening', sumday: 'day', card: 'card', retro: 'retro' };
  ACT.a75Say = async el => { const box = el.closest('.p8s, .p7s'); const ans = box && box.querySelector('.p7ans'); const kind = SAYK[box && box.dataset.f]; if (!ans || !kind) return;
    const facts = ans.innerText.replace(/\s+\n/g, '\n').slice(0, 3000); el.disabled = true; el.innerHTML = orb('think') + esc(L('Writing…', 'Píšu…'));
    const j = await call('/say', { kind, facts: { counted: facts } }); if (!document.body.contains(el)) return;
    if (j.err) { el.disabled = false; el.textContent = L('In its own words', 'Vlastními slovy'); return toast(esc(j.err)); }
    ans.dataset.old = ans.innerHTML; ans.innerHTML = j.lines.map(x => '<p>' + esc(x) + '</p>').join(''); ans.classList.add('p8ai');
    const n = box.querySelector('.p7note'); if (n) n.textContent = L('Written by AI only from the numbers Aurora counted.', 'Napsala AI jen z čísel, která Aurora spočítala.'); el.remove(); };
  /* the sentence on Home: at most a few a day, always from the counted one */
  let HOMEBUSY = false;
  A.homeLine = base => { if (!base || !can('say')) return null; const h = S.o8home; if (h && h.d === T() && h.b === base) return h.t;
    const used = h && h.d === T() ? (h.n || 0) : 0; if (HOMEBUSY || used >= 3) return null; HOMEBUSY = true;
    const its = itemsOn(T()), dn = its.filter(i => isDone(i, T())), nx = its.filter(i => !isDone(i, T())).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'))[0];
    call('/say', { kind: 'home', facts: { counted: base, doneToday: dn.length, plannedToday: its.length, next: nx ? { what: nx.t, at: nx.time || null } : null, hour: new Date().getHours(), name: S.name || undefined } })
      .then(j => { HOMEBUSY = false; if (j.err || !j.lines || !j.lines[0]) { S.o8home = { d: T(), b: base, t: null, n: used + 1 }; return; } S.o8home = { d: T(), b: base, t: j.lines[0], n: used + 1 }; save(); try { O74.decorate(); } catch (e) {} });
    return null; };

  /* ---------- 5 · the first conversation ---------- */
  let TALK = null;
  const talkBody = () => '<div class="p8chat">' + TALK.msgs.map(m => '<div class="p8b ' + m.r + '">' + (m.r === 'a' ? orb('s') : '') + '<span>' + esc(m.t) + '</span></div>').join('') + (TALK.wait ? '<div class="p8b a w">' + orb('think') + '<span>…</span></div>' : '') + '</div>'
    + (TALK.setup ? '<span class="p7lab">' + esc(L('I would set up', 'Založila bych')) + '</span>' + TALK.setup.cards.map(c => '<div class="p7row"><b>' + esc(c.name) + '</b><span class="p7bd">' + esc(c.type === 'habit' ? L('habit', 'návyk') + (c.days && c.days.length ? ' · ' + c.days.length + '×' : '') : L('project', 'projekt')) + '</span></div>').join('') + TALK.setup.first.map(x => '<div class="p7row"><small>→</small><b>' + esc(x.t) + '</b><span class="p7bd">' + esc(x.card) + '</span></div>').join('')
      + '<div class="p7two2"><button class="p7gb" data-a="sheetCancel">' + esc(L('Not now', 'Teď ne')) + '</button><button class="p7vb" data-a="a75TalkOk">' + esc(L('Set it up', 'Založit')) + '</button></div>'
      : TALK.wait || TALK.err ? (TALK.err ? '<div class="p7ans q">' + esc(TALK.err) + '</div>' : '') : '<div class="p7in"><input id="p8t" placeholder="' + esc(L('Your answer…', 'Tvoje odpověď…')) + '" autocomplete="off" enterkeyhint="send"></div>') + AIN();
  const talkShow = () => sheet(L('Let’s set it up together', 'Nastavíme to spolu'), talkBody(), { k: TALK.k, mount: el => { const c = el.querySelector('.p8chat'); if (c) c.scrollTop = 1e6; const q = el.querySelector('#p8t'); if (!q) return; setTimeout(() => { try { q.focus(); } catch (e) {} }, 350);
    q.addEventListener('keydown', e => { if (e.key !== 'Enter' || !q.value.trim()) return; TALK.msgs.push({ r: 'u', t: q.value.trim().slice(0, 400) }); talkNext(); }); } });
  async function talkNext() { const tk = TALK; tk.wait = true; tk.k = ++SEQ; talkShow();
    const j = await call('/talk', { msgs: tk.msgs, name: S.name || '' }); if (TALK !== tk) return; tk.wait = false;
    if (j.err) tk.err = j.err; else { tk.msgs.push({ r: 'a', t: j.say }); if (j.done && j.setup) tk.setup = j.setup; }
    if (alive(tk.k)) talkShow(); }
  ACT.a75Talk = () => { TALK = { msgs: [], k: 0 }; talkNext(); };
  ACT.a75TalkOk = () => { const st = TALK && TALK.setup; TALK = null; closeSheet(true); if (!st) return; const madeC = [], madeI = [];
    st.cards.forEach(c => { if (S.cards.some(x => x.name.toLowerCase() === c.name.toLowerCase())) return; const nc = { id: uid(), name: c.name, type: c.type, color: COLORS[S.cards.length % COLORS.length], deadline: null, note: '', created: T() }; if (c.type === 'habit') nc.goal = c.days && c.days.length ? c.days.length : 3; S.cards.push(nc); madeC.push(nc); });
    st.first.forEach(x => { const c = madeC.find(y => y.name === x.card); if (!c) return; const it = { id: uid(), t: x.t, card: c.id, date: null, created: T() }; S.items.push(it); madeI.push(it); });
    if (!madeC.length) return toast(esc(L('Those cards already exist.', 'Tyhle karty už máš.'))); save(); haptic(); rer();
    toast(esc(L('Set up: ', 'Založeno: ') + madeC.map(c => c.name).join(', ')), { label: L('Undo', 'Zpět'), fn: () => { S.cards = S.cards.filter(c => !madeC.includes(c)); S.items = S.items.filter(i => !madeI.includes(i)); save(); rer(); } }); };

  /* ---------- 6 · talk to the orb ---------- */
  let REC = null;
  async function mic(btn) {
    if (REC) { try { REC.mr.stop(); } catch (e) {} return; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return toast(esc(L('The microphone is not allowed for Aurora.', 'Aurora nemá povolený mikrofon.'))); }
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg'].find(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || '';
    let mr; try { mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined); } catch (e) { stream.getTracks().forEach(t => t.stop()); return toast(esc(L('Recording does not work in this browser.', 'V tomhle prohlížeči nahrávání nejde.'))); }
    const parts = []; REC = { mr }; btn.classList.add('rec'); btn.setAttribute('aria-label', L('Stop', 'Zastavit')); haptic();
    const stopAt = setTimeout(() => { try { mr.stop(); } catch (e) {} }, 20000);
    mr.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
    mr.onstop = async () => { clearTimeout(stopAt); stream.getTracks().forEach(t => t.stop()); REC = null; btn.classList.remove('rec'); btn.classList.add('wait');
      const blob = new Blob(parts, { type: mr.mimeType || type || 'audio/webm' }); let j;
      if (blob.size < 800) j = { err: L('I did not hear anything.', 'Nic jsem neslyšela.') };
      else j = await call('/hear?lang=' + (cs() ? 'cs' : 'en'), null, { type: (blob.type || 'audio/webm').split(';')[0], body: blob });
      btn.classList.remove('wait'); btn.setAttribute('aria-label', L('Speak', 'Mluvit')); if (j.err) return toast(esc(j.err));
      const q = document.getElementById('p7q'); if (!j.text) return toast(esc(L('I did not catch that.', 'Nerozuměla jsem.'))); if (q) { q.value = j.text; q.focus(); q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); } };
    mr.start();
  }
  ACT.a75Mic = el => { mic(el); };

  /* ---------- 7 · feedback ---------- */
  ACT.a75Fb = () => sheet(L('Tell me what you think', 'Řekni mi, co si myslíš'), '<h2 class="k7q">' + esc(L('What works, what annoys you, what is missing?', 'Co funguje, co tě štve, co chybí?')) + '</h2><textarea id="p8fb" class="p8ta" rows="5" maxlength="2000" placeholder="' + esc(L('Write it as it comes…', 'Napiš to, jak to přijde…')) + '"></textarea><span class="p7note">' + esc(L('It goes to the person who builds Aurora, with the app version. Nothing from your plan is sent.', 'Jde to člověku, který Auroru staví, spolu s verzí appky. Z tvého plánu se neposílá nic.')) + '</span>',
    { right: L('Send', 'Odeslat'), mount: el => setTimeout(() => { try { el.querySelector('#p8fb').focus(); } catch (e) {} }, 350), onSave: async () => { const v = (document.getElementById('p8fb').value || '').trim(); if (v.length < 3) return toast(esc(L('Write at least a few words.', 'Napiš aspoň pár slov.')));
      closeSheet(true); const j = await call('/feedback', { text: v, v: '2075', where: V.card ? 'card' : (V.tab || '') });
      toast(esc(j.err ? j.err : L('Thank you, it arrived.', 'Díky, dorazilo to.'))); } });

  /* ---------- where it shows up ---------- */
  function decorate() {
    try {
      /* Board tiles: pictures get "Steps", links get "In short" */
      document.querySelectorAll('.a3bt').forEach(tl => { const im = tl.querySelector('.a3bimg[data-id]'); if (!im) return; const m = S.moments.find(x => x.id === im.dataset.id); if (!m || m.sys) return;
        const want = m.kind === 'link' && m.url && can('sum') ? ['a75Sum', m.ai && m.ai.sum ? L('In short ✓', 'Ve zkratce ✓') : L('In short', 'Ve zkratce')] : m.kind === 'photo' && can('shot') ? ['a75Shot', m.ai && m.ai.shot ? L('Steps ✓', 'Kroky ✓') : L('Steps', 'Kroky')] : null;
        let b = tl.querySelector('.p8tile'); if (!want) { if (b) b.remove(); return; }
        if (!b) { b = document.createElement('button'); b.className = 'p8tile'; b.dataset.id = m.id; im.parentNode.insertBefore(b, im.nextSibling); if (getComputedStyle(im.parentNode).position === 'static') im.parentNode.style.position = 'relative'; }
        { const tp = (im.offsetTop + im.offsetHeight - 38) + 'px', lf = (im.offsetLeft + 8) + 'px'; if (b.style.top !== tp) b.style.top = tp; if (b.style.left !== lf) b.style.left = lf; }
        if (b.dataset.a !== want[0] || b.dataset.l !== want[1]) { b.dataset.a = want[0]; b.dataset.l = want[1]; b.innerHTML = orb('s') + esc(want[1]); } });
      /* Board search: by meaning */
      document.querySelectorAll('.a3srch').forEach(s => { let b = s.parentNode.querySelector('.p8find'); if (!can('find')) { if (b) b.remove(); return; } if (b) return;
        b = document.createElement('button'); b.className = 'p8find'; b.dataset.a = 'a75Find'; b.innerHTML = orb('s') + esc(L('Find by meaning', 'Najít podle smyslu')); s.parentNode.insertBefore(b, s.nextSibling); });
      /* the helper's sheets */
      const sh = document.querySelector('#sheet .p7s'); if (sh) {
        const q = sh.querySelector('#p7q');
        if (q) { if (can('hear') && !sh.querySelector('.p8mic') && navigator.mediaDevices && window.MediaRecorder) { const b = document.createElement('button'); b.className = 'p8mic'; b.dataset.a = 'a75Mic'; b.setAttribute('aria-label', L('Speak', 'Mluvit')); b.innerHTML = '<i></i>'; q.parentNode.appendChild(b); }
          const ch = sh.querySelector('.p7chips'); if (ch && !ch.querySelector('[data-a^="a75"]')) { if (can('talk') && !V.card) ch.insertAdjacentHTML('beforeend', '<button data-a="a75Talk">' + esc(L('Set it up by talking', 'Nastav to rozhovorem')) + '</button>'); if (can('feedback')) ch.insertAdjacentHTML('beforeend', '<button data-a="a75Fb">' + esc(L('Feedback', 'Zpětná vazba')) + '</button>'); } }
        if (SAYK[sh.dataset.f] && can('say') && !sh.querySelector('.p8say') && sh.querySelector('.p7ans') && !sh.querySelector('.p7ans.p8ai')) { const n = sh.querySelector('.p7note'); const b = document.createElement('button'); b.className = 'p8say'; b.dataset.a = 'a75Say'; b.textContent = L('In its own words', 'Vlastními slovy'); (n || sh.querySelector('.p7ans')).insertAdjacentElement('afterend', b); } }
    } catch (e) { console.error(e); }
  }
  A.decorate = decorate; (window.SETTLE = window.SETTLE || {}).ai75 = decorate; 
  function start() {
    if (typeof S === 'undefined' || !S || !S.cards || !window.O74) return setTimeout(start, 200);
    decorate(); if (cfg().pin) ping();
    let t = 0; try { new MutationObserver(() => { clearTimeout(t); t = setTimeout(decorate, 80); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    setInterval(() => { if (cfg().pin && on()) ping(); }, 6e5);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && cfg().pin && !FEATS) ping(true); });
  }
  A.ping = ping;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 700)); else setTimeout(start, 700);
})();
