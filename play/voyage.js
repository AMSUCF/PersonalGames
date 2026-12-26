import {helm} from './helm.js';
import {publicGame} from './shell.js';
import {Crossing,airtime,castTime,recharge,envelopeY,height,speed,diveDepth,moveFor,safeText,hitText} from './crossing.js';
import {build,spared,cats,port,spells,clamp,saves,pieceName,semester,subject as subjectLine} from './project.js';
import {terms,letterAt,facultyThreat} from './faculty.js';
import {campusMail,transcript,reportButton,report} from './mail.js';
import {esc,btn,ico,icon,find,all,go,local} from './ui.js';
import {box,oval,star,seal,glow,letter,heart,cat,sin,cos,round,mix,TAU,abs} from './art.js';
import {coast,island,boat,foam} from './sea.js';
import {beast,swatch,enemy,labelHeight,bell,wake,shards,riseAt} from './creatures.js';

function instructions(p,length=p.course.length){
  const level=p.course.slice(0,length);
  const threats=level.replace(/[mh]/g,'').length;
  const letters=level.replace(/[^m]/g,'').length;
  if(p.goal===1)return 'Leave at least three letters unread.';
  if(p.goal===2)return letters===1?'Jump to catch the one letter at sea.':'Jump to catch all '+letters+' letters.';
  if(p.syllabus)return letters?'Reach finals. Jump for email to choose your replies.':'Make it to finals with a heart to spare.';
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
  const n=course.length;
  const columns=interactive&&n>9?Math.ceil(n/2):n;
  return `<div style="--cols:${n};--rowsize:${columns}" class="waveTrack ${n>9?'long':trial?'trial':''}${n<7?' short':''}" role="${interactive?'group':'img'}" aria-label="Your waves">${tiles.join('')}</div>`;
}
export function revealFollowup(e){
  const tile=find('.waveTrack').children[e.id];
  swatch(find('canvas',tile).getContext('2d'),e.kind);
  tile.dataset.kind=e.kind;
  tile.title='Reply · '+pieceName(e.kind)+' · '+e.subject;
  if(tile.tagName==='BUTTON')tile.setAttribute('aria-label',tile.title);
  tile.classList.add('followup');
  delete tile.dataset.outcome;
  find('.badge',tile)?.remove();
}
export function paintWaves(p){
  const el=find('.waveTrack');
  all('.tile',el).forEach((tile,i)=>{
    const kind=p.course[i],label='Wave '+(i+1)+' · '+pieceName(kind)+(letterAt(p,i)?' · '+letterAt(p,i).title:'');
    if(tile.dataset.kind!==kind)swatch(find('canvas',tile).getContext('2d'),kind);
    if(tile.dataset.outcome){
      delete tile.dataset.outcome;
      find('.badge',tile).remove();
    }
    tile.dataset.kind=kind;tile.title=label;
    tile.classList.remove('followup');
    if(tile.tagName==='BUTTON')tile.setAttribute('aria-label',label);
  });
  if(el.getAttribute('role')==='img')el.setAttribute('aria-label',all('.tile',el).map(t=>t.title).join(', '));
}
// A result stays on its own tile until the player picks a different test.
// A missed envelope is only a mistake if the author required every letter.
export function scoreWave(p,e){
  if(!e.out)return;
  const tile=find('.waveTrack').children[e.id];
  const [symbol,description]={
    broken:['check','Shell cracked'],hit:['close','Lost a heart'],repair:['plus','Restored a heart'],full:['check','Full health'],
    drift:['minus','Heart passed'],passed:['check','Cleared'],rescue:['heart',cats[p.cat]+' rescued you'],
    star:['mail','Turned into mail'],peace:['check','Protected'],
    caught:[p.goal===1?'mail':'check','Letter caught'],
    unread:[p.goal===2?'close':p.goal===1?'check':'minus','Left unread']
  }[e.out];
  const label='Wave '+(e.id+1)+' · '+pieceName(e.kind)+' · '+description;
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
  run.fx.push({key,at:run.time,x:run.offset+run.remaining(e)*run.rate,
    y:e.mail||e.heart?envelopeY:riseAt(e,run)+(e.big?27:e.kind==='s'||e.kind==='c'?15:0),kind:e.kind,
    color:key==='hit'?'#ff6a80':key==='catch'||key==='star'||key==='break'?'#fff995':'#b3fff4'});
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
  const origin=rest?w*(tall?.235:.57):geom.x0;
  const surface=rest?h*(tall?.818:.773):geom.waterY;
  return (t,look={x:0})=>{
    const cart=run.time,x0=origin+run.offset*k;
    const depth=clamp(-run.height/diveDepth,0,1);
    const waterY=surface-depth*(tall?5:16)*k;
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
      island(c,x,horizon+7,k*(rehearsal?.76:tall?1.05:.99),p.shore,t,p.syllabus);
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
      const dx=e.at-cart,x=origin+dx*speed,y=e.mail||e.heart?waterY-envelopeY*k:waterY+1;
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
      }else enemy(c,x,waterY,k,t,e,run);
    }
    if(run.sign&&!run.sign.hidden&&run.next){
      const dx=run.remaining();
      run.sign.style.left=clamp((x0+dx*speed)/w*100,23,77)+'%';
      run.sign.style.top=(waterY-k*labelHeight(run.next.kind))/h*100+'%';
    }
    const above=run.height>0;
    // Inactive letter trail on the left, always behind the craft.
    for(let j=1;j<=14;j++){
      const age=(j%14)/14;
      const y=head-20*k+sin(4*t+j*.42)*2;
      box(c,(j%3?'#ffd56e':'#fff1ba')+(j<8?'c7':'61'),x0-(32+37*age)*k,y,2-age,2-age);
    }
    oval(c,'#0b104980',x0,waterY+4,k*26,3);
    if(!above&&!depth)foam(c,x0-21*k,waterY+1,(30+12*abs(run.velocity/run.rate))*k,t,k);
    const tilt=above?Math.min(.33,.59*(run.air/airtime-p.apex/100)):.04*sin(t*3.7)-run.velocity/run.rate*.12;
    if(depth||run.dashing)wake(c,x0,head,waterY,k,t,run);
    if(run.spell){
      const r=54*k*Math.min(1,(castTime(p)-run.spell)*5,run.spell*5);
      spell(c,x0,head-12*k,r,t,p);
    }
    if(!run.flash||run.flash<.12||sin(44*run.flash)<.5){
      if(depth>.22)bell(c,x0,head,k,t,p,tilt+.29*(1-depth)*(run.air<airtime/2?1:-1));
      else boat(c,x0,head+(above?0:1.3*sin(3.7*t)),k,t,p,tilt);
    }
    if(!above&&!depth)foam(c,x0+23*k,waterY+4,21*k,t,k,false);
    for(const e of run.fx||[]){
      const a=clamp((cart-e.at)/.77,0,1);
      if(a===1)continue;
      const x=origin+e.x*k,y=waterY-e.y*k;
      // A transformed subject line becomes an outgoing letter. Collected
      // envelopes drift toward the cabin, including those pulled in by a verb.
      if(e.key==='star'){
        const destX=x+(88*a+24*sin(a*3))*k,destY=y-(105*a+15*sin(a*7))*k;
        c.globalAlpha=1-a**4;
        glow(c,destX,destY,18*k,'#ffc443ab');letter(c,destX,destY,k*1.78);
      }else if(e.key==='peace'||e.key==='break'){
        c.globalAlpha=1-a*a;
        const smash=e.key==='break';
        if(smash)shards(c,x,y,k,a);
        const base=e.kind==='s'||e.kind==='c'||e.kind==='b'?waterY:y;
        beast(c,e.kind,x+(smash?1:-1)*a*speed*.74,base+(30*a-(smash?sin(a*Math.PI)*49:0))*k,k*(1-.42*a),t,true,false);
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
      if(p.course[0]==='m')letter(c,x,y-58*k,2.25*k,2);
      else if(p.course[0]==='h')heart(c,x-12*k,y-69*k,Math.max(1,round(3*k)));
      else enemy(c,x,y-4*k,k,t,run.next,run);
    }
    if(run.waiting&&(run.next?.mail||run.next?.heart)){
      const target=x0+run.remaining()*speed;
      const y=waterY-88*k;
      c.beginPath();c.moveTo(target,y);c.lineTo(target-5,y-6);c.lineTo(target+5,y-6);
      c.fillStyle='#fffacf';c.fill();
    }
    c.restore();
  };
}

