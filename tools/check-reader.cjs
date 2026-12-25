// Exercise the public reader under the Pages path and the downloadable file
// without fetching any media. Advance wall time to simulate a suspended tab.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');

async function check(browser,standalone){
  const {notes}=await import('../film/notes.js');
  const {chapters,duration,clock}=await import('../film/timeline.js');
  const root=path.resolve(__dirname,'..');
  const base=process.env.URL||'http://localhost/PersonalGames/';
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  const errors=[];
  let edited=false;
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,200))});
  const files=['notes.html','film/notes.js','film/timeline.js','film/reader.css','film/reader.js'];
  await page.route('**/*',route=>{
    const url=route.request().url(),file=url.slice(base.length);
    if(!url.startsWith(base)||!files.includes(file)||(standalone&&file!=='notes.html')){
      errors.push('Unexpected request '+url);return route.abort();
    }
    if(standalone)return route.fulfill({path:standalone,contentType:'text/html'});
    if(process.env.URL)return route.continue();
    const local=path.join(root,file);
    if(edited&&file==='film/notes.js'){
      const body=fs.readFileSync(local,'utf8')+'\nnotes[0][1]="A fresh rehearsal.";';
      return route.fulfill({body,contentType:'text/javascript'});
    }
    return route.fulfill({path:local});
  });
  await page.addInitScript(()=>{
    window.now=Date.now();
    Date.now=()=>window.now;
  });
  const at=async t=>{
    const expected=notes.findLast(([start])=>start<=t)[0];
    await page.waitForFunction(([s,display])=>document.querySelector('.cue[aria-current]')?.dataset.time===s&&
      document.querySelector('#elapsed').textContent===display,[String(expected),clock(t)],{timeout:5000});
  };
  const advance=ms=>page.evaluate(ms=>{window.now+=ms},ms);
  await page.goto(base+'notes.html');
  assert.deepEqual(errors,[]);
  await at(0);
  assert.deepEqual(await page.locator('.cue').evaluateAll(rows=>rows.map(row=>
    [+row.dataset.time,row.querySelector('.copy').textContent])),notes);
  assert.equal(await page.locator('.chapter').count(),chapters.length);

  for(const [width,height] of [[320,568],[393,852],[844,390]]){
    await page.setViewportSize({width,height});
    const problems=await page.evaluate(()=>{
      const main=document.querySelector('main'),problems=[];
      for(const c of document.querySelectorAll('.cue')){
        c.click();
        if(!c.hasAttribute('aria-current')||Math.abs(main.scrollTop-c.offsetTop)>2||
           c.scrollWidth>main.clientWidth+1||c.offsetHeight>main.clientHeight+1){
          problems.push(c.dataset.time);
        }
      }
      return problems;
    });
    assert.deepEqual(problems,[],width+'px default text should show each current cue in full');
  }
  await page.setViewportSize({width:393,height:852});
  await page.locator('#next').tap();
  await at(duration);
  assert.equal(await page.locator('.counter').textContent(),'End');
  await page.locator('#toggle').tap();
  await at(0);
  await advance(10100);await at(10);
  await page.locator('#backSecond').tap();await at(9);
  await page.locator('#aheadSecond').tap();await at(10);
  await page.locator('#toggle').tap();
  await advance(20000);await at(10);
  await page.locator('#prev').tap();await at(0);
  await page.locator('#next').tap();await at(10);
  await page.locator('#jump').tap();
  await page.locator('.chapter').nth(6).tap();
  await at(186);
  await page.locator('#next').tap();await at(195);
  const size=()=>page.locator('.cue[aria-current] .copy').evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
  const normal=await size();
  await page.locator('#larger').tap();
  assert(await size()>normal);
  await page.locator('main').evaluate(main=>main.scrollTop+=180);
  await page.locator('#return').tap();
  assert(await page.locator('#return').isHidden());
  edited=true;
  await page.reload();await at(195);
  assert(await size()>normal);
  if(!standalone&&!process.env.URL)assert.equal(await page.locator('.copy').first().innerText(),'A fresh rehearsal.');
  await page.locator('#smaller').tap();
  assert.equal(normal,await size());
  await page.locator('#toggle').tap();
  await advance(103000);await at(298);
  await page.locator('#seek').fill('350');await at(350);
  await advance(130000);await at(duration);
  assert.equal(await page.locator('#toggle').innerText(),'Replay');
  assert.deepEqual(errors,[]);
  console.log(standalone?'Standalone reader':'Web reader',notes.length+' cues, portrait and landscape, timer, jumps, type size, refresh and replay passed');
  await page.close();
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
  try{
    await check(browser);
    if(process.argv[2])await check(browser,path.resolve(process.argv[2]));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
