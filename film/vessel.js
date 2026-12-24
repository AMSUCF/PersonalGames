// Identical geometry in the sketches, the running game and the collider test.
import * as T from '../js/vendor/three.module.js';
import {blocks} from './shared.js';

const gold=0xffb522, cream=0xfff4ca, ink=0x282042, red=0xff304c;

export function hull(b){
  b(0x9e3e42,0,-.32,0,3.35,.7,1.36);
  b(0xe76330,0,.04,0,3.95,.41,1.7);
  b(gold,0,.39,0,4.19,.49,1.75);
  b(0xffdf38,0,.74,0,3.82,.34,1.57);
  b(0xffed70,0,.98,0,3.17,.21,1.37);
  b(0xf18818,-.23,1.29,0,1.85,.56,1.1);
  b(gold,-.23,1.45,0,1.85,.33,1.16);
  b(0xffe938,-.23,1.69,0,1.61,.18,1.02);
  for(const x of [-1.3,-.41,.48,1.37]){
    b(0xb74327,x,.57,.86,.56,.56,.14);
    b(ink,x,.59,.94,.48,.48,.11);
    b(0x4adfff,x,.6,1,.34,.34,.06);
    b(cream,x-.071,.67,1.04,.13,.13,.02);
  }
  b(ink,.7,1.37,0,.08,.49,1.06);
  b(0x28d4f3,.76,1.37,0,.08,.32,.85);
  b(ink,-.23,1.37,.58,1.57,.39,.1);
  b(0x38d3e2,-.23,1.37,.64,1.47,.28,.05);
  b(cream,-.59,1.42,.68,.36,.1,.04);
  b(ink,-.27,1.38,.71,.08,.35,.08);
  b(ink,-.46,2.08,0,.31,.72,.31);
  b(cream,-.46,2.18,0,.32,.18,.32);
  b(ink,-.28,2.52,0,.67,.29,.33);
  b(red,.095,2.52,0,.21,.42,.44);
  b(cream,.22,2.52,0,.075,.31,.31);
  b(ink,-1.52,1.65,0,.07,1.24,.07);
  b(red,-1.86,2.02,0,.63,.38,.08);
  b(red,-2.32,1.92,0,.31,.29,.08);
  b(cream,-1.88,2.02,.06,.14,.14,.07);
  b(ink,-2.15,.35,0,.31,.2,.2);
  b(red,-2.31,.4,0,.19,1,.2);
}

export function mailpiece(m){
  m(0xf76a56,0,0,0,1.68,1.11,.15); m(cream,0,0,.08,1.56,.99,.13);
  for(let i=0;i<8;i++)for(const sign of [-1,1]){
    m(0xe27a5b,sign*(.71-i*.094),.42-i*.069,.16,.115,.1,.06);
  }
  m(red,0,-.08,.23,.29,.28,.11); m(0xff958a,-.055,-.025,.292,.09,.09,.03);
}

export function model(parent,build){
  const parts=blocks(parent);
  build((c,x,y,z,w,h=w,d=w)=>parts(x,y,z,w,h,d,c));
  const craft=parts.finish();
  craft.frustumCulled=false;
  return craft;
}

// Assemble the very same pieces in the air, from scattered type. Reverse the
// operation to inspect the game and play it in slow motion.
export function foundry(parent,build=hull){
  const figure=model(parent,build);
  const base=figure.instanceMatrix.array.slice(),m=figure.instanceMatrix.array;
  function form(time){
    for(let j=0,k=0;j<figure.count;j++,k+=16){
      const u=T.MathUtils.smoothstep(time,j*.63/figure.count,.35+j*.63/figure.count);
      const a=j*2.4+time*4.8,r=(1-u)*(8+3*Math.cos(j));
      m[k]=base[k]*u;m[k+5]=base[k+5]*u;m[k+10]=base[k+10]*u;
      m[k+12]=base[k+12]+r*Math.cos(a);
      m[k+13]=base[k+13]+r*Math.sin(a)*.52+3.2*(1-u);
      m[k+14]=base[k+14]+r*Math.sin(a)*.92;
    }
    figure.instanceMatrix.needsUpdate=true;
    figure.visible=time>0;
  }
  return {figure,form};
}