function backTo(app,opts){
  if(opts.practice)return app.show('chart');
  if(opts.original)return app.show('chart',{returning:true});
  if(opts.trial)return app.show('agent',{resume:true});
  if(opts.made)return app.show('edition');
  if(opts.sample)return app.show('home');
  app.show('gift',opts);
}
const mLabel=o=>o.practice?'Back to my level':o.original?'Back to my sea':o.trial?'Back to the agent':o.made?'Back to my game':o.sample?'Back to title':'Back to the letter';
const source=(app,opts)=>opts.original?btn('edit',icon('back')+'My sea','chip')+btn('agent','Try the agent'+icon('next'),'primary small'):opts.made?btn('edit','Edit game','chip'):opts.editable?btn('remix',icon('edit')+'Remix','chip'):'';

function help(step){
  return step?'The boat waits for your move. Choose Pass to sail quietly.':
    'Drag or use ← → to steer. Tap to jump. Swipe down to dive.';
}
export function gift(app,options){
  const p=build(options.project),sample=options.sample;
  const selected=options.term??0;
  const run=new Crossing(p,{trial:options.trial});
  if(options.made||options.original||options.trial)app.bar('',ico('exit','back',mLabel(options)));
  else app.bar('',app.watch());
  const label=options.trial?'First draft · 11 second test':sample?'Humanities professor · 12 weeks':options.original?'Your game for '+p.to:p.kept||p.ownSea?'A game for '+p.to:'Agent edition';
  app.view.innerHTML=`<div class="voyage-intro">
    <div class="brief ${sample?'termBrief':''}">
      <div class="kicker">${esc(label)}</div>
      <h1>${sample?'Fall 2027':!p.kept&&!p.ownSea?'Inbox Zero':esc(port(p))}</h1>
      ${sample?`<div class="termPicker" role="group" aria-label="Choose your workload">${terms.map(({name},i)=>
        btn('term'+i,name,'chip','aria-pressed="'+(i===selected)+'"')).join('')}</div>
        <p class="termHook" aria-live="polite">${esc(terms[selected].hook)}</p>`:'<p>'+instructions(p,run.events.length)+'</p>'}
      ${track(p,false,options.trial)}
      <div class="skills">
        ${sample?`<div>${icon('mail')}<span><b>Jump for email.</b> Your reply picks the next encounter.</span></div>`:
          `<div>${icon('arrow')}<span><b>Jump</b> ${p.arc} px <kbd>↑</kbd> &nbsp; <b>Dive</b> <kbd>↓</kbd> &nbsp; <b>Dash</b> <kbd>Z</kbd></span></div>`}
        ${!sample&&saves(p)?`<div>${icon('heart')}<span>${cats[p.cat]} can save you ${saves(p)===1?'once':saves(p)+' times'}.</span></div>`:''}
        <div>${icon('sun')}<span><b>${esc(p.word)}</b> <kbd>X</kbd> · ${spells[p.effect].toLowerCase()}</span></div>
      </div>
      <div class="setout">${go(options.trial?'Test draft':sample?'Start term':'Set sail','sail')}
        ${btn('step','Step mode','chip',`aria-pressed="${!!app.settings.step}"`)}
      </div>
      <p class="step-hint">${help(app.settings.step)}</p>
    </div>
    <div class="bottom-note">${options.trial?'The agent chose the rules. Test them before you revise.':options.original?'':source(app,options)}</div></div>`;
  paintWaves(p);
  function act(key,b){
    if(sample&&key.startsWith('term')){
      const term=Number(key.at(-1));
      app.show('gift',{...options,project:semester(term),term,instant:true});
      find('[data-act='+key+']').focus({preventScroll:true});
      return;
    }
    if(key==='sail')app.show('voyage',options);
    if(key==='remix')app.start(options.project,true);
    if(key==='edit'||key==='exit')backTo(app,options);
    if(key==='step'){
      app.settings.step=!app.settings.step;
      local('comfort',app.settings);
      b.setAttribute('aria-pressed',app.settings.step);
      find('.step-hint').textContent=help(app.settings.step);
    }
  }
  return {background:(c,w,h)=>ocean(c,w,h,p,run,true),act,
    key(k){if(k==='Enter'||k===' '){act('sail');return true}}};
}

