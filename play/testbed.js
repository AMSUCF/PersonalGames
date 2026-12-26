// Each tool works on the same stretch of water. A wave is a single-step
// rehearsal of the real crossing, with no separate preview physics.
import {hazards,pieces,pieceName,port,cats,clamp,goals,validGoal,subject} from './project.js';
import {btn,icon,all,find,canvasFor} from './ui.js';
import {cat,box,glow,star,seal,sin,cos,round,TAU} from './art.js';
import {Crossing,airtime,height,castTime,envelopeY,moveFor,safeText,hitText} from './crossing.js';
import {geometry,track,paintWaves,markWave,scoreWave,ocean,particles,revealFollowup} from './voyage.js';
import {facultyThreat,letterAt} from './faculty.js';
import {campusMail} from './mail.js';

// Stay on the selected wave when it can demonstrate the tool. Prefer the
// giant for Flash because only the taller jump clears it.
export function testWave(p,tool,current){
  let target;
  if(tool===2)target=p.course.includes('b')?/b/:/[se]/.test(p.course)?/[se]/:/[mh]/;
  else if(tool===4&&p.effect===2)target=/m/;
  else if(tool===0||tool===3||tool===4)target=hazards;
  if(!target||target.test(p.course[current]||''))return current;
  const first=[...p.course].findIndex(k=>target.test(k));
  return first<0?current:first;
}

export function field(p,flash=false,writing=false){
  const canvas=flash?'id="tween" tabindex="0" role="application" aria-label="Drag the gold keyframe to set your jump. Arrow keys also move it."':'id="water" aria-hidden="true"';
  return `<section class="playfield" aria-label="Test a wave">
    <div class="test-head"><b>${icon('controller')} ${writing?'Pick or drag a wave':'Pick a wave to test'}</b><span class="destination"></span></div>
    <div class="glass">
      <canvas ${canvas} width="360" height="200"></canvas>
      <div class="test-hud">
        <div class="test-life" role="img">${icon('heart').repeat(3)}</div>
        <div class="cat-lives"><canvas width="19" height="18" aria-hidden="true"></canvas><span></span></div>
      </div>
      <div class="wave-name"></div>
      ${writing?btn('name','<span></span>'+icon('edit'),'bubble','hidden'):'<div class="bubble" hidden><span></span></div>'}
      <div class="feedback" role="status"></div>
    </div>
    <div class="test-actions">
      ${btn('leap',icon('arrow')+'Jump','cream')}
      ${btn('dive',icon('dive')+'Dive','secondary')}
      ${btn('dash',icon('dash')+'Dash','secondary')}
      ${btn('idle',icon('coast')+'Pass','secondary')}
      ${btn('cast','<canvas width="48" height="48" aria-hidden="true"></canvas><span></span><i></i>','secondary')}
    </div>
    <div class="tape">${btn('sequence',icon('play')+'<span>Play all</span>','chip','aria-label="Play all waves" title="Play all waves" aria-pressed="false"')}${track(p)}</div>
  </section>`;
}

const outcomes={
  hit:'Hit! −1 heart',repair:'+1 heart',full:'Full health',drift:'Heart missed',
  peace:'Protected!'
};
function verdict(p,key,e,action){
  const goal=p.goal;
  if(key==='catch')return goal===1?'Caught! Try passing instead.':p.syllabus?'Choose a reply in Play all':'+1 letter';
  if(e.follow&&['safe','break','repair','full','star','peace'].includes(key))return e.punchline;
  if(key==='skip')return goal===2?'Missed it! Try jumping.':'+1 unread';
  if(key==='rescue')return cats[p.cat]+' saved you!';
  if(key==='star')return pieces[e.kind]+' turned into mail!';
  if(key==='hit'&&e.kind!=='s'&&e.kind!=='b')return hitText[e.kind]+' · −1 heart';
  if(key==='hit'&&action==='jump')return 'Too low! −1 heart';
  if(key==='safe'||key==='break')return facultyThreat(p,e.id)?.[1]||safeText[e.kind];
  return outcomes[key];
}

// The dotted trajectory is plotted in the frame of the approaching wave.
// The real boat stays under the player’s thumb as the water moves.
function curve(c,p,run,t){
  const {x0,rate,waterY}=geometry(p,c.canvas.width,c.canvas.height,true);
  const point=u=>[round(x0+rate*u*airtime),round(waterY-height(p.arc,p.apex,u*airtime))];
  for(let i=0;i<=32;i++){
    const [x,y]=point(i/32);
    box(c,'#251137',x-2,y-2,5,5);box(c,'#fff8dd',x-1,y-1,3,3);
  }
  const [x,y]=point(p.apex/100);
  glow(c,x,y,24,'#ffb653c7');
  for(const sign of [-1,1]){
    const d=15+sign*2*sin(t*4);
    for(let j=-4;j<=4;j++)box(c,'#fffee2',x+j,y+sign*(d+4-Math.abs(j)),1,2);
  }
  c.save();c.translate(x,y);c.rotate(Math.PI/4);
  box(c,'#291437',-9,-9,18,18);box(c,'#ffb134',-7,-7,14,14);
  box(c,'#fffca8',-5,-5,10,10);c.restore();star(c,x,y,'#ffb351');
  const scrub=find('.timeline i');
  if(scrub)scrub.style.width=(run.waiting?0:clamp(run.air/airtime,0,1))*100+'%';
}

