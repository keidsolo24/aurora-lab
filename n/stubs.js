'use strict';
/* Nový vzhled · most ke starým souborům (sync, Spolu, účet, připomínky). Ty volají obrazovky staré Aurory; tady je přesměruju do nové.
   N = nové UI, naplní ho n/app.js. */
const ACT = {}, IC = {}, SH = { open: false, onClose: null, dirty: null };
const V = { tab: 'home', card: null, settingsOpen: false, settingsPage: '', planMode: 'list' };
const REM_OPTS = [], IOS = /iP(hone|ad|od)/.test(navigator.userAgent || '');
let A = null;
const N = window.N = {};
const ico = () => '';
const haptic = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} };
function toast(h, a) { const d = new DOMParser().parseFromString(String(h == null ? '' : h), 'text/html'); if (N.toast) N.toast(d.body.textContent, a); }
function render() { if (N.reb) N.reb(); }
function applyLook() {} function buildNav() {} function renderSettings() {} function renderHome() {} function renderSpaces() {}
function openSheet() {} function closeSheet() {} function closeViewer() {} function openItem() {} function autoFocus() {}
function confirmSheet() {} function showWelcome() { if (N.login) N.login(); } function hideWelcome() {}
function closeCard() {} function closeSettings() {} function openSettings() {}
function go(k) { if (N.go) N.go(k); }
function openCard(id) { if (N.open) N.open(id); }
function durLabel(m) { return m < 60 ? m + ' min' : !(m % 60) ? m / 60 + ' h' : !(m % 30) ? (m / 60).toString().replace('.', ',') + ' h' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; }
/* stav jádra: v n/app.js se proměnná S jmenuje stejně, ale je to pohled na obrazovku */
window.CORE = { get S() { return S; }, set S(v) { S = v; }, ACT, esc };
