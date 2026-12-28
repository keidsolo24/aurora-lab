/* Aurora Lab · v2119 · společné pro starý i nový vzhled
   1) Účet založený v Labu je celý jeho: synchronizuje se oběma směry (účty z bety se dál jen čtou).
   2) Nové kusy dat, které starý vzhled nekreslí, ale nesmí je ztratit: plocha Workspace a nastavení nového vzhledu.
   3) Cesta mezi vzhledy. */
(function () {
  'use strict';
  if (window.OWN119 || typeof syncEnts !== 'function') return; window.OWN119 = true;
  const _e = syncEnts;
  syncEnts = function () {
    const m = _e();
    if (S.ws && S.ws.u) m.set('p:ws', S.ws);
    if (S.n && S.n.u) m.set('p:n', { u: S.n.u, mode: S.n.mode, mat: S.n.mat, nf: S.n.nf, T: S.n.T, vx: S.n.vx });
    if (S.ownAcc && S.acc) m.set('p:own', { id: S.acc.id });
    return m;
  };
  const _a = applyEnt;
  applyEnt = function (k, v) {
    if (k === 'p:ws' || k === 'p:n' || k === 'p:own') {
      let o = null; try { o = v ? JSON.parse(v) : null; } catch (e) {} if (!o || typeof o !== 'object') return;
      if (k === 'p:own') { if (S.acc ? S.acc.id === o.id : true) S.ownAcc = o.id; }
      else if (k === 'p:ws') { if (!S.ws || !(S.ws.u > o.u)) S.ws = o; }
      else if (!S.n || !(S.n.u > o.u)) S.n = Object.assign({}, S.n, o);
      return;
    }
    return _a.apply(this, arguments);
  };
  const _s = accSignedIn;
  accSignedIn = async function (j, o) { if (o && o.created) S.ownAcc = j.id; return _s(j, o); };
  /* smí se do účtu zapisovat? jen když vznikl v Labu */
  window.ownAcc = () => !!(S && S.acc && S.ownAcc && S.ownAcc === S.acc.id);
  /* starý vzhled: řádek zpátky do nového */
  if (!window.N && document.getElementById('s-settings')) setInterval(() => {
    try {
      const st = document.getElementById('s-settings'), w = document.querySelector('.own119');
      if (!V.settingsOpen || (V.settingsPage || 'main') !== 'main') return; if (w && st.contains(w)) return;
      const b = document.createElement('button'); b.className = 'own119'; b.type = 'button';
      b.style.cssText = 'display:block;width:calc(100% - 32px);margin:0 16px 16px;padding:16px 20px;border:0;border-radius:24px;background:#c0a5ff;color:#2b1168;font:700 17px/1.2 Inter,sans-serif;text-align:left;cursor:pointer';
      b.textContent = lang() === 'cs' ? 'Otevřít nový vzhled' : 'Open the new look (Czech)';
      b.onclick = () => { try { localStorage.removeItem('aurOld'); localStorage.setItem('aurNew', '1'); } catch (e) {} location.href = 'n.html'; };
      st.appendChild(b);
    } catch (e) {}
  }, 700);
})();
