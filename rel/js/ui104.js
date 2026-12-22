/* Aurora Lab · v2104, v2105 · Home, Board and Plan speak one language.
   Home: today's list, the week, the Board and the team under the Today card.
   Plan: one head with Day / Week / Month and the week as columns, Astro's line under it.
   Board: notes get a size by their length and a backdrop; Grid or Canvas (drag things, save as a moodboard).
   The week as a story (one screen to save or send). Blocks rise once per tab, later the screen only fades. */
(function () {
  'use strict';
  if (window.U104) return;
  const L = (en, cz) => lang() === 'cs' ? cz : en;
  const desk = () => typeof DESK !== 'undefined' && DESK.on;
  const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const q = (s, r) => (r || document).querySelector(s), qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const pad = n => String(n).padStart(2, '0'), dt = s => new Date(s + 'T12:00:00');
  const wStart = s => { const d = dt(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const colOf = i => { const c = i.card && cardById(i.card); return c ? c.color : ''; };
  const TICK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const face = (who, cls) => '<span class="u104f ' + (cls || '') + '">' + (window.M100 ? M100.html(who || 'astro', 'idle') : '') + '</span>';
  const dayIts = d => { try { return itemsOn(d); } catch (e) { return []; } };
  const late = () => { try { return typeof overdueItems === 'function' ? overdueItems() : []; } catch (e) { return []; } };

  /* ---------- blocks rise once per tab; after that the screen only fades in ---------- */
  const SEEN = {}; let LAST = '';
  function calm(tab, el) {
    if (!el || desk()) return;
    if (SEEN[tab]) { el.classList.add('a3noanim'); if (LAST !== tab && !RM() && el.animate) el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: 'ease-out' }); }
    SEEN[tab] = 1; LAST = tab;
  }

  /* ---------- HOME ---------- */
  function row(i, d) {
    const on = isDone(i, d), c = colOf(i), old = i.date && i.date < d && !i.repeat;
    const cd = i.card && cardById(i.card);
    return '<div class="a3dr' + (on ? ' done' : '') + '" role="button" data-a="openItem" data-id="' + esc(i.id) + '"><span class="a3bar" style="background:' + (c || 'rgba(var(--wr,255,255,255),.4)') + '"></span><div class="a3dt"><span>' + esc(i.t) + '</span><span class="a2-t3 k7sub">' + esc((old ? dayShort(i.date) : i.time || L('any time', 'kdykoli')) + (cd ? ' · ' + cd.name : '')) + '</span></div>'
      + '<button class="a2-check a3ck' + (on ? ' done on' : '') + '" style="--c:' + (c || '#f4ecdc') + ';width:24px;height:24px" data-a="toggle" data-id="' + esc(i.id) + '" data-d="' + d + '" aria-label="' + esc(L('Done', 'Hotovo')) + '">' + (on ? TICK : '') + '</button></div>';
  }
  function weekBars() { const ws = wStart(T()); return [0, 1, 2, 3, 4, 5, 6].map(k => { const d = addD(ws, k), its = dayIts(d), dn = its.filter(i => isDone(i, d)).length; return { d, n: its.length, dn }; }); }
  function homeBlock() {
    const td = T(), od = late(), its = dayIts(td).slice().sort((a, b) => (isDone(a, td) - isDone(b, td)) || String(a.time || '99').localeCompare(String(b.time || '99')));
    const all = od.concat(its.filter(i => !od.includes(i))), left = all.filter(i => !isDone(i, td)).length, show = all.slice(0, 4);
    const wk = weekBars(), mx = Math.max(1, ...wk.map(x => x.n));
    const none = S.moments.filter(m => !m.card || !cardById(m.card)).length, team = !!(window.T98 && T98.isOn());
    const wait = team ? S.items.filter(i => i.src === 'team' && !i.done && i.ask).length : 0;
    return '<div class="u104h">'
      + (true ? '' : '<div class="u104in a2-in" style="--i:2"><button class="u104ino" data-a="u104Intro">' + face('astro') + '<span><b>' + esc(L('How Aurora works', 'Jak Aurora funguje')) + '</b><small>' + esc(L('A video, 35 seconds', 'Video, 35 vteřin')) + '</small></span></button><button class="u104inx" data-a="u104IntroX" aria-label="' + esc(L('Hide', 'Skrýt')) + '">×</button></div>')
      + (true ? '' : '<div class="a2-glass u104sec a2-in" style="--i:2"><span class="a2-lab">' + esc(L('Today', 'Dnes') + ' · ' + (all.length ? left + ' ' + L('left', 'zbývá') : L('nothing planned', 'nic v plánu'))) + '</span>'
      + (show.length ? show.map(i => row(i, td)).join('') : '<button class="u104add" data-a="add" data-date="' + td + '">+ ' + esc(L('Add to Today', 'Přidat na dnešek')) + '</button>')
      + (all.length > show.length ? '<button class="u104more" data-a="u104Plan">' + esc(L('All ' + all.length + ' in Plan', 'Všech ' + all.length + ' v Plánu')) + ' ›</button>' : '') + '</div>')
      + '<div class="u104two a2-in" style="--i:3"><button class="a2-glass u104tile" data-a="u104Story" aria-label="' + esc(L('Your week', 'Tvůj týden')) + '"><span class="a2-lab">' + esc(L('Week', 'Týden')) + '</span><span class="u104bars">' + wk.map(x => '<i class="' + (x.d === td ? 'td' : '') + (x.n && x.dn === x.n ? ' full' : '') + '" style="height:' + Math.max(8, Math.round(x.n / mx * 100)) + '%"></i>').join('') + '</span></button>'
      + tile2(none, wait) + '</div>'
      + (window.H114 && H114.quick ? H114.quick() : '')
      + (false ? '<button class="a2-glass u104team a2-in" style="--i:4" data-a="t98Open">' + face('astro', 'sm') + face('vedouci', 'sm ov') + face('marketing', 'sm ov') + '<span>' + esc(L('Crew · ', 'Parta · ') + (wait ? wait + L(' waiting for you', ' čeká na tebe') : L('nothing waiting', 'nic nečeká'))) + '</span></button>' : '')
      + '</div>';
  }
  /* v2114: the second tile is the Board, or the crew when something waits for you (the crew row is gone) */
  function tile2(none, wait) {
    if (wait) return '<button class="u104tile u104bl u114crew" data-a="t98Open"><span class="a2-lab">' + esc(L('Crew', 'Parta')) + '</span><b class="a2-d a2-num">' + wait + '</b><span>' + esc(L('waiting for you', 'čeká na tebe')) + '</span><span class="u114f">' + face('vedouci', 'sm') + face('marketing', 'sm ov') + '</span></button>';
    return '<button class="u104tile u104bl" data-a="u104Board"><span class="a2-lab">Board</span><b class="a2-d a2-num">' + (none || S.moments.length) + '</b><span>' + esc(none ? L('without a card', 'bez karty') : L(S.moments.length === 1 ? 'thing' : 'things', 'věcí')) + '</span></button>';
  }
  /* v2114: the old stack under "More" moves into the top block: Today first, then later today, now, together, tips… swipe sideways */
  const SKIP = { a3cards: 1, b7week: 1, week: 1, a3ideas: 1, board: 1, keiro: 1, a3now: 1, pak: 1, tip: 1, acc: 1 };
  let CARP = 0;
  function carousel(hero, st) {
    if (!hero || !st) return;
    /* the pages after Today: Astro's suggestion, shortcuts, a tip; then what is left of the old stack (news from shared cards and the like) */
    const mine = window.H114 ? H114.pages() : [];
    const keep = mine.concat([...st.querySelectorAll('.hcard')].filter(c => !SKIP[c.dataset.k])).slice(0, 5);
    const car = document.createElement('div'); car.className = 'u114car h0 a2-in'; car.style.setProperty('--i', '1');
    const track = document.createElement('div'); track.className = 'u114tr'; track.setAttribute('aria-label', L('Today and more, scroll up or down', 'Dnes a víc, posuň nahoru nebo dolů'));
    hero.parentNode.insertBefore(car, hero); car.appendChild(track);
    const slide = el => { const s = document.createElement('div'); s.className = 'u114sl'; s.appendChild(el); track.appendChild(s); };
    slide(hero); keep.forEach(c => { c.classList.add('u114pg'); slide(c); });
    st.classList.add('u114gone');
    /* v2118: the height follows Today before the frame is painted, and only a finger (or a dot) changes the page:
       a redraw keeps the page you are on, a fresh Home starts with Today */
    const pages = keep.length; let own = 0; if (CARP > pages) CARP = pages;
    const place = () => { const y = CARP * (track.clientHeight + 10); if (Math.abs(track.scrollTop - y) > 1) track.scrollTop = y; };
    const fit = () => { const h = hero.offsetHeight; if (!h) return; if (track.style.height !== h + 'px') track.style.height = h + 'px'; if (Date.now() - own > 1500) place(); };
    const mine2 = () => { own = Date.now(); }; ['touchstart', 'touchmove', 'wheel', 'pointerdown', 'keydown'].forEach(n => car.addEventListener(n, mine2, { passive: true }));
    (window.SETTLE = window.SETTLE || {}).homefit = fit; fit(); if (window.ResizeObserver) new ResizeObserver(fit).observe(hero); else { requestAnimationFrame(fit); setTimeout(fit, 400); }
    if (keep.length) {
      const dots = document.createElement('div'); dots.className = 'u114dots'; dots.innerHTML = [hero].concat(keep).map((_, k) => '<button type="button" aria-label="' + esc(L('Page ', 'Strana ') + (k + 1)) + '"><i' + (k ? '' : ' class="on"') + '></i></button>').join(''); car.appendChild(dots);
      if (CARP) { dots.querySelectorAll('i').forEach((d, j) => d.classList.toggle('on', j === CARP)); car.classList.remove('h0'); }
      dots.querySelectorAll('button').forEach((b, k) => b.addEventListener('click', () => { track.scrollTo({ top: k * (track.clientHeight + 10), behavior: RM() ? 'auto' : 'smooth' }); try { haptic(); } catch (e) {} }));
      let raf = 0; track.addEventListener('scroll', () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const k = Math.round(track.scrollTop / Math.max(1, track.clientHeight + 10)); dots.querySelectorAll('i').forEach((d, j) => d.classList.toggle('on', j === k)); car.classList.toggle('h0', k === 0); if (Date.now() - own < 4000) CARP = k; else if (k !== CARP) place(); }); }, { passive: true });
    }
  }
  /* the Today card is small and the page stands still; the old stack opens only when asked for */
  let MORE = false;
  ACT.u104MoreHome = () => { MORE = !MORE; try { haptic(); } catch (e) {} if (desk()) return deskRender(); renderHome(); if (MORE) setTimeout(() => { const st = q('#s-home #hstack'); if (st && st.scrollIntoView) st.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' }); }, 80); };
  function home() {
    const el = q('#s-home'), root = el && q('.a3home', el); if (!root) return;
    root.classList.add('u104c'); root.classList.toggle('u104open', MORE); el.classList.add('u104s');
    const old = q('.u104h', root); if (old) old.remove();
    const st = q('#hstack', root); const html = homeBlock();
    if (st) st.insertAdjacentHTML('beforebegin', html); else root.insertAdjacentHTML('beforeend', html);
    if (!q('.u114car', root)) carousel(q(':scope > .a3today', root), st);
    if (window.H114) H114.hero(q('.a3today', root));
    sunday();
  }
  ACT.u104Plan = () => { V.planDay = T(); go('plan'); };
  ACT.u104Board = () => { const none = S.moments.some(m => !m.card || !cardById(m.card)); V.boardFilter = none && S.moments.some(m => m.card && cardById(m.card)) ? 'none' : 'all'; go('board'); };

  /* ---------- PLAN: one head ---------- */
  let OFF = [];
  const monCur = () => V.monCursor || T().slice(0, 7);
  /* v2105: the week as seven rows of tags in the card's colour */
  function weekBody() {
    const ws = V.planWeek || wStart(T()), td = T();
    return '<div class="u105w">' + [0, 1, 2, 3, 4, 5, 6].map(k => { const d = addD(ws, k), its = dayIts(d).slice().sort((a, b) => String(a.time || '99').localeCompare(String(b.time || '99')));
      return '<div class="u105wr' + (d === td ? ' td' : '') + (d < td ? ' past' : '') + '"><button class="u105wd" data-a="openDay" data-d="' + d + '" aria-label="' + esc(dayShort(d)) + '"><small>' + esc(WD[lang()][k]) + '</small><b class="a2-num">' + dt(d).getDate() + '</b></button><div class="u105wt">'
        + (its.length ? its.slice(0, 6).map(i => '<button class="u105tg' + (isDone(i, d) ? ' dn' : '') + '" style="--c:' + (colOf(i) || '#8f99a3') + '" data-a="openItem" data-id="' + esc(i.id) + '">' + (i.time ? '<i class="a2-num">' + esc(i.time) + '</i>' : '') + esc(i.t) + '</button>').join('') + (its.length > 6 ? '<button class="u105tg more" data-a="openDay" data-d="' + d + '">+' + (its.length - 6) + '</button>' : '')
          : '<button class="u105free" data-a="add" data-date="' + d + '">' + esc(L('free', 'volno')) + ' +</button>') + '</div></div>'; }).join('') + '</div>';
  }
  /* v2105: the month, a fuller colour for a fuller day and a frame on a card's deadline */
  function monthBody() {
    const [y, m] = monCur().split('-').map(Number), first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), lead = (first.getDay() + 6) % 7, td = T(), sel = V.monSel;
    const dl = {}; S.cards.forEach(c => { if (c.deadline && !c.team && !c.archived) dl[c.deadline] = c; });
    let h = '<div class="u105mn"><div class="u105mg">' + WD1[lang()].map(x => '<span class="wl">' + esc(x) + '</span>').join('') + '<span class="pad"></span>'.repeat(lead);
    for (let k = 1; k <= n; k++) { const d = y + '-' + pad(m) + '-' + pad(k), its = dayIts(d), c = its.length, f = dl[d];
      h += '<button class="' + (d === td ? 'td ' : '') + (d === sel ? 'on ' : '') + (f ? 'dl' : '') + '" style="--n:' + Math.min(5, c) + (f ? ';--c:' + f.color : '') + '" data-a="monSel" data-d="' + d + '" aria-label="' + esc(dayShort(d) + ' · ' + c) + '" aria-pressed="' + (d === sel) + '"><b class="a2-num">' + k + '</b>' + (c ? '<i>' + c + '</i>' : '') + '</button>'; }
    h += '</div>';
    if (sel && sel.slice(0, 7) === monCur()) { const its = dayIts(sel), f = dl[sel];
      h += '<div class="a2-glass u104sec u105ms"><span class="a2-lab">' + esc(dayShort(sel) + (f ? ' · ' + L('deadline: ', 'termín: ') + f.name : '')) + '</span>' + (its.length ? its.map(i => row(i, sel)).join('') : '<p class="u105none">' + esc(L('Nothing planned.', 'Nic v plánu.')) + '</p>')
        + '<button class="u104more" data-a="openDay" data-d="' + sel + '">' + esc(L('Open the day', 'Otevřít den')) + ' ›</button></div>'; }
    else h += '<p class="u104hint">' + esc(L('Tap a day to see what is in it.', 'Ťukni na den a uvidíš, co v něm je.')) + '</p>';
    return h + '</div>';
  }
  function planHead(mode) {
    const day = V.planDay || T(), ws = mode === 'list' ? wStart(day) : (V.planWeek || wStart(T()));
    const seg = '<div class="u104seg" role="group">' + [['list', L('Day', 'Den')], ['week', L('Week', 'Týden')], ['month', L('Month', 'Měsíc')]].map(([k, l]) => '<button class="' + (mode === k ? 'on' : '') + '" data-a="planMode" data-k="' + k + '">' + esc(l) + '</button>').join('') + '</div>';
    let ttl, sub, cols = '', nav = '';
    if (mode === 'list') { const its = dayIts(day), tm = its.filter(i => i.time).length;
      ttl = dayShort(day); sub = (day === T() ? L('Today · ', 'Dnes · ') : '') + (its.length ? its.length + ' ' + L(its.length === 1 ? 'thing' : 'things', its.length === 1 ? 'věc' : its.length < 5 ? 'věci' : 'věcí') + ' · ' + tm + ' ' + L('timed', 's časem') : L('free day', 'volný den'));
      nav = '<span class="u104nv"><button data-a="a3Week" data-k="-1" aria-label="' + esc(L('Previous week', 'Předchozí týden')) + '">‹</button><button data-a="a3Week" data-k="1" aria-label="' + esc(L('Next week', 'Další týden')) + '">›</button></span>';
      cols = '<div class="u104wk">' + [0, 1, 2, 3, 4, 5, 6].map(k => { const d = addD(ws, k), l = dayIts(d);
        return '<button class="' + (d === day ? 'on' : '') + (d === T() ? ' td' : '') + '" data-a="planDay" data-d="' + d + '"><small>' + esc(WD[lang()][k]) + '</small><b class="a2-num">' + dt(d).getDate() + '</b>' + l.slice(0, 4).map(i => '<i style="background:' + (isDone(i, d) ? 'rgba(140,140,140,.55)' : colOf(i) || '#aeb6be') + '"></i>').join('') + '</button>'; }).join('') + '</div>'; }
    else if (mode === 'week') { let n = 0, dn = 0; for (let k = 0; k < 7; k++) { const d = addD(ws, k); dayIts(d).forEach(i => { n++; if (isDone(i, d)) dn++; }); }
      const a = dt(ws), b = dt(addD(ws, 6)); ttl = a.getDate() + '. ' + (a.getMonth() !== b.getMonth() ? (a.getMonth() + 1) + '. ' : '') + L('to ', 'až ') + b.getDate() + '. ' + (b.getMonth() + 1) + '.'; sub = n ? n + ' ' + L('things', n === 1 ? 'věc' : n < 5 ? 'věci' : 'věcí') + ' · ' + dn + ' ' + L('done', 'hotovo') : L('nothing planned', 'nic v plánu'); }
    else { const [y, m] = monCur().split('-').map(Number); ttl = new Date(y, m - 1, 1).toLocaleDateString(lang() === 'cs' ? 'cs-CZ' : 'en-GB', { month: 'long', year: 'numeric' }); ttl = ttl.charAt(0).toUpperCase() + ttl.slice(1);
      sub = L('The fuller the colour, the more there is. A frame is a card deadline.', 'Čím sytější den, tím víc práce. Rámeček je termín karty.');
      nav = '<span class="u104nv"><button data-a="monShift" data-n="-1" aria-label="' + esc(L('Previous month', 'Předchozí měsíc')) + '">‹</button><button data-a="monShift" data-n="1" aria-label="' + esc(L('Next month', 'Další měsíc')) + '">›</button></span>'; }
    if (mode === 'week') nav = '<span class="u104nv"><button data-a="weekShift" data-n="-1" aria-label="' + esc(L('Previous week', 'Předchozí týden')) + '">‹</button><button data-a="weekShift" data-n="1" aria-label="' + esc(L('Next week', 'Další týden')) + '">›</button></span>';
    return '<div class="u104hero u104-' + mode + '"><div class="u104hk"><span class="u104kick">' + esc(L('Plan', 'Plán') + (mode === 'list' ? L(' · this week', ' · tento týden') : '')) + '</span>' + nav + '</div><h3 class="a2-d">' + esc(ttl) + '</h3><p>' + esc(sub) + '</p>' + seg + cols + '</div>';
  }
  /* v2105: Astro speaks up only when there is something to solve, at most once a day; closing it means quiet until tomorrow,
     and three days without a reaction shrink it to a small icon that opens on a tap */
  const alGet = () => { try { return JSON.parse(localStorage.getItem('u105al') || '{}') || {}; } catch (e) { return {}; } };
  const alSet = o => { try { localStorage.setItem('u105al', JSON.stringify(o)); } catch (e) {} };
  let ALOPEN = false;
  function astroLine(day) {
    if (!(window.A103 && A103.can())) return '';
    const its = dayIts(day).filter(i => !isDone(i, day)), no = its.filter(i => !i.time && !i.repeat).length, od = day === T() ? late().length : 0;
    if (no < 2 && !od) return '';
    OFF = A103.offers({ type: 'day', d: day }).slice(0, 3); if (!OFF.length) return '';
    const r = alGet(), td = T();
    if (r.off === td) return '';
    if (r.d !== td) { r.n = r.d && !r.acted ? (r.n || 0) + 1 : 0; r.d = td; r.acted = false; alSet(r); ALOPEN = false; }
    const say = no >= 2 ? L(no + ' things have no time.', no + (no < 5 ? ' věci nemají čas.' : ' věcí nemá čas.')) : L(od === 1 ? 'One thing is left from before.' : od + ' things are left from before.', od === 1 ? 'Jedna věc zůstala z dřívějška.' : od + (od < 5 ? ' věci zůstaly z dřívějška.' : ' věcí zůstalo z dřívějška.'));
    if ((r.n || 0) >= 3 && !ALOPEN) return '<button class="u104al u105mini" data-a="u105AlOpen" aria-label="' + esc('Astro: ' + say) + '">' + face('astro') + '<span>' + esc(say) + '</span><i>›</i></button>';
    return '<div class="u104al">' + face('astro') + '<div><p>' + esc(say) + '</p><div class="u104ch">' + OFF.map((o, i) => '<button data-a="u104Off" data-i="' + i + '">' + esc(o.label) + '</button>').join('') + '</div></div><button class="u105alx" data-a="u105AlX" aria-label="' + esc(L('Hide until tomorrow', 'Schovat do zítra')) + '">×</button></div>';
  }
  const alDone = () => { const r = alGet(); r.acted = true; r.n = 0; r.off = T(); alSet(r); };
  ACT.u105AlX = () => { alDone(); try { haptic(); } catch (e) {} qa('.u104al').forEach(x => x.remove()); };
  ACT.u105AlOpen = () => { ALOPEN = true; const r = alGet(); r.acted = true; r.n = 0; alSet(r); if (desk()) deskRender(); else renderPlan(); };
  ACT.u104Off = el => { const o = OFF[+el.dataset.i]; alDone(); if (o && o.run) o.run(); };
  function bleed(scr, hero) {
    try { const a = scr.getBoundingClientRect(), b = hero.getBoundingClientRect(), l = Math.round(b.left - a.left), r = Math.round(a.right - b.right), t = Math.round(b.top - a.top + scr.scrollTop);
      hero.style.margin = -t + 'px ' + -r + 'px 0 ' + -l + 'px'; hero.style.paddingTop = 'max(' + (t + 6) + 'px, calc(env(safe-area-inset-top, 0px) + 18px))'; } catch (e) {}   /* v2106: never under the clock and the notch */
  }
  /* v2114: when the coloured head scrolls away, a slim bar in the same colours slides in on top:
     the day and the week as small days (tap one to jump), like the card head turns into its small bar */
  function stick(hero) {
    const scr = q('#s-plan'); if (!hero || !scr) return;
    const old = q(':scope > .u114bar', scr); if (old) old.remove();
    const wk = q('.u104wk', hero), h3 = q('h3', hero), sub = q('p', hero);
    const bar = document.createElement('div'); bar.className = 'u114bar'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<div class="u114t"><b>' + esc(h3 ? h3.textContent : '') + '</b><small>' + esc(sub ? sub.textContent.replace(/^[^·]*·\s*/, '') : '') + '</small></div>' + (wk ? '<div class="u114wk">' + wk.innerHTML + '</div>' : '');
    bar.querySelectorAll('button').forEach(b => b.setAttribute('tabindex', '-1'));
    scr.insertBefore(bar, scr.firstChild);
    const tick = () => { const on = scr.scrollTop > Math.max(60, hero.offsetHeight - 70); if (bar.classList.contains('on') !== on) { bar.classList.toggle('on', on); bar.setAttribute('aria-hidden', String(!on)); bar.querySelectorAll('button').forEach(b => b.setAttribute('tabindex', on ? '0' : '-1')); } };
    if (!scr._u114) { scr._u114 = 1; let raf = 0; scr.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; const b = q(':scope > .u114bar', scr), hh = q('.u104hero', scr); if (b && hh) { const on = scr.scrollTop > Math.max(60, hh.offsetHeight - 70); if (b.classList.contains('on') !== on) { b.classList.toggle('on', on); b.setAttribute('aria-hidden', String(!on)); b.querySelectorAll('button').forEach(x => x.setAttribute('tabindex', on ? '0' : '-1')); } } }); }, { passive: true }); }
    tick();
  }
  function plan() {
    const el = q('#s-plan'); if (!el || desk()) return; const mode = V.planMode || 'list';
    qa('.u104hero,.u104al,.u104hint,.u105w,.u105mn', el).forEach(x => x.remove()); el.classList.add('u104p'); el.classList.toggle('u105wm', mode !== 'list');
    const host = mode === 'list' ? q('.a3plan', el) : el; if (!host) return;
    host.insertAdjacentHTML('afterbegin', planHead(mode) + (mode === 'list' ? astroLine(V.planDay || T()) : ''));
    bleed(el, q('.u104hero', el)); stick(q('.u104hero', el));
    if (mode === 'week') q('.u104hero', el).insertAdjacentHTML('afterend', weekBody());
    if (mode === 'month') q('.u104hero', el).insertAdjacentHTML('afterend', monthBody());
    /* v2114: the swipe hint under the day is gone (small hints everywhere were noise) */
  }

  /* ---------- BOARD: notes with a size and a backdrop ---------- */
  const BGS = ['dark', 'card', 'paper', 'glow'], BGN = () => ({ dark: L('Dark', 'Tmavá'), card: L('Card colour', 'Barva karty'), paper: L('Paper', 'Papír'), glow: L('Glow', 'Záře') });
  const bgOf = m => BGS.includes(m.bg) ? m.bg : (m.card && cardById(m.card) ? 'card' : 'dark');
  const sizeOf = m => { const n = String(m.note || '').length; return n <= 30 ? 's' : n <= 80 ? 'm' : 'l'; };
  function dress(root) {
    qa('.a3bn[data-id]', root).forEach(n => { const m = S.moments.find(x => x.id === n.dataset.id); if (!m) return; const bg = bgOf(m); n.classList.add('u104n', 'u104-' + sizeOf(m), 'u104bg-' + bg); if (bg !== 'dark') n.classList.remove('a2-glass', 'a2-tint'); });   /* the glass rule would paint over a chosen backdrop */
  }
  let CV = false; try { CV = localStorage.getItem('u104cv') === '1'; } catch (e) {}
  function board(root) {
    if (!root) return; const g = q('#a3bg', root); if (!g) return;
    dress(g);
    const old = q('.u104seg2', root); if (old) old.remove();
    if (!S.moments.length) return;
    const seg = '<div class="u104seg u104seg2" role="group"><button class="' + (CV ? '' : 'on') + '" data-a="u104Cv" data-k="0">' + esc(L('Grid', 'Mřížka')) + '</button><button class="' + (CV ? 'on' : '') + '" data-a="u104Cv" data-k="1">' + esc(L('Canvas', 'Plátno')) + '</button></div>';
    const tit = q('.a3btit', root), chips = q('.a3chips', root);
    if (tit) tit.insertAdjacentHTML('beforeend', seg); else if (chips) chips.insertAdjacentHTML('afterend', seg);
    if (CV && !V.boardSearch) canvas(g, root);
  }
  ACT.u104Cv = el => { CV = el.dataset.k === '1'; try { localStorage.setItem('u104cv', CV ? '1' : '0'); } catch (e) {} try { haptic(); } catch (e) {} if (desk()) deskRender(); else renderBoard(); };

  /* the canvas: the same tiles, laid loose; hold one and move it */
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const cvKey = () => String(V.boardFilter || 'all');
  let ZT = 10;
  function canvas(g, root) {
    const tiles = qa('.a3bn[data-id], .a3bt', g).map(t => ({ el: t, id: t.dataset.id || (q('[data-id]', t) || {}).dataset?.id })).filter(x => x.id);
    if (!tiles.length) return;
    const W = g.clientWidth, phone = !desk(), w = phone ? Math.round(W * .46) : 230, n = Math.max(2, Math.floor(W / (w + 26)));
    const store = (S.u104cv = S.u104cv || {}), pos = (store[cvKey()] = store[cvKey()] || {});
    const box = document.createElement('div'); box.className = 'u104cv';
    tiles.forEach(t => { const c = t.el.cloneNode(true); c.classList.remove('a2-in'); c.style.removeProperty('--i'); const it = document.createElement('div'); it.className = 'u104it'; it.dataset.id = t.id; it.style.width = w + 'px'; it.appendChild(c); box.appendChild(it); });
    g.innerHTML = ''; g.appendChild(box);
    const hs = Array(n).fill(14); let maxB = 0;
    qa('.u104it', box).forEach((it, k) => { const id = it.dataset.id, h = it.offsetHeight, hv = hash(id); let p = pos[id];
      if (!p) { const c = hs.indexOf(Math.min(...hs)), cw = W / n; p = [((c * cw + (cw - w) / 2 + (hv % 17) - 8) / W), hs[c] + (hv % 9), ((hv % 9) - 4)]; hs[c] += h + 16; }
      else { const c = Math.min(n - 1, Math.max(0, Math.floor(p[0] * n))); hs[c] = Math.max(hs[c], p[1] + h + 16); }
      const x = Math.max(0, Math.min(W - w, Math.round(p[0] * W)));
      it.style.left = x + 'px'; it.style.top = Math.round(p[1]) + 'px'; it.style.rotate = p[2] + 'deg'; it.style.zIndex = p[3] || 1; ZT = Math.max(ZT, p[3] || 1); it._p = p; maxB = Math.max(maxB, p[1] + h); });
    box.style.height = Math.round(maxB + 110) + 'px';
    box.insertAdjacentHTML('afterend', '<div class="u104cvb"><button class="u104save" data-a="u104Mood">' + esc(L('Save as a moodboard', 'Uložit jako moodboard')) + '</button><button class="u104tidy" data-a="u104Tidy">' + esc(L('Tidy up', 'Srovnat')) + '</button></div><p class="u104hint">' + esc(L(phone ? 'Hold a thing and move it.' : 'Drag things where you want them.', phone ? 'Podrž věc a přesuň ji.' : 'Přetáhni věci, kam chceš.')) + '</p>');
    bindCanvas(box, W, w, pos);
  }
  let DRAG = null;
  function bindCanvas(box, W, w, pos) {
    const lift = (it, e) => { DRAG.on = true; it.classList.add('drag'); it.style.zIndex = ++ZT; try { it.setPointerCapture(e.pointerId); } catch (_) {} try { haptic(); } catch (_) {} };
    box.addEventListener('pointerdown', e => { const it = e.target.closest('.u104it'); if (!it || (e.pointerType === 'mouse' && e.button !== 0)) return;
      DRAG = { it, x: e.clientX, y: e.clientY, l: parseFloat(it.style.left) || 0, t: parseFloat(it.style.top) || 0, on: false, moved: false, tm: 0 };
      if (e.pointerType === 'mouse') DRAG.mouse = true; else DRAG.tm = setTimeout(() => { if (DRAG && DRAG.it === it && !DRAG.on) lift(it, e); }, 170); });
    box.addEventListener('pointermove', e => { const d = DRAG; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.on) { if (Math.hypot(dx, dy) < 7) return; if (d.mouse) lift(d.it, e); else { clearTimeout(d.tm); DRAG = null; return; } }
      d.moved = true; d.it.style.left = Math.max(-10, Math.min(W - w + 10, d.l + dx)) + 'px'; d.it.style.top = Math.max(0, d.t + dy) + 'px'; });
    const up = () => { const d = DRAG; if (!d) return; clearTimeout(d.tm); DRAG = null; d.it.classList.remove('drag'); if (!d.on || !d.moved) return;
      const l = parseFloat(d.it.style.left), t = parseFloat(d.it.style.top), p = d.it._p || [0, 0, 0];
      pos[d.it.dataset.id] = [Math.max(0, l) / W, Math.round(t), p[2], ZT]; d.it._p = pos[d.it.dataset.id]; save();
      const need = t + d.it.offsetHeight + 110; if (need > box.offsetHeight) box.style.height = Math.round(need) + 'px';
      const eat = ev => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', eat, true), 150); };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('touchmove', e => { if (DRAG && DRAG.on) e.preventDefault(); }, { passive: false });
    box.addEventListener('contextmenu', e => e.preventDefault());
  }
  ACT.u104Tidy = () => { if (S.u104cv) delete S.u104cv[cvKey()]; save(); if (desk()) deskRender(); else renderBoard(); toast(esc(L('Back in rows', 'Zase srovnané'))); };

  /* ---------- drawing to a picture (moodboard, the week) ---------- */
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  function wrap(c, text, x, y, maxW, lh, maxLines) { const ws = String(text).split(/\s+/); let line = '', n = 0;
    for (let i = 0; i < ws.length; i++) { const tst = line ? line + ' ' + ws[i] : ws[i]; if (c.measureText(tst).width > maxW && line) { n++; if (maxLines && n >= maxLines) { c.fillText(line.replace(/.{0,2}$/, '…'), x, y); return y + lh; } c.fillText(line, x, y); y += lh; line = ws[i]; } else line = tst; }
    if (line) { c.fillText(line, x, y); y += lh; } return y; }
  const loadImg = (u, cors) => new Promise(res => { if (!u) return res(null); const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = u; setTimeout(() => res(null), 6000); });
  async function give(cv, name, okMsg) {
    let blob = null; try { blob = await new Promise(r => cv.toBlob(r, 'image/png')); } catch (e) { blob = null; }
    if (!blob) return false;
    const file = new File([blob], name, { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] }) && !desk()) { await navigator.share({ files: [file] }); return true; } } catch (e) { if (e && e.name === 'AbortError') return true; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    toast(esc(okMsg)); return true;
  }
  const NOTEC = { dark: ['#1c242c', '#f1ece2'], paper: ['#efe6d3', '#1b2228'], glow: ['#22344a', '#ffffff'] };
  async function mood(skipRemote) {
    const box = q('.u104cv'); if (!box) return; const W = box.clientWidth, H = box.offsetHeight - 60, k = 2;
    const cv = document.createElement('canvas'); cv.width = W * k; cv.height = H * k; const c = cv.getContext('2d'); c.scale(k, k);
    c.fillStyle = '#12181e'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.07)'; for (let y = 9; y < H; y += 18) for (let x = 9; x < W; x += 18) c.fillRect(x, y, 1.4, 1.4);
    const its = qa('.u104it', box).sort((a, b) => (+a.style.zIndex || 0) - (+b.style.zIndex || 0));
    for (const it of its) {
      const m = S.moments.find(x => x.id === it.dataset.id); if (!m) continue;
      const w = it.offsetWidth, h = it.offsetHeight, x = parseFloat(it.style.left) || 0, y = parseFloat(it.style.top) || 0, rot = (parseFloat(it.style.rotate) || 0) * Math.PI / 180;
      c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(rot); c.translate(-w / 2, -h / 2);
      c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 22; c.shadowOffsetY = 8;
      if (m.kind === 'note') { const bg = bgOf(m), cd = m.card && cardById(m.card), col = bg === 'card' ? [cd ? cd.color : '#7d62e6', '#ffffff'] : NOTEC[bg], sz = sizeOf(m);
        rr(c, 0, 0, w, h, 18); c.fillStyle = col[0]; c.fill(); c.shadowColor = 'transparent';
        c.fillStyle = col[1]; c.textBaseline = 'top'; c.font = (sz === 'l' ? '500 13px' : sz === 'm' ? '800 17px' : '800 23px') + ' Inter, system-ui, sans-serif';
        wrap(c, m.note || '', 14, 16, w - 28, sz === 'l' ? 19 : sz === 'm' ? 21 : 27, Math.max(2, Math.floor((h - 30) / (sz === 'l' ? 19 : sz === 'm' ? 21 : 27)))); }
      else { const im = q('.a3bimg', it), ih = im ? im.offsetHeight : h, mt = im && /url\(["']?(.*?)["']?\)/.exec(im.style.background || im.style.backgroundImage || ''), u = mt ? mt[1] : '', remote = /^https?:/i.test(u) && !u.startsWith(location.origin);
        const pic = u && !(remote && skipRemote) ? await loadImg(u, remote) : null;
        rr(c, 0, 0, w, h, 18); c.fillStyle = '#1c242c'; c.fill(); c.shadowColor = 'transparent'; c.save(); rr(c, 0, 0, w, ih, 18); c.clip();
        if (pic) { const s = Math.max(w / pic.width, ih / pic.height), pw = pic.width * s, phh = pic.height * s; c.drawImage(pic, (w - pw) / 2, (ih - phh) / 2, pw, phh); }
        else { const gr = c.createLinearGradient(0, 0, w, ih); gr.addColorStop(0, '#1f3a5f'); gr.addColorStop(1, '#0e1b2e'); c.fillStyle = gr; c.fillRect(0, 0, w, ih); c.fillStyle = '#dfe6ec'; c.font = '700 13px Inter, system-ui, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(String(m.site || m.title || '').slice(0, 26), w / 2, ih / 2); c.textAlign = 'left'; }
        c.restore();
        const cap = m.kind === 'link' ? (m.title || '') : (m.note || ''); if (cap && h - ih > 14) { c.fillStyle = '#f1ece2'; c.font = '600 12px Inter, system-ui, sans-serif'; c.textBaseline = 'top'; wrap(c, cap.split('\n')[0], 10, ih + 8, w - 20, 16, 2); } }
      c.restore();
    }
    c.fillStyle = 'rgba(241,236,226,.55)'; c.font = '700 12px Inter, system-ui, sans-serif'; c.textBaseline = 'alphabetic'; c.fillText('aurora', 14, H - 14);
    const ok = await give(cv, 'aurora-moodboard.png', L('Moodboard saved as a picture', 'Moodboard uložen jako obrázek'));
    if (!ok && !skipRemote) return mood(true);
    if (!ok) toast(esc(L('The picture could not be made here.', 'Obrázek se tady nepodařilo vytvořit.')));
  }
  ACT.u104Mood = () => { mood(false); };

  /* the backdrop of a note is chosen where the note is opened */
  function backdropRow() {
    const v = q('#viewer'); if (!v) return; const old = q('.u104bgr', v); if (old) old.remove();
    let m = null; try { m = S.moments.find(x => x.id === VW.list[VW.idx]); } catch (e) {}
    if (!m || m.kind !== 'note') return; const cur = bgOf(m), N = BGN(), cd = m.card && cardById(m.card);
    v.insertAdjacentHTML('beforeend', '<div class="u104bgr" role="group" aria-label="' + esc(L('Backdrop', 'Podklad')) + '"><span>' + esc(L('Backdrop on the Board', 'Podklad na Boardu')) + '</span><div>' + BGS.map(b => '<button class="u104sw u104bg-' + b + (b === cur ? ' on' : '') + '" style="--c:' + (cd ? cd.color : '#7d62e6') + '" data-a="u104Bg" data-k="' + b + '" aria-pressed="' + (b === cur) + '">' + esc(N[b]) + '</button>').join('') + '</div></div>');
  }
  ACT.u104Bg = el => { let m = null; try { m = S.moments.find(x => x.id === VW.list[VW.idx]); } catch (e) {} if (!m) return; m.bg = el.dataset.k; save(); try { haptic(); } catch (e) {} backdropRow(); };

  /* ---------- the week as a story ---------- */
  function weekData() {
    const ws = wStart(T()), days = [0, 1, 2, 3, 4, 5, 6].map(k => { const d = addD(ws, k), its = dayIts(d); return { d, n: its.length, dn: its.filter(i => isDone(i, d)).length }; });
    const full = days.filter(x => x.n && x.dn === x.n).length, done = days.reduce((a, x) => a + x.dn, 0), best = days.slice().sort((a, b) => b.dn - a.dn)[0];
    const per = {}; days.forEach(x => dayIts(x.d).forEach(i => { if (i.card && isDone(i, x.d)) per[i.card] = (per[i.card] || 0) + 1; }));
    const top = Object.keys(per).sort((a, b) => per[b] - per[a]).map(id => cardById(id)).filter(c => c && !c.team)[0];
    let pct = null; if (top) { const all = S.items.filter(i => i.card === top.id && !i.repeat); if (all.length) pct = Math.round(all.filter(i => i.done).length / all.length * 100); }
    const a = dt(ws), b = dt(addD(ws, 6));
    return { ws, days, full, done, best, top, pct, range: a.getDate() + '. ' + L('to ', 'až ') + b.getDate() + '. ' + (b.getMonth() + 1) + '.' };
  }
  const storyText = D => ({
    kick: L('Your week · ', 'Tvůj týden · ') + D.range,
    big: D.full ? L(D.full + (D.full === 1 ? ' day' : ' days') + ' taken\nall the way', D.full + (D.full === 1 ? ' den dotažený' : D.full < 5 ? ' dny dotažené' : ' dní dotažených') + '\ndo konce') : D.done ? L(D.done + ' things\ndone', D.done + (D.done === 1 ? ' hotová věc' : D.done < 5 ? ' hotové věci' : ' hotových věcí')) : L('A quiet\nweek', 'Klidný\ntýden'),
    l1: D.done ? L(D.done + ' things done. Most on ' + WD.en[(dt(D.best.d).getDay() + 6) % 7] + '.', D.done + (D.done === 1 ? ' hotová věc' : D.done < 5 ? ' hotové věci' : ' hotových věcí') + '. Nejvíc: ' + WD.cs[(dt(D.best.d).getDay() + 6) % 7] + '.') : L('Nothing ticked off yet this week.', 'Tenhle týden zatím nic odškrtnutého.'),
    l2: D.top && D.pct != null ? L(D.top.name + ' is ' + D.pct + ' % done.', D.top.name + ' je z ' + D.pct + ' % hotová.') : '',
    say: D.full >= 5 ? L('What a week.', 'Dobrej tejden.') : D.full >= 2 ? L('Solid.', 'Slušný.') : D.done ? L('It counts.', 'Počítá se to.') : L('Next week is yours.', 'Příští je tvůj.')
  });
  function story() {
    const D = weekData(), X = storyText(D), mx = Math.max(1, ...D.days.map(x => x.n));
    const el = document.createElement('div'); el.id = 'u104st'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', L('Your week', 'Tvůj týden'));
    el.innerHTML = '<div class="u104stc"><div class="u104story"><span class="u104kick">' + esc(X.kick) + '</span><h3 class="a2-d">' + esc(X.big).replace('\n', '<br>') + '</h3>'
      + '<div class="u104sb">' + D.days.map((x, k) => '<span><i style="height:' + (x.n ? Math.max(10, Math.round(x.dn / mx * 100)) : 4) + '%" class="' + (x.n && x.dn === x.n ? 'full' : '') + '"></i><small>' + esc(WD1[lang()][k]) + '</small></span>').join('') + '</div>'
      + '<p>' + esc(X.l1) + (X.l2 ? '<br>' + esc(X.l2) : '') + '</p><div class="u104sa">' + face('astro', 'xl') + '<span>' + esc(X.say) + '</span></div><em>aurora</em></div>'
      + '<div class="u104stb"><button class="u104save" data-a="u104StSave">' + esc(L('Save the picture', 'Uložit obrázek')) + '</button><button class="u104tidy" data-a="u104StX">' + esc(L('Close', 'Zavřít')) + '</button></div></div>';
    document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
    el.addEventListener('click', e => { if (e.target === el) ACT.u104StX(); });
    el._esc = e => { if (e.key === 'Escape') ACT.u104StX(); }; document.addEventListener('keydown', el._esc);
    if (!RM()) qa('.u104sb i', el).forEach((b, k) => b.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 520, delay: 120 + k * 50, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'backwards' }));
    try { localStorage.setItem('u104wk', D.ws); } catch (e) {}
  }
  ACT.u104Story = () => { try { if (typeof SH !== 'undefined' && SH.open) closeSheet(true); } catch (e) {} if (!q('#u104st')) story(); };
  ACT.u104StX = () => { const el = q('#u104st'); if (!el) return; document.removeEventListener('keydown', el._esc); el.classList.remove('on'); setTimeout(() => el.remove(), 240); };
  ACT.u104StSave = async () => {
    const D = weekData(), X = storyText(D), W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    c.fillStyle = '#0a0f1c'; c.fillRect(0, 0, W, H);
    [[.2, 0, '63,230,197', .7], [.9, .08, '125,98,230', .8], [.5, .3, '233,85,124', .5]].forEach(([x, y, col, a]) => { const g = c.createRadialGradient(W * x, H * y, 0, W * x, H * y, W * .95); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); });
    c.fillStyle = 'rgba(255,255,255,.82)'; c.textBaseline = 'top'; c.font = '700 34px Inter, system-ui, sans-serif'; c.fillText(X.kick.toUpperCase(), 90, 130);
    c.fillStyle = '#fff'; c.font = '800 124px "Bricolage Grotesque", Inter, system-ui, sans-serif'; let y = 200; X.big.split('\n').forEach(l => { y = wrap(c, l, 90, y, W - 180, 128); });
    const mx = Math.max(1, ...D.days.map(x => x.n)), bw = 104, gap = 28, bx = 90, by = y + 90, bh = 400;
    D.days.forEach((x, k) => { const h = x.n ? Math.max(40, x.dn / mx * bh) : 16, g = c.createLinearGradient(0, by + bh - h, 0, by + bh); g.addColorStop(0, x.n && x.dn === x.n ? '#ffffff' : 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,.22)'); c.fillStyle = g; rr(c, bx + k * (bw + gap), by + bh - h, bw, h, Math.min(26, h / 2)); c.fill();
      c.fillStyle = 'rgba(255,255,255,.75)'; c.font = '700 30px Inter, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(WD1[lang()][k], bx + k * (bw + gap) + bw / 2, by + bh + 22); c.textAlign = 'left'; });
    c.fillStyle = 'rgba(255,255,255,.94)'; c.font = '500 46px Inter, system-ui, sans-serif'; y = wrap(c, X.l1, 90, by + bh + 120, W - 180, 64); if (X.l2) wrap(c, X.l2, 90, y, W - 180, 64);
    const im = await loadImg('img/fig/astro-head.webp'); if (im) c.drawImage(im, 80, H - 420, 250, 250 * im.height / im.width);
    c.font = '700 44px Inter, system-ui, sans-serif'; const tw = c.measureText(X.say).width; c.fillStyle = '#f4ecdc'; rr(c, 350, H - 400, tw + 76, 100, 40); c.fill(); c.fillStyle = '#1b2228'; c.textBaseline = 'middle'; c.fillText(X.say, 388, H - 348);
    c.fillStyle = 'rgba(255,255,255,.7)'; c.font = '800 44px "Bricolage Grotesque", Inter, sans-serif'; c.textBaseline = 'alphabetic'; c.textAlign = 'right'; c.fillText('aurora', W - 90, H - 110); c.textAlign = 'left';
    const ok = await give(cv, 'aurora-tyden.png', L('Saved as a picture', 'Uloženo jako obrázek')); if (!ok) toast(esc(L('The picture could not be made here.', 'Obrázek se tady nepodařilo vytvořit.')));
  };
  /* Sunday evening: one quiet offer per week */
  function sunday() { try { const n = new Date(); if (n.getDay() !== 0 || n.getHours() < 18) return; const ws = wStart(T()); if (localStorage.getItem('u104wk') === ws) return; localStorage.setItem('u104wk', ws);
    setTimeout(() => toast(esc(L('Your week is ready', 'Tvůj týden je hotový')), { label: L('Show', 'Ukázat'), fn: () => ACT.u104Story() }), 1200); } catch (e) {} }

  /* ---------- how Aurora works: five cards, each with a small live picture ---------- */
  const bar = (c, w) => '<i style="background:' + c + ';width:' + w + '%"></i>';
  const INTRO = () => [
    [L('Everything is a card', 'Všechno je karta'), L('A project, a habit, a monthly routine. A card holds its steps, notes and pictures.', 'Projekt, návyk, měsíční rutina. Karta drží své kroky, poznámky a obrázky.'),
      '<div class="u104o1"><span style="--c:#7d62e6"><b>Reel</b>' + bar('#fff', 60) + '</span><span style="--c:#3fae9c"><b>Logo</b>' + bar('#fff', 30) + '</span><span style="--c:#e9a23b"><b>' + L('Running', 'Běh') + '</b>' + bar('#fff', 80) + '</span></div>'],
    [L('Home shows today', 'Home ukáže dnešek'), L('The next step on top, the day under it. Swipe a step right when done, left to move it.', 'Nahoře další krok, pod ním den. Krok švihni doprava, když je hotový. Doleva ho odložíš.'),
      '<div class="u104o2"><div><small>' + L('NEXT', 'DALŠÍ') + '</small><b>' + L('Cut the reel', 'Střih reelu') + '</b></div><p><i style="background:#7d62e6"></i><span></span><em></em></p><p><i style="background:#3fae9c"></i><span></span><em class="on"></em></p></div>'],
    [L('Astro: tap and write', 'Astro: klepni a napiš'), L('Tap Astro, pick his tile and write one sentence. He builds a card with steps and a list. You confirm.', 'Klepni na Astra, vyber jeho dlaždici a napiš jednu větu. Postaví kartu s kroky a seznamem. Ty potvrdíš.'),
      '<div class="u104o3">' + face('astro', 'xl') + '<span>' + L('plan the presents…', 'naplánuj nákup dárků…') + '</span></div>'],
    [L('Astro: hold and drop', 'Astro: podrž a pusť'), L('Hold Astro and drop him on a card, a step or a day. He offers what he can do with it.', 'Podrž Astra a pusť ho na kartu, krok nebo den. Nabídne, co s tím umí.'),
      '<div class="u104o4"><span>' + L('Break into steps', 'Rozdělit na kroky') + '</span><span>' + L('Add a list', 'Přidat seznam') + '</span><span>' + L('What next?', 'Co dál?') + '</span>' + face('astro', 'xl') + '</div>'],
    [L('Board is your wall', 'Board je tvoje nástěnka'), L('Photos, links and notes. As a grid or a loose canvas you save as a moodboard. On Sunday your week comes as one picture.', 'Fotky, odkazy a poznámky. Jako mřížka, nebo volné plátno, které uložíš jako moodboard. V neděli ti přijde týden jako obrázek.'),
      '<div class="u104o5"><i style="background:linear-gradient(160deg,#7a5a3a,#2e2118);rotate:-4deg"></i><i style="background:linear-gradient(160deg,#7d62e6,#3b2c7a);rotate:3deg"></i><i style="background:#efe6d3;rotate:-2deg"></i><i style="background:linear-gradient(160deg,#2f8f80,#17443d);rotate:2deg"></i></div>']];
  let II = 0;
  function intro() {
    const C = INTRO(), o = C[II], last = II === C.length - 1;
    openSheet({ title: 'Aurora', cls: 'r7sheet t98sheet m100sh', right: last ? L('Done', 'Hotovo') : L('Continue', 'Pokračovat'),
      body: '<div class="p7s t98s m100o"><div class="u104ob">' + o[2] + '</div><b class="t98h c">' + esc(o[0]) + '</b><p class="m100ot">' + esc(o[1]) + '</p><div class="m100dots" role="tablist">' + C.map((x, i) => '<button data-a="u104IntroDot" data-i="' + i + '" aria-label="' + (i + 1) + '" aria-selected="' + (i === II) + '" class="' + (i === II ? 'on' : '') + '"></button>').join('') + '</div></div>',
      onSave: () => { if (!last) { II++; return intro(); } closeSheet(true); if (!S.u104intro) { S.u104intro = T(); save(); try { render(); } catch (e) {} } } });
  }
  const cards = () => { II = 0; intro(); };
  const seen = () => { if (!S.u104intro) { S.u104intro = T(); save(); try { if (desk()) deskRender(); else render(); } catch (e) {} } };
  ACT.u104Intro = () => { try { if (typeof SH !== 'undefined' && SH.open) closeSheet(true); } catch (e) {} if (window.U105 && U105.video) U105.video(seen, cards); else cards(); };
  ACT.u104IntroDot = el => { II = +el.dataset.i; intro(); };
  ACT.u104IntroX = () => { S.u104intro = T(); save(); try { render(); } catch (e) {} toast(esc(L('You find it again in Settings → More.', 'Najdeš to znovu v Nastavení → Další.'))); };

  /* ---------- v2105 · desktop ---------- */
  function deskHome(root) {
    const c1 = q('.a3c1', root); if (!c1) return; const st = q('#hstack', c1);
    const old = q('.u104h', c1); if (old) old.remove();
    const td = T(), wk = weekBars(), mx = Math.max(1, ...wk.map(x => x.n)), none = S.moments.filter(m => !m.card || !cardById(m.card)).length, team = !!(window.T98 && T98.isOn());
    const wait = team ? S.items.filter(i => i.src === 'team' && !i.done && i.ask).length : 0, D = weekData();
    const h = '<div class="u104h u105dh">'
      + (true ? '' : '<div class="u104in"><button class="u104ino" data-a="u104Intro">' + face('astro') + '<span><b>' + esc(L('How Aurora works', 'Jak Aurora funguje')) + '</b><small>' + esc(L('A video, 35 seconds', 'Video, 35 vteřin')) + '</small></span></button><button class="u104inx" data-a="u104IntroX" aria-label="' + esc(L('Hide', 'Skrýt')) + '">×</button></div>')
      + '<div class="u104two"><button class="a2-glass u104tile" data-a="u104Story" aria-label="' + esc(L('Your week', 'Tvůj týden')) + '"><span class="a2-lab">' + esc(L('Week', 'Týden') + ' · ' + D.done + ' ' + L('done', 'hotovo')) + '</span><span class="u104bars">' + wk.map(x => '<i class="' + (x.d === td ? 'td' : '') + (x.n && x.dn === x.n ? ' full' : '') + '" style="height:' + Math.max(8, Math.round(x.n / mx * 100)) + '%"></i>').join('') + '</span></button>'
      + tile2(none, wait) + '</div>'
      + (window.H114 && H114.quick ? H114.quick() : '')
      + (false ? '<button class="a2-glass u104team" data-a="t98Open">' + face('astro', 'sm') + face('vedouci', 'sm ov') + face('marketing', 'sm ov') + '<span>' + esc(L('Crew · ', 'Parta · ') + (wait ? wait + L(' waiting for you', ' čeká na tebe') : L('nothing waiting', 'nic nečeká'))) + '</span></button>' : '')
      + '</div>';
    root.classList.add('u105d'); root.classList.toggle('u104open', MORE);
    if (st) st.insertAdjacentHTML('beforebegin', h); else c1.insertAdjacentHTML('beforeend', h);
    if (!q('.u114car', c1)) carousel(q(':scope > .a3today', c1), st);
    if (window.H114) H114.hero(q('.a3today', c1));
    sunday();
  }
  function deskPlan(root) {
    root.classList.add('u105d');
    const b = q('[data-a="a3PMode"][data-k="list"]', root); if (b) b.textContent = L('Day', 'Den');
    qa('.u104al', root).forEach(x => x.remove());
    const hd = q('.a3pday .a3pdh', root); if (hd) { const l = astroLine(V.a3pday || T()); if (l) hd.insertAdjacentHTML('afterend', l); }   /* inside the day panel, so the page keeps its height */
  }

  /* ---------- hooks ---------- */
  function hookAll() {
    try { const h0 = renderHome; renderHome = function () { const r = h0.apply(this, arguments); try { if (!desk()) { if (LAST !== 'home') CARP = 0; home(); calm('home', q('#s-home')); } } catch (e) { console.error(e); } return r; }; RENDER.home = renderHome; } catch (e) { console.error(e); }
    try { const b0 = renderBoard; renderBoard = function () { const r = b0.apply(this, arguments); try { if (!desk()) { board(q('#s-board')); calm('board', q('#s-board')); } } catch (e) { console.error(e); } return r; }; RENDER.board = renderBoard; } catch (e) { console.error(e); }
    try { const p0 = renderPlan; renderPlan = function () { const r = p0.apply(this, arguments); try { if (!desk()) { plan(); calm('plan', q('#s-plan')); } } catch (e) { console.error(e); } return r; }; RENDER.plan = renderPlan; } catch (e) { console.error(e); }
    try { const s0 = renderSpaces; renderSpaces = function () { const r = s0.apply(this, arguments); try { if (!desk()) calm('spaces', q('#s-spaces')); } catch (e) {} return r; }; RENDER.spaces = renderSpaces; } catch (e) {}
    try { const d0 = deskRender; deskRender = function () { const r = d0.apply(this, arguments); try { const b = q('#desk .a3dboard'); if (b) board(b); const hm = q('#desk .a3dhome'); if (hm) deskHome(hm); const pl = q('#desk .a3dplan'); if (pl) deskPlan(pl); qa('#desk .dph button').forEach(x => { if (/^(Seznam|List)$/.test(x.textContent.trim())) x.textContent = L('Day', 'Den'); }); } catch (e) { console.error(e); } return r; }; } catch (e) { console.error(e); }
    /* whoever redraws Home on the phone, the new blocks are there */
    try { const sh = q('#s-home'); let hq = 0; if (sh) new MutationObserver(() => { if (hq || desk()) return; hq = requestAnimationFrame(() => { hq = 0; try { const r = q('.a3home', sh); if (r && !q('.u104h', r)) home(); } catch (e) {} }); }).observe(sh, { childList: true, subtree: true }); } catch (e) {}
    try { const v0 = paintViewer; paintViewer = function () { const r = v0.apply(this, arguments); try { backdropRow(); } catch (e) {} return r; }; } catch (e) {}
  }
  /* the page builders are installed a tick after the page is ready; this layer goes on top of them */
  const start = () => setTimeout(() => { hookAll(); try { if (typeof S !== 'undefined' && S && S.onboarded && !V.card && !V.settingsOpen) { if (desk()) deskRender(); else RENDER[V.tab](); } } catch (e) {} }, 140);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.U104 = { home, plan, board, story, weekData, mood, cards, intro: () => ACT.u104Intro() };
})();
