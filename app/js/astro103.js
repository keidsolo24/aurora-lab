/* Aurora Lab · v2103 · Astro: two ways in.
   1 · Tap the orb → the fourth tile is Astro → one small window with a field. Whatever is typed goes to him.
   2 · Hold Astro and drop him on a card, a step, a day or a Board item → fixed offers appear at once (the app knows them,
       no AI, no waiting). AI runs only after one is tapped, and the result is always a preview first.
   The old helper stays reachable under "More tools". */
(function () {
  'use strict';
  if (window.A103) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const X = () => window.LABX || {};
  const can = () => !!(window.A102 && A102.can() && window.ORB && ORB.bubble);
  const fx = (label, run) => ({ ai: false, label, run });
  const go = (label, text, tg) => fx(label, () => A102.build(text, { tg, label }));
  const pinOn = () => { try { return !!(X().askCfg && X().askCfg().pin); } catch (e) { return false; } };

  /* ---------- the fixed offers: the same for every card, others for a step, a day, a Board item ---------- */
  function hand(cid, iid, only) {
    if (!window.M100) return [];
    const DAT = { vedouci: L('Hand to Vito', 'Předat Vitovi'), marketing: L('Hand to Momo', 'Předat Momovi') };
    const on = ['vedouci', 'marketing'].filter(r => M100.active(r) && (!only || r === only));
    if (on.length) return on.map(r => Object.assign(fx(DAT[r], () => M100.hand(r, cid, iid)), { who: r }));
    return only ? [] : [fx(L('Add Vito and Momo', 'Přidat Vita a Moma'), () => ACT.t98Open())];
  }
  function offers(t) {
    const old = () => ORB.steps(t).slice(0, 3);
    if (t.type === 'card') {
      const c = A102.cardOf(t); if (!c) return old().filter(s => !s.ai);   /* shared and team cards never go to AI */
      return [go(L('Break into steps', 'Rozdělit na kroky'), 'Rozděl tuhle kartu na kroky ve správném pořadí. Neopakuj kroky, které už má.', t),
        go(L('Add a list', 'Přidat seznam'), 'Přidej k téhle kartě seznam věcí, které k ní budu potřebovat, rozdělený do skupin. Kroky nepřidávej.', t),
        go(L('What next?', 'Co dál?'), 'Navrhni další 3 kroky pro tuhle kartu. Neopakuj ty, které už má.', t)].concat(hand(c.id, null));
    }
    if (t.type === 'task') {
      const i = S.items.find(x => x.id === t.id); if (!i) return [];
      const d = i.date || T();
      if (isDone(i, d)) return [fx(L('Put it back', 'Vrátit zpět'), () => { setDone(i, d, false); try { save(); } catch (e) {} try { render(); } catch (e) {} toast(esc(L('Open again', 'Zase otevřené')), { label: L('Undo', 'Zpět'), fn: () => { setDone(i, d, true); try { render(); } catch (e) {} } }); })];
      const c = A102.cardOf(t), mine = !i.card || !!c, out = [];
      if (mine) out.push(go(L('Break into smaller', 'Rozdělit na menší'), 'Rozlož tenhle krok na 3 až 5 menších kroků.', t));
      if (c) out.push(...hand(c.id, i.id, 'marketing'));
      if (!i.repeat) out.push(fx(L('Move to tomorrow', 'Přesunout na zítra'), () => ORB.moveTask(t)));
      return out;
    }
    if (t.type === 'day' || t.type === 'now') {
      const d = t.type === 'day' ? t.d : T(), tg = { type: 'day', d }, its = A102.dayTasks(d);
      const now = t.type === 'now' ? old().filter(s => !s.ai).slice(0, 1) : [];
      if (!its.length) return now.concat([go(L('Plan the day', 'Naplánovat den'), 'Na tenhle den nemám nic. Poraď, co z rozdělaného by dávalo smysl udělat. Nic nezakládej.', tg)]);
      const late = d <= T() ? S.items.filter(i => !i.repeat && i.date === d && !i.done) : [];
      return now.concat([go(L('Plan the day', 'Naplánovat den'), 'Naplánuj mi tenhle den: úkolům bez času navrhni čas.', tg),
        go(L('What to drop', 'Co vyhodit'), 'Co z tohohle dne můžu vyhodit nebo přesunout, abych ho stihl? Jen poraď, nic nezakládej.', tg),
        late.length ? fx(L('Move what I won’t make', 'Přesunout nestihnuté'), () => ORB.preview(tg, { goal: 'move', items: late.map(i => ({ id: i.id, t: i.t, date: addD(d, 1), on: true })) })) : null]).filter(Boolean);
    }
    if (t.type === 'photo') {
      const m = S.moments.find(x => x.id === t.id); if (!m) return [];
      const text = String(m.note || m.title || '').trim(), out = [];
      if (text) out.push(go(L('Make it a card', 'Udělat z toho kartu'), 'Udělej z téhle věci kartu s kroky.', t));
      else if (m.kind !== 'link' && m.kind !== 'note' && pinOn() && ACT.a75Shot) out.push(fx(L('Steps from the photo', 'Kroky z fotky'), () => ACT.a75Shot({ dataset: { id: m.id } })));
      if (!m.card) out.push(fx(L('Add to a card', 'Přidat ke kartě'), () => pick(m)));
      if (m.url && pinOn() && ACT.a75Sum) out.push(fx(L('Sum up the link', 'Shrnout odkaz'), () => ACT.a75Sum({ dataset: { id: m.id } })));
      return out;
    }
    return old();   /* a block of a connected source keeps its own steps */
  }
  /* a Board item goes to one of your cards: no AI, one tap, Undo */
  function pick(m) {
    const cs = S.cards.filter(c => !c.team && !c.serOld && !c.archived).slice(0, 40);
    if (!cs.length) return toast(esc(L('No card yet. Make one first.', 'Zatím žádná karta. Nejdřív nějakou založ.')));
    openSheet({ title: L('Add to a card', 'Přidat ke kartě'), cls: 'r7sheet t98sheet a102sh', right: '',
      body: '<div class="p7s t98s"><div class="a103pk">' + cs.map(c => '<button data-a="a103Pick" data-c="' + esc(c.id) + '" data-m="' + esc(m.id) + '"><i style="background:' + esc(c.color || '#888') + '"></i><span>' + esc(c.name) + '</span></button>').join('') + '</div></div>' });
  }
  ACT.a103Pick = el => { const m = S.moments.find(x => x.id === el.dataset.m), c = cardById(el.dataset.c); if (!m || !c) return; m.card = c.id; save(); closeSheet(true); try { haptic(); } catch (e) {} try { render(); } catch (e) {}
    toast(esc(L('Added to ', 'Přidáno do ') + c.name), { label: L('Undo', 'Zpět'), fn: () => { m.card = null; save(); try { render(); } catch (e) {} } }); };

  /* ---------- the bubble is Astro's: chips for the offers, the field sends to him, never anywhere else ---------- */
  function hook(el, o, close) {
    el.classList.add('a103b'); el.dataset.astro = o.astro;
    const f = el.querySelector('.obf'), inp = el.querySelector('.obi'); if (!f || !inp) return;
    inp.placeholder = o.astro === 'tile' ? L('Tell Astro what you need…', 'Napiš Astrovi, co potřebuješ…') : L('or write your own…', 'nebo napiš vlastní…');
    inp.maxLength = 400;
    /* little faces on the hand-over chips */
    el.querySelectorAll('.obr').forEach(b => { const s2 = (o.steps || [])[+b.dataset.i]; if (s2 && s2.who && window.M100) b.insertAdjacentHTML('afterbegin', '<em class="a103w">' + M100.html(s2.who, 'idle') + '</em>'); });
    if (o.astro === 'tile') {
      const c = o.t && A102.cardOf(o.t);
      const ex = c ? [L('Break it into steps', 'Rozděl to na kroky'), L('Add a list', 'Přidej seznam'), L('What next?', 'Co dál?')] : [L('What is on today?', 'Co mám dnes?'), L('Plan my move', 'Naplánuj mi stěhování'), L('Buy milk', 'Kup mlíko')];
      if (c) f.insertAdjacentHTML('beforebegin', '<p class="a103ctx">' + esc(L('Goes into the card ', 'Půjde do karty ') + c.name) + '</p>');
      const more = window.O74 && O74.on && O74.on();
      f.insertAdjacentHTML('afterend', '<div class="a103ex">' + ex.map(x => '<button type="button" class="a103x">' + esc(x) + '</button>').join('') + '</div>' + (more ? '<button type="button" class="a103more">' + esc(L('More tools', 'Další nástroje')) + ' ›</button>' : ''));
      el.querySelectorAll('.a103x').forEach(b => b.onclick = () => { inp.value = b.textContent; inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) {} });
      const mb = el.querySelector('.a103more'); if (mb) mb.onclick = () => { close(); setTimeout(() => { try { O74.ai(o.t0 || { type: 'now' }); } catch (e) { console.error(e); } }, 220); };
    }
    el.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); const v = inp.value.trim(); if (!v) { inp.focus(); return; } close(); setTimeout(() => A102.build(v, { tg: o.t || undefined }), 200); }, true);
  }
  /* the tile: a typed sentence carries a target only when a card is open; a day or "now" would only narrow it */
  function open(t, x, y) {
    const c = t && t.type === 'card' ? A102.cardOf(t) : null;
    ORB.bubble({ x, y, title: L('What do you need?', 'Co potřebuješ?'), steps: [], t: c ? t : null, t0: t, focus: true, astro: 'tile' });
  }
  window.A103 = { can, offers, hook, open };
})();
