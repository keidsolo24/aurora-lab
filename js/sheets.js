'use strict';
/* ============ SHEETS & VIEWER ============ */
function cardChips(sel, suggested, act = 'pickCard') {
  const order = S.cards.slice().sort((a, b) => (b.id === suggested) - (a.id === suggested));
  return order.map(c => '<button class="chip ' + (sel === c.id ? 'cr' : 'in') + ' press" data-a="' + act + '" data-k="' + c.id + '"><span class="dot" style="--c:' + c.color + (c.id === suggested ? ';box-shadow:0 0 6px ' + c.color : '') + '"></span>' + esc(c.name) + '</button>').join('')
    + '<button class="chip ' + (!sel ? 'cr' : 'in') + ' press" data-a="' + act + '" data-k="">' + esc(t('noCard')) + '</button>';
}
/* ---------------- ADD / EDIT (tiles + list) ---------------- */
let A = null;
const REM_OPTS = [['off', 'rOff'], [0, 'rAt'], [10, 'r10'], [30, 'r30'], [60, 'r60'], ['eve', 'rEve']];
const QUICK_TIMES = ['08:00', '10:00', '12:00', '14:00', '18:00', '20:00'];
function durLabel(m) { if (m < 60) return m + ' min'; if (!(m % 60)) return m / 60 + ' h'; if (!(m % 30)) return (m / 60).toString().replace('.', lang() === 'cs' ? ',' : '.') + ' h'; return Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; }
const DUR_OPTS = [15, 30, 45, 60, 90, 120];
const endOf = (time, dur) => mtime((tmin(time) + (dur || 45)) % 1440);
function remLabel(r) { const o = REM_OPTS.find(x => x[0] === r); return o ? t(o[1]) : t('r10'); }
function suggestCard(txt) {
  if (A.cardTouched) return A.card;
  const low = (txt || '').toLowerCase();
  const hit = S.cards.find(c => c.name.length > 2 && low.includes(c.name.toLowerCase()));
  return hit ? hit.id : A.baseCard;
}
function openAdd(o = {}) {
  const base = o.date !== undefined ? o.date : T();
  const mode = o.mode === 'photo' || o.mode === 'note' ? 'note' : 'plan';
  A = { mode, editId: null, text: o.text || '', card: o.card || null, baseCard: o.card || (S.lastCard && cardById(S.lastCard) ? S.lastCard : null), cardTouched: !!o.card,
    date: base, baseDate: base, time: null, repeat: null, days: [], dur: 45, remind: S.push && S.push.def != null ? S.push.def : 10,
    dT: false, tT: false, rT: false, tile: null, row: null, mon: null, file: null, url: null, kind: null, fromMoment: o.fromMoment || null, color: o.color || null, spans: [], first: !!o.first };
  if (mode === 'note') { A.baseCard = o.card || null; A.card = o.card || null; }
  else if (!o.card) A.card = A.baseCard;
  if (mode === 'plan' && o.card && (cardById(o.card) || {}).type === 'month') { A.repeat = 'monthly'; A.rT = true; A.mwin = null; }
  if (A.text) applyParse();
  openAddSheet(o.pickPhoto);
}
function openItem(id) {
  const i = itemById(id); if (!i) return;
  const rep = i.repeat === 'weekly' ? 'days' : (i.repeat || null);
  A = { mode: 'plan', editId: id, text: i.t, card: i.card || null, baseCard: i.card || null, cardTouched: true, date: i.date || null, baseDate: i.date || null, time: i.time || null,
    repeat: rep, days: i.repeat === 'weekly' ? [dow(i.date || T())] : (i.days || []).slice(), dur: i.dur || 45, remind: i.remind === undefined ? (S.push.def != null ? S.push.def : 10) : (i.remind === null ? 'off' : i.remind),
    dT: true, tT: true, rT: true, tile: null, row: null, mon: null, color: i.color || null, spans: [], mwin: i.mlast ? { last: true } : i.mfrom ? { from: i.mfrom, to: i.mto || i.mfrom } : null };
  A.orig = JSON.stringify(planFields());
  openAddSheet(false);
}
function openAddSheet(pickPhoto) {
  const head = A.first ? '<span class="tl">' + esc(t('firstT')) + '</span>' : A.editId ? '<span class="tl">' + esc(t('editT')) + '</span>'
    : '<div class="seg in mseg"><button class="' + (A.mode === 'plan' ? 'on' : '') + '" data-a="aMode" data-k="plan">' + esc(t('planT')) + '</button><button class="' + (A.mode === 'note' ? 'on' : '') + '" data-a="aMode" data-k="note">' + esc(t('idea')) + '</button></div>';
  openSheet({ titleHTML: head, leftHTML: '<button class="xbtn in press" data-a="sheetCancel" aria-label="' + esc(t('cancel')) + '">' + ico('x', 16, 2.4) + '</button>', right: saveLabel(), rightDisabled: !canSave(), body: addBody(), mount: () => mountAdd(pickPhoto), onSave: () => saveAdd(), dirty: addDirty, restore: (a => () => { A = a; A.tile = null; A.row = null; A.mon = null; openAddSheet(false); })(A), cls: 'addsheet' });
  if (!A.editId && A.init == null) A.init = addSnap();
}
function saveLabel() { return A.editId ? t('save') : A.mode === 'note' ? t('throwIt') : t('addBtn'); }
/* only what the person changed counts: text prefilled from Board / a link is not a draft */
function addSnap() { return JSON.stringify([A.mode, A.text.trim(), A.mode === 'plan' ? planFields() : A.card]); }
function addDirty() { if (!A) return false; if (A.editId) return JSON.stringify(planFields()) !== A.orig; if (A.file) return true; return !!(A.text || '').trim() && addSnap() !== A.init; }
function planFields() { return [A.text.trim(), A.card, A.date, A.time, A.repeat, (A.days || []).join(), A.dur, A.remind, A.color, JSON.stringify(A.mwin || null)]; }
function canSave() { return A.mode === 'note' ? !!(A.text.trim() || A.file) : !!A.text.trim(); }

/* ----- parse typed sentence into fields (fields the user tapped stay as tapped) ----- */
function applyParse() {
  if (A.editId) { A.spans = []; return; }
  const p = NL(A.text); A.spans = p.spans;
  if (!A.dT) A.date = p.date || (p.repeat ? T() : A.baseDate);
  if (!A.tT) A.time = p.time;
  if (!A.durT) { if (p.dur) { A.dur = p.dur; A._pdur = true; } else if (A._pdur) { A.dur = 45; A._pdur = false; } }
  if (!A.rT) { A.repeat = p.repeat; A.days = p.days || []; }
  if (p.card && !A.cardTouched) { A.card = p.card; A._tagCard = true; }
  else if (!A.cardTouched) { const sc = suggestCard(A.text); A.card = A._tagCard && !p.card ? sc : (p.card || sc); A._tagCard = !!p.card; }
}

