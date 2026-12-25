// Serve the repository root first. All playtest input goes through real
// controls. No hooks in the game, fake timers or network services needed.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
const root=process.env.URL||'http://127.0.0.1:8000/';
const web=new URL('play.html',root).href,studio=process.argv[2];
const shots=process.env.SHOTS;
const errors=[];
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'reply-test-'));
if(shots)fs.mkdirSync(shots,{recursive:true});
const makeFile=name=>path.join(folder,name+'.html');

const action=(p,k)=>p.locator('[data-act="'+k+'"]').first();
async function click(p,k){await action(p,k).click()}
async function screen(p,name,width,height){
  if(width)await p.setViewportSize({width,height});
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForTimeout(110);
  const issues=await p.evaluate(()=>{
    const errors=[];
    if(document.body.scrollWidth>innerWidth)errors.push('body too wide');
    for(const el of document.querySelectorAll('button,a,input,textarea,[tabindex="0"],h1')){
      const r=el.getBoundingClientRect();
      if(r.width>0&&(r.left<-.51||r.right>innerWidth+.51)){
        errors.push([el.outerHTML.slice(0,78),r.left,r.right]);
      }
    }
    return errors;
  });
  assert.deepEqual(issues,[],name+' overflow '+JSON.stringify(issues));
  if(shots){
    await p.waitForTimeout(365);
    await p.screenshot({path:path.join(shots,name+'.png'),fullPage:true});
  }
  assert.deepEqual(errors,[]);
}
async function open(browser,{file,hash='',mobile=false,quiet=true}={}){
  const options=mobile?{isMobile:true,hasTouch:true,viewport:{width:390,height:844}}:
    {viewport:{width:1280,height:800}};
  const p=await browser.newPage({...options,reducedMotion:quiet?'reduce':'no-preference'});
  p.setDefaultTimeout(14000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});
  const single='http://localhost/single';
  await p.route('**/*',r=>{
    const url=r.request().url();
    if(file&&url===single)return r.fulfill({path:path.resolve(file),contentType:'text/html; charset=utf-8'});
    if(!file&&url.startsWith(root))return r.continue();
    errors.push('External request '+url.slice(0,140));return r.abort();
  });
  await p.goto((file?single:web)+hash);
  await p.waitForSelector('#view h1');
  return p;
}

