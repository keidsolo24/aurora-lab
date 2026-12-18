/* Aurora Lab · v2113 · Inside the iPhone app (the Expo shell sets window.NATIVE before the page loads).
   On the web this file does nothing. In the app it hides the owner's own tools (Keiro, Lab tools, link reader server,
   Claude connector setup, Studio skill); 5 taps on the version line at the bottom of Settings show them again. */
(function () {
  'use strict';
  if (!window.NATIVE || window.N113) return;
  const root = document.documentElement, KEY = 'aurDev';
  let ver = '';
  try { const s = document.currentScript && document.currentScript.src; ver = s ? (new URL(s).searchParams.get('v') || '') : ''; } catch (e) {}
  const on = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  root.classList.add('native'); root.classList.toggle('ndev', on());
  const css = document.createElement('style');
  css.textContent = [
    'html.native:not(.ndev) [data-a="keiroSettings"]', 'html.native:not(.ndev) [data-a="labPull"]',
    'html.native:not(.ndev) [data-a="srcSetup"]', 'html.native:not(.ndev) [data-a="a3LabPage"]',
    'html.native:not(.ndev) .p5ao .p5seg', 'html.native:not(.ndev) .a3studio'
  ].join(',\n') + ' { display: none !important; }\n'
    + 'html.native:not(.ndev) .sec:has(> .grp > [data-a="keiroSettings"]:only-child), html.native:not(.ndev) .sec:has(> .grp > [data-a="labPull"]:only-child) { display: none !important; }';
  document.head.appendChild(css);
  window.N113 = {
    ver,
    dev() {
      const next = !on(); try { localStorage.setItem(KEY, next ? '1' : '0'); } catch (e) {}
      root.classList.toggle('ndev', next);
      try { const cs = typeof lang === 'function' && lang() === 'cs'; toast(esc(next ? (cs ? 'Nástroje zapnuté' : 'Tools shown') : (cs ? 'Nástroje skryté' : 'Tools hidden'))); } catch (e) {}
      try { haptic('medium'); } catch (e) {}
    }
  };
})();
