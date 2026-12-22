/* Aurora Lab · v2118 · one repaint instead of many.
   The screens are drawn first and about ten later layers add their parts to them. Each layer used to wait on its own timer
   (50 to 700 ms), so a page showed two states under each other and jumped into place. Here every layer registers its painter in
   window.SETTLE; when a screen is redrawn, all of them run in the same tick, before the phone paints the first frame.
   The old timers stay as a safety net: every painter does nothing when its part is already there. */
(function () {
  'use strict';
  if (window.SETTLED) return;
  const ORDER = ['orb74', 'ai75', 'labs84', 'plus80', 'claude82', 'team83', 'flow84', 'desk88', 'card91', 'team91', 'masc100', 'astro102', 'set117', 'set99', 'heads', 'homefit'];
  let busy = false;
  const list = () => { const R = window.SETTLE || {}; return ORDER.filter(k => typeof R[k] === 'function').map(k => R[k]); };
  function run(mo, max) {
    if (busy || typeof S === 'undefined' || !S || !S.cards) return; busy = true;
    try {
      const fns = list();
      /* one layer can depend on another one, so repeat until nobody changes anything */
      for (let n = 0; n < max; n++) { fns.forEach(f => { try { f(); } catch (e) { console.error(e); } }); if (!mo.takeRecords().length) break; }
    } finally { busy = false; }
  }
  function start() {
    if (typeof S === 'undefined' || !S || !S.cards || !window.O74 || !document.getElementById('app')) return setTimeout(start, 120);
    /* a MutationObserver callback runs right after the redraw and before the next frame */
    document.querySelectorAll('#app .scr, #s-settings, #s-card').forEach(el => {
      if (el._settle) return; el._settle = 1; const set = el.id === 's-settings';
      const mo = new MutationObserver(() => { if (document.body.classList.contains('desk')) return; run(mo, set ? 6 : 3); });
      mo.observe(el, { childList: true, subtree: set });
    });
  }
  window.SETTLED = { list };
  start();
})();