/* ----- body ----- */
function addBody() {
  if (A.mode === 'note') {
    return '<div class="fld in big ideaf"><textarea id="aText" rows="3" enterkeyhint="send" placeholder="' + esc(t('ideaPh')) + '" aria-label="' + esc(t('idea')) + '">' + esc(A.text) + '</textarea>' + clrBtn() + '</div>'
      + '<div id="aDyn">' + noteDyn() + '</div>';
  }
  return (A.first ? '<h2 class="fq">' + esc(t('firstQ')) + '</h2>' : '') + '<div class="fld in big"><div class="mirror" id="aMirror"></div><textarea id="aText" rows="1" enterkeyhint="done" placeholder="' + esc(t('planPh')) + '" aria-label="' + esc(t('title')) + '">' + esc(A.text) + '</textarea>' + clrBtn() + '</div>'
    + (A.first ? firstEx() : '') + '<div id="aDyn">' + planDyn() + '</div>';
}
/* v20: first run asks one question and shows three sentences Aurora can read */
const FIRST_EX = { en: ['Workout mon wed fri at 8pm', 'Read 20 min every day', 'Portfolio tomorrow at 10'], cs: ['Trénink po st pá ve 20', 'Číst 20 minut každý den', 'Portfolio zítra v 10'] };
function firstEx() { return '<div class="fex"><span class="cap">' + esc(t('firstEx')) + '</span><div class="chips wrap">' + FIRST_EX[lang() === 'cs' ? 'cs' : 'en'].map(x => '<button class="chip in press" data-a="aEx" data-k="' + esc(x) + '">' + esc(x) + '</button>').join('') + '</div></div>'; }
ACT.aEx = el => { const ta = $('#aText'); if (!ta) return; ta.value = el.dataset.k; ta.dispatchEvent(new Event('input', { bubbles: true })); try { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {} };
function clrBtn() { return '<button class="clr" id="aClr" data-a="aClear" aria-label="' + esc(t('clearTx')) + '"' + (A.text ? '' : ' hidden') + '>' + ico('x', 12, 3) + '</button>'; }
function tileB(k, cap, val, sub, dot) {
  const on = A.tile === k;
  return '<button class="atile ' + (on ? 'cr' : 'in') + ' press" data-a="aTile" data-k="' + k + '" aria-expanded="' + on + '"><span class="cap">' + esc(cap) + '</span><span class="v">' + (dot ? '<span class="dot" style="--c:' + dot + '"></span>' : '') + '<span>' + val + '</span></span><small>' + esc(sub) + '</small></button>';
}
function whenVal() {
  if (A.repeat) { const d = A.date || T(); return [d <= T() ? esc(t('today')) : esc(dayShort(d)) + '.', lang() === 'cs' ? 'začíná' : 'starts']; }
  if (!A.date) return [esc(t('noDay')), t('anyTimeS')];
  const n = daysBetween(T(), A.date);
  if (n === 0) return [esc(t('today')), dayShort(A.date).toLowerCase() + '.'];
  if (n === 1) return [esc(t('tomorrow')), dayShort(A.date).toLowerCase() + '.'];
  return [esc(dayShort(A.date)) + '.', n > 1 ? (lang() === 'cs' ? 'za ' + n + ' dní' : 'in ' + n + ' days') : (lang() === 'cs' ? 'před ' + (-n) + ' dny' : (-n) + ' days ago')];
}
function aWinEff() { if (A.mwin) return A.mwin; const c = A.card && cardById(A.card); return c && c.win ? c.win : { from: +(A.date || T()).slice(8), to: +(A.date || T()).slice(8) }; }
function repVal() {
  if (!A.repeat) return [esc(t('off')), lang() === 'cs' ? 'jednou' : 'once'];
  if (A.repeat === 'monthly') return [esc(lang() === 'cs' ? 'Měsíčně' : 'Monthly'), winText(aWinEff()) + (lang() === 'cs' ? ' každý měsíc' : ' each month')];
  if (A.repeat === 'daily') return [esc(t('dailyS')), t('everyDay')];
  if (A.repeat === 'weekdays') return [esc(t('wkdaysS')), lang() === 'cs' ? 'Po – Pá' : 'Mon – Fri'];
  const ds = (A.days || []).slice().sort((a, b) => a - b);
  if (!ds.length) return [esc(t('selDays')), lang() === 'cs' ? 'vyber dny' : 'pick days'];
  return [esc(ds.map(k => WD[lang()][k]).join(' ')), goalText(ds.length)];
}
function planDyn() {
  const [wv, ws] = whenVal(); const [rv, rs] = repVal(); const c = cardById(A.card);
  let h = '<div class="atiles">'
    + tileB('when', t('when'), wv, ws)
    + tileB('time', t('time'), A.time ? esc(A.time) + '<i class="tend">–' + endOf(A.time, A.dur) + '</i>' : '—', A.time ? t('forDur', durLabel(A.dur || 45)) : t('noTimeS'))
    + tileB('card', t('cardCap'), c ? esc(c.name) : esc(t('noCard')), c ? (c.type === 'habit' ? t('countsStreak') : t('projectT')) : A.color ? (lang() === 'cs' ? 'vlastní barva' : 'own colour') : t('optional'), c ? c.color : A.color)
    + tileB('rep', t('repeat'), rv, rs) + '</div>';
  if (A.tile) h += '<div class="atray in">' + trayHTML() + '</div>';
  const pr = partnerRow();
  const mr = momRow(A.fromMoment || (A.editId && (itemById(A.editId) || {}).mom));
  if (A.time || pr || mr) {
    h += '<div class="alist in">' + mr + (A.time ? ''
      + listRow('dur', 'dur', t('length'), durLabel(A.dur || 45) + ' · ' + A.time + '–' + endOf(A.time, A.dur), () => { const other = !DUR_OPTS.includes(A.dur || 45); return '<div class="chips wrap">' + DUR_OPTS.map(m => '<button class="chip ' + ((A.dur || 45) === m ? 'cr' : 'in') + ' press" data-a="aDur" data-k="' + m + '">' + durLabel(m) + '</button>').join('')
        + '<label class="chip pick ' + (other ? 'cr' : 'in') + '">' + ico('clock', 15, 2) + esc(other ? (lang() === 'cs' ? 'do ' : 'until ') + endOf(A.time, A.dur) : (lang() === 'cs' ? 'Do…' : 'Until…')) + '<input type="time" id="aEndIn" value="' + endOf(A.time, A.dur) + '" aria-label="' + esc(lang() === 'cs' ? 'Konec' : 'End') + '"></label></div>'; })
      + listRow('rem', 'bell', t('remind'), remLabel(A.remind), () => '<div class="chips wrap">' + REM_OPTS.map(([k, l]) => '<button class="chip ' + (A.remind === k ? 'cr' : 'in') + ' press" data-a="aRem" data-k="' + k + '">' + esc(t(l)) + '</button>').join('') + '</div>' + (!S.push.on ? '<div class="muted asub">' + esc(lang() === 'cs' ? 'Notifikace zapneš v Nastavení → Notifikace.' : 'Turn on notifications in Settings → Notifications.') + '</div>' : '')) : '')
      + pr + '</div>';
  }
  h += '<div class="hint"><span class="led" style="--c:' + itemColor({ card: A.card, color: A.color }) + '"></span><span id="aHint">' + landsText() + shareHint() + '</span></div>';
  if (A.editId) {
    const i = itemById(A.editId); const d = i.repeat ? T() : (i.date || T()); const on = isDone(i, d);
    const ch = typeof chOfItem === 'function' ? chOfItem(i) : null;
    if (ch && members(ch).length > 1) {
      const cs = lang() === 'cs';
      h += '<span class="cap lab">' + esc(cs ? 'Kdo má hotovo' : 'Who is done') + '</span><section class="grp frost solid">' + members(ch).map(m => '<div class="srow">' + avHTML(m, 28) + '<span class="tx">' + esc(m.me ? (cs ? 'Ty' : 'You') : m.name) + (m.login ? '<small>@' + esc(m.login) + '</small>' : '') + '</span><span class="r"' + (doneBy(i, d, m.id) ? ' style="color:var(--green)">' + ico('check', 15, 2.6) + esc(cs ? 'hotovo' : 'done') : '>' + esc(cs ? 'zatím ne' : 'not yet')) + '</span>' + (ch.kind === 'item' && canRemove(ch, m) ? '<button class="prm press" data-a="spRemoveItem" data-k="' + esc(m.id) + '" aria-label="' + esc(cs ? 'Odebrat ' + m.name : 'Remove ' + m.name) + '">' + esc(cs ? 'Odebrat' : 'Remove') + '</button>' : '') + '</div>').join('') + '</section>';
    }
    if (ch && ch.kind === 'item') h += '<div class="btnrow" style="margin-top:14px"><button class="pbtn ghost press" data-a="spLeaveItem">' + ico('leave', 17, 2) + esc(lang() === 'cs' ? 'Odebrat mě z toho' : 'Leave this') + '</button></div>';
    h += '<div class="btnrow"><button class="pbtn ' + (on ? 'ghost' : 'cr') + ' press" data-a="eDone">' + ico(on ? 'repeat' : 'check', 18, 2.4) + esc(on ? t('markUndone') : t('markDone')) + '</button></div>'
      + '<div class="btnrow" style="margin-top:8px"><button class="pbtn danger press" data-a="eDelete">' + ico('trash', 18, 2) + esc(t('deleteItem')) + '</button></div>';
  }
  return h;
}
/* "Chceš přidat parťáka?" — share one plan item with someone (or it comes from a shared card) */
function partnerRow() {
  if (A.mode !== 'plan' || typeof partners !== 'function') return '';
  const cs = lang() === 'cs'; const c = cardById(A.card);
  const stat = (label, val) => '<div class="lrw static"><span class="li">' + ico('users', 15, 2) + '</span><span class="ll">' + esc(label) + '</span><span class="lv"><b>' + esc(val) + '</b></span></div>';
  if (c && c.sh) { const o = others(chOfCard(c) || {}); return stat(cs ? 'Parťák' : 'Partner', o.length ? namesOf(o) + (cs ? ' · z karty' : ' · from card') : (cs ? 'karta Spolu' : 'shared card')); }
  if (A.editId) { const it = itemById(A.editId); const ch = it && it.ish ? chBySp(it.ish) : null; if (ch) { const o = others(ch); return '<div class="lrw static shst">' + (o.length ? avStack(members(ch), 24) : '<span class="li">' + ico('users', 15, 2) + '</span>') + '<span class="ll">' + esc(o.length ? (cs ? 'Sdíleno ' : 'Shared ') + withNames(o) : (cs ? 'Sdílená věc' : 'Shared item')) + '</span><span class="lv"><b class="' + (o.length ? 'ok' : '') + '">' + esc(o.length ? (cs ? 'vidí to ✓' : 'sees it ✓') : (cs ? 'čeká, až si to otevře' : 'waiting to open')) + '</b></span></div>'; } }
  const ps = partners();
  const sel = A.partner === 'invite' ? (cs ? 'Pozvat nového' : 'Invite new') : A.partner ? ((ps.find(p => p.id === A.partner) || {}).name || '') : (cs ? 'Nikdo' : 'Nobody');
  return listRow('partner', 'users', A.partner ? (cs ? 'Parťák' : 'Partner') : (cs ? 'Chceš přidat parťáka?' : 'Add a partner?'), sel, () => '<div class="chips wrap"><button class="chip ' + (!A.partner ? 'cr' : 'in') + ' press" data-a="aPartner" data-k="">' + esc(cs ? 'Nikdo' : 'Nobody') + '</button>'
    + ps.map(p => '<button class="chip ' + (A.partner === p.id ? 'cr' : 'in') + ' press" data-a="aPartner" data-k="' + p.id + '">' + avHTML(p, 20) + esc(p.name) + '</button>').join('')
    + '<button class="chip ' + (A.partner === 'invite' ? 'cr' : 'in') + ' press" data-a="aPartner" data-k="invite">' + ico('plus', 14, 2.4) + esc(cs ? 'Pozvat' : 'Invite') + '</button></div><div class="muted asub">' + esc(cs ? 'Sdílí se jen tahle jedna věc. Nic jiného.' : 'Only this one item is shared. Nothing else.') + '</div>');
}
function shareHint() {
  if (A.mode !== 'plan' || typeof partners !== 'function') return '';
  const cs = lang() === 'cs'; const c = cardById(A.card); let o = [];
  if (c && c.sh) o = others(chOfCard(c) || {});
  else if (A.partner && A.partner !== 'invite') o = partners().filter(p => p.id === A.partner);
  else if (A.editId) { const it = itemById(A.editId); const ch = it && it.ish ? chBySp(it.ish) : null; if (ch) o = others(ch); }
  if (A.partner === 'invite') return ' ' + esc(cs ? 'Po uložení dostaneš odkaz pro parťáka.' : 'You get a link after saving.');
  return o.length ? ' ' + esc(cs ? 'Uvidí to i ' + namesOf(o) + '.' : namesOf(o) + ' will see it too.') : '';
}
/* plan item without a card can carry its own colour (with a card, the card's colour wins) */
function colorRow() {
  if (A.mode !== 'plan' || cardById(A.card)) return '';
  const cur = A.color || '#9fb3c4';
  return '<div class="acol"><span class="cap">' + esc(lang() === 'cs' ? 'Barva' : 'Colour') + '</span><span class="sws">' + COLORS.map(c => '<button class="sw press' + (cur === c ? ' on' : '') + '" style="--c:' + c + '" data-a="aColor" data-k="' + c + '" aria-label="' + c + '" aria-pressed="' + (cur === c) + '"></button>').join('') + '</span></div>';
}
ACT.aColor = el => { A.color = el.dataset.k === '#9fb3c4' ? null : el.dataset.k; A.tile = null; haptic(); updAdd(); };
ACT.aPartner = el => { A.partner = el.dataset.k || null; A.row = null; updAdd(); };
function momName(m) { const cs = lang() === 'cs'; return m.kind === 'video' ? (cs ? 'Video z Boardu' : 'Video from Board') : m.kind === 'photo' ? (cs ? 'Fotka z Boardu' : 'Photo from Board') : m.kind === 'link' ? (m.site || (cs ? 'Odkaz z Boardu' : 'Link from Board')) : (cs ? 'Nápad z Boardu' : 'Idea from Board'); }
const momThumb = m => m && (m.kind === 'photo' || m.kind === 'video') ? mediaNow(m.thumb || m.img) : '';
/* the Board thing a plan item came from: thumbnail + what it is; tap opens it */
function momRow(id) {
  const m = id && S.moments.find(x => x.id === id); if (!m) return '';
  const cs = lang() === 'cs'; const u = momThumb(m);
  const what = m.kind === 'video' ? (cs ? 'video' : 'video') : m.kind === 'photo' ? (cs ? 'fotka' : 'photo') : m.kind === 'link' ? (cs ? 'odkaz' : 'link') : (cs ? 'nápad' : 'idea');
  return '<button class="lrw press amom" data-a="viewMoment" data-id="' + m.id + '">' + (u ? '<img class="amth" src="' + u + '" alt="">' : '<span class="li">' + ico(m.kind === 'link' ? 'link' : 'note', 15, 2) + '</span>') + '<span class="ll">' + esc(cs ? 'Z Boardu' : 'From Board') + '</span><span class="lv"><b>' + esc(what) + '</b>' + ico('chev', 13, 2.4) + '</span></button>';
}
function listRow(k, icn, label, val, body) {
  const on = A.row === k;
  return '<button class="lrw press" data-a="aRow" data-k="' + k + '" aria-expanded="' + on + '"><span class="li">' + ico(icn, 15, 2) + '</span><span class="ll">' + esc(label) + '</span><span class="lv"><b>' + esc(val) + '</b>' + ico(on ? 'chevD' : 'chev', 13, 2.4) + '</span></button>' + (on ? '<div class="lexp">' + body() + '</div>' : '');
}
function trayHTML() {
  const cs = lang() === 'cs';
  if (A.tile === 'when') {
    if (A.mon) return monHTML();
    const days = [0, 1, 2, 3, 4, 5, 6].map(k => addD(T(), k));
    return '<div class="d7">' + days.map((d, k) => '<button class="dpl ' + (A.date === d ? 'cr' : 'in') + ' press" data-a="aDay" data-k="' + d + '"><span>' + esc(k === 0 ? t('today') : WD[lang()][dow(d)]) + '</span><b>' + dOf(d).getDate() + '</b></button>').join('') + '</div>'
      + '<div class="chips wrap" style="margin-top:8px"><button class="chip ' + (A.date && daysBetween(T(), A.date) > 6 || (A.date && A.date < T()) ? 'cr' : 'in') + ' press" data-a="aMon">' + ico('cal', 15, 2) + esc(A.date && (daysBetween(T(), A.date) > 6 || A.date < T()) ? dayShort(A.date) : t('otherDay')) + '</button>'
      + (!A.repeat ? '<button class="chip ' + (!A.date ? 'cr' : 'in') + ' press" data-a="aDay" data-k="">' + esc(t('noDay')) + '</button>' : '') + '</div>';
  }
  if (A.tile === 'time') {
    const other = A.time && !QUICK_TIMES.includes(A.time);
    return '<div class="chips wrap"><button class="chip ' + (!A.time ? 'cr' : 'in') + ' press" data-a="aTime" data-k="">' + esc(t('noTime')) + '</button>'
      + QUICK_TIMES.map(x => '<button class="chip ' + (A.time === x ? 'cr' : 'in') + ' press" data-a="aTime" data-k="' + x + '">' + x + '</button>').join('')
      + '<label class="chip pick ' + (other ? 'cr' : 'in') + '">' + ico('clock', 15, 2) + esc(other ? A.time : t('otherTime')) + '<input type="time" id="aTimeIn" value="' + (A.time || '') + '" aria-label="' + esc(t('time')) + '"></label></div>';
  }
  if (A.tile === 'card') {
    const sug = suggestCard(A.text);
    return '<div class="chips wrap" id="aCards">' + cardChips(A.card, sug) + '</div>' + colorRow();
  }
  if (A.tile === 'rep') {
    const segs = [['', t('off')], ['daily', t('dailyS')], ['weekdays', t('wkdaysS')], ['days', t('selDays')], ['monthly', cs ? 'Měsíčně' : 'Monthly']];
    const mc = A.card && cardById(A.card) && cardById(A.card).type === 'month' ? cardById(A.card) : null;
    if (A.repeat === 'monthly') return '<div class="seg in seg5">' + segs.map(([k, l]) => '<button class="' + ((A.repeat || '') === k ? 'on' : '') + '" data-a="aRepeat" data-k="' + k + '">' + esc(l) + '</button>').join('') + '</div>' + winPicker('aw', A.mwin, mc ? mc.win : null, aWinEff());
    return '<div class="seg in seg5">' + segs.map(([k, l]) => '<button class="' + ((A.repeat || '') === k ? 'on' : '') + '" data-a="aRepeat" data-k="' + k + '">' + esc(l) + '</button>').join('') + '</div>'
      + (A.repeat === 'days' ? '<div class="wdsel">' + WD1[lang()].map((l, k) => '<button class="' + ((A.days || []).includes(k) ? 'cr' : 'in') + ' press" data-a="aWd" data-k="' + k + '" aria-pressed="' + (A.days || []).includes(k) + '" aria-label="' + esc(WD[lang()][k]) + '">' + l + '</button>').join('') + '</div>' : '')
      + (cs ? '' : '');
  }
  return '';
}
function monHTML() {
  const [y, m] = A.mon.split('-').map(Number); const first = y + '-' + pad(m) + '-01'; const nDays = new Date(y, m, 0).getDate(); const off = dow(first);
  let g = WD1[lang()].map(w => '<span class="wl">' + w + '</span>').join('');
  for (let k = 0; k < off; k++) g += '<span></span>';
  for (let k = 1; k <= nDays; k++) { const d = y + '-' + pad(m) + '-' + pad(k); g += '<button class="' + (d === A.date ? 'cr' : '') + (d === T() ? ' td' : '') + (d < T() ? ' past' : '') + '" data-a="aDay" data-k="' + d + '">' + k + '</button>'; }
  return '<div class="amh"><button class="cb in press" data-a="aMonShift" data-n="-1" aria-label="Previous month">' + ico('chevL', 15, 2.4) + '</button><b>' + esc(MON[lang()][m - 1] + ' ' + y) + '</b><button class="cb in press" data-a="aMonShift" data-n="1" aria-label="Next month">' + ico('chev', 15, 2.4) + '</button></div><div class="amg">' + g + '</div>';
}
function noteDyn() {
  const c = cardById(A.card);
  let h = '';
  if (A.file) h += '<div class="mediaprev" style="margin-top:10px">' + (A.kind === 'video' ? '<video src="' + A.url + '" controls playsinline muted></video>' : '<img src="' + A.url + '" alt="">') + '<button class="xbtn in press mrm" data-a="aNoFile" aria-label="' + esc(t('removeFile')) + '">' + ico('x', 14, 2.6) + '</button>' + ((A.more || []).length ? '<span class="mpmore">' + A.more.map(x => '<i style="background-image:url(' + x.url + ')"></i>').join('') + '<b>' + (A.more.length + 1) + '</b></span>' : '') + '</div>';
  h += '<div class="alist in">'
    + '<label class="lrw pick press"><span class="li">' + ico('photo', 15, 2) + '</span><span class="ll">' + esc(t('photoVideo')) + '</span><span class="lv"><b>' + esc(A.file ? t('change') : '') + '</b>' + ico('plus', 13, 2.4) + '</span><input type="file" id="aFile" accept="image/*,video/*" multiple></label>'
    + listRow('card', 'card', t('cardCap'), c ? c.name : t('noCard'), () => '<div class="chips wrap" id="aCards">' + cardChips(A.card, suggestCard(A.text)) + '</div>')
    + '</div>';
  h += '<div class="hint"><span class="led" style="--c:' + cardColor(A.card) + '"></span><span id="aHint">' + esc(c ? t('ideaLandsCard', c.name) : t('ideaLands')) + '</span></div>';
  return h;
}
function landsText() {
  const parts = [];
  if (A.repeat === 'monthly') {
    const cs = lang() === 'cs'; const w = aWinEff(); const [a] = mRange({ repeat: 'monthly', mfrom: w.from, mto: w.to, mlast: w.last }, A.date || T()); const first = a >= (A.date || T()) ? a : mRange({ repeat: 'monthly', mfrom: w.from, mto: w.to, mlast: w.last }, ymAdd(T().slice(0, 7), 1) + '-01')[0];
    return (cs ? 'Ukáže se v Plánu od <b>' : 'Shows in Plan from <b>') + esc(dayShortNum(first)) + (cs ? '</b> každý měsíc, dokud to neodškrtneš.' : '</b> every month until you check it off.');
  }
  if (A.repeat) {
    const r = A.repeat === 'days' ? (A.days && A.days.length ? daysText(A.days) : (lang() === 'cs' ? 'vyber dny' : 'pick days')) : A.repeat === 'weekdays' ? t('weekdays') : t('everyDay');
    parts.push(esc(r) + (A.time ? (lang() === 'cs' ? ' v ' : ' at ') + A.time : ''));
    const s = t('lands2', parts.join('')) + (A.date && A.date > T() ? ', ' + esc(t('startFrom', dayShort(A.date))) : '') + '.';
    return s + remindText();
  }
  if (!A.date) return esc(t('landsNoDay'));
  return t('lands2', esc(dayShort(A.date) + (A.time ? ' · ' + A.time : ''))) + '.' + remindText();
}
function remindText() {
  if (!A.time || A.remind === 'off' || !S.push.on) return '';
  let at;
  if (A.remind === 'eve') at = (lang() === 'cs' ? 'večer předem' : 'the evening before');
  else at = mtime((tmin(A.time) - (+A.remind || 0) + 1440) % 1440);
  return ' ' + t('remindAt', esc(at)) + '.';
}
function updAdd() {
  const d = $('#aDyn'); if (!d) return;
  d.innerHTML = A.mode === 'note' ? noteDyn() : planDyn();
  bindAddDyn();
  const sv = $('#sheetSave'); if (sv) { sv.disabled = !canSave(); sv.textContent = saveLabel(); }
}
function refreshAdd() {
  const sb = $('#sheet .sb'); const y = sb.scrollTop;
  sb.innerHTML = addBody(); mountAdd(); sb.scrollTop = y;
}
function paintMirror() {
  const m = $('#aMirror'); if (!m) return;
  let h = '', last = 0;
  (A.spans || []).forEach(([a, b]) => { h += esc(A.text.slice(last, a)) + '<mark>' + esc(A.text.slice(a, b)) + '</mark>'; last = b; });
  m.innerHTML = h + esc(A.text.slice(last)) + '​';
}
function mountAdd(pickPhoto) {
  const ta = $('#aText'); const sv = $('#sheetSave'); if (sv) sv.disabled = !canSave();
  if (ta) {
    const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.max(A.mode === 'note' ? 96 : 34, ta.scrollHeight) + 'px'; };
    ta.addEventListener('input', () => {
      A.text = ta.value; fit();
      const c = $('#aClr'); if (c) c.hidden = !A.text;
      if (A.mode === 'plan') { applyParse(); paintMirror(); } else if (!A.cardTouched) A.card = suggestCard(A.text);
      updAdd();
    });
    ta.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
      e.preventDefault();
      if (!canSave()) return;
      if (A.mode === 'note') saveAdd({ keep: true }); else saveAdd();
    });
    ta.addEventListener('focus', () => { if (A.tile || A.row) { A.tile = null; A.row = null; A.mon = null; updAdd(); } });
    fit(); paintMirror();
    if (!A.editId && !pickPhoto && !A.text) autoFocus(ta);
  }
  bindAddDyn();
  if (pickPhoto) { const f = $('#aFile'); if (f) try { f.click(); } catch (e) {} }
}
function bindAddDyn() {
  const ei = $('#aEndIn'); if (ei) ei.addEventListener('change', () => { if (!ei.value || !A.time) return; let d = tmin(ei.value) - tmin(A.time); if (d <= 0) d += 1440; if (d > 16 * 60) { toast(esc(lang() === 'cs' ? 'Nejvýš 16 hodin' : '16 hours at most')); return; } A.dur = d; A.durT = true; A.row = null; updAdd(); });
  const ti = $('#aTimeIn'); if (ti) ti.addEventListener('change', () => { if (ti.value) { A.time = ti.value; A.tT = true; if (!A.date && !A.repeat) { A.date = T(); A.dT = true; } updAdd(); } });
  const f = $('#aFile'); if (f) f.addEventListener('change', async () => {
    const file = f.files && f.files[0]; if (!file) return;
    if (file.type.startsWith('video/') && file.size > 500 * 1024 * 1024) { toast(esc(t('tooBig'))); return; }
    if (file.type.startsWith('video/') && navigator.storage && navigator.storage.estimate) { try { const e = await navigator.storage.estimate(); if (e.quota && e.quota - (e.usage || 0) < file.size * 1.15) { toast(esc(t('noSpace'))); return; } } catch (er) {} }
    A.file = file; A.kind = file.type.startsWith('video/') ? 'video' : 'photo'; if (A.url) URL.revokeObjectURL(A.url); A.url = URL.createObjectURL(file);
    (A.more || []).forEach(x => URL.revokeObjectURL(x.url)); A.more = [];
    if (A.kind === 'photo') { const rest = [...f.files].slice(1).filter(x => x.type.startsWith('image/')); if (rest.length > 2) toast(esc(lang() === 'cs' ? 'Nejvýš 3 fotky v jedné hromádce' : '3 photos in one stack at most')); A.more = rest.slice(0, 2).map(x => ({ file: x, url: URL.createObjectURL(x) })); }
    updAdd();
  });
}
const blurField = () => { const a = document.activeElement; if (a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT')) a.blur(); };
ACT.aMode = el => { if (A.mode === el.dataset.k) return; A.mode = el.dataset.k; A.tile = null; A.row = null; if (A.mode === 'plan') { applyParse(); } $$('#sheet .mseg button').forEach(b => b.classList.toggle('on', b.dataset.k === A.mode)); refreshAdd(); const sv = $('#sheetSave'); if (sv) { sv.textContent = saveLabel(); sv.disabled = !canSave(); } autoFocus($('#aText'), 60); };
ACT.aTile = el => { const k = el.dataset.k; blurField(); A.row = null; A.tile = A.tile === k ? null : k; A.mon = null; updAdd(); };
ACT.aRow = el => { const k = el.dataset.k; blurField(); A.tile = null; A.row = A.row === k ? null : k; updAdd(); };
ACT.aClear = () => { A.text = ''; A.spans = []; const ta = $('#aText'); if (ta) { ta.value = ''; ta.dispatchEvent(new Event('input')); ta.focus({ preventScroll: true }); } };
ACT.aDay = el => { const d = el.dataset.k || null; A.date = d; A.dT = true; if (!d) { A.time = null; A.tT = true; } A.mon = null; A.tile = null; updAdd(); };
ACT.aMon = () => { A.mon = (A.date || T()).slice(0, 7); updAdd(); };
ACT.aMonShift = el => { const [y, m] = A.mon.split('-').map(Number); const d = new Date(y, m - 1 + +el.dataset.n, 1); A.mon = d.getFullYear() + '-' + pad(d.getMonth() + 1); updAdd(); };
ACT.aTime = el => { A.time = el.dataset.k || null; A.tT = true; if (A.time && !A.date && !A.repeat) { A.date = T(); A.dT = true; } A.tile = null; updAdd(); };
ACT.aRepeat = el => { const k = el.dataset.k || null; A.repeat = k; A.rT = true; if (k === 'monthly' && !A.mwin && !(A.card && (cardById(A.card) || {}).type === 'month')) A.mwin = { from: +(A.date || T()).slice(8), to: +(A.date || T()).slice(8) }; if (k === 'days' && !(A.days || []).length) A.days = [dow(A.date || T())]; if (k && !A.date) { A.date = T(); } updAdd(); };
ACT.aWd = el => { const k = +el.dataset.k; const s2 = new Set(A.days || []); s2.has(k) ? s2.delete(k) : s2.add(k); A.days = [...s2].sort((a, b) => a - b); A.rT = true; haptic(); updAdd(); };
ACT.aDur = el => { A.dur = +el.dataset.k; A.durT = true; A.row = null; updAdd(); };
ACT.aRem = el => { const k = el.dataset.k; A.remind = k === 'off' || k === 'eve' ? k : +k; A.row = null; updAdd(); };
ACT.aNoFile = () => { if (A.url) URL.revokeObjectURL(A.url); (A.more || []).forEach(x => URL.revokeObjectURL(x.url)); A.more = []; A.file = null; A.url = null; A.kind = null; updAdd(); };
ACT.pickCard = el => { A.card = el.dataset.k || null; A.cardTouched = true; A.tile = null; A.row = null; const mc = A.card && (cardById(A.card) || {}).type === 'month'; if (mc && (!A.rT || !A.repeat)) { A.repeat = 'monthly'; A.mwin = null; A.rT = true; } else if (!mc && A.repeat === 'monthly' && !A.mwin) A.mwin = aWinEff(); updAdd(); };

async function saveAdd(o = {}) {
  if (!A || !canSave()) return;
  const card = A.card && cardById(A.card) ? A.card : null; if (card) S.lastCard = card;
  if (A.mode === 'plan') {
    const title = A.editId ? A.text.trim() : (stripSpans(A.text, A.spans || []) || A.text.trim());
    const rep = A.repeat === 'days' && !(A.days || []).length ? null : A.repeat;
    let it, isNew = false;
    if (A.editId) { it = itemById(A.editId); if (!it) return; } else { it = { id: uid(), created: T() }; isNew = true; }
    it.t = title; it.card = card;
    if (!card && A.color) it.color = A.color; else delete it.color;
    if (A.date) it.date = A.date; else delete it.date;
    if (A.time) { it.time = A.time; it.dur = A.dur || 45; it.remind = A.remind === 'off' ? null : A.remind; } else { delete it.time; delete it.dur; delete it.remind; }
    if (rep) {
      if (!it.repeat) { it.doneDates = []; delete it.done; delete it.doneOn; }
      it.repeat = rep; if (rep === 'days') it.days = A.days.slice(); else delete it.days;
      delete it.mfrom; delete it.mto; delete it.mlast;
      if (rep === 'monthly') { const w = A.mwin || (cardById(card || '') && cardById(card).type === 'month' ? null : aWinEff()); if (w) { if (w.last) it.mlast = true; else { it.mfrom = w.from; it.mto = w.to || w.from; } } }
      if (!it.date) it.date = T();
    } else if (it.repeat) { delete it.repeat; delete it.days; delete it.doneDates; delete it.mfrom; delete it.mto; delete it.mlast; delete it.mDone; it.done = false; }
    if (isNew) { S.items.push(it); if (typeof useCount === 'function') useCount('adds'); }
    if (A.fromMoment) { const m = S.moments.find(x => x.id === A.fromMoment); if (m) { m.planned = it.id; it.mom = m.id; } }
    const pid = A.partner; const cardSh = card && cardById(card) && cardById(card).sh;
    save(); closeSheet(true); render();
    if (pid && !cardSh && !it.ish && typeof shareItem === 'function') setTimeout(() => needName(async () => {
      const cs = lang() === 'cs';
      try { const ch = await shareItem(it); if (pid === 'invite') openInvite(ch); else { const ok = await giveKey(ch, pid); render(); toast(esc(ok ? (cs ? 'Sdíleno ' : 'Shared ') + withNames(partners().filter(p => p.id === pid)) : (cs ? 'Nepovedlo se odeslat. Zkus to znovu.' : 'Could not send. Try again.'))); } }
      catch (e) { toast(esc(cs ? 'Bez spojení. Položka je zatím jen tvoje.' : 'Offline. The item is just yours for now.')); }
    }), 380);
    if (isNew) toast(esc(it.repeat ? t('saved') + ' · ' + repText(it) : it.date ? t('planned', dayName(it.date) + (it.time ? ' ' + it.time : '')) : t('undated')), { label: t('undo'), fn: () => { S.items = S.items.filter(x => x !== it); S.moments.forEach(m => { if (m.planned === it.id) delete m.planned; }); save(); render(); } });
    else toast(esc(t('saved')));
    if (isNew && !it.card && window.K73) setTimeout(() => K73.askCard([it.id]), 700);
    if (isNew && it.time && it.remind != null && typeof maybeAskPush === 'function') setTimeout(maybeAskPush, 5200);
    return;
  }
  // idea (note / photo / video / link)
  if (!A.file && typeof isURL === 'function' && isURL(A.text)) {
    const m = addLink(A.text, '', card);
    if (o.keep) { A.text = ''; const ta = $('#aText'); if (ta) { ta.value = ''; ta.style.height = 'auto'; ta.focus({ preventScroll: true }); } const c = $('#aClr'); if (c) c.hidden = true; updAdd(); }
    else { closeSheet(true); if (V.tab !== 'board' && !V.card) go('board'); else render(); }
    toast(window.K73 ? K73.momMsg(m, lang() === 'cs' ? 'Odkaz přidán' : 'Link added') : esc(lang() === 'cs' ? 'Odkaz přidán' : 'Link added'), { label: t('undo'), fn: () => { S.moments = S.moments.filter(x => x !== m); save(); render(); } });
    return;
  }
  if (!A.file) {
    const m = { id: uid(), kind: 'note', card, note: A.text.trim(), d: T(), ts: Date.now() };
    S.moments.push(m); if (typeof useCount === 'function') useCount('moms'); save(); render();
    if (o.keep) {
      A.text = ''; const ta = $('#aText'); if (ta) { ta.value = ''; ta.style.height = 'auto'; ta.focus({ preventScroll: true }); } const c = $('#aClr'); if (c) c.hidden = true; updAdd();
      toast(window.K73 ? K73.momMsg(m, t('ideaAdded')) : esc(t('ideaAdded')), { label: t('undo'), fn: () => { S.moments = S.moments.filter(x => x !== m); save(); render(); } });
      return;
    }
    closeSheet(true); if (V.tab !== 'board' && !V.card) go('board'); else render();
    toast(window.K73 ? K73.momMsg(m, t('ideaAdded')) : esc(t('ideaAdded')), { label: t('undo'), fn: () => { S.moments = S.moments.filter(x => x !== m); save(); render(); } });
    return;
  }
  const sv = $('#sheetSave'); if (sv) { sv.disabled = true; sv.textContent = t('saving'); }
  try {
    let blob = A.file, r = 1, dur = 0;
    if (A.kind === 'photo') { blob = await compressImage(A.file); r = await imgRatio(blob); } else { const vi = await vidInfo(blob); r = vi.r; dur = vi.dur; }
    const key = await putMedia(blob);
    const m = { id: uid(), kind: A.kind, card, note: A.text.trim(), d: T(), img: key, r, dur, ts: Date.now() };
    if (A.kind === 'video') { try { const th = await videoThumb(blob); if (th) { m.thumb = await putMedia(th); await mediaURL(m.thumb); } } catch (e) {} }
    if (A.kind === 'photo' && (A.more || []).length) { m.more = []; for (const x of A.more) { try { const b2 = await compressImage(x.file); const k2 = await putMedia(b2); await mediaURL(k2); m.more.push({ k: k2, r: await imgRatio(b2) }); } catch (e) {} URL.revokeObjectURL(x.url); } if (!m.more.length) delete m.more; }
    S.moments.push(m); if (typeof useCount === 'function') useCount('moms'); save(); closeSheet(true); if (A.url) URL.revokeObjectURL(A.url);
    if (V.tab !== 'board' && !V.card) go('board'); else render();
    toast(window.K73 ? K73.momMsg(m, t('photoAdded')) : esc(t('photoAdded')), { label: t('undo'), fn: () => { S.moments = S.moments.filter(x => x !== m); delMedia(key); if (m.thumb) delMedia(m.thumb); (m.more || []).forEach(x => delMedia(x.k)); save(); render(); } });
  } catch (e) { if (sv) { sv.disabled = false; sv.textContent = saveLabel(); } toast(lang() === 'cs' ? 'Uložení se nepovedlo' : 'Could not save'); }
}
ACT.add = el => {
  if (el && el._suppress && Date.now() - el._suppress < 500) return;
  const d = el ? el.dataset : {};
  openAdd({ mode: d.mode || 'plan', pickPhoto: d.mode === 'photo', card: d.card || (V.card || null), date: d.date !== undefined ? d.date : (d.ctx === 'today' ? T() : undefined) });
};
ACT.eDone = () => { const i = itemById(A.editId); if (!i) return; const d = i.repeat ? T() : (i.date || T()); const v = !isDone(i, d); setDone(i, d, v); haptic(); closeSheet(true); render(); toast(v && window.K73 ? K73.doneMsg(i, d) : esc(v ? t('completed', i.t) : t('reopened')), { label: t('undo'), fn: () => { setDone(i, d, !v); render(); } }); };
ACT.eDelete = () => { const i = itemById(A.editId); if (!i) return; const idx = S.items.indexOf(i); S.items.splice(idx, 1); save(); closeSheet(true); render(); toast(esc(t('deleted')), { label: t('undo'), fn: () => { S.items.splice(idx, 0, i); save(); render(); } }); };
ACT.openItem = el => { if (el._suppress && Date.now() - el._suppress < 500) return; openItem(el.dataset.id); };

/* ---------------- WHEN (quick) ---------------- */
let W = null;
ACT.when = el => {
  if (el._suppress && Date.now() - el._suppress < 500) return;
  const i = itemById(el.dataset.id); if (!i) return;
  W = { id: i.id, date: i.date || null, time: i.time || null };
  const days = [0, 1, 2, 3, 4, 5, 6].map(k => addD(T(), k));
  const body = () => '<div style="font:700 20px/1.25 \'Bricolage Grotesque\';margin:2px 2px 16px">' + esc(i.t) + '</div><div class="chips wrap">' + days.map(d => '<button class="chip ' + (W.date === d ? 'cr' : 'in') + ' press" data-a="wDate" data-k="' + d + '">' + esc(daysBetween(T(), d) <= 1 ? dayName(d) : dayShort(d)) + '</button>').join('')
    + '<label class="chip pick in">' + ico('cal', 15, 2) + esc(t('pickDay')) + '<input type="date" id="wDateIn" value="' + (W.date || '') + '"></label></div>'
    + '<span class="cap lab">' + esc(t('time')) + '</span><div class="chips wrap"><label class="chip pick ' + (W.time ? 'cr' : 'in') + '">' + ico('clock', 15, 2) + (W.time || esc(t('time'))) + '<input type="time" id="wTimeIn" value="' + (W.time || '') + '"></label>' + (W.time ? '<button class="chip in press" data-a="wClearTime">' + ico('x', 14, 2.4) + '</button>' : '') + '</div>';
  const mount = () => {
    const di = $('#wDateIn'); di && di.addEventListener('change', () => { if (di.value) { W.date = di.value; rer(); } });
    const ti = $('#wTimeIn'); ti && ti.addEventListener('change', () => { if (ti.value) { W.time = ti.value; if (!W.date) W.date = T(); rer(); } });
  };
  const rer = () => { $('#sheet .sb').innerHTML = body(); mount(); };
  W.rer = rer;
  openSheet({ title: t('when'), right: t('save'), body: body(), mount, onSave: () => { const x = itemById(W.id); if (!x) return; if (W.date) x.date = W.date; else delete x.date; if (W.time) { x.time = W.time; x.dur = x.dur || 45; } else { delete x.time; } save(); closeSheet(true); render(); toast(esc(W.date ? t('planned', dayName(W.date) + (W.time ? ' ' + W.time : '')) : t('saved'))); } });
};
ACT.wDate = el => { W.date = el.dataset.k; W.rer(); };
ACT.wClearTime = () => { W.time = null; W.rer(); };

/* ---------------- CARD create / edit ---------------- */
let K = null;
/* card: name + 4 tiles (what it is · how often / deadline · step · with whom), same pattern as "+" */
function openCardSheet(id, preset) {
  const c = id ? cardById(id) : null; const ch = c && typeof chOfCard === 'function' ? chOfCard(c) : null;
  K = c ? { id: c.id, name: c.name, type: c.type, color: c.color, deadline: c.deadline || null, goal: c.type === 'habit' ? goalOf(c) : 7, step: '', who: ch ? 'spolu' : 'me', with: [], tile: null, win: c.win || null, items: [], tpl: null }
    : { id: null, name: '', type: 'habit', color: COLORS[S.cards.length % COLORS.length], deadline: null, goal: 7, step: '', who: 'me', with: [], tile: null, win: null, items: [], tpl: null };
  if (preset) { K = preset; K.tile = null; }
  openSheet({ title: c ? t('editCard') : t('newCard'), leftHTML: '<button class="xbtn in press" data-a="sheetCancel" aria-label="' + esc(t('cancel')) + '">' + ico('x', 16, 2.4) + '</button>', right: t('save'), rightDisabled: !K.name, body: cardBody(), mount: mountCardSheet, onSave: saveCardSheet, dirty: () => !c && K.name.trim(), restore: (k => () => openCardSheet(k.id, k))(K), cls: 'addsheet cardsheet' });
}
function kTile(k, cap, val, sub, pre) {
  const on = K.tile === k;
  return '<button class="atile ' + (on ? 'cr' : 'in') + ' press" data-a="kTile" data-k="' + k + '" aria-expanded="' + on + '"><span class="cap">' + esc(cap) + '</span><span class="v">' + (pre || '') + '<span>' + val + '</span></span><small>' + esc(sub) + '</small></button>';
}
function kCh() { return K.id && typeof chOfCard === 'function' ? chOfCard(cardById(K.id)) : null; }
function kWith() { return (typeof partners === 'function' ? partners() : []).filter(p => K.with.includes(p.id)); }
function kWhoSub() {
  const cs = lang() === 'cs'; const ch = kCh();
  if (K.who !== 'spolu') return cs ? 'soukromá' : 'private';
  if (ch) { const o = others(ch); return o.length ? withNames(o) : (cs ? 'zatím jen ty' : 'just you so far'); }
  const w = kWith(); return w.length ? withNames(w) : (cs ? 'pozveš po uložení' : 'invite after saving');
}
function kOpt(a, k, icn, title, sub, on) {
  return '<button class="kopt' + (on ? ' on' : '') + ' press" data-a="' + a + '" data-k="' + k + '"><span class="oi">' + ico(icn, 18, 2) + '</span><span class="ot"><span>' + esc(title) + '</span><small>' + esc(sub) + '</small></span>' + (on ? '<span class="ok">' + ico('check', 13, 3) + '</span>' : '') + '</button>';
}
function kTray() {
  const cs = lang() === 'cs'; const hb = K.type === 'habit';
  if (K.tile === 'type') return kOpt('kType', 'habit', 'repeat', t('habit'), cs ? 'Opakuju to pořád · trénink, čtení, spánek' : 'I keep doing it · gym, reading, sleep', hb) + kOpt('kType', 'project', 'spark', t('project'), cs ? 'Má cíl a konec · stěhování, bakalářka' : 'Has a goal and an end · moving, thesis', K.type === 'project') + kOpt('kType', 'month', 'cal', cs ? 'Měsíčně' : 'Monthly', cs ? 'Každý měsíc v okně · platby, nájem' : 'Every month in a window · bills, rent', K.type === 'month');
  if (K.tile === 'win') return winPicker('kw', K.win || { from: 14, to: 20 }, null) + '<div class="muted asub">' + esc(cs ? 'Kdy v měsíci se to dělá. Každá položka může mít i svůj den.' : 'When in the month it gets done. Each item can also have its own day.') + '</div>';
  if (K.tile === 'items') return '<div class="kitems">' + K.items.map((x, k) => '<span class="chip in">' + esc(x) + '<button class="kx press" data-a="kItemDel" data-k="' + k + '" aria-label="' + esc(cs ? 'Odebrat' : 'Remove') + '">' + ico('x', 11, 2.6) + '</button></span>').join('') + '</div><div class="fld in" style="margin-top:10px"><input id="kItemIn" placeholder="' + esc(cs ? 'Přidat položku…' : 'Add an item…') + '" autocomplete="off" enterkeyhint="done"></div><div class="muted asub">' + esc(cs ? 'Přejmenuješ je pak v kartě. Křížkem odebereš.' : 'Rename them later in the card. Tap × to remove.') + '</div>';
  if (K.tile === 'freq') return '<div class="chips wrap">' + [1, 2, 3, 4, 5, 6, 7].map(n => '<button class="chip ' + (K.goal === n ? 'cr' : 'in') + ' press" data-a="kGoal" data-k="' + n + '">' + esc(goalText(n)) + '</button>').join('') + '</div><div class="muted asub">' + esc(cs ? 'Kolik dní v týdnu. Karta pak počítá s tímhle cílem.' : 'Days per week. The card counts against this goal.') + '</div>';
  if (K.tile === 'dl') {
    const opts = [['', cs ? 'Bez termínu' : 'None'], [addD(T(), 7), cs ? 'Za týden' : 'In a week'], [addD(T(), 14), cs ? 'Za 2 týdny' : 'In 2 weeks'], [addD(T(), 30), cs ? 'Za měsíc' : 'In a month']];
    return '<div class="chips wrap">' + opts.map(([v, l]) => '<button class="chip ' + ((K.deadline || '') === v ? 'cr' : 'in') + ' press" data-a="kDl" data-k="' + v + '">' + esc(l) + '</button>').join('')
      + '<label class="chip pick ' + (K.deadline && !opts.some(o => o[0] === K.deadline) ? 'cr' : 'in') + '">' + ico('cal', 15, 2) + esc(K.deadline && !opts.some(o => o[0] === K.deadline) ? dayShort(K.deadline) : (cs ? 'Vybrat datum' : 'Pick a date')) + '<input type="date" id="kDl" value="' + (K.deadline || '') + '"></label></div>';
  }
  if (K.tile === 'step') return '<div class="fld in"><input id="kStep" value="' + esc(K.step) + '" placeholder="' + esc(hb ? (cs ? 'např. 30 min pohybu' : 'e.g. 30 min of exercise') : (cs ? 'např. Sepsat osnovu' : 'e.g. Write the outline')) + '" autocomplete="off" enterkeyhint="done"></div><div class="muted asub">' + esc(hb ? (cs ? 'Objeví se každý den v Plánu. Odškrtnutí se počítá do cíle.' : 'Shows up daily in your Plan and counts toward the goal.') : (cs ? 'Bude první úkol v kartě, den mu dáš kdykoli.' : 'Becomes the first task; give it a day any time.')) + '</div>';
  if (K.tile === 'who') {
    const ch = kCh();
    if (ch) {
      const ms = members(ch);
      return '<div class="kpeople">' + ms.map(m => '<span class="chip in">' + avHTML(m, 22) + esc(m.me ? (cs ? 'Ty' : 'You') : m.name) + '</span>').join('') + '</div>'
        + (ms.length < MAXP ? '<button class="pbtn ghost press" style="width:100%;margin-top:10px" data-a="spInvite" data-id="' + K.id + '">' + ico('plus', 16, 2.4) + esc(cs ? 'Pozvat další' : 'Invite more') + '</button>' : '')
        + '<div class="muted asub">' + esc(cs ? 'Lidi spravuješ dole v kartě, sekce Lidé.' : 'Manage people at the bottom of the card.') + '</div>';
    }
    const ps = typeof partners === 'function' ? partners() : [];
    return kOpt('kWho', 'me', 'lock', cs ? 'Jen já' : 'Just me', cs ? 'Vidíš jen ty' : 'Only you see it', K.who !== 'spolu')
      + kOpt('kWho', 'spolu', 'users', cs ? 'Spolu' : 'Together', cs ? 'Až ' + MAXP + ' lidí · všichni vidí všechno v kartě' : 'Up to ' + MAXP + ' people · everyone sees everything in the card', K.who === 'spolu')
      + (K.who === 'spolu' ? '<div class="chips wrap" style="padding:6px 4px 2px">' + ps.map(p => '<button class="chip ' + (K.with.includes(p.id) ? 'cr' : 'in') + ' press" data-a="kWith" data-k="' + p.id + '">' + avHTML(p, 22) + esc(p.name) + (K.with.includes(p.id) ? ico('check', 13, 3) : '') + '</button>').join('') + '<span class="chip in" style="opacity:.8">' + ico('plus', 14, 2.4) + esc(cs ? 'Pozvat nového' : 'Invite someone new') + '</span></div><div class="muted asub">' + esc(K.with.length ? (cs ? 'Vybraní lidé kartu uvidí hned. Dalšího pozveš odkazem.' : 'Picked people see the card right away.') : (cs ? 'Po uložení dostaneš odkaz pro parťáka.' : 'After saving you get a link for your partner.')) + '</div>' : '');
  }
  return '';
}
function kPv() { const cs = lang() === 'cs'; return K.type === 'month' ? (cs ? 'měsíčně ' : 'monthly ') + winText(K.win || { from: 14, to: 20 }) : K.type === 'habit' ? goalText(K.goal) : (K.deadline ? deadlineText(K.deadline) : t('project')); }
function cardBody() {
  const cs = lang() === 'cs'; const hb = K.type === 'habit'; const mo = K.type === 'month'; const ch = kCh();
  let h = !K.id ? '<span class="cap tplcap">' + esc(cs ? 'Začít ze šablony' : 'Start from a template') + '</span><div class="tpl" id="kTpl">' + TEMPLATES.map(tp => { const L = tp[lang()] || tp.en; return '<button class="tc press' + (K.tpl === tp.id ? ' on' : '') + '" data-a="kTpl" data-k="' + tp.id + '" style="--c:' + tp.color + '"><i></i><b>' + esc(L[0]) + '</b><small>' + esc(L[1]) + '<br>' + esc(L[2].slice(0, 3).join(', ').toLowerCase() + (L[2].length > 3 ? '…' : '')) + '</small></button>'; }).join('') + '</div>' : '';
  h += '<div class="kname"><div class="fld in"><input id="kName" value="' + esc(K.name) + '" placeholder="' + esc(t('cardNamePh')) + '" autocomplete="off" enterkeyhint="done" aria-label="' + esc(t('cardName')) + '"></div><button class="kcol press' + (K.tile === 'color' ? ' on' : '') + '" data-a="kTile" data-k="color" style="--c:' + K.color + '" aria-label="' + esc(t('color')) + '"><i></i></button></div>';
  if (K.tile === 'color') h += '<div class="atray in"><div class="cols">' + COLORS.map(c => '<button class="' + (K.color === c ? 'on' : '') + '" style="--c:' + c + '" data-a="kColor" data-k="' + c + '" aria-label="' + c + '"></button>').join('') + '</div></div>';
  const whoPre = K.who === 'spolu' && typeof avStack === 'function' ? (ch ? avStack(members(ch), 20) : '<span class="pi">' + ico('users', 18, 2.2) + '</span>') : '';
  h += '<div class="atiles">'
    + kTile('type', cs ? 'Co to je' : 'What it is', esc(mo ? (cs ? 'Měsíčně' : 'Monthly') : hb ? t('habit') : t('project')), mo ? (cs ? '1. se vynuluje' : 'resets on the 1st') : hb ? (cs ? 'opakuju to pořád' : 'I keep repeating it') : (cs ? 'má cíl a konec' : 'has a goal and an end'))
    + (mo ? kTile('win', cs ? 'Kdy v měsíci' : 'When in the month', esc(winText(K.win || { from: 14, to: 20 })), cs ? 'okno' : 'window')
      : hb ? kTile('freq', cs ? 'Jak často' : 'How often', esc(goalText(K.goal)), cs ? 'cíl týdne' : 'weekly goal')
      : kTile('dl', cs ? 'Termín' : 'Deadline', esc(K.deadline ? dayShort(K.deadline) : (cs ? 'Bez termínu' : 'None')), K.deadline ? deadlineText(K.deadline) : (cs ? 'nepovinné' : 'optional')))
    + (K.items.length ? kTile('items', cs ? 'Položky' : 'Items', esc(K.items.length + (cs ? (K.items.length === 1 ? ' položka' : K.items.length < 5 ? ' položky' : ' položek') : (K.items.length === 1 ? ' item' : ' items'))), cs ? 'přejmenuj nebo smaž' : 'rename or remove') : kTile('step', K.id ? (cs ? 'Přidat úkol' : 'Add a task') : hb ? (cs ? 'Denní krok' : 'Daily step') : (cs ? 'První krok' : 'First step'), K.step ? esc(K.step) : '—', K.id ? (cs ? 'nepovinné' : 'optional') : hb ? (cs ? 'co přesně udělat' : 'what exactly') : (cs ? 'první úkol' : 'first task')))
    + kTile('who', cs ? 'S kým' : 'With', esc(K.who === 'spolu' ? (cs ? 'Spolu' : 'Together') : (cs ? 'Jen já' : 'Just me')), kWhoSub(), whoPre)
    + '</div>';
  if (K.tile && K.tile !== 'color') h += '<div class="atray in">' + kTray() + '</div>';
  const pv = '<b>' + esc((K.name || '').trim() || (cs ? 'Karta' : 'Card')) + ' · ' + esc(kPv()) + '</b>' + (K.who === 'spolu' ? ' · ' + esc(kWhoSub()) : '');
  h += '<div class="hint"><span class="led" style="--c:' + K.color + '"></span><span>' + esc(cs ? 'Takhle bude ve Spaces: ' : 'In Spaces: ') + pv + '</span></div>';
  if (!K.id) h += '<div class="muted asub" style="margin:8px 2px 0">' + esc(cs ? 'Stačí napsat název a uložit. Zbytek má rozumné výchozí hodnoty a jde změnit kdykoli.' : 'A name is enough. Everything else has sensible defaults and can change any time.') + '</div>';
  if (K.id) {
    if (ch) h += '<div class="btnrow"><button class="pbtn danger press" data-a="spLeave" data-id="' + K.id + '">' + ico('leave', 18, 2) + esc(cs ? 'Opustit kartu' : 'Leave card') + '</button></div>' + (ch.owner === meId() ? '<div class="btnrow" style="margin-top:8px"><button class="pbtn danger press" data-a="spDeleteAll" data-id="' + K.id + '">' + ico('trash', 18, 2) + esc(cs ? 'Smazat pro všechny' : 'Delete for everyone') + '</button></div>' : '');
    else h += '<div class="btnrow"><button class="pbtn danger press" data-a="kDelete">' + ico('trash', 18, 2) + esc(t('deleteCard')) + '</button></div>';
  }
  return h;
}
function mountCardSheet() {
  const n = $('#kName'); n.addEventListener('input', () => { K.name = n.value; $('#sheetSave').disabled = !K.name.trim(); const hb = $('#sheet .hint b'); if (hb) hb.textContent = (K.name.trim() || (lang() === 'cs' ? 'Karta' : 'Card')) + ' · ' + kPv(); });
  const ii = $('#kItemIn'); if (ii) ii.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const v = ii.value.trim(); if (v) { K.items.push(v); refreshK(); const n2 = $('#kItemIn'); n2 && n2.focus(); } } });
  const tr = $('#kTpl'); if (tr && K.tpl) { const on = tr.querySelector('.tc.on'); if (on) tr.scrollLeft = Math.max(0, on.offsetLeft - 8); }
  n.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); n.blur(); } });
  if (!K.id && !K.name) autoFocus(n, 380);
  const st = $('#kStep'); if (st) { st.addEventListener('input', () => { K.step = st.value; const v = $('[data-a="kTile"][data-k="step"] .v>span:last-child'); if (v) v.textContent = st.value || '—'; }); st.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); K.tile = null; refreshK(); } }); }
  const dl = $('#kDl'); dl && dl.addEventListener('change', () => { if (dl.value) { K.deadline = dl.value; K.tile = null; refreshK(); } });
}
function refreshK() { const sb = $('#sheet .sb'); const y = sb.scrollTop; sb.innerHTML = cardBody(); mountCardSheet(); sb.scrollTop = y; $('#sheetSave').disabled = !K.name.trim(); }
const kBlur = () => { const a = document.activeElement; if (a && a.id === 'kName') a.blur(); };
ACT.kTile = el => { kBlur(); K.tile = K.tile === el.dataset.k ? null : el.dataset.k; refreshK(); if (K.tile === 'step') { const i = $('#kStep'); i && autoFocus(i, 60); } };
ACT.kType = el => { K.type = el.dataset.k; if (K.type === 'month' && !K.win) { const n = Math.min(28, +T().slice(8)); K.win = { from: n, to: Math.min(31, n + 6) }; } K.tile = null; refreshK(); };
ACT.kwMode = el => wpSet(() => K.win || { from: 14, to: 20 }, v => { K.win = v || { from: 14, to: 20 }; }, el, refreshK);
ACT.kwDay = el => wpSet(() => K.win || { from: 14, to: 20 }, v => { K.win = v; }, el, refreshK);
ACT.kItemDel = el => { K.items.splice(+el.dataset.k, 1); if (!K.items.length) K.tile = null; refreshK(); };
ACT.kTpl = el => {
  const tp = TEMPLATES.find(x => x.id === el.dataset.k); if (!tp) return; const L = tp[lang()] || tp.en;
  const prev = K.tpl && TEMPLATES.find(x => x.id === K.tpl); const prevName = prev ? (prev[lang()] || prev.en)[0] : null;
  if (K.tpl === tp.id) { K.tpl = null; K.items = []; if (K.name === L[0]) K.name = ''; refreshK(); return; }
  K.tpl = tp.id; K.type = tp.type; K.color = tp.color; K.goal = tp.goal || 7; K.win = tp.win ? { ...tp.win } : null; K.deadline = tp.dl ? addD(T(), tp.dl) : null; K.items = L[2].slice(); K.step = '';
  if (!K.name.trim() || K.name === prevName) K.name = L[0];
  K.tile = null; haptic(); refreshK();
};
ACT.kColor = el => { K.color = el.dataset.k; K.tile = null; refreshK(); };
ACT.kDl = el => { K.deadline = el.dataset.k || null; K.tile = null; refreshK(); };
ACT.kDlClear = () => { K.deadline = null; refreshK(); };
ACT.kGoal = el => { K.goal = +el.dataset.k; K.tile = null; refreshK(); };
ACT.kWho = el => { K.who = el.dataset.k; if (K.who !== 'spolu') K.with = []; refreshK(); };
ACT.kWith = el => { const k = el.dataset.k; K.with = K.with.includes(k) ? K.with.filter(x => x !== k) : [...K.with, k].slice(0, MAXP - 1); refreshK(); };
ACT.editGoal = () => {
  const c = cardById(V.card); if (!c) return;
  openSheet({ title: t('goal'), leftLabel: t('close'), body: '<div style="font:800 24px/1.15 \'Bricolage Grotesque\';margin:2px 2px 6px">' + esc(c.name) + '</div><div class="muted" style="font:400 14px/1.4 Inter;margin:0 2px 16px">' + esc(lang() === 'cs' ? 'Kolik dní v týdnu chceš? Analýza karty počítá s tímhle cílem.' : 'How many days a week? The card counts against this goal.') + '</div><div class="chips wrap">' + [1, 2, 3, 4, 5, 6, 7].map(n => '<button class="chip ' + (goalOf(c) === n ? 'cr' : 'in') + ' press" data-a="setGoal" data-k="' + n + '">' + esc(goalText(n)) + '</button>').join('') + '</div>' });
};
ACT.setGoal = el => { const c = cardById(V.card); if (!c) return; c.goal = +el.dataset.k; save(); closeSheet(true); render(); toast(esc(t('goal') + ' · ' + goalText(c.goal))); };
/* habit/project → monthly and back: the card's tasks keep living, done this month stays done */
function convertCardItems(c, was) {
  const d = T(); const ym = d.slice(0, 7);
  for (const i of S.items) {
    if (i.card !== c.id) continue;
    if (c.type === 'month' && i.repeat !== 'monthly') {
      const doneThisMonth = i.repeat ? (i.doneDates || []).filter(x => x.slice(0, 7) === ym).sort().pop() : (i.done && (i.doneOn || d).slice(0, 7) === ym ? (i.doneOn || d) : null);
      if (!i.repeat && i.done && !doneThisMonth) continue; // old finished one-offs stay as they were
      i.repeat = 'monthly'; delete i.days; delete i.time; delete i.dur; delete i.remind; i.date = i.date && i.date < d ? i.date : d; delete i.done; delete i.doneOn;
      i.doneDates = []; i.mDone = {}; if (doneThisMonth) { const k = mKey(i, d); i.mDone[k] = doneThisMonth; i.doneDates.push(k); }
    } else if (c.type !== 'month' && i.repeat === 'monthly') {
      const on = mDoneOn(i, d); delete i.repeat; delete i.mfrom; delete i.mto; delete i.mlast; delete i.mDone; delete i.doneDates; i.date = d; i.done = !!on; i.doneOn = on || null;
    }
  }
}
function stepItem(c, txt) { return c.type === 'month' ? { id: uid(), t: txt, card: c.id, repeat: 'monthly', doneDates: [], date: T(), created: T() } : c.type === 'habit' ? { id: uid(), t: txt, card: c.id, repeat: 'daily', doneDates: [], date: T(), created: T() } : { id: uid(), t: txt, card: c.id, created: T() }; }
function saveCardSheet() {
  if (!K.name.trim()) return;
  const cs = lang() === 'cs'; const k = K; let c;
  if (k.id) {
    c = cardById(k.id); const was = c.type;
    Object.assign(c, { name: k.name.trim(), type: k.type, color: k.color, deadline: k.type === 'project' ? k.deadline : null, goal: k.type === 'habit' ? k.goal : undefined });
    if (k.type === 'month') c.win = k.win || { from: 14, to: 20 }; else delete c.win;
    if (was !== k.type) convertCardItems(c, was);
    if (k.step.trim()) S.items.push(stepItem(c, k.step.trim()));
    save(); closeSheet(true); render(); toast(esc(t('saved')));
  } else {
    c = { id: uid(), name: k.name.trim(), type: k.type, color: k.color, deadline: k.type === 'project' ? k.deadline : null, note: '', created: T(), goal: k.type === 'habit' ? k.goal : undefined };
    if (k.type === 'month') c.win = k.win || { from: 14, to: 20 };
    S.cards.push(c);
    if (k.items.length) { const tp = TEMPLATES.find(x => x.id === k.tpl) || { type: k.type }; S.items.push(...tplItems(tp.type === k.type ? tp : { type: k.type }, c, k.items)); }
    if (k.step.trim()) S.items.push(stepItem(c, k.step.trim()));
    save(); closeSheet(true); toast(esc(t('cardCreated')));
    openCard(c.id);
  }
  if (k.who === 'spolu' && !c.sh) {
    const withIds = k.with.slice();
    setTimeout(() => needName(async () => {
      try {
        toast(esc(cs ? 'Připravuju sdílení…' : 'Setting up sharing…'));
        const ch = await shareCard(c); let gave = [];
        for (const id of withIds) if (await giveKey(ch, id)) gave.push(id);
        render();
        if (!gave.length) openInvite(ch); else toast(esc((cs ? 'Sdíleno ' : 'Shared ') + withNames(partners().filter(p => gave.includes(p.id)))));
      } catch (e) { toast(esc(e.code === 'nodb' ? (cs ? 'Na serveru chybí databáze D1 (viz návod)' : 'Server has no D1 database') : (cs ? 'Bez spojení. Karta je zatím jen tvoje, sdílet ji můžeš později.' : 'Offline. The card is just yours for now.'))); }
    }), 420);
  } else if (!k.id && c.type === 'habit' && k.who !== 'spolu' && typeof askPartner === 'function') setTimeout(() => askPartner(c), 900);
}
/* v19.6.3: deleting a card deletes its plans and tasks too; moments stay on Board without a card; one tap undoes it */
ACT.kDelete = () => {
  const id = K.id; const cs = lang() === 'cs'; const n = S.items.filter(i => i.card === id).length;
  const q = n ? (cs ? 'Smazat kartu? Smaže se i ' + n + (n === 1 ? ' plán' : n < 5 ? ' plány' : ' plánů') + ' a úkolů z ní. Momenty zůstanou na Boardu.' : 'Delete this card? Its ' + n + (n === 1 ? ' plan' : ' plans') + ' and tasks go too. Moments stay on Board.') : t('sureCard');
  confirmSheet(q, t('del'), () => {
    const snap = { card: S.cards.find(c => c.id === id), at: S.cards.findIndex(c => c.id === id), items: S.items.filter(i => i.card === id), moms: S.moments.filter(m => m.card === id).map(m => m.id) };
    S.cards = S.cards.filter(c => c.id !== id); S.items = S.items.filter(i => i.card !== id); S.moments.forEach(m => { if (m.card === id) m.card = null; });
    save(); closeCard(); render();
    toast(esc(cs ? 'Karta smazána' : 'Card deleted'), { label: cs ? 'Vrátit' : 'Undo', fn: () => { if (!snap.card || S.cards.some(c => c.id === id)) return; S.cards.splice(Math.max(0, snap.at), 0, snap.card); S.items.push(...snap.items); S.moments.forEach(m => { if (snap.moms.includes(m.id)) m.card = id; }); save(); render(); } });
  });
};
ACT.newCard = el => { if (el && el._suppress && Date.now() - el._suppress < 500) return; openCardSheet(null); };
ACT.editCard = () => openCardSheet(V.card);