const hint={
  repair:'Heart restored!',full:'Full health',drift:'Heart passed',
  star:'Returned to sender!',peace:'Safe passage',catch:'Letter caught',skip:'Left unread'
};

export function voyage(app,opts){
  const p=opts.practice?opts.project:build(opts.project);
  const run=new Crossing(p,{trial:opts.trial,step:!!app.settings.step,emit});
  run.fx=[];
  run.events.forEach(e=>e.subject=subjectLine(p,e.id));
  let textTime=0,ending=0,paused=false,at=0,keysReady=false;
  app.bar('',ico('pause','pause','Pause game'));
  find('#bar .brand').outerHTML=`<div role="img" class="lives" aria-label="3 lives">${icon('heart').repeat(3)}</div>`;
  const control=(id,symbol,label,k,cls='secondary')=>btn(id,icon(symbol)+label+' <kbd>'+k+'</kbd>',cls);
  app.view.innerHTML=`<h1 class="sr">${p.syllabus?'Humanities, fall 2027':'Cross the Unread Sea'}</h1>
    ${track(p,false,opts.trial)}
    <div class="course" role="progressbar" aria-label="Distance across the sea" aria-valuenow="0"><span id="distance"></span></div>
    <div class="objective" role="status"></div>
    <div class="rescues"></div>
    <div class="notice" aria-live="polite"></div>
    <div class="turnPrompt" hidden></div>
    <div class="subject" hidden></div>
    <div class="helm" role="group" aria-label="Boat controls">
      ${control('jump','arrow','Jump','↑','primary')}
      ${control('dive','dive','Dive','↓')}
      ${control('dash','dash','Dash','Z')}
      ${control('pass','coast','Pass','V')}
      ${btn('spell',`<canvas width="48" height="48" aria-hidden="true"></canvas><span>${esc(p.word)}</span><kbd>X</kbd><i></i>`,'secondary')}
    </div>
    <div class="sr" role="status" id="event-cue"></div>`;
  paintWaves(p);
  const buttons=Object.fromEntries(all('.helm button').map(b=>[b.dataset.act,b]));
  const {spell:power,jump,dive,dash,pass}=buttons;
  const turn=find('.turnPrompt'),msg=find('.notice'),subject=find('.subject');
  const eventCue=find('#event-cue'),countdown=find('kbd',power);
  const distance=find('#distance');
  power.hidden=!!p.noPower;pass.hidden=!run.step;
  seal(find('canvas',power).getContext('2d'),24,24,21,p,'#ffdf87');
  const input=helm(app.view,run,act,()=>{
    const canvas=app.world;
    const {k}=geometry(p,canvas.width,canvas.height);
    return canvas.clientWidth/canvas.width*k;
  });
  run.sign=subject;
  function say(value,seconds=1.06){
    if(!value)return;
    turn.hidden=true;
    msg.textContent=value;msg.classList.add('shown');textTime=run.time+seconds;
  }
  function update(){
    find('.rescues').textContent=run.rescues?cats[p.cat]+' × '+run.rescues:'';
    const label=p.goal===1?'Unread':p.syllabus?'Email':p.goal===2?'Inbox':'Letters';
    const obj=p.goal===0?p.syllabus?'Reach finals':opts.practice?'Reach shore':'Reach '+port(p):p.goal===1?'Let three pass':'Catch every letter';
    find('.objective').innerHTML=`<b>${obj}</b>`+(run.max?`<span>${label} &nbsp;${p.goal===1?run.unread:run.caught} / ${run.max}</span>`:'');
    const lives=find('.lives');
    lives.setAttribute('aria-label',run.life+(run.life===1?' life':' lives'));
    Array.from(lives.children).forEach((heart,i)=>heart.classList.toggle('spent',i>=run.life));
  }
  update();
  const names={jump:'Jump',dive:'Dive',dash:'Dash',spell:p.word,pass:'Pass'};
  const ahead=e=>(e.mail?'Envelope':pieceName(e.kind))+(e.follow?' · Reply':' ahead');
  function openLetter(e,note){
    input.clear();
    // The clock stops under the open letter. A reply replaces this message
    // before play resumes, while a deferral leaves it on screen.
    say('Filed for future you.');
    campusMail(app,note,e.id,run.step,choice=>{
      const follow=run.reply(e,choice);
      if(!follow)return;
      revealFollowup(follow);
      say(follow.subject);
      app.fx('stamp');
    });
  }
  function emit(key,e){
    if(key==='end'){
      ending=at+.64;return;
    }
    if(key==='offer'){
      const move=names[moveFor(run,e)]||'Jump too low';
      const label=ahead(e);
      turn.textContent=label+' · '+(app.settings.hints?move:'Your move');turn.hidden=false;
      eventCue.textContent=label+(e.subject?'. '+e.subject+'. ':'. ')+
        (app.settings.hints?move+'. ':'')+'Jump, dive, dash, '+(run.cool||p.noPower?'':p.word+' or ')+'pass.';
      msg.classList.remove('shown');
      return;
    }
    if(e){
      update();particles(run,key,e);scoreWave(p,e);
    }
    const effect={repair:'catch',full:'catch',drift:'tap',hit:'splash',rescue:'catch',skip:'tap',safe:'tap',pass:'tap',star:'catch',peace:'spell'};
    app.fx(effect[key]||key);
    if(key==='catch'&&letterAt(p,e.id)){
      openLetter(e,letterAt(p,e.id));
    }else if(e?.follow&&['safe','break','repair','full','star','peace'].includes(key)){
      say(e.punchline,1.65);
    }else if(key==='safe'||key==='break')say(facultyThreat(p,e.id)?.[1]||safeText[e.kind]);
    else if(key==='spell')say(p.word+'!',.5);
    else if(key==='hit')say('−1 ♥ · '+hitText[e.kind],1.2);
    else if(key==='rescue')say(cats[p.cat]+' saves you!');
    else say(hint[key]);
  }
  function act(key){
    if(key==='pause'){pause();return}
    if(!keysReady||paused||run.done||run.step&&!run.waiting)return;
    if(buttons[key]&&run.action(key)){
      turn.hidden=true;
      cues();
    }
  }
  function pause(){
    if(paused||run.done)return;
    paused=true;input.clear();
    app.dialog('Paused',`<p>${instructions(p,run.events.length)}</p>
      <p>${help(run.step)}</p>
      ${p.syllabus&&run.max?'<p>Catch an email to answer it. Your reply adds a challenge to that week. Choose Reply tomorrow to file it without a follow-up.</p>':''}
      <p>Jump over squid. Dive under rays. Dash through crabs. Let puffers sleep. Jump low bolts and dive under high ones. A giant needs a high jump or a shield.</p>
      ${power.hidden?'':`<p><strong>${esc(p.word)}</strong> · ${spells[p.effect]} for ${castTime(p).toFixed(1)} seconds. Recharges in six seconds.</p>`}
      <div class="stack">${btn('continue','Resume','primary')}
      ${btn('step',run.step?'Switch to real time':'Switch to step mode','chip')}
      ${btn('hints',app.settings.hints?'Hide move hints':'Show move hints','chip')}
      ${btn('retry','Restart crossing','chip')}${btn('exit',mLabel(opts),'chip')}</div>`,key=>{
      find('#panel').close();
      if(key==='step'){
        app.settings.step=!run.step;run.setStep(app.settings.step);
        turn.hidden=true;pass.hidden=!run.step;
      }
      if(key==='hints'){
        app.settings.hints=!app.settings.hints;
        if(run.waiting)emit('offer',run.next);
      }
      if(key==='step'||key==='hints'){
        local('comfort',app.settings);
        cues();
      }
      if(key==='exit')backTo(app,opts);
      if(key==='retry')app.show('voyage',opts);
    });
    find('#panel').addEventListener('close',()=>{paused=false},{once:true});
  }
  function finish(){
    if(opts.trial){
      app.show('inspect',{report:{miss:run.firstMiss,hits:run.hits,caught:run.caught,max:run.max}});
      return;
    }
    const trouble=run.life?run.events.find(e=>e.out===(p.goal===1?'caught':'unread')):
      run.events.findLast(e=>e.out==='hit');
    const tally={unread:run.unread,caught:run.caught,life:run.life,win:run.win,mail:transcript(p,run.events),
      saves:saves(p)-run.rescues,wave:run.win?undefined:trouble?.id,uses:run.uses};
    const review=!run.win||opts.practice;
    if(review)tally.results=run.events;
    app.show(review?'lost':'letter',{...opts,tally});
  }
  function cues(){
    const next=run.next,remaining=run.remaining();
    subject.hidden=!next?.subject||remaining>1.78||remaining<.43;
    if(!subject.hidden&&(subject.textContent!==next.subject||subject.dataset.mail!==String(!!next.mail))){
      subject.textContent=next.subject;
      subject.dataset.mail=!!next.mail;
    }
    const move=moveFor(run),timing=run.cue;
    const close=timing<.25&&timing>-.14;
    if(!run.step){
      const first=app.settings.hints&&run.time<1.28&&Math.abs(run.helm)<3&&!run.vertical&&!run.dashing;
      const moving=move==='jump'?run.airborne:move==='dive'?run.diving:move==='dash'&&run.dashing;
      const show=app.settings.hints&&!!next&&!moving&&(remaining<1.64||close)&&remaining>.36&&
        (timing>-.14||move==='pass');
      // Read the creature first. Give the move with the button flash, so
      // acting on the prompt doesn't send the boat up a second too early.
      const now=show&&(close||move==='pass'||!move);
      if(now&&run.time>=textTime-.7){
        textTime=0;msg.classList.remove('shown');
      }
      turn.hidden=run.time<textTime||!(first||show);
      if(!turn.hidden){
        const action=move==='pass'?'Coast':names[move]||'Jump too low';
        const text=first?'Drag or use ← → to steer':
          now?pieceName(next.kind)+' · '+action:ahead(next);
        if(turn.textContent!==text){turn.textContent=text;eventCue.textContent=text}
      }
    }
    const ready=app.settings.hints&&(run.waiting||!run.step&&close&&move!=='pass')?move:'';
    const busy=run.done||run.step&&!run.waiting;
    jump.disabled=busy||run.airborne;
    dive.disabled=busy||run.diving;
    dash.disabled=busy||run.dashing;
    pass.disabled=busy;
    power.disabled=busy||!!run.cool;
    for(const [key,button] of Object.entries(buttons)){
      button.classList.toggle('ready',!button.disabled&&key===ready);
    }
    power.querySelector('i').style.transform=`scaleX(${1-run.cool/recharge})`;
    const count=run.cool?Math.ceil(run.cool)+'s':'X';
    if(countdown.textContent!==count)countdown.textContent=count;
  }
  function tick(t,dt){
    at=t;
    if(t<.18)return;
    keysReady=true;
    if(ending&&t>ending){ending=Infinity;finish();return}
    if(!run.done&&!paused)run.tick(dt);
    markWave(run.next?.id);
    if(run.time>=textTime)msg.classList.remove('shown');
    cues();
    const percent=clamp(run.fraction*100,0,100);
    distance.style.width=percent+'%';
    const progress=distance.parentElement;
    if(progress.getAttribute('aria-valuenow')!==String(Math.floor(percent))){
      progress.setAttribute('aria-valuenow',Math.floor(percent));
    }
  }
  return {background:(c,w,h)=>ocean(c,w,h,p,run),tick,act,key:input.key,fast:true,hide:pause,leave:input.leave};
}

