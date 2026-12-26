// The workshop and the full game share one clock, jump curve and contact test.
import {legacyCourse,saves,spared,clamp,isEel} from './project.js';
import {letterAt} from './faculty.js';
export const airtime=1.48;
export const recharge=5.7;
export const mailTime=.28;
export const envelopeY=60;
export const diveDepth=31;
export const dashTime=1.13;
export const helmMin=-27,helmMax=122;
const ease=x=>x*x*(3-2*x);
// Helm motion changes the time of contact. The dash has a sharp leading
// edge and glides back slowly enough to let the next wave read clearly.
function thrust(t){
  if(t<0||t>dashTime)return 0;
  return 46*ease(t<.34?t/.34:(dashTime-t)/(dashTime-.34));
}
// Apply a carried spell after the next takeoff prompt, while its target
// is beside the bow. A long seal mustn't consume a step before it is seen.
const reach=.42;
export const castTime=p=>spared(p,0)?1.1+.12*p.repeat:2.58;
export const pace=p=>p.course.length===15?1:[.82,1,1.23][p.shore]||1;
export const speed=p=>145*pace(p);

export function height(arc,apex,age){
  const u=age/airtime,peak=apex/100;
  if(u<0||u>1)return 0;
  const d=(u-peak)/(u<=peak?peak:1-peak);
  return arc*(1-d*d);
}
// Half-width of the combined collision area in seconds, then its height.
export function bounds(hull,big=false){
  if(big)return hull?{time:.32,rise:56}:{time:.45,rise:58};
  return hull?{time:.275,rise:22}:{time:.45,rise:32};
}
export function contact(seconds,y,hull,big=false){
  const area=bounds(hull,big);
  return Math.abs(seconds)<area.time&&y<area.rise;
}
// A jump needn't be symmetric. Centre the safe part over each obstacle.
export function takeoff({arc,apex,hull},big=false){
  const span=Math.sqrt(Math.max(0,1-bounds(hull,big).rise/arc));
  return airtime*((1-span)*apex/100+span/2);
}
export const collect=(seconds,y)=>Math.abs(seconds)<mailTime&&y>=envelopeY-26;
export function probe(hull){
  const checks=[[.43,0,false],[0,28,false],[0,0,true]];
  return checks.map(([x,y,expected])=>({x,y,expected,hit:contact(x,y,hull)}));
}

// Original links keep their old timing. New ports set the current and
// spacing in seconds. Even the fastest leaves time to land before takeoff.
const oldTimes=[2.9,5.35,7.6,9.98,12.13,14.55,17.04,19.16,21.4,23.48,25.65,28.1,30.25,32.47,34.73];
export function waves(p){
  const course=p.course||legacyCourse;
  return Array.from(course,(kind,id)=>({
    at:course.length===15?oldTimes[id]:2.9+id*2.36/pace(p),
    kind,id,mail:kind==='m',big:kind==='b',heart:kind==='h'
  }));
}
// The editor, timing cues and win check all use these same maneuvers.
export function moveFor(run,e=run.next){
  if(!e)return '';
  const p=run.p;
  if(!e.mail&&!e.heart&&p.effect!==2&&run.spell>0&&run.spell>=run.remaining(e))return 'pass';
  if(e.kind==='r'||e.kind==='E')return 'dive';
  if(e.kind==='c')return 'dash';
  if(e.kind==='p'||e.mail&&p.goal===1&&run.unread<3)return 'pass';
  if(e.big){
    const {time,rise}=bounds(p.hull,true);
    const clears=p.arc*(1-(2*time/airtime)**2)>=rise;
    // Don't light up Jump for a giant that this particular jump can't clear.
    if(!clears)return !run.cool&&p.effect!==2&&!p.noPower&&!p.locked?'spell':'';
  }
  return 'jump';
}

export const safeText={
  s:'Squid cleared!',b:'Giant cleared!',r:'Under the ray!',c:'Shell cracked!',
  p:'Still asleep…',e:'Over the bolt!',E:'Under the bolt!'
};
export const hitText={
  s:'Jump the tentacles',b:'Try a higher jump',r:'Dive under the ray',c:'Dash through the shell',
  p:'Pass quietly',e:'Jump the low bolt',E:'Dive under the high bolt'
};

