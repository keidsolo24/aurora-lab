/* Aurora Lab · v2083 · Labs: the test blocks in Settings (subscription test, Claude, team) sit behind one "Labs" row,
   closed by default, so Settings reads like the final app. */
(function () {
  'use strict';
  if (window.LAB84) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  let open = false;
  const html = () => '<div class="p7setg lab84" data-h="' + open + lang() + '"><button class="p7setr" data-a="lab84" aria-expanded="' + open + '"><span>Labs</span><span class="a2-t2">' + esc(open ? L('hide', 'skrýt') + ' ⌃' : L('tests', 'testy') + ' ›') + '</span></button></div>';
  function paint() {
    try {
      const st = document.getElementById('s-settings'); if (!st || !V.settingsOpen || (V.settingsPage || 'main') !== 'main') return;
      st.classList.toggle('lab84-open', open);
      const anchor = st.querySelector('.p7setg:not(.px-set):not(.lab84):not(.c82-set):not(.t83-set)') || st.querySelector('.k7aig'), cur = st.querySelector('.lab84');
      if (anchor && (!cur || cur.dataset.h !== open + lang() || cur.previousElementSibling !== anchor)) { if (cur) cur.remove(); anchor.insertAdjacentHTML('afterend', html()); }
    } catch (e) { console.error(e); }
  }
  ACT.lab84 = () => { open = !open; try { haptic(); } catch (e) {} paint(); };
  (window.SETTLE = window.SETTLE || {}).labs84 = paint; 
  window.LAB84 = { open: v => { const ch = open !== !!v; open = !!v; paint(); if (ch && window.SET85) SET85.sync(open); } };
  function start() {
    if (typeof S === 'undefined' || !S || typeof ACT === 'undefined') return setTimeout(start, 250);
    paint(); let t = 0;
    try { new MutationObserver(() => { if (t) return; t = setTimeout(() => { t = 0; paint(); }, 60); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }
  start();
})();
