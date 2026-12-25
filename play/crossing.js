// Time and height in the jump editor are the coordinates of the running
// game. A second occupies more pixels on a large monitor than on a phone.
import {spared} from './project.js';
export const airtime=1.48;
export const castTime=2.58;
export const recharge=5.7;
export const mailTime=0.28;
export const envelopeY=60;
export const totalMail=6;

export function height(arc,apex,age){
  const u=age/airtime,peak=apex/100;
  if(u<0||u>1)return 0;
  const d=(u-peak)/(u<=peak?peak:1-peak);
  return arc*(1-d*d);
}
// Half-width of the combined collision area in seconds, then its height.
export const bounds=hull=>hull?{time:.275,rise:22}:{time:.45,rise:32};
export function contact(seconds,y,hull){
  const area=bounds(hull);
  return Math.abs(seconds)<area.time&&y<area.rise;
}
// The high part of an asymmetric tween is not centred on its apex.
// Offer a step halfway between the up- and down-crossings of the box.
export function takeoff({arc,apex,hull}){
  const span=Math.sqrt(1-bounds(hull).rise/arc);
  return airtime*((1-span)*apex/100+span/2);
}
export const collect=(seconds,y)=>Math.abs(seconds)<mailTime&&y>=envelopeY-26;
// A regression test the little agent can actually run. The same test and
// contact function are used in the slow-motion view and on every simulation tick.
export function probe(hull){
  const checks=[[.43,0,false],[0,28,false],[0,0,true]];
  return checks.map(([x,y,expected])=>({x,y,expected,hit:contact(x,y,hull)}));
}

// Instances are far enough apart to play any legal Flash tween, including
// the shallowest one. Distance along the course is a clock we can stop.
const events=[
  [2.9,1],[5.35,0],[7.6,1],[9.98,0],
  [12.13,0],[14.55,1],[17.04,0],[19.16,1],
  [21.4,0],[23.48,0],[25.65,1],[28.1,0],
  [30.25,0],[32.47,1],[34.73,0]
];
export class Crossing{
  constructor(project,{trial=false,step=false,emit=()=>{}}={}){
    this.p=project;
    this.trial=trial;
    this.step=step;
    this.lead=takeoff(project);
    this.emit=emit;
    this.duration=trial?11.35:37.6;
    this.events=events.filter(([t])=>t<this.duration).map(([at,mail],i)=>({at,mail,id:i}));
    this.max=this.events.filter(e=>e.mail).length;
    this.time=0;this.air=-10;this.height=0;this.cool=0;this.spell=0;
    this.waiting=false;this.life=3;this.saved=false;this.flash=0;
    this.caught=0;this.unread=0;this.hits=0;this.changed=0;
    this.done=false;this.win=false;this.firstMiss=null;
  }
  get next(){return this.events.find(e=>!e.out)}
  get airborne(){return this.air>=0&&this.air<airtime}
  action(action){
    if(this.done)return false;
    if(action==='jump'){
      if(this.airborne)return false;
      this.air=0;
    }else if(action==='spell'){
      if(this.cool>0)return false;
      this.cool=recharge;this.spell=castTime;
    }else if(action!=='pass'||!this.waiting)return false;
    this.waiting=false;this.emit(action);return true;
  }
  tick(dt){
    // Use small steps for fast fingers, slower machines and the test runner.
    while(dt>0&&!this.done&&!this.waiting){
      const step=Math.min(dt,1/100);
      this.advance(step);dt-=step;
    }
  }
  advance(dt){
    this.time+=dt;
    const e=this.next;
    if(this.step&&e&&!e.offered&&e.at-this.time<this.lead){
      e.offered=this.waiting=true;
      this.emit('offer',e);
    }
    this.cool=Math.max(0,this.cool-dt);this.spell=Math.max(0,this.spell-dt);
    this.flash=Math.max(0,this.flash-dt);
    if(this.airborne){
      this.air+=dt;
      this.height=height(this.p.arc,this.p.apex,this.air);
      if(!this.airborne)this.emit('land');
    }
    if(e){
      const dx=e.at-this.time;
      if(e.mail){
        if(collect(dx,this.height)||(this.spell&&this.p.effect===2&&dx<1.25)){
          this.caught++;e.out='caught';this.emit('catch',e);
        }else if(dx< -mailTime){
          this.unread++;e.out='unread';this.emit('skip',e);
        }
      }else if(this.spell&&this.p.effect===0&&dx<1.15){
        this.changed++;e.out='star';this.emit('star',e);
      }else if(contact(dx,this.height,this.p.hull)){
        if(this.spell&&this.p.effect===1){
          e.out='peace';this.emit('peace',e);
        }else{
          this.firstMiss??={x:dx,y:this.height,at:e.at};
          this.hits++;this.life--;this.flash=.75;e.out='hit';
          if(!this.life&&spared(this.p,3)&&!this.saved){
            this.life=1;this.saved=true;this.emit('rescue',e);
          }else this.emit('hit',e);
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
