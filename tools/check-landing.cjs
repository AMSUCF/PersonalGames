// Exercise the published paths under the repository subdirectory, without
// requesting external sources or requiring a running web server.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const base=process.env.URL||'http://localhost/PersonalGames/';

async function check(){
  const {sources}=await import('../film/sources.js');
  const {notes}=await import('../film/notes.js');
  const {clock}=await import('../film/timeline.js');
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']
  });
  try{
    const context=await browser.newContext({reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write']});
    const errors=[],requested=[];
    context.on('weberror',e=>errors.push(e.error().message));
    context.on('response',response=>{if(response.status()>=400)errors.push(response.url())});
    await context.route('**/*',route=>{
      const url=route.request().url();
      if(!url.startsWith(base)){errors.push(url.slice(0,120));return route.abort()}
      const file=url.slice(base.length).split('?')[0]||'index.html';
      requested.push(file);
      if(process.env.URL)return route.continue();
      return route.fulfill({path:path.join(root,file)});
    });
    const p=await context.newPage();
    p.setDefaultTimeout(18000);
    await p.goto(base);
    await p.evaluate(()=>document.fonts.ready);
    const home=p.locator('body.home');
    const href=selector=>p.locator(selector).evaluate(el=>el.href);
    const external='https://anastasiasalter.net/';
    assert.equal(await href('.website'),external);
    assert.equal(await href('#share a'),external+'PersonalGames/');
    const links=[
      ['video','film.html',25],['game','play.html',50],
      ['notes','notes.html',75],['book','references.html',100]
    ];
    const signal=()=>p.locator('.signal').evaluate(el=>parseFloat(getComputedStyle(el).backgroundPositionX));
    assert.equal(await signal(),0);
    for(const [key,file,position] of links){
      const target='[data-signal='+key+']';
      assert.equal(await href(target),base+file);
      await p.locator(target).hover();
      assert.equal(await signal(),position);
    }
    await p.mouse.move(0,0);
    assert(await p.getByRole('heading',{name:'Personal Games?',exact:true}).isVisible());
    assert((await p.title()).startsWith('Personal Games?'));
    assert((await p.locator('meta[property="og:title"]').getAttribute('content')).startsWith('Personal Games?'));
    assert.equal(await home.locator('time').innerText(),'8:00');
    for(const [width,height] of [[1920,1080],[1280,720],[1024,768],[960,540],[568,320],
      [844,390],[768,1024],[390,844],[375,667],[320,568],[530,530]]){
      await p.setViewportSize({width,height});
      const issues=await home.evaluate(el=>{
        const issues=[];
        if(document.documentElement.scrollWidth>innerWidth||el.scrollHeight>innerHeight+1)issues.push('page scroll');
        for(const a of el.querySelectorAll('.mast a,.paths a,.share')){
          const {x,y,width,height}=a.getBoundingClientRect();
          if(!a.contains(document.elementFromPoint(x+width/2,y+height/2)))issues.push(a.textContent.trim());
        }
        return issues;
      });
      assert.deepEqual(issues,[],width+' × '+height);
      await p.locator('.share').click();
      await p.locator('dialog img').evaluate(img=>img.decode());
      assert(await p.locator('#share').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
      await p.keyboard.press('Escape');
      assert(await p.locator('.share:focus').count());
    }
    await p.setViewportSize({width:1280,height:800});
    await p.keyboard.press('Enter');
    await p.locator('#copy').click();
    assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),external+'PersonalGames/');
    await p.locator('dialog button[aria-label=Close]').click();
    assert(!requested.some(f=>/^(film|play|js)\//.test(f)),'Landing must not preload the film or game');

    await p.getByText('Talk notes',{exact:true}).click();
    await p.locator('.cue').first().waitFor();
    assert.equal(await p.locator('h1').textContent(),'Personal Games?');
    assert.equal(await p.locator('.cue').count(),notes.length);
    await p.goBack();
    await p.locator('.game').click();
    await p.locator('[data-act=sample]').waitFor();
    assert.equal(await p.locator('#bar .brand span').textContent(),'Personal Games?');
    assert.equal(await href('.watch'),base+'film.html');
    await p.goBack();
    await p.locator('.watch').click();
    await p.waitForFunction(()=>window.film?.time===0);
    assert((await p.title()).startsWith('Personal Games?'));
    await p.locator('.brand').click();
    assert.equal(p.url(),base);
    await p.getByText('References',{exact:true}).click();
    await p.locator('#reading article').first().waitFor();
    assert.equal(await p.locator('.event').textContent(),'Personal Games?');
    assert.deepEqual(await p.locator('#topics a').allTextContents(),sources.map(group=>group.name));
    const rows=await p.locator('#reading article').evaluateAll(items=>items.map(row=>[
      row.querySelector('h3 a').textContent,row.querySelector('h3 a').getAttribute('href'),
      row.querySelector('.stamp').textContent,row.querySelector('.stamp').getAttribute('href')
    ]));
    assert.deepEqual(rows,sources.flatMap(group=>group.items.map(({title,href,at})=>[title,href,clock(at),'film.html#t='+at])));
    assert.equal(await p.locator('#reading img').count(),sources.flatMap(g=>g.items).filter(item=>item.cover).length);
    for(const cover of await p.locator('#reading img').all()){
      await cover.scrollIntoViewIfNeeded();
      await cover.evaluate(img=>img.decode());
    }
    await p.getByRole('link',{name:'Writers and their tools'}).click();
    await p.locator('a.stamp[href="film.html#t=154"]').click();
    await p.waitForFunction(()=>window.film?.time===154);
    await p.goto(base+'#t=186');
    await p.waitForURL(base+'film.html#t=186');
    await p.waitForFunction(()=>window.film?.time===186);
    await p.goto(base+'#citations');
    await p.waitForURL(base+'film.html#citations');
    await p.locator('#citations').waitFor();
    assert.equal(await p.locator('#citations article').count(),rows.length);
    assert.deepEqual(errors,[]);
    console.log('All five destinations, share dialog, keyboard, clipboard, phone and projector layouts, '+rows.length+' sources, film cues and legacy links passed.');
  }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1});
