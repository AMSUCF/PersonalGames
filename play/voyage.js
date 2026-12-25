import {publicGame} from './shell.js';
import {Crossing,airtime,castTime,recharge,envelopeY,height,speed} from './crossing.js';
import {build,spared,cats,shores,spells,clamp,saves,pieces,subject as subjectLine} from './project.js';
import {esc,btn,ico,icon,find,all,go,local} from './ui.js';
import {box,oval,star,seal,glow,letter,heart,cat,sin,cos,round,mix,TAU} from './art.js';
import {coast,island,boat,foam,monster,giant} from './sea.js';

function instructions(p,length=p.course.length){
  const level=p.course.slice(0,length);
  const threats=level.replace(/[^sb]/g,'').length;
  const letters=level.replace(/[^m]/g,'').length;
  if(p.goal===1)return 'Leave at least three letters unread.';
  if(p.goal===2)return letters===1?'Jump to catch the one letter at sea.':'Jump to catch all '+letters+' letters.';
  if(!threats)return 'A calm sea. Bring your letter to shore.';
  return 'Carry your letter past '+threats+(threats===1?' monster.':' monsters.');
}
// The strip in the editor is also the progress display during play.
export function track(p,interactive=true,trial=false){
  const course=trial?p.course.slice(0,4):p.course;
  const tiles=Array.from(course,(kind,i)=>{
    const art='<canvas aria-hidden="true" width="46" height="40"></canvas>';
    return interactive?btn('wave'+i,art,'tile'):'<span class="tile">'+art+'</span>';
  });
  return `<div class="waveTrack ${course.length===15?'long':trial?'trial':''}" role="${interactive?'group':'img'}" aria-label="Your waves">${tiles.join('')}</div>`;
}
export function swatch(c,kind){
  c.clearRect(0,0,46,40);c.imageSmoothingEnabled=false;
  if(kind==='s')monster(c,23,31,1,.44);
  if(kind==='b')giant(c,23,37,.58,.44);
  if(kind==='m')letter(c,23,20,2.28,2);
  if(kind==='h')heart(c,7,8,4);
}
export function paintWaves(p){
  const el=find('.waveTrack');
  all('.tile',el).forEach((tile,i)=>{
    const kind=p.course[i],label='Wave '+(i+1)+' · '+pieces[kind];
    if(tile.dataset.kind!==kind)swatch(find('canvas',tile).getContext('2d'),kind);
    if(tile.dataset.outcome){
      delete tile.dataset.outcome;
      find('.badge',tile).remove();
    }
    tile.dataset.kind=kind;tile.title=label;
    if(tile.tagName==='BUTTON')tile.setAttribute('aria-label',label);
  });
  if(el.getAttribute('role')==='img')el.setAttribute('aria-label','Waves in order. '+Array.from(p.course.slice(0,el.childElementCount),ch=>pieces[ch]).join(', '));
}
// A result stays on its own tile until the player picks a different test.
// A missed envelope is only a mistake if the author required every letter.
export function scoreWave(p,e){
  if(!e.out)return;
  const tile=find('.waveTrack').children[e.id];
  const [symbol,description]={
    hit:['close','Lost a heart'],repair:['plus','Restored a heart'],full:['check','Full health'],
    drift:['minus','Heart passed'],passed:['check','Cleared'],rescue:['heart',cats[p.cat]+' rescued you'],
    star:['mail','Turned into mail'],peace:['check','Protected'],
    caught:[p.goal===1?'mail':'check','Letter caught'],
    unread:[p.goal===2?'close':p.goal===1?'check':'minus','Left unread']
  }[e.out];
  const label='Wave '+(e.id+1)+' · '+pieces[e.kind]+' · '+description;
  tile.dataset.outcome=e.out;tile.title=label;
  if(tile.tagName==='BUTTON')tile.setAttribute('aria-label',label);
  const badge=document.createElement('span');
  badge.className='badge';badge.innerHTML=icon(symbol);
  const old=find('.badge',tile);
  if(old)old.replaceWith(badge);
  else tile.append(badge);
}
export function markWave(n){
  const el=find('.waveTrack');
  if(el.dataset.wave===String(n))return;
  el.dataset.wave=n;
  all('.tile',el).forEach((tile,i)=>{
    tile.classList.toggle('here',n===i);
    if(tile.tagName==='BUTTON')tile.setAttribute('aria-pressed',n===i);
    else tile.classList.toggle('past',n===undefined||n>i);
  });
}
export function particles(run,key,e){
  run.fx.push({key,at:run.time,x:e.at-run.time,y:e.mail||e.heart?envelopeY:16,big:e.big,
    color:key==='hit'?'#ff6a80':key==='catch'||key==='star'?'#fff995':'#b3fff4'});
}
export function spell(c,x,y,r,t,p){
  c.save();c.translate(x,y);
  const col=['#ffdc72','#aef4fb','#ffc6fd'][p.effect];
  glow(c,0,0,r*1.54,col+'55');
  seal(c,0,0,r,p,col+'d9',t*1.7);
  c.beginPath();c.arc(0,0,r,0,TAU);
  c.lineWidth=1;c.strokeStyle=col;c.stroke();
  for(let i=0;i<10;i++){
    const a=i*TAU/10+t*.83;
    star(c,cos(a)*r,sin(a)*r,'#fff9cd',i%2+1);
  }
  c.restore();
}