export function rehearsal(app,{onSelect,onCast}={}){
  const flash=!!find('#tween');
  const c=canvasFor('.glass>canvas'),w=c.canvas.width,h=c.canvas.height;
  const bubble=find('.bubble'),output=find('.feedback'),life=all('.test-life svg'),extra=find('.cat-lives');
  const sequence=find('[data-act=sequence]');
  const jump=find('[data-act=leap]'),pass=find('[data-act=idle]');
  const power=find('[data-act=cast]'),sealIcon=canvasFor('[data-act=cast] canvas');
  const timer=find('i',power),castLabel=find('span',power),waveName=find('.wave-name');
  const moves={jump,dive:find('[data-act=dive]'),dash:find('[data-act=dash]'),pass,spell:power};
  let p,run,draw,wave=0,moving=false,elapsed=0,action='',duration=0,whole=false,origin=0;
  let burst=null;
  function hearts(){
    life.forEach((heart,i)=>heart.classList.toggle('spent',i>=run.life));
    find('.test-life').setAttribute('aria-label',run.life+' hearts');
    extra.hidden=!run.rescues;
    find('span',extra).textContent='× '+run.rescues;
    extra.title=cats[p.cat]+' · '+run.rescues+' saves left';
  }
  function say(text,kind=''){
    output.textContent=text;
    output.dataset.result=kind;
  }
  function select(n,follow){
    wave=n;
    if(!whole)app.wave=wave;
    const kind=follow?.kind||p.course[wave];
    waveName.textContent=(whole?wave+1+' / '+p.course.length:'Wave '+(wave+1))+' · '+pieceName(kind);
    const label=follow?.subject||subject(p,wave);
    bubble.hidden=!label||flash;
    bubble.dataset.mail=kind==='m';
    find('span',bubble).textContent=label;
    if(bubble.tagName==='BUTTON'){
      bubble.disabled=whole;
      bubble.setAttribute('aria-label',(kind==='m'?'Choose email · ':'Edit subject line · ')+label);
      bubble.title=kind==='m'?'Pick a campus email':'Write what chases the boat';
    }
    markWave(wave);
    onSelect?.(wave,kind,whole);
  }
  function controls(){
    const busy=whole&&!run.waiting;
    const cue=app.settings.hints&&whole&&run.waiting?moveFor(run):'';
    for(const [key,button] of Object.entries(moves)){
      if(button!==power)button.disabled=busy;
      button.classList.toggle('suggest',cue===key);
    }
    power.disabled=busy||!p.word||p.locked||whole&&run.cool>0;
    const text=whole&&run.cool?Math.ceil(run.cool)+' s':p.word||'…';
    if(castLabel.textContent!==text)castLabel.textContent=text;
  }
  function count(){
    if(p.goal===1)return run.unread+' left unread · need 3';
    if(p.goal===2)return run.caught+' / '+run.max+' caught';
    return run.caught+' caught · '+run.unread+' unread';
  }
  function emit(key,e){
    if(key==='end'&&whole){
      const loss=!run.life?'Out of hearts on wave '+(wave+1):p.goal===1?'Too few left unread':'Missed a letter';
      moving=false;
      say(run.win?'Delivered! '+count():loss,run.win?'won':'hit');
      app.fx(run.win?'catch':'splash');
      sequence.innerHTML=icon('undo')+'<span>Reset</span>';
      sequence.title='Reset playtest';
      sequence.setAttribute('aria-label',sequence.title);
      return;
    }
    if(key==='offer'){
      select(e.id,e.follow?e:null);
      say(count());return;
    }
    if(!e)return;
    particles(run,key,e);hearts();
    scoreWave(p,e);
    say(verdict(p,key,e,action),key);
    app.fx(key==='hit'?'splash':key==='break'?'break':key==='skip'||key==='drift'?'tap':'catch');
    if(whole&&key==='catch'&&letterAt(p,e.id)){
      say('Filed for future you.');
      campusMail(app,letterAt(p,e.id),e.id,run.step,choice=>{
        const follow=run.reply(e,choice);
        if(follow){revealFollowup(follow);say(follow.subject);app.fx('stamp')}
      });
    }
  }
  function reset(preserve=false){
    moving=false;
    run=new Crossing(p,{wave:whole?undefined:wave,step:true,emit});
    run.fx=[];run.sign=bubble;
    timer.style.transform='scaleX(0)';
    draw=ocean(c,w,h,p,run,false,true);
    if(!preserve)hearts();
  }
  function mode(full){
    whole=full;
    sequence.setAttribute('aria-pressed',full);
    sequence.setAttribute('aria-label',full?'Stop playtest':'Play all waves');
    sequence.innerHTML=full?icon('close')+'<span>Stop</span>':icon('play')+'<span>Play all</span>';
    sequence.title=sequence.getAttribute('aria-label');
    find('.playfield').classList.toggle('running',full);
  }
  function ready(values,n=wave){
    const previous=p;
    p=values;
    wave=clamp(n,0,p.course.length-1);
    if(whole)mode(false);
    if(previous&&previous.course.length!==p.course.length)find('.waveTrack').outerHTML=track(p);
    sequence.disabled=!validGoal(p.course,p.goal);
    reset();
    const heading=find('.destination');
    heading.textContent=p.to?'For '+p.to+' · '+port(p):goals[p.goal];
    const buddy=canvasFor('.cat-lives canvas');
    buddy.clearRect(0,0,19,18);
    if(run.rescues)cat(buddy,7,16,p.cat);
    sealIcon.clearRect(0,0,48,48);seal(sealIcon,24,24,21,p,'#ffdf87');
    controls();
    power.title=p.word+' · '+castTime(p).toFixed(1)+' s';
    power.hidden=!!p.noPower;
    paintWaves(p);
    select(wave);
    say('');
    burst=null;
    if(!app.quiet&&previous){
      const {x0,waterY,rate}=geometry(p,w,h,true);
      const e=run.next;
      if(previous.course[wave]!==p.course[wave]){
        burst={age:0,x:x0+rate*run.lead,y:waterY-(e.mail||e.heart?envelopeY:e.big?29:15)};
      }else if(previous.pixels!==p.pixels||previous.palette!==p.palette){
        burst={age:0,x:x0-29,y:waterY-36};
      }
    }
  }
  function play(move){
    if(move==='spell'&&(power.disabled||power.hidden))return;
    if(move==='spell')onCast?.();
    if(whole&&!run.waiting)return;
    if(!whole)reset();
    bubble.hidden=true;
    action=move;
    moving=true;elapsed=0;
    duration=move==='spell'?castTime(p)+.3:1.83;
    say('');
    run.action(move);controls();
    app.fx(move==='pass'?'tap':move);
  }
  // Put the boat in danger to demonstrate a cat rescue. Passing quietly
  // is safe around a puffer, so jump to wake it in that case.
  function testRescue(){
    const kind=p.course[wave];
    if(hazards.test(kind))play(kind==='p'?'jump':'pass');
    else say('No monsters on this route');
  }
  function tick(now,dt,t){
    if(moving){
      elapsed+=dt;
      run.tick(whole&&elapsed>1.3?dt*2:dt);
      timer.style.transform=`scaleX(${run.spell/castTime(p)})`;
      if(whole){
        if(run.waiting)moving=false;
        controls();
      }else if(elapsed>=duration){
        reset(true);select(wave);
      }
    }
    draw(t);
    if(burst){
      burst.age+=dt;
      const u=clamp(burst.age/.49,0,1);
      c.globalAlpha=1-u;
      for(let i=0;i<18;i++){
        const a=i/18*TAU,r=17+(24+i%5*4)*u;
        star(c,burst.x+cos(a)*r,burst.y+sin(a)*r*.76,'#fff7b2',1+i%2);
      }
      c.globalAlpha=1;
      if(u===1)burst=null;
    }
    if(flash&&run.waiting&&!whole)curve(c,p,run,t);
    else if(flash)find('.timeline i').style.width=clamp(run.air/airtime,0,1)*100+'%';
  }
  function act(key){
    if(key==='sequence'){
      if(whole)ready(p,origin);
      else{
        origin=wave;mode(true);reset();paintWaves(p);
        run.tick(4);controls();
        say(goals[p.goal]);app.fx('turn');
      }
      return true;
    }
    if(key.startsWith('wave')){
      const n=Number(key.slice(4));
      ready(p,n);return true;
    }
    const move={leap:'jump',dive:'dive',dash:'dash',idle:'pass',cast:'spell'}[key];
    if(move){play(move);return true}
  }
  function key(k,e){
    const move={' ':'jump',x:'spell',z:'dash',Shift:'dash',w:'jump',s:'dive',ArrowUp:'jump',
      ArrowDown:'dive',v:'pass'}[k.length===1?k.toLowerCase():k];
    if(move){
      if(!e.repeat)play(move);
      return true;
    }
  }
  return {act,key,tick,ready,play,testRescue,get wave(){return wave}};
}
