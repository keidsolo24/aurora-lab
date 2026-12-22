/* Aurora Lab · v2084 · calmer Settings and swipe on steps
   1) Settings on the phone: after the look tiles there is one short list (account, orb and AI, notifications, tools, help, Labs).
      A row opens its section; nothing is removed, the groups are the app's own.
   2) Steps in lists: swipe right = done, swipe left = move to tomorrow. A small burst when a step gets done (not on Home and Spaces). */
(function () {
  'use strict';
  if (window.SET85) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  let open = null;
  function paint() {
    try {
      const st = document.getElementById('s-settings'); if (!st || !V.settingsOpen) { open = null; return; } if ((V.settingsPage || 'main') !== 'main' || document.body.classList.contains('desk')) return;
      const root = st.querySelector('.a3setp'), first = root && root.querySelector(':scope > .b7set'); if (!first) return;
      let sec = -1; const secs = [];
      const kids = [...root.children]; kids.slice(kids.indexOf(first) + 1).forEach(el => {
        const c = el.classList;
        if (c.contains('s85') || c.contains('t98-set') || c.contains('a3hd') || c.contains('a3acc') || c.contains('b7set') || c.contains('a3foot')) return;
        if (el.matches('.px-set,.c82-set,.t83-set')) { el.dataset.s85 = 'labs'; return; }
        if (c.contains('lab84')) { el.dataset.s85 = 'x'; return; }
        if (c.contains('a3sl2')) { sec++; secs[sec] = el.textContent.trim(); el.dataset.s85 = 'x'; return; }
        if (sec < 0) { sec = 0; secs[0] = ''; }
        el.dataset.s85 = String(sec);
      });
      if (open !== null && open !== 'labs' && !(+open < secs.length)) open = null;
      root.querySelectorAll(':scope > [data-s85]').forEach(el => el.classList.toggle('s85h', el.dataset.s85 === 'x' || el.dataset.s85 !== String(open)));
      const name = i => secs[i] || L('Orb and AI', 'Orb a AI'), labs = !!root.querySelector('.px-set,.c82-set,.t83-set');
      const key = [open, secs.join('|'), labs, lang()].join('~');
      let cur = root.querySelector(':scope > .s85');
      const pv = cur && cur.previousElementSibling, okPv = pv === first || (pv && pv.classList.contains('t98-set') && pv.previousElementSibling === first);   /* v2098: the Team row may sit between */
      if (!cur || cur.dataset.h !== key || !okPv) {
        if (cur) cur.remove();
        const row = (k, t) => '<button class="s85r" data-a="s85" data-k="' + k + '"><span>' + esc(t) + '</span><i>›</i></button>';
        first.insertAdjacentHTML('afterend', '<div class="s85 a2-in" data-h="' + esc(key) + '">' + (open === null ? secs.map((t, i) => row(i, name(i))).join('') + (labs ? row('labs', 'Labs') : '')
          : '<button class="s85r s85b" data-a="s85" data-k=""><i>‹</i><span>' + esc(open === 'labs' ? 'Labs' : name(+open)) + '</span></button>') + '</div>');
      }
    } catch (e) { console.error(e); }
  }
  /* v2087 · a thin progress line in the full header of a project card */
  function head() {
    try {
      const c = V.card && cardById(V.card), h = document.querySelector('#s-card.on .a3card > .a3cti'); if (!h) return; let p = h.querySelector('.f87');
      const ps = c && c.type === 'project' && !c.team && typeof projectStats === 'function' ? projectStats(c.id) : null;
      if (!ps || !ps.total) { if (p) p.remove(); return; }
      const key = ps.done + '/' + ps.total; if (p && p.dataset.h === key) return; if (p) p.remove();
      h.insertAdjacentHTML('beforeend', '<div class="f87" data-h="' + key + '" role="img" aria-label="' + key + '"><span><i style="width:' + Math.round(ps.done / ps.total * 100) + '%"></i></span><b>' + ps.done + ' / ' + ps.total + '</b></div>');
    } catch (e) { console.error(e); }
  }
  ACT.s85 = el => { const k = el.dataset.k; open = k === '' ? null : k; try { haptic(); } catch (e) {} if (window.LAB84) LAB84.open(open === 'labs'); paint(); const st = document.getElementById('s-settings'); if (st && open === null) st.scrollTop = 0; };
  (window.SETTLE = window.SETTLE || {}).flow84 = () => { paint(); head(); }; 
  window.SET85 = { sync: v => { if (v) open = 'labs'; else if (open === 'labs') open = null; paint(); }, open: k => { open = k; paint(); } };

  /* ---------- burst ---------- */
  const RMQ = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } };
  function burst(el, color) {
    if (RMQ() || !el || !el.animate) return; const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, cols = [color || '#6f8cf0', '#f4ecdc', '#3fd07f', '#f2c14e'];
    for (let i = 0; i < 14; i++) { const p = document.createElement('i'); p.className = 'f84p'; p.style.cssText = 'left:' + (x - 4) + 'px;top:' + (y - 4) + 'px;background:' + cols[i % 4]; document.body.appendChild(p);
      const ang = Math.PI * 2 * i / 14 + Math.random() * .4, d = 34 + Math.random() * 44;
      p.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + Math.cos(ang) * d + 'px,' + (Math.sin(ang) * d - 8) + 'px) scale(0)', opacity: 0 }], { duration: 560 + Math.random() * 180, easing: 'cubic-bezier(.1,.8,.2,1)' }).onfinish = () => p.remove(); }
  }
  const tog0 = ACT.toggle;
  ACT.toggle = function (el) {
    let was = null; try { const i = itemById(el.dataset.id); was = i ? isDone(i, el.dataset.d || T()) : null; } catch (e) {}
    const r = tog0.apply(this, arguments);
    try { if (was === false && !el.closest('#s-home,#s-spaces')) { const i = itemById(el.dataset.id), c = i && i.card && cardById(i.card); burst(el, c && c.color); } } catch (e) {}
    return r;
  };

  /* ---------- swipe on a step row ---------- */
  let dr = null;
  const rowOf = t => { const r = t.closest && t.closest('.a3dr'); return r && r.querySelector('.a3ck[data-a="toggle"][data-id]') ? r : null; };
  document.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button !== 0) return; if (e.clientX < 30 || (typeof SH !== 'undefined' && SH.open)) return; const r = rowOf(e.target); if (!r || e.target.closest('.a3ck')) return; dr = { r, x: e.clientX, y: e.clientY, on: false, dx: 0 }; }, true);
  document.addEventListener('pointermove', e => { if (!dr) return; const dx = e.clientX - dr.x, dy = e.clientY - dr.y;
    if (!dr.on) { if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { dr = null; return; } if (Math.abs(dx) < 12) return; dr.on = true; dr.r.classList.add('f84d'); try { dr.r.setPointerCapture(e.pointerId); } catch (_) {} }
    dr.dx = dx; dr.r.style.transform = 'translateX(' + dx + 'px)'; dr.r.dataset.f84 = dx > 0 ? 'done' : 'later'; }, true);
  function end() {
    if (!dr) return; const d = dr, r = d.r; dr = null; if (!d.on) return;
    const eat = ev => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', eat, true), 120);
    r.classList.remove('f84d'); r.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1), opacity .28s'; const clean = () => { r.style.transform = ''; delete r.dataset.f84; setTimeout(() => { r.style.transition = ''; }, 300); };
    if (Math.abs(d.dx) < 84) return clean();
    const btn = r.querySelector('.a3ck[data-a="toggle"][data-id]'), i = btn && itemById(btn.dataset.id); if (!i) return clean();
    if (d.dx > 0) { clean(); ACT.toggle(btn); return; }
    if (i.repeat || i.rep || i.days || i.sys) { clean(); toast(esc(L('This one repeats, it cannot move.', 'Tohle se opakuje, odložit nejde.'))); return; }
    const old = i.date || null, base = new Date(); base.setDate(base.getDate() + 1); const nd = ds(base);
    if (old && old >= nd) { const b2 = new Date(old + 'T12:00:00'); b2.setDate(b2.getDate() + 1); i.date = ds(b2); } else i.date = nd;
    i.mv = (i.mv || 0) + 1; i.mvAt = T(); /* v2088: the card's Data block counts how often a step was moved; v2107: and when */
    r.style.transform = 'translateX(-110%)'; r.style.opacity = 0; try { haptic(); } catch (e) {}
    setTimeout(() => { save(); try { render(); } catch (e) {} try { if (typeof DESK !== 'undefined' && DESK.on && typeof deskRender === 'function') deskRender(); } catch (e) {}
      toast(esc(L('Moved to ', 'Odloženo na ') + dayShort(i.date)), { label: t('undo'), fn: () => { i.date = old; i.mv = Math.max(0, (i.mv || 1) - 1); save(); render(); } }); }, 240);
  }
  document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);

  function start() {
    if (typeof S === 'undefined' || !S || typeof ACT === 'undefined') return setTimeout(start, 250);
    paint(); head(); let tm = 0;
    try { new MutationObserver(() => { if (tm) return; tm = setTimeout(() => { tm = 0; paint(); head(); }, 50); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }
  start();
})();