// Place every incoming object from its time-to-contact, including in
// portrait. The shallowest valid jump can clear a squid on every screen.
export function geometry(p,w,h,rehearsal){
  const tall=w/h<1.04;
  const k=rehearsal?1:Math.min(1.32,w/374,h/240);
  const x0=round(w*(rehearsal?.21:tall?.206:.227));
  const waterY=round(h*(rehearsal?.79:tall?.716:.747));
  return {k,x0,waterY,rate:k*speed(p)};
}
// Rebuilding the sky on every pencil stroke is expensive on phones.
const rehearsalSkies=new Map();
export function ocean(c,w,h,p,run,rest=false,rehearsal=false){
  const tall=w/h<1.04;
  const hz=tall?(rest?.726:.59):.606;
  const makeSky=()=>coast(w,h,p.palette,hz,tall?.54:.719,Math.min(1.27,w/300));
  const sky=rehearsal?(rehearsalSkies.get(p.palette)||makeSky()):makeSky();
  if(rehearsal)rehearsalSkies.set(p.palette,sky);
  const geom=geometry(p,w,h,rehearsal);
  const {k,rate:speed}=geom;
  const x0=rest?w*(tall?.235:.57):geom.x0;
  const waterY=rest?h*(tall?.818:.773):geom.waterY;
  return (t,look={x:0})=>{
    const cart=run.time;
    c.save();
    if(run.flash&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
      c.translate(round(3*sin(t*145)*run.flash),round(3*sin(t*99)*run.flash));
    }
    const horizon=sky(c,t,cart*speed,2*look.x);
    const landing=clamp((cart-run.duration+5)/5,0,1);
    const departure=clamp(1-cart/3.4,0,1);
    if(departure>0&&!rehearsal&&!rest)island(c,round(w*.113*departure-(1-departure)*99),horizon+5,k*.81,2,t);
    if(rest||landing>0||rehearsal){
      const x=rest?w*.894:rehearsal?w*.84:mix(w+80,w*.744,landing);
      island(c,x,horizon+7,k*(rehearsal?.76:tall?1.05:.99),p.shore,t);
    }
    // Background swells roll under the hull.
    for(let j=0;j<3;j++){
      const y=h*(.665+.078*j);
      for(let i=0;i<w;i+=2){
        const wave=sin(i*.054+t*2+cart*4+j)+sin(i*.127+t*3+cart*8);
        box(c,['#fa9ab278','#675bc366','#4894cb88'][j],i,y+wave*3,2,3);
      }
    }
    const head=waterY-run.height*k;
    for(const e of run.events){
      if(rest||e.out&&!['passed','unread','drift'].includes(e.out))continue;
      const dx=e.at-cart,x=x0+dx*speed,y=e.mail||e.heart?waterY-envelopeY*k:waterY+1;
      if(x< -55||x>w+60)continue;
      if(e.heart){
        glow(c,x,y,25*k,'#ff6a9acf');
        c.save();c.translate(round(x),round(y+sin(t*3)*3));c.scale(k,k);
        heart(c,-16,-12,4);
        for(let j=0;j<4;j++)star(c,cos(t*2+j*1.57)*21,sin(t*2+j*1.57)*16,'#fff0c6');
        c.restore();
      }else if(e.mail){
        glow(c,x,y,23*k,'#ffbd4ea6');
        letter(c,x,y+sin(t*3+e.id),k*1.78,2);
        for(let i=0;i<4;i++)star(c,x+cos(t*2+i*1.57)*18*k,y+sin(t*2+i*1.57)*15*k,'#fff5ac');
      }else{
        const bob=sin(t*4+e.id);
        foam(c,x,y,16*k,t,1,false);
        if(e.big)giant(c,x,y+bob*1.5,k,t+e.id);
        else monster(c,x,y+2*k+bob*1.5,k*1.25,t+e.id);
      }
    }
    if(run.sign&&!run.sign.hidden&&run.next){
      const dx=run.next.at-cart;
      run.sign.style.left=clamp((x0+dx*speed)/w*100,23,77)+'%';
      run.sign.style.top=(waterY-k*(run.next.big?68:43))/h*100+'%';
    }
    const above=run.airborne;
    // Inactive letter trail on the left, always behind the craft.
    for(let j=1;j<=14;j++){
      const age=(j%14)/14;
      const y=head-20*k+sin(4*t+j*.42)*2;
      box(c,(j%3?'#ffd56e':'#fff1ba')+(j<8?'c7':'61'),x0-(32+37*age)*k,y,2-age,2-age);
    }
    oval(c,'#0b104980',x0,waterY+4,k*26,3);
    if(!above)foam(c,x0-21*k,waterY+1,30*k,t,k);
    const tilt=above?Math.min(.33,.59*(run.air/airtime-p.apex/100)):.04*sin(t*3.7);
    if(run.spell){
      const r=54*k*Math.min(1,(castTime(p)-run.spell)*5,run.spell*5);
      spell(c,x0,head-12*k,r,t,p);
    }
    if(!run.flash||run.flash<.12||sin(44*run.flash)<.5)boat(c,x0,head+(above?0:1.3*sin(3.7*t)),k,t,p,tilt);
    if(!above)foam(c,x0+23*k,waterY+4,21*k,t,k);
    for(const e of run.fx||[]){
      const a=clamp((cart-e.at)/.77,0,1);
      if(a===1)continue;
      const x=x0+e.x*speed,y=waterY-e.y*k;
      // A transformed subject line becomes an outgoing letter. Collected
      // envelopes drift toward the cabin, including those pulled in by a verb.
      if(e.key==='star'){
        const destX=x+(88*a+24*sin(a*3))*k,destY=y-(105*a+15*sin(a*7))*k;
        c.globalAlpha=1-a**4;
        glow(c,destX,destY,18*k,'#ffc443ab');letter(c,destX,destY,k*1.78);
      }else if(e.key==='peace'){
        c.globalAlpha=1-a*a;
        if(e.big)giant(c,x-a*speed*.79,waterY+30*a*k,k,t,true);
        else monster(c,x-a*speed*.79,y+18*k,k*1.25,t,true);
      }else if(e.key==='rescue'){
        const jump=sin(a*Math.PI);
        const u=x0+k*(16+36*jump),v=waterY-k*(12+54*jump);
        glow(c,u,v,40*k,'#fff8adb7');
        cat(c,u,v,p.cat,t,1+1.74*jump*k);
        heart(c,u-7,v-(35+20*jump)*k,2);
      }else if(e.key==='repair'||e.key==='full'){
        heart(c,x-8,y-35*a*k,3-round(a*2));
      }else if(e.key==='catch'){
        const d=Math.min(1,a*1.8);
        c.globalAlpha=1-d*d;
        letter(c,mix(x,x0,d),mix(y,head-12*k,d),k*(1.65-d),2);
      }
      c.globalAlpha=1-a*a;
      for(let j=0;j<23;j++){
        const dx=sin(j*97)*k*(21+16*cos(j)),dy=-k*(16+18*cos(j*2.1));
        const x1=x+a*dx,y1=y+a*(dy+14*a);
        if(j%4===0)star(c,x1,y1,e.color,1);
        else box(c,e.color,x1,y1,2,2);
      }
      c.globalAlpha=1;
    }
    if(rest){
      // A paper trail suggests the first jump, in the actual arc chosen.
      const reach=Math.min(w*(tall?.63:.35),k*166);
      for(let j=0;j<20;j++){
        const a=j/20;
        const x=round(x0+12*k+reach*a),y=waterY-(height(p.arc,p.apex,a*airtime)+5)*k;
        if(j%3===0)star(c,x,y,'#fff0a7');
        else box(c,'#ffffa3b3',x,y,2,2);
      }
      const x=x0+reach*.55+12*k,y=waterY+4*k;
      if(p.course[0]==='s')monster(c,x,y,1.27*k,t);
      if(p.course[0]==='b')giant(c,x,y,k,t);
      if(p.course[0]==='m')letter(c,x,y-58*k,2.25*k,2);
      if(p.course[0]==='h')heart(c,x-12*k,y-69*k,Math.max(1,round(3*k)));
    }
    if(run.waiting&&(run.next?.mail||run.next?.heart)){
      const target=x0+(run.next.at-cart)*speed;
      const y=waterY-88*k;
      c.beginPath();c.moveTo(target,y);c.lineTo(target-5,y-6);c.lineTo(target+5,y-6);
      c.fillStyle='#fffacf';c.fill();
    }
    c.restore();
  };
}