function destination(c,w,h,p){
  const portrait=w/h<1.05,k=Math.min(1.24,w/370,h/244);
  const sky=coast(w,h,p.palette,portrait?.75:.646,portrait?.3:.674,k*1.15);
  return t=>{
    const y=sky(c,t);
    island(c,w*.844,y+7,1.34*k,p.shore,t,p.syllabus);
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
  const p=opts.practice?opts.project:build(opts.project);
  const {wave,win,caught,unread}=opts.tally;
  const cause=!opts.tally.life?'Wave '+(wave+1)+' took your last heart.':
    p.goal===1?'Only '+opts.tally.unread+' left unread.':'You missed '+opts.tally.unread+(opts.tally.unread===1?' letter.':' letters.');
  const author=opts.made||opts.original||opts.practice;
  const revise=author&&wave!=null;
  const total=caught+unread;
  const summary=(total?caught+' caught · '+unread+' unread. ':'')+'Pick a wave to edit it.';
  app.bar('',app.watch());
  app.view.innerHTML=`<div class="voyage-intro">
    <div class="brief">
      <div class="kicker">${opts.practice?'Level test · '+p.course.length+' waves':'Back at the dock'}</div>
      <h1>${win?'Made it!':'Another tide?'}</h1>
      <p>${win?summary:cause+' '+instructions(p)}</p>
      ${track(p,author)}
      <div class="setout">${win?go(app.save.next?'Keep making':'Make a shield','workshop')+btn('retry','Sail again','secondary'):
        go('Try again','retry')+btn('paced','Play at my pace','secondary')}</div>
      <div class="retryRow">${revise?btn('repair',icon('edit')+'Edit wave '+(wave+1),'chip'):''}${reportButton(opts.tally)}${btn('exit',icon('back')+mLabel(opts),'chip')}${opts.made||opts.original?'':source(app,opts)}</div>
    </div></div>`;
  paintWaves(p);
  opts.tally.results.forEach(e=>{
    if(e.follow)revealFollowup(e);
    scoreWave(p,e);
  });
  markWave(wave);
  return {background:(c,w,h)=>destination(c,w,h,p),act(key){
    if(key==='report')report(app,opts.tally.mail);
    if(key==='repair')app.show('chart',{wave});
    if(author&&key.startsWith('wave'))app.show('chart',{wave:Number(key.slice(4))});
    if(key==='workshop'&&opts.practice)app.show('tool',{i:app.save.next});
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
      <div class="postTop"><span>${p.syllabus?'Finals · Fall 2027':esc(port(p))}</span><span>${spared(p,3)?esc(cats[p.cat])+' Post':p.kept?'Sea Post':'Inbox Zero'}</span></div>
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
  const more=btn('again',opts.sample?'Next term':'Sail again','chip')+source(app,opts);
  app.view.innerHTML=`<div class="inbox">
    ${postcard(p,opts.page,opts.tally)}
    <div class="arrivalActions">${reportButton(opts.tally)}${branch?more:opts.original?source(app,opts):''}
    ${branch&&opts.made?btn('give',icon('share')+'Give game','primary small'):''}
    ${branch&&!opts.original&&!opts.made&&!opts.editable?"<a class='control make-own' href='"+publicGame+"' target='_blank' rel='noopener'>Make your own</a>":''}</div>
    </div>`;
  postmark(p);
  return {background:(c,w,h)=>destination(c,w,h,p),enter(){
    app.fx(branch?'turn':'stamp');
  },act(key){
    if(key==='report')report(app,opts.tally.mail);
    if(key.startsWith('choice'))app.show('letter',{...opts,page:Number(key.slice(-1))});
    if(key==='back')app.show('letter',{...opts,page:null});
    if(key==='agent')app.show('agent');
    if(key==='edit')backTo(app,opts);
    if(key==='remix')app.start(opts.project,true);
    if(key==='again'){
      const term=((opts.term||0)+1)%terms.length;
      app.show('gift',opts.sample?{project:semester(term),term,editable:true,sample:true}:{...opts,page:null});
    }
    if(key==='give')app.show('edition',{give:true});
  }};
}
export const playing={gift,voyage,lost,letter:arrival};
