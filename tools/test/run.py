#!/usr/bin/env python3
"""Aurora Lab · click-through test (the Tester agent runs this before every push).

  python3 tools/test/run.py                      # base suite, phone, Czech, colour look, dark
  python3 tools/test/run.py --view 1440 --lang en --mode light --look glass
  python3 tools/test/run.py --suite ai           # AI layer against a mock reader (no real server, no PIN)
  python3 tools/test/run.py --name x "()=>go('board')" "()=>openSettings()"   # your own steps

Uses the built-in sample data. To test on real data, point AURORA_DATA at a backup file kept OUTSIDE the repo
(never commit one: a backup holds sync secrets). Screenshots land in tools/test/out/ (git-ignored).
Exit code 1 when the page threw an error."""
import argparse, asyncio, functools, http.server, json, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
NS = 'aurora-test'
INIT = "try{['aurBrowser','aurPromo','orbTip','aurOld'].forEach(k=>localStorage.setItem('%s:'+k,'1'));localStorage.setItem('%s:aurSeen',Date.now());localStorage.setItem('%s:aurV','19.6');localStorage.setItem('%s:srcServer','http://127.0.0.1:8795');localStorage.setItem('%s:srcAskPin','mock')}catch(e){}" % ((NS,) * 5)
SEED = """const d=T(); if(!cardById('tA')){S.cards.unshift({id:'tA',name:'Aurora appka',type:'project',color:'#6f8cf0',deadline:null,note:'',created:addD(d,-30),ms:[{id:'m1',t:'Prvni verze',done:addD(d,-8)},{id:'m2',t:'Beta',done:null}]});
[['Onboarding flow',-9,1],['Karty v2',-3,1],['Dodelat onboarding',0,0,'20:00'],['Beta pro 5 lidi',2,0],['Landing page',null,0]].forEach(([t,k,dn,tm],n)=>S.items.push({id:'ti'+n,t,card:'tA',created:addD(d,-20),date:k==null?null:addD(d,k),time:tm||'',done:!!dn,doneOn:dn?addD(d,k):null}));
S.moments.push({id:'tp1',kind:'photo',img:'url:promo-card.jpg',thumb:'url:promo-card.jpg',r:1,note:'',card:null,d:d,ts:Date.now()+9},{id:'tl1',kind:'link',url:'https://youtu.be/N-vO8lhdxS4',title:'youtu.be',site:'youtu.be',image:null,card:'tA',d:d,ts:Date.now()+6},{id:'tl2',kind:'link',url:'https://pocket-editor.com/x',title:'pocket-editor.com',site:'pocket-editor.com',image:null,card:null,d:d,ts:Date.now()+5},{id:'tn2',kind:'note',note:'zavolat mamce',card:null,d:d,ts:Date.now()-9});
S.cards.push({id:'tG',name:'Cteni',type:'habit',color:'#e0843a',goal:3,note:'',created:d}); save(); render();}"""
PLAN = "## Stehovani\\n- Projit 3 byty\\n- Spocitat rozpocet 5. 12.\\nHotovo, kdyz: mam klice\\n\\n## Portfolio\\n- Vybrat 5 praci\\nHotovo, kdyz: web je venku"
SUITES = {
  'base': [('home', "()=>go('home')"), ('board', "()=>go('board')"), ('spaces', "()=>go('spaces')"), ('plan', "()=>{V.planMode='list';go('plan')}"), ('week', "()=>{V.planMode='week';go('plan')}"),
           ('project', "()=>openCard('tA')"), ('project-b', "()=>{openCard('tA'); setTimeout(()=>{const e=document.getElementById('s-card'); e&&e.scrollTo(0,600)},500)}"),
           ('habit', "()=>openCard('tG')"), ('rhythm', "()=>{openCard('tG'); setTimeout(()=>ACT.r7Rhythm({dataset:{id:'tG'}}),500)}"),
           ('focus', "()=>{go('home'); ACT.o7Focus({dataset:{}})}"), ('helper', "()=>{document.querySelectorAll('.p7focus').forEach(x=>x.remove()); go('home'); O74.ai({type:'now'})}"),
           ('weekplan', "()=>{go('plan'); O74.run('week')}"), ('notebook', "()=>{go('home'); ACT.o7Notes({dataset:{}})}"),
           ('plan-in', "()=>{go('home'); P76.run('%s')}" % PLAN), ('settings', "()=>{openSettings(); setTimeout(()=>{const e=document.querySelector('.p7setg'); e&&e.scrollIntoView({block:'center'})},600)}")],
  'plus': [('px-set', "()=>{localStorage.setItem('plus80',JSON.stringify({on:true,plan:'free',used:13,steps:27,sums:5})); PLUS.reload(); openSettings(); window.LAB84&&LAB84.open(true); setTimeout(()=>{const e=document.querySelector('.px-set'); e&&e.scrollIntoView({block:'center'})},700)}"),
           ('px-left', "()=>{go('board'); setTimeout(()=>{const b=document.querySelector('.p8tile[data-a=a75Shot]'); b&&b.click()},500)}"),
           ('px-wall', "()=>{const s=PLUS.state(); s.used=15; localStorage.setItem('plus80',JSON.stringify(s)); PLUS.reload(); go('board'); setTimeout(()=>{const b=document.querySelector('.p8tile[data-a=a75Sum]'); b&&b.click()},500)}"),
           ('px-plans', "()=>{PLUS.offer('out','sum',()=>{const b=document.querySelector('.p8tile[data-a=a75Sum]'); b&&b.click()}); setTimeout(()=>document.querySelector('.px [data-x=plans]').click(),500)}"),
           ('px-bill', "()=>{PLUS.offer('plans'); setTimeout(()=>document.querySelector('.px [data-x=bill]').click(),400)}"),
           ('px-pay', "()=>{PLUS.offer('plans'); setTimeout(()=>{document.querySelector('.px [data-x=bill]').click(); setTimeout(()=>document.querySelector('.px [data-x=pay]').click(),300)},300)}"),
           ('px-win', "()=>{go('board'); PLUS.offer('out','sum',()=>{const b=document.querySelector('.p8tile[data-a=a75Sum]'); b&&b.click()}); const c=(x,t)=>setTimeout(()=>document.querySelector('.px [data-x='+x+']').click(),t); c('plans',150); c('bill',350); c('pay',550); c('confirm',750)}"),
           ('px-after', "()=>{const s=PLUS.state(); s.plan='free'; s.used=15; localStorage.setItem('plus80',JSON.stringify(s)); PLUS.reload(); go('board'); return new Promise(r=>{setTimeout(()=>{document.querySelector('.p8tile[data-a=a75Sum]').click(); const c=(x,t)=>setTimeout(()=>document.querySelector('.px [data-x='+x+']').click(),t); c('plans',300); c('bill',500); c('pay',700); c('confirm',900); setTimeout(r,5200)},500)})}"),
           ('px-lock', "()=>{document.querySelectorAll('.px').forEach(x=>x.remove()); const s=PLUS.state(); s.plan='free'; s.used=4; localStorage.setItem('plus80',JSON.stringify(s)); PLUS.reload(); go('board'); ACT.a75Find({dataset:{q:'ten odkaz o strihu'}})}"),
           ('px-off', "()=>{document.querySelectorAll('.px [data-x=no]').forEach(x=>x.click()); localStorage.removeItem('plus80'); PLUS.reload(); go('board'); ACT.a75Find({dataset:{q:'ten odkaz o strihu videa'}})}")],
  'calm': [('k88-seed', "()=>{const d=T();const mk=(id,per,off,list,old)=>{S.cards.push({id,name:'Aurora rada',type:'project',color:'#6f8cf0',deadline:null,note:'',created:addD(d,off),ser:'sX',per,...(old?{serOld:1}:{serAuto:1})});list.forEach(([t,dn,mv,k],n)=>S.items.push({id:id+n,t,card:id,created:addD(d,off),date:dn?addD(d,off+k):null,done:!!dn,doneOn:dn?addD(d,off+k):null,mv:mv||0}))};const p=x=>{const b=new Date(d+'T12:00:00');b.setDate(1);b.setMonth(b.getMonth()-x);return ds(b).slice(0,7)};mk('sA',p(2),-62,[['Napad',1,2,1],['Nacrt',1,1,2],['Prototyp',1,0,3],['Test',1,2,8],['Opravy',0,0,0],['Texty',0,0,0],['Ikona',1,0,9]],1);mk('sB',p(1),-32,[['Onboarding',1,1,1],['Karty',1,0,2],['Plan',1,0,3],['Board',1,1,7],['Sync',1,0,8],['Push',0,0,0]],1);mk('sC',p(0),-6,[['Schvalit texty App Store',0,0,0],['Dodelat onboarding',1,1,1],['Ikona appky',1,0,2],['Klidny vzhled',1,0,3],['Zrcadlo',0,0,0]],0);save();render();if(DESK.on)deskRender()}"),
           ('k88-home', "()=>{if(!document.body.classList.contains('k88')) throw new Error('calm look is off'); go('home')}"),
           ('k88-spaces', "()=>{go('spaces'); if(filteredCards().some(c=>c.serOld)) throw new Error('old period shown in Spaces')}"),
           ('k88-card', "()=>openCard('sC')"),
           ('k88-zones', "()=>{openCard('sC'); return new Promise((r,j)=>setTimeout(()=>{try{if(DESK.on){const m=document.getElementById('dCardMain'); if(!m.querySelector('.k88a')||!m.querySelector('.k88b')) throw new Error('no zones'); if(!m.querySelector('.k88a .k88s')) throw new Error('no row in the panel'); if(!m.querySelector('.k88d .k88dt')) throw new Error('no data block')} else {const p=document.getElementById('s-card'); if(!p.querySelector('.a3cti .k88s')) throw new Error('no row in the header'); if(!p.querySelector('.k88dt')) throw new Error('no data block')} r()}catch(e){j(e)}},900))}"),
           ('k88-mirror', "()=>{openCard('sC'); return new Promise((r,j)=>setTimeout(()=>{try{ACT.k88Mir({dataset:{id:'sC'}}); setTimeout(()=>{const m=document.querySelector('.k88m'); if(!m) return j(new Error('no mirror')); if(m.querySelectorAll('.k88p').length!==3) return j(new Error('mirror periods')); r()},600)}catch(e){j(e)}},600))}"),
           ('k88-rowsheet', "()=>{openCard('tA'); setTimeout(()=>ACT.k88Row({dataset:{id:'tA'}}),600)}"),
           ('k88-auto', "()=>{openCard('tA'); ACT.k88Auto({dataset:{id:'tA'}}); const c=cardById('tA'); if(!c.ser||!c.serAuto||c.per!==T().slice(0,7)) throw new Error('auto row not set')}"),
           ('k88-roll', "()=>{const c=cardById('tA'), n=S.cards.length; const b=new Date(T()+'T12:00:00'); b.setDate(1); b.setMonth(b.getMonth()-1); c.per=ds(b).slice(0,7); D88.roll(); if(S.cards.length!==n+1) throw new Error('no new period card'); const row=D88.rowOf(c); if(row.length!==2||!c.serOld||row[1].per!==T().slice(0,7)||!row[1].serAuto||row[1].serOld) throw new Error('roll state wrong'); D88.roll(); if(S.cards.length!==n+1) throw new Error('rolled twice'); openCard(row[1].id)}"),
           ('k88-link', "()=>{const a=S.cards.find(c=>c.name==='Night drive'), b=S.cards.find(c=>c.name==='Lumen'); D88.link(a,b); if(a.ser!==b.ser||!b.serOld||a.serOld||!(b.per<a.per)) throw new Error('link state wrong'); openCard(a.id)}"),
           ('k88-unlink', "()=>{const a=S.cards.find(c=>c.name==='Night drive'); ACT.k88Un({dataset:{id:a.id}}); if(S.cards.some(c=>c.name==='Lumen'&&(c.ser||c.serOld))) throw new Error('unlink left state'); go('spaces')}"),
           ('k88-folder', "()=>{localStorage.setItem('team83',JSON.stringify({on:true})); T83.reload(); ACT.t83Make(); V.deckFilter='all'; go('spaces'); const all=filteredCards(); if(all.some(c=>c.team)) throw new Error('team cards in the everyday list'); if(!document.querySelector('[data-a=k88Team]')) throw new Error('no team folder card')}"),
           ('k88-folder-in', "()=>{V.deckFilter='all'; go('spaces'); ACT.k88Team(); const l=filteredCards(); if(l.length!==6||l.some(c=>!c.team)) throw new Error('folder does not hold the 6 team cards')}"),
           ('k90-seg', "()=>{if(DESK.on) return; V.deckFilter='all'; go('spaces'); const sc=document.getElementById('s-spaces'); sc._walBusy=Date.now(); ACT.deckFilter({dataset:{k:'project'}}); const l=[...sc.querySelectorAll('.a3wc')]; if(!l.length||l.length!==filteredCards().length+(S.studioOn?1:0)) throw new Error('section switch did not rebuild the deck at once'); if(sc.querySelector('.a3wc[data-a=k88Team]')) throw new Error('folder shown outside All'); sc._walBusy=Date.now(); ACT.k88Team(); if(sc.querySelectorAll('.a3wc').length!==6) throw new Error('folder did not open at once')}"),
           ('k90-nav', "()=>{if(DESK.on) return; V.deckFilter='all'; go('home'); const t=[...document.querySelectorAll('#nav .bar .tab')]; if(t.length!==5||!t[4].classList.contains('k90set')) throw new Error('settings is not the last icon in the bar'); const o=document.getElementById('plusBtn').getBoundingClientRect(), b=document.querySelector('#nav .bar').getBoundingClientRect(); if(o.left<b.right) throw new Error('orb is not outside the bar on the right'); if(o.right>innerWidth-8) throw new Error('orb runs off the screen')}"),
           ('k88-folder-out', "()=>{V.deckFilter='all'; go('spaces')}"),
           ('k88-plan', "()=>{V.planMode='list';go('plan')}"), ('k88-week', "()=>{V.planMode='week';go('plan')}"), ('k88-board', "()=>go('board')"),
           ('k88-look', "()=>{S.b7look='glass'; render(); return new Promise((r,j)=>setTimeout(()=>{try{if(S.b7look!=='calm'||!document.body.classList.contains('k88')||document.body.classList.contains('o7col')) throw new Error('the one look did not hold'); openSettings(); setTimeout(()=>{try{ACT.lookPage&&ACT.lookPage({dataset:{}}); setTimeout(()=>{document.querySelector('[data-a=b7Look]')?j(new Error('look switch is still in Settings')):r()},500)}catch(e){j(e)}},500)}catch(e){j(e)}},700))}"),
           ('k88-edit', "()=>{openCard('sC'); setTimeout(()=>ACT.a3Blocks({dataset:{id:'sC'}}),600)}")],
  'claude': [('c82-set', "()=>{localStorage.setItem('claude82',JSON.stringify({on:true,url:'https://aurora-connect.test.workers.dev',key:'k'})); C82.reload(); openSettings(); window.LAB84&&LAB84.open(true); setTimeout(()=>{const e=document.querySelector('.c82-set'); e&&e.scrollIntoView({block:'center'})},700)}"),
             ('c82-poll', "()=>{ACT.c82Now()}"),
             ('c82-land', "()=>{closeSettings&&closeSettings(); go('home'); C82.apply([{id:'a1',kind:'card',name:'Stehovani',type:'project',steps:[{t:'Spocitat rozpocet',date:T()},{t:'Projit 3 byty'},{t:'Podat zadost'}],ms:['mam klice']},{id:'a2',kind:'steps',card:'Aurora appka',steps:[{t:'Server aurora-connect',date:T(),time:'21:00'}]},{id:'a3',kind:'note',text:'Byt do 18 tisic, Praha 3 nebo 10. Stehovat v dubnu.',card:'Stehovani'}])}"),
             ('c82-plan', "()=>{V.planMode='list';go('plan')}"),
             ('c82-card', "()=>openCard('tA')"),
             ('c82-board', "()=>go('board')"),
             ('c82-again', "()=>{const n=S.cards.length; C82.apply([{id:'a1',kind:'card',name:'Stehovani',steps:[{t:'x'}]}]); if(S.cards.length!==n) throw new Error('applied twice'); go('spaces')}")],
  'team': [('t83-set', "()=>{localStorage.setItem('claude82',JSON.stringify({on:false,url:'https://aurora-connect.test.workers.dev',key:'k'})); localStorage.setItem('team83',JSON.stringify({on:true})); C82.reload(); T83.reload(); ACT.t83Make(); openSettings(); window.LAB84&&LAB84.open(true); setTimeout(()=>{const e=document.querySelector('.t83-set'); e&&e.scrollIntoView({block:'center'})},700)}"),
            ('t83-empty', "()=>{closeSettings(true); go('spaces'); openCard(S.cards.find(c=>c.team==='finance').id)}"),
            ('t83-callsheet', "()=>{const F=()=>openCard(S.cards.find(c=>c.team==='finance').id);F(); ACT.t83Call({dataset:{r:'finance'}}); setTimeout(()=>{document.getElementById('t83t').value='Spocitej bod nuly pri 100, 300 a 1000 stazenich'},300)}"),
            ('t83-run', "()=>{const F=()=>openCard(S.cards.find(c=>c.team==='finance').id);F(); ACT.t83Call({dataset:{r:'finance'}}); setTimeout(()=>{document.getElementById('t83t').value='Spocitej bod nuly'; SH.onSave&&SH.onSave()},300)}"),
            ('t83-progress', "()=>{const F=()=>openCard(S.cards.find(c=>c.team==='finance').id);F(); T83._set([{id:'c0',role:'finance',kind:'call',text:'Spocitej bod nuly pri 100, 300 a 1000 stazenich',state:'running',startedAt:Date.now()-120000,ts:Date.now()-150000,progress:['Prectla Stav firmy a podklady','Pocita 3 scenare']}],7,Date.now())}"),
            ('t83-results', "()=>{const F=()=>openCard(S.cards.find(c=>c.team==='finance').id);F(); T83._set([{id:'c0',role:'finance',kind:'call',text:'x',state:'done',ts:Date.now()}],7,Date.now()); T83.apply([{id:'r1',kind:'result',role:'finance',title:'Kdy jsme na nule',lines:['100 stazeni mesicne: -5 $','300 stazeni mesicne: +21 $','1000 stazeni mesicne: +110 $'],vault:'06 Vystupy/Bod nuly.md'},{id:'d1',kind:'decision',role:'finance',q:'Rocni Plus: 79,99, nebo 89,99?',opts:['79,99','89,99']},{id:'k1',kind:'task',role:'finance',t:'Zaplatit Cloudflare',date:T()}])}"),
            ('t83-answer', "()=>{const F=()=>openCard(S.cards.find(c=>c.team==='finance').id);F(); setTimeout(()=>{const b=document.querySelector('.t83dec button'); b&&b.click()},500)}"),
            ('t83-plan', "()=>{V.planMode='list'; go('plan')}"),
            ('t83-spaces', "()=>go('spaces')")],
  'clean': [('cl-set', "()=>{localStorage.setItem('claude82',JSON.stringify({on:false,url:'https://aurora-connect.test.workers.dev',key:'k'})); localStorage.setItem('team83',JSON.stringify({on:true})); T83.reload(); ACT.t83Make(); openSettings(); setTimeout(()=>{const e=document.querySelector('.lab84'); e&&e.scrollIntoView({block:'center'})},700)}"),
             ('cl-labs', "()=>{openSettings(); LAB84.open(true); setTimeout(()=>{const e=document.querySelector('.lab84'); e&&e.scrollIntoView({block:'start'})},700)}"),
             ('cl-team', "()=>{LAB84.open(false); const c=S.cards.find(c=>c.team==='finance'); openCard(c.id); T83._set([],7,Date.now()); T83.apply([{id:'r1',kind:'result',role:'finance',title:'Kdy jsme na nule',lines:['100 stazeni mesicne: -5 $','300 stazeni mesicne: +21 $'],vault:'06 Vystupy/Bod nuly.md'},{id:'r2',kind:'result',role:'finance',title:'Mesicni prehled',lines:['Naklady 14,5 $']},{id:'d1',kind:'decision',role:'finance',q:'Rocni Plus: 79,99, nebo 89,99?',opts:['79,99','89,99']}])}"),
             ('cl-open', "()=>{openCard(S.cards.find(c=>c.team==='finance').id); setTimeout(()=>{const b=document.querySelector('.t83row'); b&&b.click()},600)}"),
             ('cl-empty', "()=>{const c={id:uid(),name:'Nova karta',type:'project',color:'#6f8cf0',deadline:null,note:'',created:T(),ms:[]}; S.cards.push(c); save(); openCard(c.id)}"),
             ('cl-card', "()=>openCard('tA')"),
             ('cl-board', "()=>go('board')")],
  'flow': [('f84-set', "()=>{openSettings()}"),
            ('f84-sec', "()=>{openSettings(); setTimeout(()=>{const b=document.querySelectorAll('.s85r')[1]; b&&b.click()},500)}"),
            ('f84-labs', "()=>{localStorage.setItem('team83',JSON.stringify({on:true})); T83.reload(); openSettings(); SET85.open(null); setTimeout(()=>{const b=[...document.querySelectorAll('.s85r')].pop(); b&&b.click()},500)}"),
            ('f84-plan', "()=>{SET85.open(null); V.planMode='list'; go('plan')}")],
  'card': [('c85-proj', "()=>openCard('tA')"), ('c85-habit', "()=>openCard(S.cards.find(c=>c.type==='habit').id)"), ('c85-month', "()=>{const m=S.cards.find(c=>c.type==='month'); m&&openCard(m.id)}"),
            ('c85-long', "()=>{const c={id:uid(),name:'Hodne dlouhy nazev karty na dva radky',type:'project',color:'#e0843a',deadline:null,note:'',created:T(),ms:[]}; S.cards.push(c); save(); openCard(c.id)}"), ('c85-board', "()=>go('board')")],
  'ai': [('ai-board', "()=>go('board')"), ('ai-shot', "()=>{go('board'); setTimeout(()=>{const b=document.querySelector('.p8tile[data-a=a75Shot]'); b&&b.click()},500)}"),
         ('ai-sum', "()=>{go('board'); setTimeout(()=>{const b=document.querySelector('.p8tile[data-a=a75Sum]'); b&&b.click()},500)}"),
         ('ai-find', "()=>{go('board'); ACT.a75Find({dataset:{q:'ten odkaz o strihu videa'}})}"),
         ('ai-say', "()=>{go('home'); O74.run('weekly'); setTimeout(()=>{const b=document.querySelector('.p8say'); b&&b.click()},700)}"),
         ('ai-talk', "()=>{go('home'); ACT.a75Talk(); setTimeout(()=>{const q=document.getElementById('p8t'); if(q){q.value='chci behat a dodelat portfolio'; q.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}},800)}"),
         ('ai-feedback', "()=>{go('home'); ACT.a75Fb()}")],
}

