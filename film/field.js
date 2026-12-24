// A quiet field behind the fragments of code. Measured in world space.
import * as T from '../js/vendor/three.module.js';
import {blocks,group,plane,surface} from './shared.js';
import {skyDust} from './radiance.js';

export const mint='#61ffd5',blue='#77baff',gold='#ffcc6a',coral='#ff6575',lilac='#bd99ff',cream='#fff6e5';
export const colors=[mint,cream,coral,gold,blue,lilac,'#f383cc'];
export const mix=T.MathUtils.lerp;

export function space(hue='#1e1d4c',edge='#04040f',count=2550){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,16/9,.1,1300);
  camera.position.z=100;
  scene.background=surface(960,540,c=>{
    const g=c.createRadialGradient(455,280,4,475,260,515);
    g.addColorStop(0,hue);g.addColorStop(1,edge);
    c.fillStyle=g;c.fillRect(0,0,960,540);
  });
  const stars=skyDust(scene,count,[570,380,320],42,['#888ee2','#62b8ff','#fad0a9']);
  const world=group(scene);
  return {scene,camera,world,stars,drift(t){
    stars.rotation.set(.02*t,Math.sin(.14*t)*.28,.009*t);
    stars.position.z=-150+t*1.2;
  }};
}
export function text(parent,words,size,x=0,y=0,z=0,color=cream,font='Pixelify Sans'){
  const width=Math.ceil(120*words.length)+80;
  const map=surface(width,158,c=>{
    c.font='120px "'+font+'"';c.fillStyle=color;c.textBaseline='middle';c.textAlign='center';
    c.fillText(words,width/2,82);
  });
  return plane(parent,size*width/120,size*158/120,map,x,y,z);
}
export function sprite(parent,art,palette,size=1,thickness=1){
  const m=group(parent),b=blocks(m);
  art.forEach((row,j)=>[...row].forEach((ch,i)=>{
    if(palette[ch])b((i-row.length/2+.5)*size,(art.length/2-j-.5)*size,0,size*1.005,size*1.005,thickness,palette[ch]);
  }));
  b.finish();return m;
}