function backTo(app,opts){
  if(opts.original)return app.show('chart',{returning:true});
  if(opts.trial)return app.show('agent',{resume:true});
  if(opts.made)return app.show('edition');
  if(opts.sample)return app.show('home');
  app.show('gift',opts);
}
const mLabel=o=>o.original?'Back to my sea':o.trial?'Back to the agent':o.made?'Back to my game':o.sample?'Back to title':'Back to the letter';
const source=(app,opts)=>opts.original?btn('edit',icon('back')+'My sea','chip')+btn('agent','Try the agent'+icon('next'),'primary small'):opts.made?btn('edit','Edit game','chip'):opts.editable?btn('remix',icon('edit')+'Remix','chip'):'';

export function gift(app,options){
  const p=build(options.project),sample=options.sample;
  const run=new Crossing(p,{trial:options.trial});
  if(options.made||options.original||options.trial)app.bar('',ico('exit','back',mLabel(options)));
  else app.bar('',app.watch());
  const label=options.trial?'First draft · 11 second test':sample?'A sample crossing':options.original?'Your game for '+p.to:p.kept||p.ownSea?'A game for '+p.to:'Agent edition';
  app.view.innerHTML=`<div class="voyage-intro">
    <div class="brief">
      <div class="kicker">${esc(label)}</div>
      <h1>${options.trial?'Inbox Zero':esc(!p.kept&&!p.ownSea?'Inbox Zero':shores[p.shore])}</h1>
      <p>${instructions(p,run.events.length)}</p>
      ${track(p,false,options.trial)}
      <div class="skills">
        <div>${icon('arrow')}<span><b>Jump</b> <kbd>Space</kbd> · ${p.arc} px${run.events.some(e=>e.heart)?' · Catch hearts to heal':''}</span></div>
        ${saves(p)?`<div>${icon('heart')}<span>${cats[p.cat]} can save you ${saves(p)===1?'once':saves(p)+' times'}.</span></div>`:''}
        <div>${icon('sun')}<span><b>${esc(p.word)}</b> <kbd>X</kbd> · ${spells[p.effect].toLowerCase()}</span></div>
      </div>
      <div class="setout">${go(options.trial?'Test draft':'Set sail','sail')}
        ${btn('step','Step mode','chip',`aria-pressed="${!!app.settings.step}"`)}
      </div>
      <p class="step-hint">${app.settings.step?'The boat waits at each obstacle. Choose a move at your own pace.':'Jump when the button glows. Tap anywhere on the sea.'}</p>
    </div>
    <div class="bottom-note">${options.trial?'The agent chose the rules. Test them before you revise.':options.original?'':source(app,options)}</div></div>`;
  paintWaves(p);
  function act(key,b){
    if(key==='sail')app.show('voyage',options);
    if(key==='remix')app.start(options.project,true);
    if(key==='edit'||key==='exit')backTo(app,options);
    if(key==='step'){
      app.settings.step=!app.settings.step;
      local('comfort',app.settings);
      b.setAttribute('aria-pressed',app.settings.step);
      find('.step-hint').textContent=app.settings.step?'The boat waits at each obstacle. Choose a move at your own pace.':'Jump when the button glows. Tap anywhere on the sea.';
    }
  }
  return {background:(c,w,h)=>ocean(c,w,h,p,run,true),act,
    key(k){if(k==='Enter'||k===' '){act('sail');return true}}};
}