CONNECT = {'served': False, 'acked': [], 'cards': 0}
async def mock_connect(route):
    """Stands in for aurora-connect: one item in the inbox the first time, then empty."""
    u = route.request.url; p = '/' + u.split('//', 1)[1].split('/', 1)[1].split('?')[0]
    if route.request.method == 'OPTIONS':
        return await route.fulfill(status=204, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type, x-aurora-key', 'access-control-allow-methods': 'GET, POST, OPTIONS'})
    if route.request.headers.get('x-aurora-key') != 'k': o, st = {'error': 'key'}, 401
    elif p == '/lab/cards': CONNECT['cards'] = len(json.loads(route.request.post_data or '{}').get('cards', [])); o, st = {'ok': True}, 200
    elif p == '/lab/inbox':
        o = {'v': '1', 'items': [] if CONNECT['served'] else [{'id': 'srv1', 'kind': 'note', 'text': 'Ze serveru: zkouska spojeni.', 'card': '', 'url': ''}]}; st = 200; CONNECT['served'] = True
    elif p == '/lab/ack': CONNECT['acked'] += json.loads(route.request.post_data or '{}').get('ids', []); o, st = {'ok': True}, 200
    elif p == '/lab/team': o, st = {'v': '2', 'left': 8, 'station': CONNECT.get('seen', 0), 'calls': CONNECT.setdefault('calls', []), 'items': CONNECT.pop('titems', [])}, 200
    elif p == '/lab/team/ack': o, st = {'ok': True}, 200
    elif p == '/lab/team/call':
        b = json.loads(route.request.post_data or '{}'); CONNECT.setdefault('calls', []).append({'id': 'c%d' % len(CONNECT['calls']), 'role': b.get('role', 'vedouci'), 'kind': 'meeting' if b.get('roles') else 'call', 'text': b.get('text', ''), 'state': 'queued', 'progress': [], 'ts': 0}); o, st = {'ok': True}, 200
    elif p == '/lab/team/answer': CONNECT['answered'] = json.loads(route.request.post_data or '{}'); o, st = {'ok': True}, 200
    else: o, st = {'error': 'path'}, 404
    await route.fulfill(status=st, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps(o))

async def mock_reader(route):
    """Stands in for aurora-reader v6. Canned answers, so the AI layer can be clicked through without the real server."""
    u = route.request.url; p = '/' + u.split('//', 1)[1].split('/', 1)[1].split('?')[0]
    try: b = json.loads(route.request.post_data or '{}')
    except Exception: b = {}
    o = {'error': 'path'}
    if p == '/ping': o = {'ok': True, 'v': 6, 'ask': True, 'ai': ['shot', 'sum', 'find', 'say', 'talk', 'hear', 'feedback']}
    elif p == '/quota': o = {'limit': 60, 'used': 3, 'left': 57, 'kv': True}
    elif p == '/shot': o = {'lines': ['Chat o bete: tri veci cekaji na tebe.'], 'items': [{'t': 'Poslat pristup do bety'}, {'t': 'Opravit odkaz na 2. obrazovce'}, {'t': 'Zjistit cenu hostingu'}], 'card': 'Aurora appka'}
    elif p == '/sum': o = {'kind': 'article', 'title': 'Pocket Editor', 'by': 'pocket-editor.com', 'image': '', 'lines': ['Nastroj, ktery striha reels podle toho, co mu reknes.', 'Nejuzitecnejsi je sablona zadani.', 'Pro tebe: zkusit na nem jeden klip.'], 'steps': ['Zkusit jeden klip'], 'thin': False}
    elif p == '/find': o = {'ids': [x['id'] for x in b.get('items', []) if 'pocket' in x['t'].lower()][:2], 'line': 'Je to nastroj na strih reels.'}
    elif p == '/say': o = {'kind': b.get('kind'), 'lines': ['Vecer te ceka onboarding, zbytek dne mas volnejsi.'] if b.get('kind') == 'home' else ['Tenhle tyden jsi dotahl dva kroky.', 'Stoji ti tri veci z drivejska.', 'Zacni tou nejstarsi.']}
    elif p == '/talk':
        n = len([m for m in b.get('msgs', []) if m.get('r') == 'u'])
        o = {'say': 'Ahoj. Co ted nejvic chces mit pod kontrolou?'} if n == 0 else {'say': 'Mam to.', 'done': True, 'setup': {'cards': [{'name': 'Beh', 'type': 'habit', 'days': [0, 2, 4]}, {'name': 'Portfolio', 'type': 'project'}], 'first': [{'t': 'Vybrat pet praci', 'card': 'Portfolio'}]}}
    elif p == '/feedback': o = {'ok': True, 'kind': 'idea'}
    o.setdefault('left', 57); o.setdefault('limit', 60)
    await route.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS'}, body=json.dumps(o))

async def main(a):
    os.makedirs(OUT, exist_ok=True)
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *x): pass
    h = functools.partial(Quiet, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', a.port), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
    steps = [(a.name + str(n), s) for n, s in enumerate(a.steps)] if a.steps else SUITES[a.suite]
    async with async_playwright() as p:
        b = await p.chromium.launch(); mob = a.view == 'm'
        ctx = await (b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=UA) if mob else b.new_context(viewport={'width': int(a.view), 'height': a.h}))
        await ctx.add_init_script(INIT)
        await ctx.route('**/*workers.dev/**', (mock_connect if a.suite in ('claude', 'team', 'clean') else mock_reader if a.suite in ('ai', 'plus') else (lambda r: r.abort())))
        await ctx.route('http://127.0.0.1:8795/**', (mock_reader if a.suite in ('ai', 'plus') else (lambda r: r.abort())))
        for host in ('**/noembed.com/**', '**/www.google.com/s2/**', '**/i.ytimg.com/**'): await ctx.route(host, lambda r: r.abort())
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text[:200]))
        data = os.environ.get('AURORA_DATA')
        await pg.goto('http://127.0.0.1:%d/index.html?ns=%s%s' % (a.port, NS, '' if data else '&sample=1')); await pg.wait_for_timeout(2500)
        if data: await pg.evaluate("async(t)=>{await restoreBackup(new File([t],'b.json'))}", open(data, encoding='utf-8').read())
        await pg.evaluate("()=>{try{hideWelcome()}catch(e){}; S.onboarded=true; S.newsSeen='2107'; S.remAsk=1; S.tipsOff=true; S.accLater=Date.now(); S.lang='%s'; S.mode='%s'; S.k88=1; S.b7look='%s'; save(); try{applyLook()}catch(e){}; try{buildNav()}catch(e){}; render()}" % (a.lang, a.mode, {'glass': 'glass', 'calm': 'calm'}.get(a.look, 'color')))
        await pg.add_style_tag(content='#tip,#tipring,.coach,#coach,.orbtip{display:none!important}')
        await pg.evaluate("()=>{" + SEED + "}"); await pg.wait_for_timeout(1500)
        tag = '%s-%s-%s-%s' % (a.view if a.h == 900 else '%sx%d' % (a.view, a.h), a.lang, a.look, a.mode); over = []
        for name, js in steps:
            await pg.evaluate("()=>{try{if(V.card)closeCard(true);if(V.settingsOpen)closeSettings(true);closeSheet&&closeSheet(true);document.querySelectorAll('.p7focus').forEach(x=>x.remove())}catch(e){}}"); await pg.wait_for_timeout(300)
            try: await pg.evaluate(js)
            except Exception as e: errs.append('step %s: %s' % (name, str(e)[:200]))
            await pg.wait_for_timeout(1800)
            w = await pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
            if w > 1: over.append('%s +%dpx' % (name, w))
            await pg.screenshot(path=os.path.join(OUT, '%s-%s.png' % (name, tag)))
        await b.close()
    srv.shutdown()
    print(json.dumps({'run': tag, 'suite': a.suite if not a.steps else 'custom', 'steps': len(steps), 'errors': errs, 'overflow': over, 'out': OUT, **({'connect': {k: v for k, v in CONNECT.items() if k != 'calls'}} if a.suite in ('claude', 'team') else {})}, ensure_ascii=False, indent=1))
    return 1 if errs else 0

if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--view', default='m', help="'m' (phone) or a width such as 1440"); ap.add_argument('--lang', default='cs', choices=['cs', 'en'])
    ap.add_argument('--look', default='colour', choices=['colour', 'glass', 'calm']); ap.add_argument('--mode', default='dark', choices=['dark', 'light'])
    ap.add_argument('--suite', default='base', choices=list(SUITES)); ap.add_argument('--name', default='x'); ap.add_argument('--port', type=int, default=8792); ap.add_argument('--h', type=int, default=900, help='desktop window height')
    ap.add_argument('steps', nargs='*', help='own steps as JS arrow functions')
    sys.exit(asyncio.run(main(ap.parse_args())))
