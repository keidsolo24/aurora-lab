/* Nový vzhled · synchronizace Labu, stejná pravidla jako js/lab.js (drž je stejná).
   Účet z bety se jen čte. Zapisuje se do propojení Labu (telefon a počítač), do sdílených karet a do účtu založeného v Labu. */
(function () {
  if (!window.AUR_NS) return;
  window.LAB = true;
  /* ---------- copy mode: pull only ---------- */
  SY.labAllow = false;
  const _push = syncPush;
  syncPush = async function () { return SY.lab || (window.ownAcc && ownAcc()) ? _push() : 0; };   // only the Lab's own space is ever written to
  const _now = syncNow;
  syncNow = async function (o) { if (SY.labAllow || (window.ownAcc && ownAcc())) return _now(o); if (S && S.labSync) return labSyncNow(); return false; };

  /* ---------- the Lab's own link: phone ↔ computer, both ways. The beta account is only read from. ----------
     S.labSync is a second sync space. For one run it takes the place of S.sync, with its own snapshot. */
  const _sl = snapLoad, _ss = snapSave;
  snapLoad = async function () { const k = SY.lab ? 'syncsnap:lab' : 'syncsnap'; if (SY.snap && SY.snapK === k) return SY.snap; try { SY.snap = (await DB.get('kv', k)) || {}; } catch (e) { SY.snap = {}; } SY.snapK = k; return SY.snap; };
  snapSave = async function () { try { await DB.set('kv', SY.snapK || 'syncsnap', SY.snap); } catch (e) {} };
  if (typeof accSeen === 'function') { const _as = accSeen; accSeen = async function (f) { if (SY.lab) return; return _as(f); }; }
  syncSchedule = function (ms = 2500) { if (!S || (!syncOn() && !S.labSync)) return; clearTimeout(SY.timer); SY.timer = setTimeout(() => syncNow(), ms); };
  async function labRun(fn) {
    if (!S.labSync) return false; if (SY.lab || SY.busy) { SY.again = true; return false; }
    const beta = S.sync; S.sync = S.labSync; SY.lab = true; SY.snap = null;
    try { return await fn(); }
    finally { S.labSync = S.sync; S.sync = beta; SY.lab = false; SY.snap = null; SY.snapK = null; await rawSave(); }
  }
  async function labSyncNow() { return labRun(() => _now()); }
  async function labApi(path, body) { return syncApi(path, body); }
  async function labCreate() {
    const j = await labApi('/s/new', {});
    S.labSync = { sp: j.sp, secret: j.secret, dev: (S.labSync && S.labSync.dev) || uid(), cur: { r: 0, k: '' }, state: 'ok' };
    SY.snap = null; try { await DB.set('kv', 'syncsnap:lab', {}); } catch (e) {} await rawSave();
    await labSyncNow(); return labCode();
  }
  async function labCode() { const j = await labApi('/s/code', { sp: S.labSync.sp, secret: S.labSync.secret }); S.labSync.code = j.code; S.labSync.codeExp = j.exp; await rawSave(); return j; }
  async function labJoin(code) {
    const j = await labApi('/s/join', { code });
    S.labSync = { sp: j.sp, secret: j.secret, dev: uid(), cur: { r: 0, k: '' }, state: 'ok' };
    try { await DB.set('kv', 'syncsnap:lab', {}); } catch (e) {} await rawSave();
    await labRun(async () => { await syncPull(); return _now(); });   // theirs first, then ours go up
    save(); applyLook(); render();
  }
  setTimeout(() => { if (S && S.labSync) labSyncNow(); }, 1200);
  setInterval(() => { if (S && S.labSync && !document.hidden) labSyncNow(); }, 60000);
  const _att = syncAttach;
  syncAttach = async function (sp, secret, mode) {
    SY.labAllow = true;
    try { return await _att(sp, secret, mode); }
    finally { SY.labAllow = false; S.labPulled = Date.now(); save(); }
  };
  window.LABSYNC = { create: labCreate, code: labCode, join: labJoin, now: labSyncNow };
})();