async function download(p,name){
  const pending=p.waitForEvent('download');
  await click(p,'download');
  const dl=await pending;
  await dl.saveAs(makeFile(name));
  assert.equal(await dl.failure(),null);
  return fs.readFileSync(makeFile(name),'utf8');
}
async function offers(p,n,policy){
  const turn=p.locator('.turnPrompt');
  for(let j=0;j<n;j++){
    await turn.waitFor({state:'visible'});
    const isMail=(await turn.innerText()).includes('Envelope');
    if(n===9){
      const expected=['Giant','Envelope','Monster','Giant','Envelope','Monster','Heart','Envelope','Monster'];
      assert((await turn.innerText()).startsWith(expected[j]));
      assert.equal(await p.locator('.waveTrack').getAttribute('data-wave'),String(j));
    }
    if(j===(n===9?0:1)){
      await p.locator('.subject').waitFor({state:'visible'});
      assert.equal(await p.locator('.subject').innerText(),n===9?'One more <draft>?':'Action required');
      await screen(p,'monster-'+n);
    }
    const key=policy(isMail,j);
    if(key==='jump')await p.keyboard.press('ArrowUp');
    else if(key==='spell')await p.keyboard.press('x');
    else await click(p,'pass');
    await turn.waitFor({state:'hidden'});
  }
}
async function make(browser){
  const {decode}=await import('../play/project.js');
  const p=await open(browser);
  const use=k=>click(p,k);
  await screen(p,'title');
  await use('begin');
  await screen(p,'design');
  const feedback=key=>p.locator('.feedback[data-result="'+key+'"]').waitFor({state:'visible'});
  const kinds=()=>p.locator('.waveTrack .tile').evaluateAll(tiles=>tiles.map(t=>t.dataset.kind).join(''));
  await use('leap');await feedback('safe');
  assert.equal(await action(p,'wave0').getAttribute('data-outcome'),'passed');
  await use('placeb');await use('name');
  await p.locator('#subjectLine').fill('One more <draft>?');await use('setLine');
  assert.equal(await p.locator('.bubble span').innerText(),'One more <draft>?');
  await use('leap');await feedback('hit');
  assert.equal(await p.locator('.test-life .spent').count(),1);
  await screen(p,'giant');
  await use('wave1');await use('placeh');await use('leap');await feedback('repair');
  await use('goal1');assert(await action(p,'workshop').isDisabled());
  await use('undoWave');assert(await action(p,'workshop').isEnabled());
  assert.equal(await kinds(),'bmsbmshms');
  await use('sequence');
  await use('idle');await feedback('hit');
  await p.locator('.waveTrack[data-wave="1"]').waitFor();
  await use('idle');await feedback('skip');
  assert.equal(await action(p,'wave0').getAttribute('data-outcome'),'hit');
  assert.equal(await action(p,'wave1').getAttribute('data-outcome'),'unread');
  await use('sequence');
  assert.equal(await p.locator('.waveTrack .badge').count(),0);
  await use('wave0');
  await p.reload();await use('begin');
  await use('workshop');
  assert.equal(await p.locator('.bubble span').innerText(),'One more <draft>?');
  await screen(p,'logo');
  assert(await action(p,'done').isDisabled());
  await use('turn-');await use('turn-');await use('turn-');await use('turn-');
  await use('run');await feedback('peace');await use('done');
  await p.locator('#addressee').fill('Lee & <Sky>');
  await use('card1');await use('map');await use('card2');
  await screen(p,'linked');await use('done');
  await p.reload();
  assert.match(await p.locator('.sign').innerText(),/Continue with Flash/);
  await use('begin');await use('menu');
  assert.match(await p.locator('#panel .watch').getAttribute('href'),/#t=84$/);
  await use('dismiss');
  await use('low');await feedback('hit');await use('spring');await feedback('safe');
  const frame=await p.locator('#tween').boundingBox();
  await p.mouse.move(frame.x+frame.width*.5,frame.y+frame.height*.62);
  await p.mouse.down();
  await p.mouse.move(frame.x+frame.width*.65,frame.y+frame.height*.32,{steps:4});
  await p.mouse.up();
  assert(await action(p,'done').isEnabled());
  await screen(p,'jump');
  await use('done');
  assert(await action(p,'lane1').isDisabled());
  await use('lane0');await use('undo');
  for(const lane of [2,1,1,2,2])await use('lane'+lane);
  assert.match(await p.locator('.status').innerText(),/Button · 2 saves/);
  await feedback('rescue');
  await screen(p,'dock');await use('done');
  await p.locator('#verb').fill('Glimmer');await use('spell2');await use('cast');await feedback('catch');
  await use('spell0');await use('cast');await feedback('star');
  await screen(p,'robot');await use('done');
  await use('write');
  await p.locator('#question').fill('Can we talk later?');
  await p.locator('#label0').fill('Later');
  await p.locator('#label1').fill('Later');
  await use('save');assert.match(await p.locator('.validation').innerText(),/different/);
  await p.locator('#label1').fill('Tomorrow');
  await p.locator('#body0').fill('Coffee by the window.');
  await p.locator('#body1').fill('Tomorrow </script> <b>🧡</b>');
  await use('save');await use('link1');
  assert.equal(await p.locator('.readPath p').innerText(),'Tomorrow </script> <b>🧡</b>');
  assert.equal(await p.locator('.readPath p b').count(),0);
  await screen(p,'story');await use('done');
  await use('clear');assert(await action(p,'board').isDisabled());
  await use('undo');await use('sprite2');
  await p.locator('#paint').click({position:{x:6,y:6}});
  await use('color2');await use('board');await screen(p,'bits');
  await use('done');
  await screen(p,'author');
  assert.equal(await kinds(),'bmsbmshms');
  await use('play');
  assert.match(await p.locator('.brief').innerText(),/Lee & <Sky>/);
  await use('step');await use('sail');
  await offers(p,9,mail=>mail?'pass':'jump');
  await p.locator('.post').waitFor();
  await use('choice1');
  assert.equal(await p.locator('.post p').innerText(),'Tomorrow </script> <b>🧡</b>');
  await use('edit');
  await use('agent');await screen(p,'agent');await use('invoke');await screen(p,'inbox');
  await use('try');await use('sail');
  await offers(p,4,(mail,i)=>i===1?'pass':mail?'jump':'spell');
  await p.locator('.debugger').waitFor();
  assert.match(await p.locator('.debugger .briefing').innerText(),/caught 2 of 2 letters and took 1 hit/);
  assert.match(await p.locator('.readout span').innerText(),/Your run/);
  assert.match(await p.locator('.testScore').innerText(),/1 \/ 3/);
  await screen(p,'debug');await use('case1');await use('fit');
  assert.match(await p.locator('.testScore').innerText(),/3 \/ 3/);
  await use('case2');assert.equal(await p.locator('.readout strong').innerText(),'Hit');
  await use('rules');
  assert.equal(await kinds(),'bmsbmshms');
  assert.equal(await action(p,'goal1').getAttribute('aria-pressed'),'true');
  await use('template');assert.equal(await kinds(),'msmssmsms');
  await use('leap');await feedback('catch');
  await screen(p,'template');
  await use('all');assert.equal(await kinds(),'bmsbmshms');
  await use('leap');await feedback('safe');
  await use('spare1');await use('spare5');await use('sea');await use('goal1');
  await screen(p,'choices');await use('build');
  await use('give');
  const without=decode(new URL(await p.locator('#giftURL').inputValue()).hash.slice(6));
  assert.equal(without.project.to,'Player');
  assert(!JSON.stringify(without).includes('Coffee'));
  await use('dismiss');await use('edit');await use('spare1');await use('spare5');await use('build');
  await use('undo');assert.match(await p.locator('.brief h1').innerText(),/Player/);
  await use('edit');await use('all');await use('build');
  await screen(p,'made');
  await use('give');await screen(p,'delivery');
  const link=new URL(await p.locator('#giftURL').inputValue());
  assert.equal(link.origin+link.pathname,'https://anastasiasalter.net/PersonalGames/play.html');
  const {project,editable}=decode(link.hash.slice(6));
  assert(editable);
  const {turn,repeat,shore,arc,apex,cat,to,word,palette,pixels,goal,hull,kept}=project;
  assert.deepEqual({turn,repeat,shore,cat,to,word,palette,goal,hull,kept},
    {turn:10,repeat:36,shore:2,cat:2,to:'Lee & <Sky>',word:'Glimmer',palette:2,goal:1,hull:true,kept:127});
  assert(arc>78&&apex>54&&pixels.startsWith('80'));
  assert.equal(project.course,'bmsbmshms');assert(project.ownSea);
  assert.deepEqual(project.messages,['One more <draft>?']);
  const full=await download(p,'full');
  assert(full.includes('"play/maker.js"')&&!full.includes('Tomorrow </script>'));
  await use('sealed');
  const sealed=new URL(await p.locator('#giftURL').inputValue()).hash;
  assert.equal(decode(sealed.slice(6)).editable,false);
  const flat=await download(p,'flat');
  assert(full.includes('<tw-storydata')&&full.match(/<tw-passagedata /g)?.length===3);
  assert(!flat.includes('<tw-storydata')&&!flat.includes('"play/maker.js"')&&flat.length<full.length);
  await use('dismiss');
  await use('tool-4');await p.locator('#verb').fill('Sunrise');await use('cast');await use('done');
  await use('play');
  assert.match(await p.locator('.skills').innerText(),/Sunrise/);
  await use('exit');await use('undo');await use('play');
  assert.match(await p.locator('.skills').innerText(),/Glimmer/);
  await p.close();
  console.log('Wave editing, jump rehearsal, all seven tools, original crossing, agent trial, hitbox repair, comparison, selective export and undo passed.');
  return {hash:link.hash,sealed};
}

// Optional integration check against an unmodified Twine 2 web release.
// Serve the editor from disk, with no off-machine requests or saved stories.
async function inTwine(browser){
  const folder=path.resolve(process.env.TWINE_WEB);
  const url='http://localhost/twine/';
  const cx=await browser.newContext({serviceWorkers:'block'});
  cx.setDefaultTimeout(12000);
  try{
    await cx.route('**/*',r=>{
      const target=r.request().url();
      if(!target.startsWith(url))return r.abort();
      const file=target.slice(url.length).split('?')[0]||'index.html';
      return r.fulfill({path:path.join(folder,file)});
    });
    const twine=await cx.newPage();
    await twine.goto(url);
    const pick=text=>twine.getByText(text,{exact:true}).first();
    for(const name of ['Skip','Library','Import'])await pick(name).click();
    await twine.locator('input[type=file]').setInputFiles(makeFile('full'));
    await pick('Reply Tomorrow for Lee & <Sky>').dblclick();
    for(const name of ['Arrival','Reply 1','Reply 2'])await pick(name).waitFor();
    await pick('Build').click();
    const pending=cx.waitForEvent('page');
    await pick('Play').click();
    const story=await pending;
    async function select(text){
      await story.getByText(text,{exact:true}).last().click();
      await story.waitForTimeout(450);
    }
    await select('Later');
    assert.match(await story.locator('tw-passage').last().innerText(),/Coffee by the window/);
    await select('Other reply');
    await select('Tomorrow');
    assert((await story.locator('tw-passage').last().innerText()).includes('Tomorrow </script> <b>🧡</b>'));
    assert.equal(await story.locator('tw-error').count(),0);
    console.log('Twine 2 imported the same HTML and played both Harlowe branches.');
  }finally{await cx.close()}
}

async function deliver(browser,{hash,sealed}){
  const p=await open(browser,{file:makeFile('flat'),mobile:true});
  const use=k=>click(p,k);
  assert.equal(await action(p,'remix').count(),0);
  assert.match(await p.locator('.brief').innerText(),/Lee & <Sky>/);
  await action(p,'step').tap();await action(p,'sail').tap();
  await action(p,'pause').tap();assert(await p.locator('dialog').isVisible());
  await use('continue');
  await offers(p,9,(mail,i)=>mail?'pass':i===0?'spell':'jump');
  await p.locator('.post').waitFor();
  await screen(p,'delivered');
  assert.match(await p.locator('.postResult').innerText(),/3 left unread/);
  assert.equal(await p.locator('.post h1').innerText(),'For Lee & <Sky>,');
  await action(p,'choice0').tap();
  assert.equal(await p.locator('.post p').innerText(),'Coffee by the window.');
  await use('back');await use('choice1');
  assert.equal(await p.locator('.post p').innerText(),'Tomorrow </script> <b>🧡</b>');
  await screen(p,'second-ending');
  await use('again');await p.close();
  const full=await open(browser,{file:makeFile('full')});
  await click(full,'remix');await click(full,'give');
  const remix=await download(full,'remix');
  const previous=fs.readFileSync(makeFile('full'),'utf8');
  const ifid=/ifid="[0-9A-F-]{36}"/;
  assert.notEqual(remix.match(ifid)[0],previous.match(ifid)[0]);
  assert.equal(remix.replace(ifid,''),previous.replace(ifid,''),'Only the new Twine story ID should change on a second export');
  await click(full,'dismiss');await click(full,'sea');await click(full,'wave0');await click(full,'placeh');
  await click(full,'commit');await click(full,'give');
  const {decode}=await import('../play/project.js');
  const revised=decode(new URL(await full.locator('#giftURL').inputValue()).hash.slice(6));
  assert.equal(revised.project.course,'hmsbmshms');
  assert.deepEqual(revised.project.messages,[]);
  await click(full,'dismiss');await click(full,'undo');await click(full,'tool-5');
  assert.equal(await full.locator('#prompt').innerText(),'Can we talk later?');
  await full.close();
  const webLetter=await open(browser,{hash});
  assert.match(await webLetter.locator('.brief').innerText(),/Glimmer/);
  await click(webLetter,'remix');assert.equal(webLetter.url(),web);
  await webLetter.goto(web+hash);await click(webLetter,'remix');
  await webLetter.getByRole('button',{name:'Keep my project'}).click();
  await webLetter.close();
  const without=await open(browser,{hash:sealed});
  assert.equal(await action(without,'remix').count(),0);
  await without.goto(web+'#game=broken');await without.locator('#panel').waitFor();
  assert.match(await without.locator('#panelTitle').innerText(),/incomplete/);
  await without.close();
  console.log('Standalone gift, mobile crossing, both reply paths, offline remix, both link modes and invalid link passed.');
}
async function phone(browser){
  const p=await open(browser,{file:studio,mobile:true});
  const tap=k=>action(p,k).tap();
  await screen(p,'phone-title',320,568);await tap('begin');await tap('placeb');await tap('leap');
  await screen(p,'phone-level',390,844);await tap('workshop');await tap('run');
  await screen(p,'phone-logo',375,667);await tap('done');
  await screen(p,'phone-card');await tap('card1');await tap('done');
  await p.locator('#tween').tap({position:{x:120,y:60}});
  await screen(p,'phone-flash');await tap('done');
  const r=await p.locator('#pier').boundingBox();
  for(let i=2;i<7;i++){
    const row=[1,1,0,0,1,1,0][i];
    await p.touchscreen.tap(r.x+r.width*(48+i*30)/298,r.y+r.height*(84+row*43)/205);
  }
  await screen(p,'phone-dock');await tap('done');await tap('spell1');await tap('cast');
  await screen(p,'phone-inform',390,844);await tap('done');await tap('link0');
  await screen(p,'phone-twine');await tap('done');await p.locator('#paint').tap();
  await tap('color1');await tap('board');await screen(p,'phone-bitsy');
  await tap('done');await screen(p,'phone-made');
  await tap('finish');await tap('give');
  const {decode}=await import('../play/project.js');
  const kept=decode(new URL(await p.locator('#giftURL').inputValue()).hash.slice(6));
  assert.equal(kept.project.course,'bmsbmshms');assert.equal(kept.project.kept,127);
  await tap('dismiss');await tap('undo');
  await tap('agent');await screen(p,'phone-agent');await tap('invoke');await tap('inspect');
  await tap('fit');await tap('rules');await tap('all');await tap('goal0');
  await screen(p,'phone-rules');await tap('build');await screen(p,'phone-done');
  await tap('give');await screen(p,'phone-gift');await p.close();
  console.log('Touch-only making, gifting the original, restoring and rebuilding at 320, 375 and 390 pixels passed.');
}
async function realtime(browser){
  const p=await open(browser,{quiet:false});
  await click(p,'sample');await click(p,'sail');
  const cue=on=>p.waitForFunction(expected=>!!document.querySelector('.helm .ready')===expected,on);
  for(let j=0;j<9;j++){
    await cue(true);
    await p.waitForTimeout(120);
    await p.keyboard.press('Space');
    await cue(false);
  }
  await p.locator('.post').waitFor();
  assert.match(await p.locator('.post h1').innerText(),/Pip/);
  await click(p,'choice1');await click(p,'again');await click(p,'sail');
  await p.locator('#view.lost').waitFor({timeout:45000});
  assert.equal(await p.locator('.waveTrack [data-outcome="hit"]').count(),3);
  await screen(p,'retry');await click(p,'paced');
  await p.locator('.turnPrompt').waitFor({state:'visible'});
  await p.keyboard.press('Escape');await click(p,'exit');
  await p.close();
  console.log('Real-time sample, jump cue, loss, pause and retry in step mode passed.');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
  try{
    const links=await make(browser);
    if(process.env.TWINE_WEB)await inTwine(browser);
    await deliver(browser,links);
    await phone(browser);
    await realtime(browser);
    assert.deepEqual(errors,[]);
  }finally{
    await browser.close();
    fs.rmSync(folder,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