/* ---------------- small sheets ---------------- */
ACT.editName = () => {
  let v = S.name || '';
  openSheet({ title: t('yourName'), right: t('save'), body: '<div class="fld in"><input id="nmIn" value="' + esc(v) + '" placeholder="' + esc(t('namePh')) + '" autocomplete="given-name" enterkeyhint="done"></div>', mount: () => { const i = $('#nmIn'); i.addEventListener('input', () => v = i.value); i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#sheetSave').click(); } }); autoFocus(i, 380); }, onSave: () => { S.name = v.trim(); save(); closeSheet(true); renderSettings(); } });
};
ACT.pickLang = () => {
  openSheet({ title: t('language'), leftLabel: t('close'), body: '<section class="grp frost solid">' + ['en', 'cs'].map(k => '<button class="srow" data-a="setLang" data-k="' + k + '">' + esc(t('lang_' + k)) + (S.lang === k ? '<span class="r" style="color:var(--green)">' + ico('check', 18, 2.6) + '</span>' : '') + '</button>').join('') + '</section>' });
};
ACT.setLang = el => { S.lang = el.dataset.k; save(); closeSheet(true); applyLook(); buildNav(); render(); renderSettings(); };
ACT.installInfo = () => {
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  openSheet({ title: t('install'), leftLabel: t('close'), body: '<div style="display:flex;gap:16px;align-items:center;margin:4px 0 18px"><img src="icon-180.png" alt="" style="width:64px;height:64px;border-radius:16px;box-shadow:0 6px 18px rgba(0,0,0,.3)"><div style="font:800 22px/1.15 \'Bricolage Grotesque\'">' + esc(standalone ? t('installed') : t('installT')) + '</div></div><div style="font:400 15.5px/1.6 Inter;color:var(--ink2)">' + t('installP') + '</div><div class="btnrow"><button class="pbtn cr press" data-a="sheetCancel">OK</button></div>' });
};
ACT.weekReview = () => {
  const days = weekDays(); const d = T(); const vals = days.map(x => x <= d ? completionsOn(x) : 0); const total = vals.reduce((a, b) => a + b, 0); const mx = Math.max(1, ...vals);
  const bestK = vals.indexOf(Math.max(...vals));
  const per = S.cards.map(c => [c, days.reduce((a, x) => a + completionsOn(x, c.id), 0)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const body = '<div style="font:800 30px/1.05 \'Bricolage Grotesque\';letter-spacing:-.02em">' + esc(t('weekReview')) + '</div><div class="muted" style="font:400 14px/1 Inter;margin-top:8px">' + esc(dayShort(days[0]) + ' – ' + dayShort(days[6])) + '</div>'
    + '<section class="frost solid" style="border-radius:26px;padding:18px;margin-top:16px"><div class="num" style="font-size:48px">' + total + '<small>' + esc(t('weekDone')) + '</small></div><div style="display:flex;justify-content:space-between;align-items:flex-end;height:80px;margin-top:16px">'
    + days.map((x, k) => '<span style="display:flex;flex-direction:column;align-items:center;gap:6px;flex:1"><i style="width:14px;border-radius:5px;height:' + (x <= d ? Math.max(4, Math.round(vals[k] / mx * 56)) : 5) + 'px;background:' + (x === d ? 'var(--green);box-shadow:0 0 10px var(--green)' : x <= d ? 'rgba(243,234,216,.45)' : 'transparent;border:1px dashed rgba(243,234,216,.4)') + '"></i><span class="muted" style="font:400 11px/1 Inter">' + WD1[lang()][k] + '</span></span>').join('') + '</div>'
    + (total ? '<div style="margin-top:14px;font:400 14px/1.4 Inter;color:var(--ink2)">' + esc(t('bestDay', WD[lang()][bestK])) + '</div>' : '<div style="margin-top:14px;font:400 14px/1.4 Inter;color:var(--ink2)">' + esc(t('noneYet')) + '</div>') + '</section>'
    + (per.length ? '<span class="cap lab">' + esc(t('perCard')) + '</span><section class="grp frost solid">' + per.map(([c, n]) => '<button class="srow" data-a="reviewCard" data-id="' + c.id + '"><span class="led" style="--c:' + c.color + '"></span>' + esc(c.name) + '<span class="r">' + n + ico('chev', 14, 2.2) + '</span></button>').join('') + '</section>' : '')
    + '<div class="btnrow"><button class="pbtn cr press" data-a="planNextWeek">' + esc(t('planNext')) + '</button></div>';
  openSheet({ title: '', leftLabel: t('close'), body });
};
ACT.reviewCard = el => { closeSheet(true); openCard(el.dataset.id); };
ACT.planNextWeek = () => { closeSheet(true); V.planMode = 'week'; V.planWeek = addD(weekStart(T()), 7); V.planDay = V.planWeek; if (V.card) closeCard(); go('plan'); };

/* ---------------- VIEWER ---------------- */
const VW = { list: [], idx: 0 };
function openViewer(id) {
  const m = S.moments.find(x => x.id === id); if (!m) return;
  const inBoard = V.tab === 'board' && !V.card;
  VW.list = (inBoard ? boardList() : (V.card ? cardMoments(V.card) : [m])).map(x => x.id);
  if (!VW.list.includes(id)) VW.list = [id];
  VW.idx = VW.list.indexOf(id); VW.sub = 0; paintViewer(); $('#viewer').classList.add('on'); $('#viewer').classList.remove('bare', 'orig'); document.body.classList.add('viewing');
}
function paintViewer(dir) {
  const v = $('#viewer'); const m = S.moments.find(x => x.id === VW.list[VW.idx]); if (!m) { closeViewer(); return; }
  const c = cardById(m.card); const subs = m.kind === 'photo' && m.more && m.more.length ? [m.img].concat(m.more.map(x => x.k)) : null; if (!subs || VW.subOf !== m.id) { VW.sub = 0; VW.subOf = m.id; }
  const u = mediaNow(subs ? subs[VW.sub] || m.img : m.img);
  const miss = typeof missingMedia === 'function' && missingMedia(m);
  const med = m.kind === 'link' ? '<div class="vnote vlink frost" style="--c:' + cardColor(m.card) + '">' + (m.image ? '<img src="' + esc(m.image) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '<span class="ls">' + ico('link', 13, 2.2) + esc(m.site || '') + '</span><b>' + esc(m.title || m.url) + '</b>' + (m.note ? '<span class="ln">' + esc(m.note) + '</span>' : '') + '<a class="pbtn cr" href="' + esc(safeHref(m.url)) + '" target="_blank" rel="noopener">' + ico('ext', 16, 2.2) + esc(lang() === 'cs' ? 'Otevřít odkaz' : 'Open link') + '</a></div>'
    : miss ? '<div class="vnote frost" style="--c:' + cardColor(m.card) + '">' + esc(lang() === 'cs' ? 'Tahle fotka je zatím jen v druhém zařízení. Náhled dorazí při další synchronizaci.' : 'This photo is only on your other device so far. A preview arrives with the next sync.') + '</div>'
    : m.kind === 'note' ? '<div class="vnote frost" style="--c:' + cardColor(m.card) + '">' + esc(m.note) + '</div>' : (m.kind === 'video' && !mediaNow(m.img) && m.thumb) ? '<img src="' + mediaNow(m.thumb) + '" alt="">' : m.kind === 'video' ? '<video src="' + u + '"' + (m.thumb ? ' poster="' + mediaNow(m.thumb) + '"' : '') + ' playsinline autoplay loop preload="auto"></video>' : '<img src="' + u + '" alt="' + esc(m.note || '') + '">';
 v.innerHTML = (m.kind !== 'note' && m.kind !== 'video' && m.kind !== 'link' && !miss ? '<div class="vbg" style="background-image:url(' + u + ')"></div>' : m.kind === 'note' ? '<div class="vbg" style="background:' + cardColor(m.card) + ';opacity:.5"></div>' : '')
    + '<div class="vmed" id="vmed">' + med + '</div>'
    + '<div class="vtop"><span style="flex:1"></span>' + (m.kind === 'video' ? '<button class="cb frost press" id="vPlayBtn" data-a="vPlay" aria-label="Play">' + ico('pause', 20, 2) + '</button>' : '') + '<button class="cb frost press" data-a="closeViewer" aria-label="' + esc(t('close')) + '">' + ico('x', 20, 2.2) + '</button></div>'
    + (VW.list.length > 1 ? '<div class="vcount">' + (VW.idx + 1) + ' / ' + VW.list.length + '</div>' : '')
    + (subs ? '<div class="vsubs">' + subs.map((k, i) => '<button class="' + (i === VW.sub ? 'on' : '') + '" data-a="vSub" data-i="' + i + '" style="background-image:url(' + mediaNow(k) + ')" aria-label="' + (i + 1) + '"></button>').join('') + '</div>' : '')
    + vFoot(m, c);
  const vv = $('#vmed video'); if (vv) { const pp = vv.play(); if (pp && pp.catch) pp.catch(() => { vv.muted = true; vv.play().catch(() => {}); const b = $('#vPlayBtn'); if (b) b.innerHTML = ico('play', 20, 2); }); }
  if (dir && !RM) $('#vmed').animate([{ transform: 'translateX(' + (dir * 60) + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
/* v19.5.2: bottom of the viewer like the update video: where it belongs, a big name, Pin · To card · Edit · Plan it */
function vFoot(m, c) {
  const cs = lang() === 'cs'; const media = m.kind === 'photo' || m.kind === 'video';
  const lines = (m.note || '').split('\n'); const title = media ? (lines[0] || momName(m)) : ''; const more = media ? lines.slice(1).join('\n').trim() : '';
  const planned = m.planned && itemById(m.planned);
  return '<div class="vfoot"><span class="vchip">' + (c ? '<span class="led" style="--c:' + c.color + '"></span>' + esc(c.name) + ' · ' : '') + esc(dayName(m.d)) + '</span>'
    + (title ? '<h2 class="vttl">' + esc(title) + '</h2>' : '') + (more ? '<p class="vsub">' + esc(more) + '</p>' : '')
    + '<div class="vbtns"><button class="frost press" data-a="vPin">' + esc(m.pin ? t('unpin') : t('pin')) + '</button><button class="frost press" data-a="vCard">' + esc(t('toCard')) + '</button><button class="frost press" data-a="vEdit">' + esc(t('edit')) + '</button>'
    + '<button class="cr press vplan" data-a="vPlan">' + ico(planned ? 'check' : 'cal', 18, 2) + esc(planned ? t('inPlan') : t('plan2')) + '</button></div></div>';
}
function closeViewer() { const v = $('#viewer'); const vid = $('video', v); if (vid) vid.pause(); v.classList.remove('on'); v.innerHTML = ''; document.body.classList.remove('viewing'); render(); }
ACT.closeViewer = closeViewer;
ACT.vPlay = () => { const vd = $('#viewer video'); if (!vd) return; if (vd.paused) vd.play().catch(() => {}); else vd.pause(); const b = $('#vPlayBtn'); if (b) b.innerHTML = ico(vd.paused ? 'play' : 'pause', 20, 2); };
ACT.vSub = el => { VW.sub = +el.dataset.i || 0; paintViewer(); };
ACT.viewMoment = el => { if (el.closest('.spc') && !el.closest('.thumbs')) return; openViewer(el.dataset.id); };
const curM = () => S.moments.find(x => x.id === VW.list[VW.idx]);
ACT.vPin = () => { const m = curM(); m.pin = !m.pin; save(); paintViewer(); toast(esc(m.pin ? t('pin') : t('unpin'))); };
ACT.vCard = () => {
  const m = curM();
  openSheet({ title: t('pickCard'), leftLabel: t('close'), body: '<section class="grp frost solid">' + S.cards.map(c => '<button class="srow" data-a="vSetCard" data-k="' + c.id + '"><span class="led" style="--c:' + c.color + '"></span>' + esc(c.name) + (m.card === c.id ? '<span class="r" style="color:var(--green)">' + ico('check', 18, 2.6) + '</span>' : '') + '</button>').join('') + '<button class="srow" data-a="vSetCard" data-k="">' + esc(t('noCard')) + (!m.card ? '<span class="r" style="color:var(--green)">' + ico('check', 18, 2.6) + '</span>' : '') + '</button></section>' });
};
ACT.vSetCard = el => { const m = curM(); m.card = el.dataset.k || null; save(); closeSheet(true); paintViewer(); if (window.K73) K73.landedToast(m); else toast(esc(m.card ? cardById(m.card).name : t('noCard'))); };
ACT.vEdit = () => {
  const m = curM(); let v = m.note || '';
  openSheet({ title: m.kind === 'note' ? t('note') : t('captionPh'), right: t('save'), body: '<div class="fld in big"><textarea id="vNoteIn" rows="3" style="min-height:90px">' + esc(v) + '</textarea></div><section class="grp frost solid" style="margin-top:14px"><button class="srow red" data-a="vDelFromEdit">' + ico('trash', 16, 2) + esc(lang() === 'cs' ? 'Smazat z Boardu' : 'Delete from Board') + '</button></section>', mount: () => { const i = $('#vNoteIn'); i.addEventListener('input', () => { v = i.value; $('#sheetSave').disabled = m.kind === 'note' && !v.trim(); }); autoFocus(i, 380); }, onSave: () => { m.note = v.trim(); save(); closeSheet(true); paintViewer(); } });
};
ACT.vDelFromEdit = () => { closeSheet(true); setTimeout(() => ACT.vDelete(), 300); };
/* delete with undo instead of a confirm dialog (media is removed only once the undo window has passed) */
ACT.vDelete = () => {
  const m = curM(); if (!m) return; const idx = S.moments.indexOf(m); const at = VW.idx;
  S.moments.splice(idx, 1); save();
  let undone = false;
  const purge = setTimeout(() => { if (!undone && !S.moments.includes(m)) { delMedia(m.img); if (m.thumb) delMedia(m.thumb); (m.more || []).forEach(x => delMedia(x.k)); } }, 6500);
  VW.list.splice(VW.idx, 1);
  if (!VW.list.length) closeViewer(); else { VW.idx = Math.min(VW.idx, VW.list.length - 1); paintViewer(); }
  toast(esc(t('deleted')), { label: t('undo'), fn: () => { undone = true; clearTimeout(purge); S.moments.splice(Math.min(idx, S.moments.length), 0, m); save(); if ($('#viewer').classList.contains('on')) { VW.list.splice(at, 0, m.id); VW.idx = at; paintViewer(); } else render(); } });
};
ACT.tilePlan = el => { const m = S.moments.find(x => x.id === el.dataset.id); if (m) planMoment(m); };
ACT.vPlan = () => {
  const m = curM(); if (!m) return;
  if (m.planned && itemById(m.planned)) { const id = m.planned; closeViewer(); openItem(id); return; }
  closeViewer(); planMoment(m);
};
function planMoment(m) {
  // v19.5.2: a photo / video / link without a caption still goes straight to the plan (it gets a name and stays attached)
  const own = (m.note || '').split('\n')[0].slice(0, 120) || (m.title || '').slice(0, 120);
  const text = own || momName(m);
  openAdd({ mode: 'plan', text, card: m.card || null, fromMoment: m.id, color: m.card ? null : COLORS[S.items.filter(i => !i.card).length % 7] });
  if (!own) setTimeout(() => { const a = $('#aText'); if (a) try { a.select(); } catch (e) {} }, 420);
}
(function viewerGestures() {
  const v = $('#viewer'); let s = null, lastTap = 0;
  v.addEventListener('pointerdown', e => { if (e.target.closest('button,.vfoot,.vnote')) return; s = { x: e.clientX, y: e.clientY, t: Date.now() }; });
  v.addEventListener('pointermove', e => { if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; const m = $('#vmed'); if (m) m.style.transform = Math.abs(dy) > Math.abs(dx) ? 'translateY(' + Math.max(0, dy) + 'px) scale(' + (1 - Math.max(0, dy) / 1600) + ')' : 'translateX(' + dx + 'px)'; });
  const end = e => {
    if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y, dt = Date.now() - s.t; s = null; const m = $('#vmed'); if (m) m.style.transform = '';
    if (dy > 110 && Math.abs(dy) > Math.abs(dx)) { closeViewer(); return; }
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) { const n = VW.idx + (dx < 0 ? 1 : -1); if (n >= 0 && n < VW.list.length) { VW.idx = n; paintViewer(dx < 0 ? 1 : -1); } return; }
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && dt < 300) { const now = Date.now(); if (now - lastTap < 300) { v.classList.toggle('orig'); const md = $('#vmed'); if (md && !RM) md.animate([{ opacity: .55, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); lastTap = 0; } else { lastTap = now; setTimeout(() => { if (lastTap === now) v.classList.toggle('bare'); }, 300); } }
  };
  v.addEventListener('pointerup', end); v.addEventListener('pointercancel', () => { s = null; const m = $('#vmed'); if (m) m.style.transform = ''; });
})();

/* ---------- v19.6 · window in the month: card window, one day, a window, or the last day ---------- */
const WP = { pick: null };
function winPicker(p, w, cardWin, eff) {
  const cs = lang() === 'cs'; const mode = !w ? 'card' : w.last ? 'last' : (w.to && w.to !== w.from) ? 'win' : 'day';
  const modes = [...(cardWin ? [['card', (cs ? 'Podle karty · ' : 'Card · ') + winText(cardWin)]] : []), ['day', cs ? 'Jeden den' : 'One day'], ['win', cs ? 'Okno' : 'Window'], ['last', cs ? 'Poslední den' : 'Last day']];
  let h = '<div class="winp"><div class="chips wrap">' + modes.map(([k, l]) => '<button class="chip ' + (mode === k ? 'cr' : 'in') + ' press" data-a="' + p + 'Mode" data-k="' + k + '">' + esc(l) + '</button>').join('') + '</div>';
  if (mode === 'day' || mode === 'win') {
    const a = w.from, b = w.to || w.from;
    h += '<div class="wpl"><span>' + esc(mode === 'win' ? (WP.pick === 'to' ? (cs ? 'Teď klepni na konec okna' : 'Now tap the last day') : (cs ? 'Klepni na začátek a pak na konec' : 'Tap the first day, then the last')) : (cs ? 'Který den v měsíci' : 'Which day of the month')) + '</span><b>' + esc(winText(w)) + '</b></div><div class="wdays">'
      + Array.from({ length: 31 }, (_, k) => k + 1).map(n => '<button class="press' + (n === a || n === b ? ' edge' : n > a && n < b ? ' in' : '') + '" data-a="' + p + 'Day" data-k="' + n + '">' + n + '</button>').join('') + '</div>'
      + (b > 28 || a > 28 ? '<div class="muted asub">' + esc(cs ? 'V kratších měsících se posune na poslední den.' : 'In shorter months it moves to the last day.') + '</div>' : '');
  }
  return h + '</div>';
}
function wpSet(get, set, el, after) {
  const k = el.dataset.k; const w = get();
  if (el.dataset.a.endsWith('Mode')) { WP.pick = null; const e = w && !w.last ? w : { from: Math.min(28, +T().slice(8)), to: Math.min(28, +T().slice(8)) };
    set(k === 'card' ? null : k === 'last' ? { last: true } : k === 'day' ? { from: e.from, to: e.from } : { from: e.from, to: e.to && e.to !== e.from ? e.to : Math.min(31, e.from + 6) }); WP.pick = k === 'win' ? null : null; }
  else { const n = +k; const mode = w && !w.last && w.to !== w.from ? 'win' : 'day';
    if (mode === 'day' && !(w && WP.pick === 'to')) set({ from: n, to: n });
    else if (WP.pick === 'to' && n >= w.from) { set({ from: w.from, to: n }); WP.pick = null; }
    else { set({ from: n, to: Math.max(n, Math.min(31, n + 1)) }); WP.pick = 'to'; } }
  haptic(); after();
}
ACT.awMode = el => wpSet(() => A.mwin, v => { A.mwin = v; }, el, updAdd);
ACT.awDay = el => wpSet(() => A.mwin, v => { A.mwin = v; }, el, updAdd);
