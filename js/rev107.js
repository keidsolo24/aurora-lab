/* Aurora Lab · v2107 · how it is going.
   The app counts what happened over the last days and sends only numbers and titles (never notes, amounts or shared cards):
   Astro answers "how am I doing" from 14 days, Vito goes back 90 days week by week when the person hands it to him. */
(function () {
  'use strict';
  if (window.R107) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const own = () => S.cards.filter(c => !c.team && !c.sh && !c.serOld && !c.archived && !c.shared);
  const ownIds = () => new Set(own().map(c => c.id));
  const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const mine = (i, ids) => !i.sys && !i.src && (!i.card || ids.has(i.card));
  const slot = t => { const m = /^(\d\d):/.exec(t || ''); if (!m) return 'none'; const h = +m[1]; return h < 12 ? 'morning' : h < 17 ? 'day' : 'evening'; };
  const doneIn = (i, a, b) => i.repeat ? (i.doneDates || []).filter(d => d >= a && d <= b).length : (i.done && i.doneOn && i.doneOn >= a && i.doneOn <= b ? 1 : 0);

  function ctx(days, weeks) {
    const td = T(), from = addD(td, -(days - 1)), ids = ownIds();
    const wd = [0, 1, 2, 3, 4, 5, 6].map(() => ({ n: 0, dn: 0 })), sl = { morning: { n: 0, dn: 0 }, day: { n: 0, dn: 0 }, evening: { n: 0, dn: 0 }, none: { n: 0, dn: 0 } };
    let n = 0, dn = 0, active = 0; const wk = {};
    for (let k = 0; k < days; k++) {
      const d = addD(from, k), its = itemsOn(d).filter(i => mine(i, ids)), w = (new Date(d + 'T12:00:00').getDay() + 6) % 7;
      let dd = 0; its.forEach(i => { const ok = isDone(i, d); n++; wd[w].n++; sl[slot(i.time)].n++; if (ok) { dn++; dd++; wd[w].dn++; sl[slot(i.time)].dn++; } });
      if (dd) active++;
      if (weeks) { const ws = addD(d, -w); const x = wk[ws] = wk[ws] || { ws, n: 0, dn: 0 }; x.n += its.length; x.dn += dd; }
    }
    const moved = S.items.filter(i => mine(i, ids) && i.mv && i.mvAt && i.mvAt >= from).reduce((a, i) => a + i.mv, 0);
    const top = S.items.filter(i => mine(i, ids) && !i.done && (i.mv || 0) >= 2).sort((a, b) => b.mv - a.mv).slice(0, 3)
      .map(i => ({ t: clip(i.t, 80), n: i.mv, card: i.card ? clip((cardById(i.card) || {}).name, 40) : '' }));
    const late = S.items.filter(i => mine(i, ids) && !i.repeat && !i.done && i.date && i.date < td).length;
    const cards = own().slice(0, 14).map(c => { const its = S.items.filter(i => i.card === c.id && !i.sys);
      const last = its.reduce((m, i) => { const x = i.repeat ? (i.doneDates || []).slice().sort().pop() : i.doneOn; return x && x > m ? x : m; }, '');
      const nx = its.find(i => !i.done && !i.repeat);
      return { name: clip(c.name, 40), type: c.type || '', done: its.reduce((a, i) => a + doneIn(i, from, td), 0), open: its.filter(i => !i.repeat && !i.done).length, last, next: nx ? clip(nx.t, 80) : '', due: c.deadline || '' }; });
    const board = (S.moments || []).filter(m => !m.sys && (!m.card || !cardById(m.card))).length;
    const out = { days, from, to: td, n, dn, active, moved, late, board, wd, slots: sl, cards, top, since: '2026-12-10' };
    if (weeks) out.weeks = Object.values(wk).sort((a, b) => a.ws < b.ws ? -1 : 1);
    return out;
  }

  /* Vito goes back further: 90 days, week by week */
  function toVito() {
    if (!(window.T83 && T83.call)) return;
    const text = L('Review how I work in Aurora over the last 3 months: the trend week by week, the patterns (days, time of day, cards), what I keep moving, and 3 concrete changes.',
      'Udělej rozbor mého působení v Auroře za poslední 3 měsíce: trend po týdnech, vzorce (dny, část dne, karty), co pořád odkládám a 3 konkrétní změny.');
    try { if (typeof SH !== 'undefined' && SH.open) closeSheet(true); } catch (e) {}
    T83.call({ role: 'vedouci', text, pack: { review: ctx(90, true) } }, L('Handed to Vito', 'Předáno Vitovi'));
  }
  /* ---------- news: someone who already uses Aurora opens the new version for the first time, Astro says it at the bottom ---------- */
  const NEWS = '2107';
  const NEWS_LIST = () => [
    [L('Astro plans into days and times', 'Astro plánuje do dnů a časů'), L('Say "tomorrow from 10" and every step gets its day and time.', 'Řekni „zítra od 10“ a každý krok dostane den a čas.')],
    [L('Ask Astro how it is going', 'Zeptej se Astra, jak ti to jde'), L('Numbers from 14 days, what moves and what is stuck. Vito looks 3 months back.', 'Čísla za 14 dní, co jede a co stojí. Vito se podívá 3 měsíce zpět.')],
    [L('Moods and your photo', 'Nálady a tvoje fotka'), L('Settings → Look. The photo behind the app is no longer darkened.', 'Nastavení → Vzhled. Fotka na pozadí už se neztmavuje.')],
    [L('Week and month in the Plan', 'Týden a měsíc v Plánu'), L('Tags in the card colour, a fuller day is a fuller colour.', 'Štítky v barvě karty, čím víc práce, tím sytější den.')],
    [L('The crew has new faces', 'Parta má nové postavy'), L('Astro, Vito and Momo. The video shows what each one does.', 'Astro, Vito a Momo. Ve videu uvidíš, kdo co dělá.')]];
  const seenNews = () => { S.newsSeen = NEWS; save(); const b = document.getElementById('r107b'); if (b) { b.classList.remove('on'); setTimeout(() => b.remove(), 220); } };
  function news() {
    seenNews();
    openSheet({ title: L('What is new', 'Co je nového'), cls: 'r7sheet t98sheet r107sh', right: L('Got it', 'Rozumím'),
      body: '<div class="p7s t98s"><div class="r107h">' + (window.M100 ? M100.html('astro', 'ok') : '') + '<span><small>' + esc(L('Astro', 'Astro')) + '</small><b>' + esc(L('This is new in Aurora', 'Tohle je v Auroře nové')) + '</b></span></div>'
        + '<div class="r107l">' + NEWS_LIST().map((x, i) => '<div><i>' + (i + 1) + '</i><span><b>' + esc(x[0]) + '</b><small>' + esc(x[1]) + '</small></span></div>').join('') + '</div>'
        + '<button class="r107v" data-a="r107Video">' + esc(L('Play the video · 35 s', 'Pustit video · 35 s')) + '</button></div>',
      onSave: () => closeSheet(true) });
  }
  ACT.r107News = () => { try { haptic(); } catch (e) {} news(); };
  ACT.r107X = () => { try { haptic(); } catch (e) {} seenNews(); };
  ACT.r107Video = () => { try { closeSheet(true); } catch (e) {} setTimeout(() => { if (window.U105 && U105.video) U105.video(() => { if (!S.u104intro) { S.u104intro = T(); save(); } }); }, 260); };
  function bubble() {
    if (typeof S === 'undefined' || !S) return setTimeout(bubble, 300);
    if (!S.onboarded) { if (S.newsSeen !== NEWS) { S.newsSeen = NEWS; try { save(); } catch (e) {} } return; }   /* someone new gets the welcome and the video, not news */
    if (S.newsSeen === NEWS || document.getElementById('r107b')) return;
    if (document.getElementById('u105v') || (typeof SH !== 'undefined' && SH.open)) return setTimeout(bubble, 4000);
    const b = document.createElement('div'); b.id = 'r107b'; b.setAttribute('role', 'status');
    b.innerHTML = '<button class="r107o" data-a="r107News">' + (window.M100 ? M100.html('astro', 'wait') : '') + '<span><b>' + esc(L('I have news', 'Mám novinky')) + '</b><small>' + esc(L('5 things and a short video', '5 věcí a krátké video')) + '</small></span></button><button class="r107x" data-a="r107X" aria-label="' + esc(L('Hide', 'Skrýt')) + '">×</button>';
    document.body.appendChild(b); requestAnimationFrame(() => requestAnimationFrame(() => b.classList.add('on')));
  }
  const start = () => setTimeout(bubble, 2200);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  window.R107 = { ctx, toVito, news, NEWS };
})();
