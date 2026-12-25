import {publicGame} from './shell.js';
import {Crossing,airtime,castTime,recharge,envelopeY,height} from './crossing.js';
import {build,spared,cats,shores,spells,clamp} from './project.js';
import {esc,btn,ico,icon,find,go,local} from './ui.js';
import {box,oval,star,seal,glow,letter,heart,canvas,sin,cos,round,mix,TAU} from './art.js';
import {coast,island,boat,foam,monster} from './sea.js';

const subjects=['Action required','Following up','Quick question','Overdue','One last thing',
  'Circling back','Reminder','Just checking in','Urgent'];
const instructions=[
  'Jump the monsters. Bring your letter safely to shore.',
  'Jump the monsters. Let at least three envelopes float by.',
  'Jump for every envelope and clear the monsters.'
];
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
function ocean(c,w,h,p,run,rest=false){
  const tall=w/h<1.04;
  const scale=Math.min(1.32,w/374,h/240);
  const hz=tall?.59:.606;
  const sky=coast(w,h,p.palette,hz,tall?.54:.719,Math.min(1.27,w/300));
  const speed=scale*145,k=speed/144;
  const x0=round(w*(tall?.206:.227));
  const waterY=round(h*(tall?.716:.747));
  const message=canvas(23,16);
  letter(message,11,8,1,2);
  return (t,look)=>{
    const cart=run.time;
    c.save();
    if(run.flash&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
      c.translate(round(3*sin(t*145)*run.flash),round(3*sin(t*99)*run.flash));
    }
    const horizon=sky(c,t,cart*speed,2*look.x);
    const landing=clamp((cart-run.duration+5)/5,0,1);
    const departure=clamp(1-cart/3.4,0,1);
    if(departure>0)island(c,round(w*.113*departure-(1-departure)*99),horizon+5,k*.81,2,t);
    if(rest||landing>0){
      const x=rest?w*.84:mix(w+80,w*.744,landing);
      island(c,x,horizon+7,k*(tall?1.05:.99),p.shore,t);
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
      if(rest||e.out&&e.out!=='passed'&&e.out!=='unread')continue;
      const dx=e.at-cart,x=x0+dx*speed,y=e.mail?waterY-envelopeY*k:waterY+1;
      if(x< -55||x>w+60)continue;
      if(e.mail){
        glow(c,x,y,23*k,'#ffbd4ea6');
        c.drawImage(message.canvas,round(x-k*19),round(y-k*13+sin(t*3+e.id)),round(38*k),round(26*k));
        for(let i=0;i<4;i++)star(c,x+cos(t*2+i*1.57)*18*k,y+sin(t*2+i*1.57)*15*k,'#fff5ac');
      }else{
        const bob=sin(t*4+e.id);
        foam(c,x,y,16*k,t,1,false);
        monster(c,x,y+2*k+bob*1.5,k*1.25,t+e.id);
      }
    }
    if(run.sign&&!run.sign.hidden&&run.next){
      const dx=run.next.at-cart;
      run.sign.style.left=clamp((x0+dx*speed)/w*100,23,77)+'%';
      run.sign.style.top=(waterY-k*43)/h*100+'%';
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
      const r=42*k*Math.min(1,(castTime-run.spell)*5,run.spell*5);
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
        c.globalAlpha=1-a*a;monster(c,x-a*speed*.79,y+18*k,k*1.25,t,true);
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
      for(let j=0;j<20;j++){
        const a=j/20;
        const x=round(x0+16*k+k*155*a),y=waterY-(height(p.arc,p.apex,a*airtime)+5)*k;
        if(j%3===0)star(c,x,y,'#fff0a7');
        else box(c,'#ffffa3b3',x,y,2,2);
      }
      monster(c,x0+95*k,waterY+4*k,1.27*k,t);
      letter(c,x0+152*k,waterY-56*k,Math.max(1,round(k*1.6)));
    }
    if(run.waiting&&run.next?.mail){
      const target=x0+(run.next.at-cart)*speed;
      const y=waterY-88*k;
      c.beginPath();c.moveTo(target,y);c.lineTo(target-5,y-6);c.lineTo(target+5,y-6);
      c.fillStyle='#fffacf';c.fill();
    }
    c.restore();
  };
}