const hint=key=>({
  repair:'Heart restored!',full:'Full health',drift:'Heart passed',
  hit:'Ouch!',star:'Returned to sender!',peace:'Safe passage',catch:'Letter caught',
  skip:'Left unread',safe:'Clear!',spell:'',jump:'',pass:'',land:''
})[key];
export function voyage(app,opts){
  const p=build(opts.project);
  const run=new Crossing(p,{trial:opts.trial,step:!!app.settings.step,emit});
  run.fx=[];
  run.events.forEach(e=>e.subject=subjectLine(p,e.id));
  let textTime=0,ending=0,paused=false,at=0,keysReady=false;
  app.bar('',ico('pause','pause','Pause game'));
  find('#bar .brand').outerHTML=`<div role="img" class="lives" aria-label="3 lives">${icon('heart').repeat(3)}</div>`;
  app.view.innerHTML=`<h1 class="sr">Cross the Unread Sea</h1>
    ${track(p,false,opts.trial)}
    <div class="course" role="progressbar" aria-label="Distance across the sea" aria-valuenow="0"><span id="distance"></span></div>
    <div class="objective" role="status"></div>
    <div class="rescues"></div>
    <div class="notice" aria-live="polite"></div>
    <div class="turnPrompt" hidden></div>
    <div class="subject" hidden></div>
    <div class="helm">
      ${btn('jump',icon('arrow')+'Jump <kbd>Space</kbd>','primary')}
      ${btn('pass','Pass <kbd>↓</kbd>','secondary','hidden')}
      ${btn('spell',`<canvas width="48" height="48" aria-hidden="true"></canvas><span>${esc(p.word)}</span><kbd>X</kbd><i></i>`,'secondary')}
    </div>
    <div class="sr" role="status" id="event-cue"></div>`;
  paintWaves(p);
  const power=find('[data-act=spell]'),jump=find('[data-act=jump]'),pass=find('[data-act=pass]');
  const turn=find('.turnPrompt'),msg=find('.notice'),subject=find('.subject');
  seal(find('canvas',power).getContext('2d'),24,24,21,p,'#ffdf87');
  run.sign=subject;
  function say(value){
    if(!value)return;
    msg.textContent=value;msg.classList.add('shown');textTime=run.time+1.15;
  }
  function update(){
    find('.rescues').textContent=run.rescues?cats[p.cat]+' × '+run.rescues:'';
    const label=p.goal===1?'Unread':p.goal===2?'Inbox':'Letters';
    const obj=p.goal===0?'Reach '+shores[p.shore]:p.goal===1?'Let three pass':'Catch every letter';
    find('.objective').innerHTML=`<b>${obj}</b>`+(run.max?`<span>${label} &nbsp;${p.goal===1?run.unread:run.caught} / ${run.max}</span>`:'');
    const lives=find('.lives');
    lives.setAttribute('aria-label',run.life+(run.life===1?' life':' lives'));
    Array.from(lives.children).forEach((heart,i)=>heart.classList.toggle('spent',i>=run.life));
  }
  update();
  function emit(key,e){
    if(key==='end'){
      ending=at+.64;return;
    }
    if(key==='offer'){
      const label=e.mail?'Envelope ahead':e.heart?'Heart ahead':e.big?'Giant ahead':'Monster ahead';
      turn.textContent=label+' · Your move';turn.hidden=false;pass.hidden=false;
      find('#event-cue').textContent=label+(e.subject?'. '+e.subject+'. ':'. ')+
        (run.cool?'Jump or pass.':'Jump, '+p.word+' or pass.');
      msg.classList.remove('shown');
      return;
    }
    if(e){
      update();
      particles(run,key,e);scoreWave(p,e);
    }
    const effect={repair:'catch',full:'catch',drift:'tap',hit:'splash',rescue:'catch',skip:'tap',safe:'tap',pass:'tap',star:'catch',peace:'spell'};
    app.fx(effect[key]||key);
    if(key==='safe'&&e.big)say('Giant cleared!');
    else if(key==='spell')say(p.word+'!');
    else if(key==='hit'&&e.big&&run.airborne)say('The giant caught you!');
    else if(key==='rescue')say(cats[p.cat]+' saves you!');
    else say(hint(key));
  }
  function action(key){
    if(!keysReady||paused||run.done||run.step&&!run.waiting)return;
    if(!run.action(key))return;
    turn.hidden=pass.hidden=true;
  }
  function pause(){
    if(paused||run.done)return;
    paused=true;
    app.dialog('Paused',`<p>${instructions(p,run.events.length)}</p><p><strong>${esc(p.word)}</strong> · ${spells[p.effect]} for ${castTime(p).toFixed(1)} seconds. Recharges in six seconds.</p>
      <div class="stack">${btn('continue','Resume','primary')}
      ${btn('step',run.step?'Switch to real time':'Switch to step mode','chip')}
      ${btn('retry','Restart crossing','chip')}${btn('exit',mLabel(opts),'chip')}</div>`,key=>{
      find('#panel').close();
      if(key==='step'){
        app.settings.step=!run.step;
        local('comfort',app.settings);run.step=app.settings.step;
        if(!run.step)run.waiting=false;
        turn.hidden=pass.hidden=true;
      }
      if(key==='exit')backTo(app,opts);
      if(key==='retry')app.show('voyage',opts);
    });
    find('#panel').addEventListener('close',()=>{paused=false},{once:true});
  }
  // Pointer down is the input edge. Waiting for click costs part of a
  // jump on touchscreens. Click alone still works for assistive devices.
  function press(e){
    if(e.button!==0||!e.isPrimary)return;
    e.preventDefault();
    const k=e.target.closest('button')?.dataset.act||'jump';
    if(k!=='pause')action(k);
  }
  app.view.addEventListener('pointerdown',press);
  function act(key){
    if(key==='pause')pause();
    else if(key==='jump'||key==='pass'||key==='spell')action(key);
  }
  function key(k,e){
    const cmd={ArrowUp:'jump',w:'jump',' ':'jump',x:'spell',e:'spell',ArrowDown:'pass',p:'pause',Escape:'pause'}[k.length===1?k.toLowerCase():k];
    if(!cmd)return;
    if(!e.repeat)act(cmd);
    return true;
  }
  const distance=find('#distance');
  function tick(t,dt){
    at=t;if(t<.18)return;
    keysReady=true;
    if(ending&&t>ending){
      ending=Infinity;
      if(opts.trial)app.show('inspect',{report:{miss:run.firstMiss,hits:run.hits,caught:run.caught,max:run.max}});
      else{
        const trouble=run.life?run.events.find(e=>e.out===(p.goal===1?'caught':'unread')):
          run.events.findLast(e=>e.out==='hit');
        const tally={unread:run.unread,caught:run.caught,life:run.life,
          saves:saves(p)-run.rescues,wave:trouble?.id,uses:run.uses};
        if(!run.win)tally.results=run.events;
        app.show(run.win?'letter':'lost',{...opts,tally});
      }
      return;
    }
    if(!run.done&&!paused)run.tick(dt);
    markWave(run.next?.id);
    const next=run.next,remaining=next?next.at-run.time:Infinity;
    subject.hidden=!next?.subject||remaining>1.78||remaining<.46;
    if(!subject.hidden&&subject.textContent!==next.subject)subject.textContent=next.subject;
    const cue=remaining-run.lead;
    const passMail=next?.mail&&p.goal===1&&run.unread<3;
    jump.classList.toggle('ready',!run.step&&!passMail&&cue<.26&&cue>-.12);
    const percent=run.time/run.duration*100;
    distance.style.width=percent+'%';
    const progress=distance.parentElement;
    if(progress.getAttribute('aria-valuenow')!==String(Math.floor(percent))){
      progress.setAttribute('aria-valuenow',Math.floor(percent));
    }
    jump.disabled=run.airborne||run.done||(run.step&&!run.waiting);
    power.disabled=!!run.cool||run.done||(run.step&&!run.waiting);
    power.querySelector('i').style.transform=`scaleX(${1-run.cool/recharge})`;
    const count=run.cool?Math.ceil(run.cool)+'s':'X';
    if(power.querySelector('kbd').textContent!==count)power.querySelector('kbd').textContent=count;
    if(run.time>textTime)msg.classList.remove('shown');
  }
  return {background:(c,w,h)=>ocean(c,w,h,p,run),tick,act,key,fast:true,hide:pause,
    leave(){app.view.removeEventListener('pointerdown',press)}};
}


