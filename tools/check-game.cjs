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
      const expected=['Giant','Envelope','Ray','Eel','Envelope','Crab','Heart','Envelope','Puffer'];
      assert((await turn.innerText()).startsWith(expected[j]));
      assert.equal(await p.locator('.waveTrack').getAttribute('data-wave'),String(j));
    }
    if(j===(n===9?0:1)){
      await p.locator('.subject').waitFor({state:'visible'});
      assert.equal(await p.locator('.subject').innerText(),n===9?'One more <draft>?':'Action required');
      await screen(p,'monster-'+n);
    }
    const counter=n===9?{2:'dive',3:'dive',5:'dash',8:'pass'}:{};
    const key=counter[j]||policy(isMail,j);
    if(key==='jump')await p.keyboard.press('ArrowUp');
    else if(key==='spell')await p.keyboard.press('x');
    else if(key==='dive')await p.keyboard.press('ArrowDown');
    else if(key==='dash')await p.keyboard.press('z');
    else await click(p,'pass');
    await turn.waitFor({state:'hidden'});
  }
}
async function make(browser){
  const {decode}=await import('../play/project.js');
  const p=await open(browser);
  const use=k=>click(p,k);
  await screen(p,'title');await use('about');
  assert.match(await p.locator('dialog').innerText(),/Emily K. Johnson led at the University of Virginia/);
  assert.equal(await p.locator('dialog p a').getAttribute('href'),'https://anastasiasalter.net/unmaking/workshop/');
  await use('dismiss');await use('begin');
  await screen(p,'design');
  const feedback=key=>p.locator('.feedback[data-result="'+key+'"]').waitFor({state:'visible'});
  const kinds=()=>p.locator('.waveTrack .tile').evaluateAll(tiles=>tiles.map(t=>t.dataset.kind).join(''));
  await use('wave1');await use('name');
  assert.equal(await p.locator('#mailTopic option').count(),9);
  await p.locator('#mailTopic').selectOption('g');
  await screen(p,'choose-mail');
  await use('setMail');await use('later');
  assert.match(await p.locator('.bubble span').innerText(),/Chair/);
  await use('undoWave');await use('undoWave');
  assert.match(await p.locator('.bubble span').innerText(),/Beowulf/);
  await use('wave0');
  // Choices change one playthrough. Stopping a rehearsal restores the
  // author's envelope, even after playing through its extra encounter.
  await use('sequence');await use('leap');
  await p.locator('.waveTrack[data-wave="1"]').waitFor();
  await use('leap');await p.locator('dialog[open] .facultyMail').waitFor();
  assert.match(await action(p,'reply1').innerText(),/Puffer · Pass/);
  await use('reply1');
  await p.locator('.wave-name').filter({hasText:'Puffer'}).waitFor();
  assert.match(await p.locator('.bubble span').innerText(),/Waiting for Anonymous/);
  await use('idle');await p.locator('.waveTrack[data-wave="2"]').waitFor();
  assert.equal(await action(p,'wave1').getAttribute('data-outcome'),'passed');
  await use('sequence');
  assert.equal(await kinds(),'smrEmchmp');
  await use('leap');await feedback('safe');
  assert.equal(await action(p,'wave0').getAttribute('data-outcome'),'passed');
  await use('placeb');await use('name');
  await p.locator('#subjectLine').fill('One more <draft>?');await use('setLine');
  assert.equal(await p.locator('.bubble span').innerText(),'One more <draft>?');
  await use('leap');await feedback('hit');
  assert.equal(await p.locator('.test-life .spent').count(),1);
  await screen(p,'giant');
  await action(p,'wave0').dragTo(action(p,'wave4'));
  assert.equal(await kinds(),'mrEmbchmp');
  assert.equal(await p.locator('.bubble span').innerText(),'One more <draft>?');
  await action(p,'placep').dragTo(action(p,'wave2'));
  assert.equal(await kinds(),'mrpmbchmp');
  await use('undoWave');await use('undoWave');
  assert.equal(await kinds(),'bmrEmchmp');
  assert.equal(await p.locator('.bubble span').innerText(),'One more <draft>?');
  await use('later');assert.equal(await kinds(),'mbrEmchmp');
  assert.equal(await p.locator('.bubble span').innerText(),'One more <draft>?');
  await use('earlier');await use('insert');await use('placee');
  await use('dive');await feedback('hit');await use('leap');await feedback('safe');
  await use('aim');assert.equal(await kinds(),'bEmrEmchmp');
  await use('leap');await feedback('hit');await use('dive');await feedback('safe');
  await screen(p,'eel');await use('remove');await use('undoWave');
  assert.equal(await kinds(),'bEmrEmchmp');await use('remove');
  for(const [i,move,result] of [[2,'dive','safe'],[5,'dash','break'],[8,'idle','safe']]){
    await use('wave'+i);await use('leap');await feedback('hit');
    await use(move);await feedback(result);
    assert.equal(await p.locator('.test-life .spent').count(),0);
  }
  await use('wave1');await use('placeh');await use('leap');await feedback('repair');
  await use('goal1');assert(await action(p,'workshop').isDisabled());
  await use('undoWave');assert(await action(p,'workshop').isEnabled());
  assert.equal(await kinds(),'bmrEmchmp');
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
  await use('lane0');await use('undo');await use('wave8');
  for(const lane of [2,1,1,2,2])await use('lane'+lane);
  assert.match(await p.locator('.status').innerText(),/Button · 2 saves/);
  await feedback('rescue');
  assert.match(await p.locator('.wave-name').innerText(),/Puffer/);
  await screen(p,'dock');await use('wave0');await use('done');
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
  assert.equal(await kinds(),'bmrEmchmp');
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
  assert.equal(await kinds(),'bmrEmchmp');
  assert.equal(await action(p,'goal1').getAttribute('aria-pressed'),'true');
  await use('template');assert.equal(await kinds(),'msmssmsms');
  await use('leap');await feedback('catch');
  await screen(p,'template');
  await use('all');assert.equal(await kinds(),'bmrEmchmp');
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
  assert.equal(project.course,'bmrEmchmp');assert(project.ownSea);
  assert.equal(project.syllabus,'-a--b--c-');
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
  assert.equal(revised.project.course,'hmrEmchmp');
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
  assert.equal(kept.project.course,'bmrEmchmp');assert.equal(kept.project.kept,127);
  await tap('dismiss');await tap('undo');
  await tap('agent');await screen(p,'phone-agent');await tap('invoke');await tap('inspect');
  await tap('fit');await tap('rules');await tap('all');await tap('goal0');
  await screen(p,'phone-rules');await tap('build');await screen(p,'phone-done');
  await tap('give');await screen(p,'phone-gift');await p.close();
  console.log('Touch-only making, gifting the original, restoring and rebuilding at 320, 375 and 390 pixels passed.');
}
async function pilot(browser){
  const p=await open(browser,{mobile:true});
  const tap=k=>action(p,k).tap();
  await tap('begin');
  for(let i=0;i<6;i++)await tap('remove');
  assert(await action(p,'remove').isDisabled());
  const touch=await p.context().newCDPSession(p);
  async function swipe(x,y,x1,y1,steps=1){
    const point=(type,u)=>touch.send('Input.dispatchTouchEvent',{type,
      touchPoints:type==='touchEnd'?[]:[{x:x+(x1-x)*u,y:y+(y1-y)*u}]});
    await point('touchStart',0);
    for(let i=1;i<=steps;i++)await point('touchMove',i/steps);
    await point('touchEnd');
  }
  await tap('placer');await tap('wave2');await tap('placep');
  const center=async key=>{
    const box=await action(p,key).boundingBox();
    return [box.x+box.width/2,box.y+box.height/2];
  };
  await swipe(...await center('placec'),...await center('wave1'),10);
  assert.equal(await p.locator('.wave-name').innerText(),'Wave 2 · Crab');
  await tap('pilot');
  await p.locator('.turnPrompt').waitFor({state:'visible'});
  await swipe(65,430,245,430);
  await p.waitForFunction(()=>parseFloat(document.querySelector('#distance').style.width)>6);
  assert(await action(p,'jump').isEnabled(),'A horizontal drag must not fire Jump');
  // Reverse after a flick. While the helm is travelling back, the current
  // nearly cancels out and the distance meter should barely move.
  await p.keyboard.down('ArrowLeft');
  await p.waitForTimeout(120);
  const progress=()=>p.locator('#distance').evaluate(el=>parseFloat(el.style.width));
  const before=await progress();
  await p.waitForTimeout(200);
  assert((await progress())-before<1,'Steering back should delay the encounter');
  await p.keyboard.up('ArrowLeft');
  await p.touchscreen.tap(156,425);
  assert(await action(p,'jump').isDisabled());
  await swipe(176,390,176,510);
  assert(await action(p,'dive').isDisabled()&&await action(p,'jump').isEnabled());
  await p.keyboard.press('Escape');await tap('retry');
  await tap('pause');await tap('step');
  const prompt=p.locator('.turnPrompt');
  await prompt.waitFor({state:'visible'});
  assert.match(await prompt.innerText(),/Ray ahead · Dive/);
  await tap('pause');await tap('hints');
  await p.locator('dialog').waitFor({state:'hidden'});
  assert.match(await prompt.innerText(),/Your move/);
  assert.equal(await p.locator('.helm .ready').count(),0);
  await tap('dive');
  await prompt.waitFor({state:'visible'});
  assert.match(await prompt.innerText(),/Crab ahead/);await tap('dash');
  await prompt.waitFor({state:'visible'});
  assert.match(await prompt.innerText(),/Puffer ahead/);await tap('pass');
  await p.locator('#view.lost').waitFor();
  assert.equal(await p.locator('.brief h1').innerText(),'Made it!');
  assert.deepEqual(await p.locator('.tile').evaluateAll(rows=>rows.map(r=>r.dataset.outcome)),['passed','broken','passed']);
  await screen(p,'piloted');await tap('wave1');
  assert.equal(await p.locator('.wave-name').innerText(),'Wave 2 · Crab');
  await p.close();
  console.log('Touch steering, keyboard braking, tap, dive reversal, hints and a full three-wave test back to its editor passed.');
}
async function realtime(browser){
  const p=await open(browser,{quiet:false});
  await click(p,'sample');
  await click(p,'term1');assert.match(await p.locator('.termHook').innerText(),/Woolf/);
  await click(p,'term2');assert.match(await p.locator('.termHook').innerText(),/committee/);
  await click(p,'term0');await screen(p,'semester');await click(p,'sail');
  const course='smrcmphEmebs';
  const buttons={s:'jump',b:'jump',r:'dive',c:'dash',m:'jump',h:'jump',E:'dive',e:'jump'};
  for(const [j,kind] of [...course].entries()){
    const key=buttons[kind];
    const tile=p.locator('.waveTrack .tile').nth(j);
    assert.equal(await tile.getAttribute('data-kind'),kind);
    if(key){
      // The short cue can fall between locator polls. Observe every animation frame.
      await p.waitForFunction(k=>document.querySelector('.helm [data-act="'+k+'"].ready'),key);
      await p.waitForTimeout(150);
      await p.keyboard.press({jump:'Space',dive:'s',dash:'z'}[key]);
    }
    await p.waitForFunction(n=>!!document.querySelectorAll('.waveTrack .tile')[n]?.dataset.outcome,j);
    const outcome=await tile.getAttribute('data-outcome');
    assert(!['hit','rescue','unread','drift'].includes(outcome),kind+' '+outcome);
    if(kind==='m'){
      await p.locator('.facultyMail').waitFor();
      if(j===8){
        await p.locator('.laterMail').click();
        assert.match(await p.locator('.notice').innerText(),/Filed for future you/);
        continue;
      }
      const [choice,foe,move]=j===1?['1','c','dash']:['2','e','jump'];
      if(j===1)await screen(p,'beowulf');
      await p.keyboard.press(choice);
      assert.equal(await tile.getAttribute('data-kind'),foe);
      await p.waitForFunction(k=>document.querySelector('.helm [data-act="'+k+'"].ready'),move);
      await p.keyboard.press(move==='dash'?'z':'Space');
      await p.waitForFunction(n=>!!document.querySelectorAll('.waveTrack .tile')[n]?.dataset.outcome,j);
      assert.equal(await tile.getAttribute('data-outcome'),move==='dash'?'broken':'passed');
    }
  }
  await p.locator('.post').waitFor();
  assert.match(await p.locator('.post h1').innerText(),/Professor/);
  await click(p,'report');await screen(p,'report');
  assert.equal(await p.locator('.gradeBook li').count(),3);
  assert.match(await p.locator('.gradeBook').innerText(),/Beowulf acquitted!/);
  assert.match(await p.locator('.gradeBook').innerText(),/Grandma cut the jargon/);
  assert.match(await p.locator('.gradeBook').innerText(),/Reply tomorrow/);
  await click(p,'dismiss');
  await click(p,'choice1');await click(p,'again');await click(p,'sail');
  await p.locator('#view.lost').waitFor({timeout:45000});
  assert.equal(await p.locator('.waveTrack [data-outcome="hit"]').count(),3);
  await screen(p,'retry');await click(p,'paced');
  await p.locator('.turnPrompt').waitFor({state:'visible'});
  await p.keyboard.press('Escape');await click(p,'exit');
  await p.close();
  console.log('Real-time semester, replies, deferral, report, next term, loss and retry in step mode passed.');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
  try{
    const links=await make(browser);
    if(process.env.TWINE_WEB)await inTwine(browser);
    await deliver(browser,links);
    await phone(browser);
    await pilot(browser);
    await realtime(browser);
    assert.deepEqual(errors,[]);
  }finally{
    await browser.close();
    fs.rmSync(folder,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