function backTo(app,opts){
  if(opts.trial)return app.show('agent',{resume:true});
  if(opts.made)return app.show('edition');
  if(opts.sample)return app.show('home');
  app.show('gift',opts);
}
const mLabel=o=>o.trial?'Back to the agent':o.made?'Back to my game':o.sample?'Back to title':'Back to the letter';
const source=(app,opts)=>opts.made?btn('edit','Edit game','chip'):opts.editable?btn('remix',icon('edit')+'Remix','chip'):'';

export function gift(app,options){
  const p=build(options.project),sample=options.sample;
  const run=new Crossing(p);
  if(options.made||options.trial)app.bar('',ico('exit','back',mLabel(options)));
  else app.bar('',app.watch());
  const label=options.trial?'First draft · 11 second test':sample?'A sample crossing':p.kept?'A game for '+p.to:'Agent edition';
  app.view.innerHTML=`<div class="voyage-intro">
    <div class="brief">
      <div class="kicker">${esc(label)}</div>
      <h1>${options.trial?'Inbox Zero':esc(!p.kept?'Inbox Zero':shores[p.shore])}</h1>
      <p>${instructions[p.goal]}</p>
      <div class="skills">
        <div>${icon('arrow')}<span><b>Jump</b> <kbd>Space</kbd></span></div>
        <div>${icon('sun')}<span><b>${esc(p.word)}</b> <kbd>X</kbd> · ${spells[p.effect].toLowerCase()}</span></div>
      </div>
      <div class="setout">${go(options.trial?'Test draft':'Set sail','sail')}
        ${btn('step','Step mode','chip',`aria-pressed="${!!app.settings.step}"`)}
      </div>
      <p class="step-hint">${app.settings.step?'The boat waits at each obstacle. Choose a move at your own pace.':'Jump when the button glows. Tap anywhere on the sea.'}</p>
    </div>
    <div class="bottom-note">${options.trial?'The agent chose the rules. Test them before you revise.':source(app,options)}</div></div>`;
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
  hit:'Ouch!',rescue:'One more life',star:'Returned to sender!',peace:'Safe passage',catch:'Letter caught',
  skip:'Left unread',safe:'Clear!',spell:'',jump:'',pass:'',land:''
})[key];
export function voyage(app,opts){
  const p=build(opts.project);
  const run=new Crossing(p,{trial:opts.trial,step:!!app.settings.step,emit});
  run.fx=[];
  run.events.filter(e=>!e.mail).forEach((e,i)=>e.subject=subjects[i]);
  let textTime=0,ending=0,paused=false,at=0,keysReady=false;
  app.bar('',ico('pause','pause','Pause game'));
  find('#bar .brand').outerHTML=`<div role="img" class="lives" aria-label="3 lives">${icon('heart').repeat(3)}</div>`;
  app.view.innerHTML=`<h1 class="sr">Cross the Unread Sea</h1>
    <div class="course" role="progressbar" aria-label="Distance across the sea" aria-valuenow="0"><span id="distance"></span></div>
    <div class="objective" role="status"></div>
    <div class="notice" aria-live="polite"></div>
    <div class="turnPrompt" hidden></div>
    <div class="subject" hidden></div>
    <div class="helm">
      ${btn('jump',icon('arrow')+'Jump <kbd>Space</kbd>','primary')}
      ${btn('pass','Pass <kbd>↓</kbd>','secondary','hidden')}
      ${btn('spell',icon('sun')+`<span>${esc(p.word)}</span><kbd>X</kbd><i></i>`,'secondary')}
    </div>
    <div class="sr" role="status" id="event-cue"></div>`;
  const power=find('[data-act=spell]'),jump=find('[data-act=jump]'),pass=find('[data-act=pass]');
  const turn=find('.turnPrompt'),msg=find('.notice'),subject=find('.subject');
  run.sign=subject;
  function say(value){
    if(!value)return;
    msg.textContent=value;msg.classList.add('shown');textTime=run.time+1.15;
  }
  function update(){
    const label=p.goal===1?'Unread':p.goal===2?'Inbox':'Letters';
    const obj=p.goal===0?'Reach '+shores[p.shore]:p.goal===1?'Let three pass':'Catch every letter';
    find('.objective').innerHTML=`<b>${obj}</b><span>${label} &nbsp;${p.goal===1?run.unread:run.caught} / ${p.goal===1?3:run.max}</span>`;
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
      const label=e.mail?'Envelope ahead':'Monster ahead';
      turn.textContent=label+' · Your move';turn.hidden=false;pass.hidden=false;
      find('#event-cue').textContent=label+(e.mail?'. ':'. '+e.subject+'. ')+
        (run.cool?'Jump or pass.':'Jump, '+p.word+' or pass.');
      msg.classList.remove('shown');
      return;
    }
    if(e){
      update();
      run.fx.push({key,at:run.time,x:e.at-run.time,y:e.mail?envelopeY:16,color:key==='hit'?'#ff6a80':key==='catch'||key==='star'?'#fff995':'#b3fff4'});
    }
    const effect={hit:'splash',rescue:'splash',skip:'tap',safe:'tap',pass:'tap',star:'catch',peace:'spell'};
    app.fx(effect[key]||key);
    if(key==='spell')say(p.word+'!');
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
    app.dialog('Paused',`<p>${instructions[p.goal]}</p><p><strong>${esc(p.word)}</strong> · ${spells[p.effect]}. Recharges in six seconds.</p>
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
  function act(key,button){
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
      else if(run.win)app.show('letter',{...opts,tally:{unread:run.unread,caught:run.caught}});
      else app.show('lost',{...opts,tally:{unread:run.unread,caught:run.caught,life:run.life}});
      return;
    }
    if(!run.done&&!paused)run.tick(dt);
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
  const cause=!opts.tally.life?'The monsters caught your boat.':p.goal===1?'You picked up too many messages.':'Some letters floated out to sea.';
  app.bar('',app.watch());
  app.view.innerHTML=`<div class="voyage-intro">
    <div class="brief">
      <div class="kicker">Back at the dock</div><h1>Another tide?</h1>
      <p>${cause} ${instructions[p.goal]}</p>
      <div class="setout">${go('Try again','retry')}${btn('paced','Play at my pace','secondary')}</div>
      <div class="retryRow">${btn('exit',icon('back')+mLabel(opts),'chip')}${opts.made?'':source(app,opts)}</div>
    </div></div>`;
  return {background:(c,w,h)=>destination(c,w,h,p),act(key){
    if(key==='exit'||key==='edit')backTo(app,opts);
    if(key==='remix')app.start(opts.project,true);
    if(key==='paced'){app.settings.step=true;local('comfort',app.settings)}
    if(key==='retry'||key==='paced')app.show('voyage',opts);
  }};
}
export function arrival(app,opts){
  const p=build(opts.project);
  app.bar('',app.watch());
  const answer=opts.page;
  const branch=answer===0||answer===1;
  const links=p.choices.map(([label],i)=>btn('choice'+i,esc(label)+icon('next'),'replyLink')).join('');
  const more=btn('again','Sail again','chip')+source(app,opts);
  app.view.innerHTML=`<div class="inbox">
    <article class="post">
      <div class="postTop"><span>${esc(shores[p.shore])}</span><span>${spared(p,3)?esc(cats[p.cat])+' Post':p.kept?'Sea Post':'Inbox Zero'}</span></div>
      <canvas class="postmark" width="120" height="120" aria-hidden="true"></canvas>
      <h1>For ${esc(p.to)},</h1>
      <p>${esc(branch?p.choices[answer][1]:p.question)}</p>
      <div class="choices">${branch?btn('back',icon('back')+'Other reply','reconsider'):links}</div>
    </article>
    <div class="arrivalActions">${branch?more:''}
    ${branch&&opts.made?btn('give',icon('share')+'Give game','primary small'):''}
    ${branch&&!opts.made&&!opts.editable?"<a class='control make-own' href='"+publicGame+"' target='_blank' rel='noopener'>Make your own</a>":''}</div>
    </div>`;
  const stamp=find('.postmark').getContext('2d');
  const col='#c6474b';
  seal(stamp,60,60,44,p,col,.22);
  stamp.lineWidth=3;stamp.strokeStyle=col;
  for(const r of [48,54]){stamp.beginPath();stamp.arc(60,60,r,0,TAU);stamp.stroke()}
  return {background:(c,w,h)=>destination(c,w,h,p),enter(){
    app.fx(branch?'turn':'stamp');
  },act(key){
    if(key.startsWith('choice'))app.show('letter',{...opts,page:Number(key.slice(-1))});
    if(key==='back')app.show('letter',{...opts,page:null});
    if(key==='edit')backTo(app,opts);
    if(key==='remix')app.start(opts.project,true);
    if(key==='again')app.show('gift',{...opts,page:null});
    if(key==='give')app.show('edition',{give:true});
  }};
}
export const playing={gift,voyage,lost,letter:arrival};
