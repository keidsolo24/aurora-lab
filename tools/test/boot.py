import asyncio,sys,functools,http.server,threading
sys.path.insert(0,'tools/test')
import run as R
async def main():
    from playwright.async_api import async_playwright
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*x): pass
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8798),functools.partial(Q,directory=R.ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        b=await p.chromium.launch(); bad=[]
        for view in ('m','1440'):
            ctx=await (b.new_context(viewport={'width':393,'height':852},is_mobile=True,has_touch=True,user_agent=R.UA) if view=='m' else b.new_context(viewport={'width':1440,'height':900}))
            await ctx.add_init_script(R.INIT)
            await ctx.route('**/*workers.dev/**',lambda r:r.abort())
            pg=await ctx.new_page(); errs=[]
            pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
            ns='boot'+view
            await pg.goto('http://127.0.0.1:8798/index.html?ns=%s&sample=1'%ns); await pg.wait_for_timeout(3500)
            r=await pg.evaluate("()=>[document.body.classList.contains('k88'),S.b7look,S.k88]"); print(view,'fresh',r); 
            if r!=[True,'calm',1]: bad.append('fresh '+view)
            # an existing user on the colour look, no flag yet
            await pg.evaluate("()=>{S.onboarded=true; S.b7look='color'; delete S.k88; save()}"); await pg.wait_for_timeout(900)
            await pg.goto('http://127.0.0.1:8798/index.html?ns=%s'%ns); await pg.wait_for_timeout(3500)
            r=await pg.evaluate("()=>[document.body.classList.contains('k88'),S.b7look,S.k88]"); print(view,'existing',r)
            if r!=[True,'calm',1]: bad.append('existing '+view)
            # the user picks Colour: it must stay after a reload
            await pg.evaluate("()=>{ACT.b7Look({dataset:{k:'color'}})}"); await pg.wait_for_timeout(900)
            await pg.goto('http://127.0.0.1:8798/index.html?ns=%s'%ns); await pg.wait_for_timeout(3500)
            r=await pg.evaluate("()=>[document.body.classList.contains('k88'),S.b7look,S.k88]"); print(view,'chose colour',r)
            if r!=[False,'color',1]: bad.append('colour kept '+view)
            await pg.evaluate("()=>{ACT.b7Look({dataset:{k:'calm'}})}"); await pg.wait_for_timeout(600)
            await pg.screenshot(path='/tmp/boot-%s.png'%view)
            print('ERR',errs); 
            if errs: bad.append('errors '+view)
            await ctx.close()
        await b.close()
    srv.shutdown(); print('BAD',bad); sys.exit(1 if bad else 0)
asyncio.run(main())
