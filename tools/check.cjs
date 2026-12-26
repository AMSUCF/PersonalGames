// Integration checks for the single-file film. Playwright serves the one
// selected file from memory and rejects all other network requests.
/* global film, filmAssets */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const [html,mp4]=process.argv.slice(2);
if(!html)throw Error('Usage: node tools/check.cjs film.html [film.mp4]');
const shots=process.env.SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const url='http://localhost/screen';
async function check(){
  const {duration,chapters,chapterAt,clock,publicNotesURL,publicGameURL}=await import('../film/timeline.js');
  const {notes}=await import('../film/notes.js');
  const {sources}=await import('../film/sources.js');
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader']
  });
  try{
    const context=await browser.newContext({viewport:{width:960,height:540}});
    const errors=[];
    context.on('weberror',e=>errors.push(e.error().message));
    context.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,200))});
    await context.route('**/*',r=>{
      if(r.request().url()===url)return r.fulfill({contentType:'text/html',path:path.resolve(html)});
      errors.push(r.request().url().slice(0,100));return r.abort();
    });
    const p=await context.newPage();
    await p.addInitScript(()=>{
      window.passes=0;
      const gl=WebGL2RenderingContext.prototype;
      const draw=gl.drawElements;
      gl.drawElements=function(){
        if(this.canvas.id==='screen')window.passes++;
        return draw.apply(this,arguments);
      };
    });
    const shot=async name=>{
      if(shots)await p.screenshot({path:path.join(shots,name+'.png')});
      assert.deepEqual(errors,[]);
    };
    async function draw(t){
      const count=await p.evaluate(t=>{const n=window.passes;film.seek(t);return n},t);
      await p.waitForFunction(n=>window.passes>=n+4,count,{timeout:45000});
      assert.equal(await p.locator('#clock b').innerText(),clock(t));
      assert.equal(await p.locator('#now').textContent(),chapters[chapterAt(t)][1]);
    }
    await p.goto(url);
    await p.waitForFunction(()=>window.film&&window.passes>4,null,{timeout:60000});
    await shot('opening');
    await p.keyboard.press('g');
    await p.locator('#audienceCode img').evaluate(img=>img.decode());
    assert.equal(await p.locator('#audienceCode a').getAttribute('href'),publicGameURL);
    assert(await p.locator('#audienceCode>div:last-child').evaluate(el=>el.scrollHeight<=el.clientHeight),
      'Show the game address and directions without scrolling');
    await shot('game-qr');
    await p.keyboard.press('Escape');
    if(await p.evaluate(()=>!!filmAssets['play.html'])){
      const newTab=context.waitForEvent('page');
      await p.locator('#gameLink').click();
      const game=await newTab;
      await game.locator('[data-act=begin]').waitFor({state:'visible'});
      await game.locator('[data-act=sample]').click();
      await game.locator('[data-act=sail]').waitFor({state:'visible'});
      await game.close();await p.bringToFront();
    }else{
      assert.equal(await p.locator('#gameLink').getAttribute('href'),publicGameURL);
    }
    await p.evaluate(()=>{location.hash='t=186'});
    await p.waitForFunction(()=>film.time===186);
    assert.equal(await p.locator('#now').innerText(),'Twine');
    await draw(0);
    assert.equal(await p.locator('#notes section button').count(),notes.length);
    assert.equal(await p.locator('#notes section h2').count(),chapters.length);
    await p.evaluate(()=>{location.hash='citations'});
    const citations=p.locator('#citations');
    await citations.waitFor({state:'visible'});
    assert.equal(await citations.locator('article').count(),sources.flatMap(group=>group.items).length);
    assert(await citations.getByText(/more like writing than coding/).isVisible());
    assert(await citations.getByText(/writing Inform is like writing a book/).isVisible());
    const original=citations.locator('article').filter({hasText:'The Unread Sea'});
    assert.match(await original.innerText(),/Emily K\. Johnson led at the University of Virginia/i);
    assert.equal(await original.getByRole('link',{name:/Critical Making: Grammars/i}).getAttribute('href'),
      'https://anastasiasalter.net/unmaking/workshop/');
    assert.match(await p.locator('#notes [data-time="387"]').textContent(),/workshop Emily Johnson and I led at UVA/);
    await shot('citations');
    await p.keyboard.press('Space');
    assert.equal(await p.evaluate(()=>film.playing),false);
    await p.keyboard.press('Escape');
    await p.locator('#sources').click();
    await citations.locator('article button').first().click();
    assert.equal(await p.evaluate(()=>film.time),sources[0].items[0].at);
    await citations.waitFor({state:'hidden'});
    await p.keyboard.press('c');
    assert.equal(await p.locator('nav button').count(),chapters.length);
    await shot('chapters');
    await p.locator('nav button').nth(7).click();
    assert.equal(await p.evaluate(()=>film.time),218);
    await p.keyboard.press('n');
    await shot('notes');
    assert.equal(await p.locator('#phone').getAttribute('href'),publicNotesURL);
    await p.locator('#qr').click();
    await p.locator('#phoneCode img').evaluate(img=>img.decode());
    assert.equal(await p.locator('#phoneCode a').getAttribute('href'),publicNotesURL);
    await shot('phone-link');
    await p.locator('#phoneCode .dismiss').click();
    const [remote]=await Promise.all([p.waitForEvent('popup'),p.locator('#pop').click()]);
    assert(await p.locator('#notes').isHidden());
    await p.keyboard.press('f');
    await p.waitForFunction(()=>document.fullscreenElement&&document.querySelector('#player.quiet'));
    await remote.locator('#qr').click();
    await remote.locator('#phoneCode img').evaluate(img=>img.decode());
    assert.equal(await p.locator('dialog[open]').count(),0);
    await remote.keyboard.press('Escape');
    await remote.locator('[data-time="270"]').click();
    assert.equal(await p.evaluate(()=>film.time),270);
    assert.equal(await remote.locator('.active .remaining').innerText(),'10s left');
    assert.equal(await p.locator('#player.quiet').count(),1);
    await remote.locator('#remotePlay').click();
    await p.waitForFunction(()=>film.time>270.35);
    await remote.locator('#remotePlay').click();
    assert.equal(await p.evaluate(()=>film.playing),false);
    assert.equal(await p.locator('#player.quiet').count(),1);
    await p.mouse.move(165,238);
    await p.waitForFunction(()=>!document.querySelector('#player.quiet'));
    await p.keyboard.press('f');
    await p.waitForFunction(()=>!document.fullscreenElement);
    assert(await p.evaluate(()=>filmAssets['images/books/making.jpg']?.startsWith('data:image/jpeg;base64,')),
      'Missing offline jacket for Critical Making in the Age of AI');
    const samples=[0,10,13,16,24,48,70,97,102,117,140,156.42,157.5,163.9,168,198,203,211,238,247,253,275,288,296,302,326,344,362,378,394,406,425,434,435.5,437.4,438.75,439.5,445,458,471];
    for(const t of samples){
      await draw(t);
      const active=notes.findLast(([s])=>s<=t);
      assert.equal(await remote.locator('.active small').innerText(),clock(active[0]));
      const end=notes.find(([s])=>s>t)?.[0]??duration;
      assert.equal(await remote.locator('.active .remaining').innerText(),Math.ceil(end-t)+'s left');
      if(shots&&t===326)await remote.screenshot({path:path.join(shots,'presenter.png')});
      if(shots&&[0,16,102,198,211,296,326,378,437.4,439.5,458,471].includes(t))await shot('cue-'+t);
    }
    await draw(480);
    assert.equal(await p.locator('#play').getAttribute('aria-label'),'Replay');
    assert.equal(await remote.locator('.active .remaining').innerText(),'End');
    await remote.locator('#remotePlay').click();
    await p.waitForFunction(()=>film.playing&&film.time<5);
    await p.keyboard.press('Space');
    await draw(0);
    await p.setViewportSize({width:393,height:852});
    await p.waitForFunction(()=>document.querySelector('canvas').width===393);
    await shot('portrait');
    await draw(78);
    await shot('portrait-logo');
    await draw(437.4);
    await shot('portrait-critical-making');
    await p.setViewportSize({width:1280,height:800});
    await draw(0);
    await shot('landscape');
    // The presenter popup may still be the foreground window. Give
    // Chromium time to install the file chooser listener before V.
    await p.bringToFront();
    const choosing=mp4&&p.waitForEvent('filechooser');
    await p.locator('#play').focus();
    await p.keyboard.press('m');
    assert.equal(await p.locator('#sound').getAttribute('aria-label'),'Unmute');
    if(mp4){
      await p.keyboard.press('v');
      const choice=await choosing;
      await choice.setFiles(path.resolve(mp4));
      await p.waitForFunction(()=>film.screening&&document.querySelector('video')?.readyState>=2);
      assert(await p.locator('video').evaluate(v=>v.muted));
      await remote.locator('[data-time="337"]').click();
      await p.waitForFunction(()=>film.time===337&&!document.querySelector('video').seeking);
      await shot('projector');
      // Simulate two levels of media lag without waiting eight minutes. The
      // correction must stop when the presenter pauses or jumps to a cue.
      await p.evaluate(()=>film.toggle());
      await p.waitForFunction(()=>film.time>337.2);
      const lag=async(ms,rate)=>{
        await p.evaluate(ms=>{
          const now=performance.now.bind(performance);
          performance.now=()=>now()+ms;
        },ms);
        await p.waitForFunction(r=>document.querySelector('video').playbackRate>=r,rate);
      };
      await lag(400,1.01);
      assert.equal(await p.evaluate(()=>{
        film.toggle();delete performance.now;
        return document.querySelector('video').playbackRate;
      }),1);
      await p.evaluate(()=>film.toggle());
      await lag(1800,1.02);
      assert.equal(await p.evaluate(()=>{
        delete performance.now;film.seek(350);
        return document.querySelector('video').playbackRate;
      }),1);
      await p.evaluate(()=>film.toggle());
      await p.evaluate(()=>film.seek(479.47));
      await p.keyboard.press('Space');
      await p.waitForFunction(()=>film.time===480&&!film.playing);
      await shot('curtain');
      // A loaner laptop without WebGL must still work from the two files.
      const fallback=await context.newPage();
      await fallback.addInitScript(()=>{
        const original=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type==='webgl2'?null:original.call(this,type,...args);
        };
      });
      await fallback.goto(url);
      const [local]=await Promise.all([fallback.waitForEvent('filechooser'),fallback.locator('#message button').click()]);
      await local.setFiles(path.resolve(mp4));
      await fallback.waitForFunction(()=>film.screening&&document.querySelector('video')?.readyState>=2);
      assert.equal(await fallback.locator('#message').textContent(),'');
      await fallback.keyboard.press('Space');
      await fallback.waitForFunction(()=>film.playing&&film.time>.15);
      await fallback.keyboard.press('Space');
      await fallback.close();
      console.log('MP4 mode, end cue, remote seek and playback without WebGL passed');
    }
    await remote.close();
    assert.deepEqual(errors,[]);
    console.log(samples.length+' WebGL samples, '+notes.length+' notes, '+chapters.length+' chapters, keyboard, popup and replay passed');
  }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1});
