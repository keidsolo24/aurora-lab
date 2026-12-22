/* v2117 · the two old Settings pages (Phone and computer, Notifications) get the same head as the other
   sub pages: "‹ Settings" on top and a coloured block with the page name. Phone layout only. */
(() => {
  const L = (en, cs) => (typeof lang === 'function' && lang() === 'cs' ? cs : en);
  function fix() {
    if (document.body.classList.contains('desk')) return;
    const st = document.getElementById('s-settings'); if (!st) return;
    const hd = st.querySelector(':scope > .hdr'), h1 = st.querySelector(':scope > h1.t1');
    if (!hd || !h1 || hd.classList.contains('s117hd')) return;
    hd.classList.add('s117hd');
    const sp = hd.querySelector(':scope > span'); const t = document.createElement('b'); t.className = 's117t'; t.textContent = L('Settings', 'Nastavení');
    if (sp) sp.replaceWith(t); else hd.appendChild(t);
    const b = document.createElement('button'); b.className = 's117h a2-in'; b.dataset.a = 'settingsBack';
    b.innerHTML = '<i aria-hidden="true">‹</i><span></span>'; b.querySelector('span').textContent = h1.textContent.trim();
    h1.replaceWith(b);
  }
  function watch() {
    const st = document.getElementById('s-settings'); if (!st) return setTimeout(watch, 300);
    (window.SETTLE = window.SETTLE || {}).set117 = fix; 
    new MutationObserver(fix).observe(st, { childList: true }); fix();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