function destination(c,w,h,p){
  const portrait=w/h<1.05,k=Math.min(1.24,w/370,h/244);
  const sky=coast(w,h,p.palette,portrait?.75:.646,portrait?.3:.674,k*1.15);
  return t=>{
    const y=sky(c,t);
    island(c,w*.844,y+7,1.34*k,p.shore,t);
    const x=w*(portrait?.38:.674);
    const b=y+35*k+sin(1.5*t)*2;
    boat(c,x,b,k*1.34,t,p,.033*sin(t*2));
    foam(c,x,b+7*k,26*k,t,k,false);
    for(let i=0;i<4;i++){
      const a=(i*.25+t*.15)%1;
      c.globalAlpha=sin(a*Math.PI);heart(c,x+25*k+sin(t+i*2)*5,b-k*(46+34*a));c.globalAlpha=1;
    }
  };
}
export function lost(app,opts){
  const p=build(opts.project);
  const wave=opts.tally.wave;
  const cause=!opts.tally.life?'Wave '+(wave+1)+' took your last heart.':
    p.goal===1?'Only '+opts.tally.unread+' left unread.':'You missed '+opts.tally.unread+(opts.tally.unread===1?' letter.':' letters.');
  const revise=(opts.made||opts.original)&&wave!=null;
  app.bar('',app.watch());
  app.view.innerHTML=`<div class="voyage-intro">
    <div class="brief">
      <div class="kicker">Back at the dock</div><h1>Another tide?</h1>
      <p>${cause} ${instructions(p)}</p>
      ${track(p,false)}
      <div class="setout">${go('Try again','retry')}${btn('paced','Play at my pace','secondary')}</div>
      <div class="retryRow">${revise?btn('repair',icon('edit')+'Edit wave '+(wave+1),'chip'):''}${btn('exit',icon('back')+mLabel(opts),'chip')}${opts.made||opts.original?'':source(app,opts)}</div>
    </div></div>`;
  paintWaves(p);
  opts.tally.results.forEach(e=>scoreWave(p,e));
  markWave(wave);
  return {background:(c,w,h)=>destination(c,w,h,p),act(key){
    if(key==='repair')app.show('chart',{wave});
    if(key==='exit'||key==='edit')backTo(app,opts);
    if(key==='remix')app.start(opts.project,true);
    if(key==='paced'){app.settings.step=true;local('comfort',app.settings)}
    if(key==='retry'||key==='paced')app.show('voyage',opts);
  }};
}
function result(p,tally){
  if(!tally)return '';
  const marks=[];
  if(tally.caught)marks.push(tally.caught+' caught');
  if(tally.unread)marks.push(tally.unread+' left unread');
  if(tally.saves)marks.push(cats[p.cat]+' saved '+tally.saves+(tally.saves===1?' heart':' hearts'));
  if(tally.uses)marks.push(p.word+' × '+tally.uses);
  return marks.length?`<div class="postResult">${esc(marks.join(' · '))}</div>`:'';
}
export function postcard(p,answer,tally){
  const branch=answer===0||answer===1;
  const links=p.choices.map(([label],i)=>btn('choice'+i,esc(label)+icon('next'),'replyLink')).join('');
  return `<article class="post">
      <div class="postTop"><span>${esc(shores[p.shore])}</span><span>${spared(p,3)?esc(cats[p.cat])+' Post':p.kept?'Sea Post':'Inbox Zero'}</span></div>
      <canvas class="postmark" width="120" height="120" aria-hidden="true"></canvas>
      <h1>For ${esc(p.to)},</h1>
      <p>${esc(branch?p.choices[answer][1]:p.question)}</p>
      <div class="choices">${branch?btn('back',icon('back')+'Other reply','reconsider'):links}</div>
      ${result(p,tally)}
    </article>`;
}
export function postmark(p){
  const stamp=find('.postmark').getContext('2d');
  const col='#c6474b';
  seal(stamp,60,60,44,p,col,.22);
  stamp.lineWidth=3;stamp.strokeStyle=col;
  for(const r of [48,54]){stamp.beginPath();stamp.arc(60,60,r,0,TAU);stamp.stroke()}
}
export function arrival(app,opts){
  const p=build(opts.project);
  app.bar('',app.watch());
  const branch=opts.page===0||opts.page===1;
  const more=btn('again','Sail again','chip')+source(app,opts);
  app.view.innerHTML=`<div class="inbox">
    ${postcard(p,opts.page,opts.tally)}
    <div class="arrivalActions">${branch?more:opts.original?source(app,opts):''}
    ${branch&&opts.made?btn('give',icon('share')+'Give game','primary small'):''}
    ${branch&&!opts.original&&!opts.made&&!opts.editable?"<a class='control make-own' href='"+publicGame+"' target='_blank' rel='noopener'>Make your own</a>":''}</div>
    </div>`;
  postmark(p);
  return {background:(c,w,h)=>destination(c,w,h,p),enter(){
    app.fx(branch?'turn':'stamp');
  },act(key){
    if(key.startsWith('choice'))app.show('letter',{...opts,page:Number(key.slice(-1))});
    if(key==='back')app.show('letter',{...opts,page:null});
    if(key==='agent')app.show('agent');
    if(key==='edit')backTo(app,opts);
    if(key==='remix')app.start(opts.project,true);
    if(key==='again')app.show('gift',{...opts,page:null});
    if(key==='give')app.show('edition',{give:true});
  }};
}
export const playing={gift,voyage,lost,letter:arrival};
