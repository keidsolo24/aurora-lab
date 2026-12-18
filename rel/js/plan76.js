/* Aurora Lab · v2076 · Vložit plán
   Paste a plan (or pick a .md / .txt file, e.g. a note from Obsidian) and Aurora turns it into cards:
   "## Heading" = a card, "- [ ] step" / "- step" / "1. step" = a step, "Done when: …" / "Hotovo, když: …" = a milestone,
   anything else = the card's note. Rule-based, no AI. Preview first; importing the same plan again only adds what is new. */
(function () {
  'use strict';
  if (window.P76) return;
  const P = window.P76 = {};
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const COLORS = ['#7d62e6', '#3fc483', '#e0843a', '#5fb2d4', '#f2577a', '#c9a227', '#6f8cf0'];
  const SKIP = /^(souvisej[ií]c[ií]|related|zdroje|sources|odkazy|links)\s*$/i;
  const MS = /^(hotovo,?\s*kdy[žz]|done when|milestone|miln[ií]k)\s*:\s*(.+)$/i;
  const rer = () => { try { render(); } catch (e) {} try { if (typeof DESK !== 'undefined' && DESK.on && typeof deskRender === 'function') deskRender(); } catch (e) {} };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const clean = s => String(s || '')
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2').replace(/\[\[([^\]]+)\]\]/g, (m, a) => a.split('/').pop().replace(/\.md$/i, ''))
    .replace(/\[([^\]]+)\]\((?:[^)]+)\)/g, '$1').replace(/\*\*|__|`/g, '').replace(/(^|\s)[*_]([^*_]+)[*_](?=\s|$|[.,!?])/g, '$1$2').replace(/\s+/g, ' ').trim();

  /* a date written in the step: 2026-12-05, 5. 12., 5.12.2026 */
  function dateIn(t) {
    let m = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
    if (m) return { d: m[0], t: t.replace(m[0], '').replace(/\(\s*\)|\s{2,}/g, ' ').trim() };
    m = t.match(/(?:^|\s|\()(\d{1,2})\.\s?(\d{1,2})\.(?:\s?(\d{4}))?(?=\s|\)|$|,)/);
    if (!m) return { d: null, t };
    const dd = +m[1], mm = +m[2]; if (dd < 1 || dd > 31 || mm < 1 || mm > 12) return { d: null, t };
    const now = new Date(T() + 'T12:00:00'); let y = m[3] ? +m[3] : now.getFullYear();
    const pad = n => String(n).padStart(2, '0'); let iso = y + '-' + pad(mm) + '-' + pad(dd);
    if (!m[3] && iso < addD(T(), -60)) iso = (y + 1) + '-' + pad(mm) + '-' + pad(dd);
    return { d: iso, t: t.replace(m[0], ' ').replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').trim() };
  }

  P.parse = function (text) {
    let src = String(text || '').replace(/\r\n?/g, '\n');
    if (/^---\n[\s\S]*?\n---\n/.test(src)) src = src.replace(/^---\n[\s\S]*?\n---\n/, '');
    const lines = src.split('\n'); const has2 = lines.some(l => /^##\s+\S/.test(l));
    const cardRe = has2 ? /^##\s+(.+)$/ : /^#\s+(.+)$/;
    const out = { title: '', cards: [] }; let cur = null, skip = false, fence = false;
    const open = name => { cur = { name: clean(name).replace(/^\d+\s*[·.)\-–]\s*/, '').slice(0, 60), note: [], steps: [], ms: [] }; out.cards.push(cur); };
    for (const raw of lines) {
      const l = raw.trim();
      if (/^```/.test(l)) { fence = !fence; continue; } if (fence) continue;
      if (!l || /^(-{3,}|\*{3,}|_{3,})$/.test(l) || /^>?\s*$/.test(l)) continue;
      if (has2 && /^#\s+/.test(l)) { if (!out.title) out.title = clean(l.replace(/^#\s+/, '')); continue; }
      const h = l.match(cardRe);
      if (h) { skip = SKIP.test(clean(h[1])); if (!skip) open(h[1]); else cur = null; continue; }
      if (/^#{3,}\s+/.test(l)) { if (cur && !skip) cur.note.push(clean(l.replace(/^#+\s+/, ''))); continue; }
      if (skip) continue;
      const ms = clean(l.replace(/^[-*+]\s+(\[.\]\s+)?/, '')).match(MS);
      if (ms) { if (!cur) open(out.title || L('Plan', 'Plán')); cur.ms.push(ms[2].replace(/[.]$/, '').slice(0, 120)); continue; }
      const st = l.match(/^(?:[-*+]|\d+[.)])\s+(?:\[([ xX])\]\s+)?(.+)$/);
      if (st) { const t0 = clean(st[2]); if (!t0) continue; if (!cur) open(out.title || L('Plan', 'Plán')); const dt = dateIn(t0); cur.steps.push({ t: dt.t.slice(0, 120), date: dt.d, done: /x/i.test(st[1] || '') }); continue; }
      if (/^\|/.test(l)) continue;
      if (!cur) { if (!out.title && !/^#/.test(l)) out.title = clean(l).slice(0, 60); continue; }
      cur.note.push(clean(l.replace(/^>\s*/, '')));
    }
    out.cards = out.cards.filter(c => c.name && (c.steps.length || c.ms.length || c.note.length));
    out.cards.forEach(c => { c.note = c.note.join('\n').slice(0, 1200); });
    return out;
  };

  /* what is already there: same card name → add only new steps and milestones */
  function plan(parsed) {
    return parsed.cards.map((c, n) => {
      const ex = S.cards.find(x => norm(x.name) === norm(c.name));
      const have = ex ? new Set(cardItems(ex.id).map(i => norm(i.t))) : new Set();
      const haveMs = ex ? new Set((ex.ms || []).map(m => norm(m.t))) : new Set();
      return { n, on: true, ex: ex ? ex.id : null, name: c.name, note: c.note, color: ex ? ex.color : COLORS[(S.cards.length + n) % COLORS.length],
        steps: c.steps.map(s => Object.assign({ on: !have.has(norm(s.t)), dup: have.has(norm(s.t)) }, s)), ms: c.ms.filter(m => !haveMs.has(norm(m))), msDup: c.ms.filter(m => haveMs.has(norm(m))).length };
    });
  }

  let PV = null;
  const cnt = c => c.steps.filter(s => s.on).length;
  const plural = (n, a, b, c5) => n === 1 ? a : n > 1 && n < 5 ? b : c5;
  const stepsW = n => lang() === 'cs' ? n + ' ' + plural(n, 'krok', 'kroky', 'kroků') : n + (n === 1 ? ' step' : ' steps');
  const msW = n => lang() === 'cs' ? n + ' ' + plural(n, 'milník', 'milníky', 'milníků') : n + (n === 1 ? ' milestone' : ' milestones');
  function totals() { const cs = PV.cards.filter(c => c.on); return { cards: cs.filter(c => !c.ex).length, steps: cs.reduce((a, c) => a + cnt(c), 0), ms: cs.reduce((a, c) => a + c.ms.length, 0), any: cs.some(c => cnt(c) || c.ms.length || (!c.ex)) }; }
  function addBtn() { const t = totals(); const parts = []; if (t.cards) parts.push(lang() === 'cs' ? t.cards + ' ' + plural(t.cards, 'kartu', 'karty', 'karet') : t.cards + (t.cards === 1 ? ' card' : ' cards')); if (t.steps) parts.push(stepsW(t.steps));
    return '<button class="p7vb p76go" data-a="p76Do"' + (t.any ? '' : ' disabled') + '>' + esc(t.any ? L('Add ', 'Přidat ') + parts.join(' + ') : L('Nothing new to add', 'Nic nového k přidání')) + '</button>'; }
  function cardHTML(c) {
    const shown = c.steps.slice(0, 40);
    return '<div class="p76c' + (c.on ? '' : ' off') + '" style="--c:' + safeColor(c.color) + '"><button class="p76h" data-a="p76Card" data-n="' + c.n + '" aria-pressed="' + c.on + '"><i></i><span><b>' + esc(c.name) + '</b><small>'
      + esc([c.ex ? L('existing card · adds what is new', 'existující karta · přidá jen nové') : L('new project', 'nový projekt'), stepsW(cnt(c)), c.ms.length ? msW(c.ms.length) : ''].filter(Boolean).join(' · ')) + '</small></span></button>'
      + (c.ms.length ? '<div class="p76ms">' + c.ms.map(m => '<span>✦ ' + esc(m) + '</span>').join('') + '</div>' : '')
      + (shown.length ? '<div class="p76st">' + shown.map((s, k) => '<button class="p76s' + (s.on ? ' on' : '') + (s.dup ? ' dup' : '') + '" data-a="p76Step" data-n="' + c.n + '" data-k="' + k + '"' + (s.dup ? ' disabled' : '') + '><i></i><b>' + esc(s.t) + '</b>' + (s.dup ? '<em>' + esc(L('already there', 'už tam je')) + '</em>' : s.date ? '<em>' + esc(dayShort(s.date)) + '</em>' : '') + '</button>').join('') + '</div>' : '')
      + '</div>';
  }
  const safeColor = c => /^#[0-9a-f]{3,8}$/i.test(String(c || '')) ? c : '#7d62e6';
  function preview() {
    const body = (PV.title ? '<div class="p7ans q"><b>' + esc(PV.title) + '</b></div>' : '') + PV.cards.map(cardHTML).join('')
      + addBtn() + '<span class="p7note">' + esc(L('Read by rules from your text, no AI. Nothing is added until you tap Add, and you can undo it.', 'Přečteno pravidly z tvého textu, bez AI. Nic se nepřidá, dokud neťukneš Přidat, a jde to vrátit.')) + '</span>';
    openSheet({ title: L('Your plan', 'Tvůj plán'), cls: 'r7sheet', body: '<div class="p7s p76">' + body + '</div>' });
  }
  function repaint() { const s = document.querySelector('#sheet .p76'); if (!s) return preview(); const y = s.parentNode ? s.parentNode.scrollTop : 0; preview(); const s2 = document.querySelector('#sheet .p76'); if (s2 && s2.parentNode) s2.parentNode.scrollTop = y; }
  ACT.p76Card = el => { const c = PV && PV.cards[+el.dataset.n]; if (!c) return; c.on = !c.on; haptic(); repaint(); };
  ACT.p76Step = el => { const c = PV && PV.cards[+el.dataset.n]; const s = c && c.steps[+el.dataset.k]; if (!s || s.dup) return; s.on = !s.on; haptic(); repaint(); };

  ACT.p76Do = () => {
    const pv = PV; PV = null; closeSheet(true); if (!pv) return;
    const madeC = [], madeI = [], addedMs = [];
    pv.cards.filter(c => c.on).forEach(c => {
      let card = c.ex && cardById(c.ex);
      if (!card) { card = { id: uid(), name: c.name, type: 'project', color: safeColor(c.color), deadline: null, note: c.note || '', created: T(), ms: [] }; S.cards.push(card); madeC.push(card); }
      c.ms.forEach(m => { const o = { id: uid(), t: m, done: null }; (card.ms = card.ms || []).push(o); addedMs.push([card, o]); });
      c.steps.filter(s => s.on).forEach(s => { const it = { id: uid(), t: s.t, card: card.id, date: s.date || null, created: T() }; if (s.done) { it.done = true; it.doneOn = T(); } S.items.push(it); madeI.push(it); });
    });
    if (!madeC.length && !madeI.length && !addedMs.length) return;
    save(); haptic(); rer();
    const msg = madeC.length ? L('Added ', 'Přidáno: ') + madeC.length + ' ' + (lang() === 'cs' ? plural(madeC.length, 'karta', 'karty', 'karet') : madeC.length === 1 ? 'card' : 'cards') + ', ' + stepsW(madeI.length) : L('Added ', 'Přidáno: ') + stepsW(madeI.length);
    toast(esc(msg), { label: L('Undo', 'Zpět'), fn: () => { S.cards = S.cards.filter(c => !madeC.includes(c)); S.items = S.items.filter(i => !madeI.includes(i)); addedMs.forEach(([c, o]) => { c.ms = (c.ms || []).filter(m => m !== o); }); save(); rer(); } });
    if (madeC.length === 1) setTimeout(() => { try { go('spaces'); openCard(madeC[0].id); } catch (e) {} }, 350);
  };

  function run(text) {
    const p = P.parse(text);
    if (!p.cards.length) return toast(esc(L('I found no headings or steps in it. Start a card with "## Name" and steps with "- ".', 'Nenašla jsem v tom nadpisy ani kroky. Kartu začni „## Název“ a kroky „- “.')));
    PV = { title: p.title, cards: plan(p) }; preview();
  }
  P.run = run;

  ACT.p76Open = () => {
    openSheet({ title: L('Add a plan', 'Vložit plán'), cls: 'r7sheet', right: L('Read', 'Přečíst'),
      body: '<div class="p7s p76in"><h2 class="k7q">' + esc(L('Paste a plan, or pick a note', 'Vlož plán, nebo vyber poznámku')) + '</h2>'
        + '<textarea id="p76t" class="p8ta" rows="8" placeholder="' + esc(L('## Card name\n- first step\n- second step\nDone when: …', '## Název karty\n- první krok\n- druhý krok\nHotovo, když: …')) + '"></textarea>'
        + '<div class="p7chips"><button data-a="p76File">' + esc(L('Pick a .md or .txt file', 'Vybrat soubor .md nebo .txt')) + '</button><button data-a="p76Ex">' + esc(L('Show an example', 'Ukázat příklad')) + '</button></div>'
        + '<span class="p7note">' + esc(L('"## Heading" = card, "- " = step, "Done when:" = milestone. Works with Obsidian notes.', '„## Nadpis“ = karta, „- “ = krok, „Hotovo, když:“ = milník. Funguje s poznámkami z Obsidianu.')) + '</span>'
        + '<input type="file" id="p76f" accept=".md,.markdown,.txt,text/plain,text/markdown" hidden></div>',
      mount: el => { const f = el.querySelector('#p76f'); f.addEventListener('change', async () => { const file = f.files && f.files[0]; if (!file) return; if (file.size > 400000) return toast(esc(L('That file is too big.', 'Ten soubor je moc velký.'))); const t = await file.text(); closeSheet(true); setTimeout(() => run(t), 250); }); },
      onSave: () => { const v = (document.getElementById('p76t').value || '').trim(); if (!v) return toast(esc(L('Paste something first.', 'Nejdřív něco vlož.'))); closeSheet(true); setTimeout(() => run(v), 250); } });
  };
  ACT.p76File = () => { const f = document.getElementById('p76f'); if (f) f.click(); };
  ACT.p76Ex = () => { const t = document.getElementById('p76t'); if (!t) return; t.value = L('## Move out\n- Look at 3 flats\n- Count the budget\nDone when: I have the keys\n\n## Portfolio\n- Pick 5 best works\n- Write a short intro\nDone when: the site is live', '## Stěhování\n- Projít 3 byty\n- Spočítat rozpočet\nHotovo, když: mám klíče\n\n## Portfolio\n- Vybrat 5 nejlepších prací\n- Napsat krátký úvod\nHotovo, když: web je venku'); t.focus(); };

  function decorate() {
    try {
      const ch = document.querySelector('#sheet .p7s:not(.p76) .p7chips');
      if (ch && document.querySelector('#sheet #p7q') && !ch.querySelector('[data-a="p76Open"]')) ch.insertAdjacentHTML('beforeend', '<button data-a="p76Open">' + esc(L('Add a plan', 'Vložit plán')) + '</button>');
    } catch (e) {}
  }
  function start() {
    if (typeof S === 'undefined' || !S || !S.cards) return setTimeout(start, 200);
    let t = 0; try { new MutationObserver(() => { clearTimeout(t); t = setTimeout(decorate, 90); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 700)); else setTimeout(start, 700);
})();
