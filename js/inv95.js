/* Aurora Lab · v2095 · invitations you answer in the app, and the one-time resend of shared things.
   1) Resend: until v2094 the Lab never wrote into shared spaces but noted everything as sent.
      Once per device the notes are reset so that everything local goes up; nothing of yours is dropped.
   2) Invitation: when a person you already share something with adds you to a card or a plan,
      it no longer joins by itself. A card opens a sheet (who invites, what it is, Join / No thanks),
      a plan shows one block at the top of Plan. Your own other device still joins silently. */
(function () {
  'use strict';
  if (window.INV95 || typeof chs !== 'function' || typeof joinKey !== 'function') return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;

  /* ---------- 1) one-time resend ---------- */
  async function resend() {
    if (!window.LAB || !S || S.labShare === 2) return;
    const list = chs();
    for (const ch of list) {
      try {
        const snap = {}; for (const k of chEnts(ch).keys()) snap[k] = '~'; // differs from mine on purpose: mine is kept and sent
        SP.snaps[ch.sp] = snap; await DB.set('kv', 'snap:' + ch.sp, snap);
        ch.cur = { r: 0, k: '' }; ch.err = '';
      } catch (e) {}
    }
    S.labShare = 2; save();
    if (list.length) spoluSchedule(600);
  }

  /* ---------- 2) invitations ---------- */
  const inv = () => (S.inv || (S.inv = []));
  const no = () => (S.invNo || (S.invNo = {}));
  const whoOf = k => { try { const p = partners().find(x => x.id === k.by); if (p) return p; } catch (e) {} return { name: k.byName || '?', ini: ((k.byName || '?') + '').trim().charAt(0).toUpperCase(), color: PCOL[0], id: k.by }; };
  async function peek(k) {
    const map = new Map(); let cur = { r: 0, k: '' };
    for (let g = 0; g < 10; g++) {
      const p = await syncApi('/s/pull', { sp: k.sp, secret: k.secret, since: cur.r, sinceK: cur.k });
      for (const e of p.ents) { if (e.k.startsWith('b:')) continue; if (e.v == null) map.delete(e.k); else map.set(e.k, e.v); }
      cur = { r: p.upto, k: p.uptoK || '' }; if (!p.more) break;
    }
    const P = key => { try { return JSON.parse(map.get(key)); } catch (e) { return null; } };
    let card = null, item = null, items = 0, people = 0, byName = '';
    for (const key of map.keys()) {
      if (key.startsWith('c:')) card = P(key);
      else if (key.startsWith('i:')) { items++; if (!item) item = P(key); }
      else if (key.startsWith('u:')) { people++; if (key === 'u:' + k.by) { const u = P(key); byName = (u && u.name) || ''; } }
    }
    const clean = (o, t) => (o && window.SAFE ? SAFE.remote(o, null, t) : o);
    return { card: clean(card, 'c'), item: clean(item, 'i'), items, people, byName: String(byName).slice(0, 40) };
  }
  const _join = joinKey;
  /* a key meant for me arrived through a card we share */
  joinKey = async function (k) {
    if (!k || !k.sp || chBySp(k.sp) || no()[k.sp]) return;
    if (k.by === meId()) return _join(k); // my own doing on another device
    if (inv().some(x => x.sp === k.sp)) return;
    const rec = { sp: k.sp, secret: k.secret, kind: k.kind, ref: k.ref, by: k.by, title: String(k.title || '').slice(0, 80), ts: Date.now() };
    try { const pv = await peek(k); rec.pv = pv; rec.byName = pv.byName; if (!pv.card && !pv.item) return; } catch (e) { return; } // nothing there yet: it comes again with the next change
    inv().push(rec); save();
    show();
  };
  function prevHtml(r) {
    const c = r.pv && r.pv.card, it = r.pv && r.pv.item;
    if (c) {
      const sub = c.type === 'habit' ? L('Habit', 'Návyk') : c.type === 'month' ? L('Monthly', 'Měsíčně') : L('Project', 'Projekt');
      const n = r.pv.items, pe = r.pv.people;
      return '<section class="k95prev" style="--c:' + esc(c.color) + '"><small>' + esc(sub + L(' · Together', ' · Spolu')) + '</small><b>' + esc(c.name) + '</b><span>' + esc(n + ' ' + L(n === 1 ? 'task' : 'tasks', plural(n, 'úkol', 'úkoly', 'úkolů')) + ' · ' + pe + ' ' + L(pe === 1 ? 'person' : 'people', plural(pe, 'člověk', 'lidé', 'lidí'))) + '</span></section>';
    }
    return '<section class="k95prev pl"><small>' + esc(L('Plan together', 'Plán spolu')) + '</small><b>' + esc(it ? it.t : r.title) + '</b><span>' + esc([it && it.date ? dayShort(it.date) : '', (it && it.time) || ''].filter(Boolean).join(' · ')) + '</span></section>';
  }
  function sheet(r) {
    const w = whoOf(r), name = (w.name && w.name !== '?') ? w.name : (r.byName || '?');
    const card = r.kind === 'card';
    V.k95open = r.sp;
    openSheet({ title: '', leftLabel: L('Later', 'Později'), cls: 'joinsheet k95sheet', onClose: () => { V.k95open = null; },
      body: '<div class="joinw">' + avHTML(Object.assign({}, w, { name, ini: (name + '').trim().charAt(0).toUpperCase() || '?' }), 60) + '<div class="jt">' + esc(name + (card ? L(' invites you to a card', ' tě zve do karty') : L(' shares a plan with you', ' s tebou sdílí plán'))) + '</div></div>'
        + prevHtml(r)
        + '<p class="k95p">' + esc(card ? L('Everyone sees everything in this card. Nothing else from your Aurora.', 'Všichni uvidíte všechno v této kartě. Nic jiného z vaší Aurory.') : L('You both see this plan. Each of you ticks for themselves.', 'Tenhle plán uvidíte oba. Každý si odškrtává sám.')) + '</p>'
        + '<button class="pbtn cr press" style="width:100%;margin-top:14px" data-a="k95Yes" data-sp="' + esc(r.sp) + '">' + esc(card ? L('Join', 'Přidat se') : L('Add to Plan', 'Přidat do Plánu')) + '</button>'
        + '<button class="pbtn ghost press" style="width:100%;margin-top:8px" data-a="k95No" data-sp="' + esc(r.sp) + '">' + esc(L('No thanks', 'Ne, díky')) + '</button>' });
  }
  /* a card invitation opens by itself (once per visit); a plan waits as a block in Plan */
  function show() {
    try {
      block();
      if (typeof SH !== 'undefined' && SH.open) return;
      const r = inv().find(x => x.kind === 'card' && !(V.k95seen || (V.k95seen = {}))[x.sp]);
      if (r) { V.k95seen[r.sp] = 1; setTimeout(() => { if (!(typeof SH !== 'undefined' && SH.open)) sheet(r); }, 500); return; }
      const p = inv().find(x => x.kind !== 'card' && !(V.k95seen || (V.k95seen = {}))[x.sp]);
      if (p) { V.k95seen[p.sp] = 1; const w = whoOf(p); toast(esc(((w.name && w.name !== '?') ? w.name : (p.byName || '?')) + L(' shares a plan with you', ' s tebou sdílí plán')), { label: L('Show', 'Zobrazit'), fn: () => { go('plan'); } }); }
    } catch (e) {}
  }
  function block() {
    const list = inv().filter(x => x.kind !== 'card');
    const host = (typeof DESK !== 'undefined' && DESK.on) ? document.querySelector('#desk main.dmain') : (document.querySelector('#s-plan > .a3p') || document.getElementById('s-plan'));
    const onPlan = V.tab === 'plan' && !V.card;
    const old = document.querySelector('.k95inv');
    const sig = onPlan ? list.map(x => x.sp).join() : '';
    if (old && old.dataset.sig === sig && old.isConnected) return;
    if (old) old.remove();
    if (!sig || !host) return;
    const el = document.createElement('div'); el.className = 'k95inv'; el.dataset.sig = sig;
    el.innerHTML = list.map(r => { const w = whoOf(r), name = (w.name && w.name !== '?') ? w.name : (r.byName || '?'); const it = r.pv && r.pv.item;
      return '<div class="k95b"><div class="k95top">' + avHTML(Object.assign({}, w, { name, ini: (name + '').trim().charAt(0).toUpperCase() || '?' }), 32) + '<div><span>' + esc(name + L(' shares a plan with you', ' s tebou sdílí plán')) + '</span><b>' + esc((it ? it.t : r.title) + (it && it.date ? ' · ' + dayShort(it.date) : '') + (it && it.time ? ' ' + it.time : '')) + '</b></div></div><div class="k95ab"><button class="pri" data-a="k95Yes" data-sp="' + esc(r.sp) + '">' + esc(L('Add to Plan', 'Přidat do Plánu')) + '</button><button data-a="k95No" data-sp="' + esc(r.sp) + '">' + esc(L('No thanks', 'Ne, díky')) + '</button></div></div>'; }).join('');
    host.insertBefore(el, host.children[1] || null); // under the title row
  }
  const take = sp => { const i = inv().findIndex(x => x.sp === sp); return i >= 0 ? inv().splice(i, 1)[0] : null; };
  ACT.k95Yes = async el => {
    const r = take(el.dataset.sp); if (!r) return; save();
    el.disabled = true; el.textContent = L('Adding…', 'Přidávám…');
    try {
      await _join({ sp: r.sp, secret: r.secret, kind: r.kind, ref: r.ref });
      const ch = chBySp(r.sp); if (!ch || ch.err) throw new Error('offline');
      save(); if (typeof SH !== 'undefined' && SH.open && V.k95open) closeSheet(true);
      try { haptic(); } catch (e) {}
      if (r.kind === 'card') { go('spaces'); openCard(r.ref); } else { render(); }
    } catch (e) { inv().push(r); save(); el.disabled = false; el.textContent = r.kind === 'card' ? L('Join', 'Přidat se') : L('Add to Plan', 'Přidat do Plánu'); toast(esc(L('Could not join. Try again.', 'Nepovedlo se přidat. Zkus to znovu.'))); }
    block();
  };
  ACT.k95No = el => { const r = take(el.dataset.sp); if (r) { no()[r.sp] = 1; save(); } if (typeof SH !== 'undefined' && SH.open && V.k95open) closeSheet(true); block(); };
  ACT.k95Show = () => { const r = inv()[0]; if (r) (r.kind === 'card' ? sheet(r) : go('plan')); };

  function start() {
    if (typeof S === 'undefined' || !S || !S.cards) return setTimeout(start, 300);
    resend();
    let raf = 0; new MutationObserver(muts => { if (!inv().length && !document.querySelector('.k95inv')) return; for (const m of muts) { if (m.target && m.target.closest && m.target.closest('.k95inv')) continue; if (!raf) raf = requestAnimationFrame(() => { raf = 0; show(); }); return; } }).observe(document.body, { childList: true, subtree: true });
    setTimeout(show, 1500);
  }
  window.INV95 = { resend, show, list: () => inv().slice() };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
