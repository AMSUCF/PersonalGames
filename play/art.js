// Low-resolution drawing primitives. All coordinates are in art pixels.
import {eachPixel} from './project.js';
export const TAU=Math.PI*2;
export const {sin,cos,round,floor,abs}=Math;
export const mix=(a,b,x)=>a+(b-a)*x;
export function rng(n){
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}
export function canvas(w,h){
  const el=document.createElement('canvas');
  el.width=w;el.height=h;
  const c=el.getContext('2d');
  c.imageSmoothingEnabled=false;
  return c;
}
export function box(c,color,x,y,w=1,h=1){
  c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
}
export function line(c,color,x,y,x1,y1,w=1){
  const n=Math.max(abs(x1-x),abs(y1-y),1);
  c.fillStyle=color;
  for(let i=0;i<=n;i++){
    c.fillRect(round(mix(x,x1,i/n)),round(mix(y,y1,i/n)),w,w);
  }
}
export function oval(c,color,x,y,rx,ry=rx){
  c.fillStyle=color;
  for(let j=-floor(ry);j<=ry;j++){
    const w=round(rx*Math.sqrt(1-j*j/(ry*ry||1)));
    c.fillRect(round(x)-w,round(y)+j,2*w+1,1);
  }
}
export function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
export function wash(c,w,h,colors,y=0){
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((ink,i)=>g.addColorStop(i/(colors.length-1),ink));
  c.fillStyle=g;c.fillRect(0,y,w,h);
}
export function star(c,x,y,col='#fff0b5',k=1){
  box(c,col,x-k,y,1+2*k,1);
  box(c,col,x,y-2*k,1,4*k+1);
  if(k>1)box(c,col,x-1,y-1,3,3);
}
export function pixel(c,hex,x,y,color,k=1){
  eachPixel(hex,(u,v)=>box(c,color,x+u*k,y+v*k,k,k));
}
export function sprite(c,rows,key,x,y,k=1){
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++)if(key[row[i]])box(c,key[row[i]],x+i*k,y+j*k,k,k);
  });
}
export function label(c,value,x,y,ink='#fff2c6',size=10,align='center',family='Pixel',maxWidth){
  c.fillStyle=ink;c.font=size+'px '+family+', monospace';c.textAlign=align;c.textBaseline='middle';
  c.fillText(value,round(x),round(y),maxWidth);
}
export function heart(c,x,y,k=1,off=false){
  sprite(c,['.##..##.','########','########','.######.','..####..','...##...'],
    {'#':off?'#706280':'#ff506a'},x,y,k);
  if(!off)box(c,'#ffe7a2',x+k,y+k,k,k);
}

const envelopes=[];
export function letter(c,x,y,k=1,hue=0){
  if(!envelopes[hue]){
    const sheet=canvas(15,11);
    paintMail(sheet,hue);
    envelopes[hue]=sheet.canvas;
  }
  c.drawImage(envelopes[hue],round(x-7*k),round(y-5*k),round(15*k),round(11*k));
}
function paintMail(c,hue){
  const pal=[['#562447','#e44a5c','#ffb073','#fff5cb','#ffe191'],
    ['#1a1336','#e62c63','#fe6a74','#ff8266','#fa4b62'],
    ['#392347','#be743a','#fff5a4','#fffce0','#ffdc55']][hue];
  sprite(c,[
    '.kkkkkkkkkkkkk.',
    'kywwwwwwwwwwwyk',
    'kwrywwwwwwwyrwk',
    'kwwyrwwwwwrywwk',
    'kwwwyrrrrrywwwk',
    'kwwwyrwrwrywwwk',
    'kwwyyrrrrryywwk',
    'kwyywerrreeyywk',
    'kyywwwwrwwweyyk',
    'keeeeeeeeeeeeek',
    '.kkkkkkkkkkkkk.'
  ],{k:pal[0],r:pal[1],y:pal[2],w:pal[3],e:pal[4]},0,0,1);
}

export function cat(c,x,y,id=0,t=0,k=1){
  const [fur,shade,light]=[
    ['#ff9748','#cc5450','#ffefb5'],['#433359','#2b2348','#ffe6b4'],['#ffefd6','#e9a28a','#fffaf0']
  ][Math.max(0,id)];
  const key={k:'#201532',f:fur,s:shade,l:light,r:'#fe5b75',b:'#ffdc76'};
  const tail=sin(5*t)>0;
  const closed=t%4>3.8;
  sprite(c,[
    '.k.......k.....',
    '.kk.....kk.....',
    '.kfkkkksfk.....',
    'kfffsfsfffk....',
    'kfffffffffk....',
    closed?'kfkkflfkkfk....':'kffkflfkffk....',
    closed?'kffflllfffk....':'kffklllkffk....',
    'ksfllrllfsk....',
    '.ksslllfsk.....',
    '..krrbrrfk.....',
    '..kfllffsfk...k',
    '..kfllffsfk..kf',
    '..kfllsfssk..kf',
    '..kfllsfsskkfs.',
    '..kllkkllfssk..'
  ],key,x-5*k,y-14*k,k);
  box(c,fur,x+9*k,y-5*k,k,k);
  box(c,shade,x+(tail?8:9)*k,y-6*k,k,k);
}

// A repeatable Logo procedure. The turtle returns to the origin after
// each square and turns there. The same path makes the seal and spell.
export function points(turn,n,len=1){
  const result=[[0,0]];
  for(let j=0;j<n;j++){
    const a=j*turn*TAU/360-TAU/8;
    const x=cos(a)*len,y=sin(a)*len;
    result.push([x,y],[x-y,y+x],[-y,x],[0,0]);
  }
  return result;
}
export function seal(c,x,y,r,p,color='#ffd274',a=0){
  const path=points(p.turn,p.repeat,r*.7071);
  c.save();c.translate(x,y);c.rotate(a);
  c.beginPath();c.moveTo(0,0);
  for(const [u,v] of path)c.lineTo(u,v);
  c.lineWidth=Math.max(.5,r*.028);c.strokeStyle=color;c.stroke();c.restore();
}
