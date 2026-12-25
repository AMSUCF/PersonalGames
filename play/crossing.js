// The workshop and the full game share one clock, jump curve and contact test.
import {legacyCourse,saves,spared,clamp} from './project.js';
export const airtime=1.48;
export const recharge=5.7;
export const mailTime=.28;
export const envelopeY=60;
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
  get lead(){return takeoff(this.p,this.next?.big)}
  get airborne(){return this.air>=0&&this.air<airtime}
  action(action){
    if(this.done)return false;
    if(action==='jump'){
      if(this.airborne)return false;
      this.air=0;
    }else if(action==='spell'){
      if(this.cool>0)return false;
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
    if(this.step&&e&&!e.offered&&e.at-this.time<=this.lead+dt){
      dt=Math.max(0,e.at-this.lead-this.time);
      e.offered=this.waiting=true;
      this.emit('offer',e);
    }
    this.time+=dt;
    this.cool=Math.max(0,this.cool-dt);this.spell=Math.max(0,this.spell-dt);
    this.flash=Math.max(0,this.flash-dt);
    if(this.airborne){
      this.air+=dt;
      this.height=height(this.p.arc,this.p.apex,this.air);
      if(!this.airborne)this.emit('land');
    }
    if(e){
      const dx=e.at-this.time;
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
      }else if(contact(dx,this.height,this.p.hull,e.big)){
        if(this.spell&&this.p.effect===1){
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
    if(this.life<=0||this.time>=this.duration){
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
    if(e.big&&!run.cool&&p.effect!==2)run.action('spell');
    else if(e.mail&&p.goal===1)run.action('pass');
    else run.action('jump');
  }
  return run.win;
}