// A crab guards a column, a ray sweeps the sky, an eel fires a short
// pulse in its chosen lane. A puffer only strikes if a maneuver wakes it.
function encounter(run,e,dx){
  const y=run.height,near=Math.abs(dx),hull=run.p.hull;
  switch(e.kind){
    case 'r':return near<(hull?.29:.39)&&y> -14;
    case 'c':return near<(hull?.30:.4);
    case 'e':return near<.17&&y<28;
    case 'E':return near<.17&&y> -14;
    case 'p':
      if(!e.awake&&near<.82&&(Math.abs(y)>3||run.dashing||run.cool>recharge-.8)){
        e.awake=true;e.woke=run.time;
      }
      return e.awake&&near<(hull?.255:.37);
    default:return contact(dx,y,hull,e.big);
  }
}
export class Crossing{
  constructor(project,{trial=false,step=false,emit=()=>{},wave}={}){
    this.p=project;
    this.trial=trial;
    this.step=step;
    this.emit=emit;
    this.events=waves(project);
    if(trial)this.events=this.events.slice(0,4);
    this.duration=trial?11.35:this.events.at(-1).at+2.87;
    this.max=this.events.filter(e=>e.mail).length;
    this.time=0;this.air=-10;this.height=0;this.cool=0;this.spell=0;
    this.rate=speed(project);
    this.helm=0;this.aim=null;this.stick=0;this.velocity=0;
    this.burst=-1;this.pose='';this.from=0;
    this.waiting=false;this.life=3;this.rescues=saves(project);this.flash=0;
    this.caught=0;this.unread=0;this.hits=0;this.uses=0;
    this.done=false;this.win=false;this.firstMiss=null;
    // A rehearsal starts on the exact step offered in the full game.
    // Give a repair pickup a damaged hull to work on.
    if(wave!==undefined){
      const e=this.events[wave];
      this.events=[e];
      this.time=e.at-this.lead;
      this.waiting=e.offered=true;
      if(e.heart)this.life=2;
    }
  }
  get next(){return this.events.find(e=>!e.out)}
  get lead(){
    const kind=this.next?.kind;
    return kind==='r'||kind==='c'||kind==='p'||isEel(kind) ? .74 : takeoff(this.p,kind==='b');
  }
  get vertical(){return this.air>=0&&this.air<airtime}
  get airborne(){return this.vertical&&this.pose==='jump'}
  get diving(){return this.vertical&&this.pose==='dive'}
  get dashing(){return this.burst>=0&&this.burst<dashTime}
  get offset(){return this.helm+thrust(this.burst)}
  get progress(){return this.time+this.helm/this.rate}
  // A follow-up extends this week. Anchor the progress bar at the choice
  // so that accepting extra work never moves the boat backwards.
  get fraction(){
    const {start=0,position=0}=this.checkpoint||{};
    return position+(1-position)*(this.progress-start)/(this.duration-start);
  }
  reply(mail,choice){
    const index=this.events.indexOf(mail);
    if(index<0||this.done||this.trial||!mail.mail||mail.out!=='caught'||mail.choice!=null||
      (choice!==0&&choice!==1)||this.events.slice(index+1).some(e=>e.out||e.offered))return;
    const reply=letterAt(this.p,mail.id)?.replies[choice];
    if(!reply)return;
    // Keep all of the author's waves and the original letter count. The
    // reply occupies the same tile and uses the normal maneuver rules.
    const [,kind,subject,punchline]=reply;
    const at=mail.at+2.9;
    // Leave room to read the result after clearing the obstacle, before
    // even the earliest "Coast" prompt. The final wave has its own outro.
    const next=this.events[index+1];
    const extra=next?Math.max(2.9,at+3.55-next.at):2.9;
    this.checkpoint={start:this.progress,position:this.fraction};
    this.duration+=extra;
    for(const e of this.events.slice(index+1))e.at+=extra;
    const follow={id:mail.id,at,kind,subject,punchline,heart:kind==='h',follow:true};
    this.events.splice(index+1,0,follow);
    mail.choice=choice;
    return follow;
  }
  remaining(e=this.next){return e?e.at-this.time-this.offset/this.rate:Infinity}
  get cue(){
    // Aim a take-off cue at where the bow will be if steering continues.
    const d=this.aim==null?this.velocity*this.lead:this.aim-this.helm;
    const x=clamp(this.helm+d,helmMin,helmMax);
    return this.remaining()-this.lead-(x-this.helm)/this.rate;
  }
  setStep(enabled){
    if(this.step===enabled)return;
    this.step=enabled;this.steer();
    const e=this.next;
    // Let a maneuver that is already carrying the boat past a hazard
    // finish. The first stop must be a fresh choice with every move usable.
    if(e&&enabled){
      const committed=this.remaining()<=this.lead&&(this.vertical||this.dashing||this.remaining()<=.3);
      e.offered=committed;
    }
    if(!enabled)this.waiting=false;
  }
  steer(direction=0){
    this.aim=null;
    this.stick=this.step?0:clamp(direction,-1,1);
    if(!this.stick)this.velocity=0;
  }
  steerTo(x){
    if(this.step)return;
    this.stick=0;
    this.aim=clamp(x,helmMin,helmMax);
  }
  action(action){
    if(this.done)return false;
    if(action==='jump'||action==='dive'){
      if(this.vertical&&this.pose===action)return false;
      this.from=this.height;this.pose=action;this.air=0;
    }else if(action==='dash'){
      if(this.dashing)return false;
      this.burst=0;
    }else if(action==='spell'){
      if(this.cool>0||this.p.noPower||this.p.locked)return false;
      this.cool=recharge;this.spell=castTime(this.p);
    }else if(action!=='pass'||!this.waiting)return false;
    this.waiting=false;this.emit(action);return true;
  }
  tick(dt){
    while(dt>0&&!this.done&&!this.waiting){
      const step=Math.min(dt,1/100);
      this.advance(step);dt-=step;
    }
  }
  advance(dt){
    const e=this.next;
    if(this.step&&e&&!e.offered&&e.at-this.progress<=this.lead+dt){
      dt=Math.max(0,e.at-this.lead-this.progress);
      this.air=this.burst=-1;this.height=0;
      e.offered=this.waiting=true;
      this.emit('offer',e);
    }
    this.time+=dt;
    this.cool=Math.max(0,this.cool-dt);this.spell=Math.max(0,this.spell-dt);
    this.flash=Math.max(0,this.flash-dt);
    if(!this.step&&(this.stick||this.aim!=null)){
      const top=this.rate*.96;
      const desired=this.aim==null?this.stick*top:clamp((this.aim-this.helm)*16,-top,top);
      this.velocity+=(desired-this.velocity)*Math.min(1,dt*23);
      this.helm=clamp(this.helm+dt*this.velocity,helmMin,helmMax);
      if(this.helm===helmMax&&this.velocity>0||this.helm===helmMin&&this.velocity<0)this.velocity=0;
    }
    if(this.dashing)this.burst+=dt;
    if(this.vertical){
      this.air+=dt;
      const u=Math.min(1,this.air/airtime);
      const y=this.pose==='dive'?-diveDepth*(1-(2*u-1)**4):height(this.p.arc,this.p.apex,this.air);
      this.height=y+this.from*(1-ease(Math.min(1,this.air/.32)));
      if(!this.vertical){this.height=0;this.emit('land')}
    }
    if(e){
      const dx=this.remaining(e);
      if(e.heart){
        if(collect(dx,this.height)){
          e.out=this.life===3?'full':'repair';
          this.life=clamp(this.life+1,0,3);
          this.emit(e.out,e);
        }else if(dx< -mailTime){
          e.out='drift';this.emit('drift',e);
        }
      }else if(e.mail){
        if(collect(dx,this.height)||(this.spell&&this.p.effect===2&&dx<reach)){
          if(this.spell&&this.p.effect===2)this.uses++;
          this.caught++;e.out='caught';this.emit('catch',e);
        }else if(dx< -mailTime){
          this.unread++;e.out='unread';this.emit('skip',e);
        }
      }else if(this.spell&&this.p.effect===0&&dx<reach){
        this.uses++;e.out='star';this.emit('star',e);
      }else if(encounter(this,e,dx)){
        if(e.kind==='c'&&this.dashing){
          e.out='broken';this.emit('break',e);
        }else if(this.spell&&this.p.effect===1){
          this.uses++;e.out='peace';this.emit('peace',e);
        }else{
          this.hits++;
          if(this.rescues){
            this.rescues--;e.out='rescue';this.emit('rescue',e);
          }else{
            this.firstMiss??={x:dx,y:this.height,at:e.at};
            this.life--;this.flash=.75;e.out='hit';this.emit('hit',e);
          }
        }
      }else if(dx<-.5){
        e.out='passed';this.emit('safe',e);
      }
    }
    if(this.life<=0||this.progress>=this.duration){
      this.done=true;
      this.win=this.life>0&&[true,this.unread>=3,this.caught===this.max][this.p.goal];
      this.emit('end');
    }
  }
}

// Use a real run to check for unwinnable combinations of giants, lives and
// jump height before an author signs a gift. No separate difficulty model.
export function canCross(p){
  const run=new Crossing(p,{step:true});
  while(!run.done){
    run.tick(40);
    if(run.done)break;
    const e=run.next;
    // An unavoidable hit can still be survived with a cat or enough hearts.
    if(!run.action(moveFor(run,e)||'pass'))return false;
  }
  return run.win;
}
