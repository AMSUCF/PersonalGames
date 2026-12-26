// Each creature has one drawing for the editor, the sea and its wave tile.
// Art is painted at integer resolution before it is tilted or scaled.
import {box,oval,line,glow,star,cat,pixel,sin,cos,round,abs,mix,TAU,letter,heart} from './art.js';
import {stamp,giant,monster,foam} from './sea.js';
import {isEel,palettes,spared,clamp} from './project.js';
import {diveDepth} from './crossing.js';

const ink='#191333',white='#fffbd4',gold='#ffdf55',rose='#fe6577';
export function swatch(c,kind){
  c.clearRect(0,0,46,40);c.imageSmoothingEnabled=false;
  if(kind==='m')letter(c,23,20,2.28,2);
  else if(kind==='h')heart(c,7,8,4);
  else creatureTile(c,kind);
}
function eye(c,x,y,shut=false,left=false){
  if(shut){
    line(c,ink,x-3,y-1,x-1,y+1,2);line(c,ink,x,y+1,x+2,y-1,2);
    return;
  }
  oval(c,ink,x,y,4,5);oval(c,white,x,y,3,4);
  oval(c,ink,x-Number(left),y,2,3);box(c,'#ffffff',x-2,y-2,2,2);
}

// A spotted ray. The wings fold around a fixed leading edge. The tip
// lags the body, the tail trails in a more pronounced wave.
function ray(c,t,calm){
  const deep=calm?'#6340b0':'#154991',teal=calm?'#b58bfb':'#08a2cd',aqua=calm?'#ffcafa':'#50ffef';
  for(let i=0;i<31;i++){
    const y=-3-i*.43+4*sin(t*5-i*.21);
    oval(c,ink,7+i,y,2);oval(c,teal,7+i,y,1);
    if(i===30)star(c,i+7,y-1,aqua,2);
  }
  for(const s of [-1,1]){
    for(let i=35;i>=5;i--){
      const u=i/35;
      const high=round(-2-9*u*u+12*sin(t*5-u*2)*u*u);
      const thick=round(15*(1-u)+2);
      box(c,ink,i*s,high-3,1,thick+4);
      box(c,deep,i*s,high-1,1,thick+1);
      if(i<34)box(c,teal,i*s,high-1,1,round(thick*.71));
      box(c,aqua,i*s,high-1,1,2);
      if(i<29&&i%5===1)box(c,white,i*s,high+2,2,2);
    }
  }
  oval(c,ink,0,1,16,12);oval(c,deep,0,1,14,10);
  oval(c,aqua,0,3,13,8);oval(c,white,-1,6,10,5);
  oval(c,teal,-1,-2,13,7);oval(c,deep,-1,-1,11,5);
  for(const s of [-1,1]){
    eye(c,s*6-1,1,calm||t%4>3.89,true);
    box(c,rose,s*10-2,5,4,2);
    line(c,ink,s*12,2,s*16,8,3);line(c,aqua,s*12,2,s*16,7,2);
    box(c,aqua,s*7,-6,3);
  }
  box(c,ink,-3,7,5);box(c,ink,-2,8,3);
  star(c,0,-6,white,2);
}

// The crab carries a brass shield between two articulated pincers.
function crab(c,t,calm){
  const red=calm?'#cf78b7':'#f95739',rim=calm?'#ffaac3':'#ffa339',dark='#8b2849';
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const x=(16+4*i)*s,y=-7+i+2*sin(6*t+i*2+s);
      line(c,ink,s*9,-7,x,y-3,4);line(c,ink,x,y-3,x+s*2,0,4);
      line(c,red,s*9,-6,x,y-2,2);line(c,rim,x+1,y-1,x+1+s*2,0,2);
    }
    const x=s*24,y=-23-round(3*sin(t*4+s))+(calm?7:0);
    line(c,ink,s*12,-12,x-2,y,5);line(c,red,s*13,-11,x-1,y+1,3);
    const claw=(x,y,w,h)=>{
      oval(c,ink,x,y,w,h);oval(c,dark,x,y,w-1,h-1);
      oval(c,red,x,y-1,w-2,h-2);box(c,rim,x-w*.48,y-h+2,w-2,2);
    };
    claw(x,y,8,7);
    const pinch=round(1.5+sin(t*6)*1.5);
    claw(x+s*(5+pinch),y-6,4,7);
    claw(x-s*(3+pinch),y-5,4,5);
    box(c,white,x+s*(5+pinch)-2,y-10,3,2);
  }
  oval(c,ink,0,-12,17,12);oval(c,dark,0,-12,15,10);
  oval(c,red,0,-14,15,8);box(c,rim,-11,-21,23,3);
  for(const s of [-1,1]){
    line(c,ink,s*6-1,-19,s*7-1,-26,3);
    eye(c,s*7,-23,calm||t%3.9>3.78,true);
    if(!calm)line(c,ink,s*3,-25,s*10,-30,2);
    box(c,white,s*11-1,-18,2);
  }
  for(let i=0;i<17;i++){
    const d=round(11-Math.max(0,i-9)*1.29);
    box(c,ink,-d,-16+i,d*2+1);
    if(i>0&&i<16)box(c,i<3?white:gold,-d+1,-16+i,d*2-1);
    if(i>2&&i<14)box(c,i<6?'#ed9140':'#b04a34',-d+3,-16+i,d*2-5);
  }
  star(c,0,-9,white,2);
}

// A sleeping puffer folds its spines. Once roused it swells, tracks the
// surface disturbance and follows the boat into the air or the water.
function puffer(c,t,awake,calm){
  const top=awake?'#ffaf26':'#d3f64a',mid=awake?'#ff6b28':'#81c736',shade=awake?'#b44544':'#3c7047';
  const wiggle=sin(t*8);
  for(const s of [-1,1]){
    const y=1+s*wiggle*2;
    oval(c,ink,s*13,y,6,5);oval(c,mid,s*14,y,4,4);
    box(c,gold,s*14-3,y-2,6,2);
  }
  if(awake&&!calm)for(let i=0;i<16;i++){
    const a=i*TAU/16+wiggle*.05;
    for(let layer=0;layer<2;layer++)for(let j=layer;j<9;j++){
      const r=21-j,d=1+j*.31-layer;
      oval(c,!layer?ink:j<4?white:gold,cos(a)*r,sin(a)*r,d);
    }
  }
  oval(c,ink,0,0,15,14);oval(c,shade,0,0,14,13);
  oval(c,mid,0,-1,14,12);oval(c,top,0,-3,13,10);
  oval(c,white,0,6,11,6);
  for(const s of [-1,1]){
    for(let i=0;i<3;i++)box(c,shade,s*(2+3*i)-1,-11+i,2,2);
    eye(c,s*6,-1,calm||!awake);
    box(c,rose,s*9-2,3,4,2);
  }
  oval(c,ink,0,4,3,2);oval(c,'#ff9b56',0,4,2,1);box(c,ink,0,4);
  box(c,white,-9,-8,3,2);box(c,white,-6,-10,2,2);
}
function sleepy(c,x,y,k,t){
  c.save();c.translate(round(x),round(y));c.scale(k,k);
  for(let j=0;j<2;j++){
    const u=9+j*8,v=-12-j*10+round(2*sin(t*2+j)),d=3+j*2;
    for(const [color,size] of [[ink,3],[white,1]]){
      box(c,color,u,v,d+1,size);line(c,color,u+d,v,u,v+d,size);box(c,color,u,v+d,d+1,size);
    }
  }
  c.restore();
}

// Electric eels carry a forked fin and a luminous lateral line. A low
// discharge travels along the surface, a high one through the air.
function eel(c,t,calm){
  const violet=calm?'#875abb':'#7538c4',lilac='#d490ff',spark=calm?'#b3f1fd':'#fff66b';
  for(let layer=0;layer<2;layer++)for(let i=42;i>=0;i--){
    const u=i/42,x=-13+i,y=3+sin(t*6-i*.22)*7*u;
    const r=round(8-6*u);
    if(!layer&&i%6===0){
      line(c,ink,x-2,y-r+3,x+2,y-r-5,3);
      line(c,spark,x-1,y-r+3,x+3,y-r-4,1);
    }
    if(!layer)oval(c,ink,x,y,r+1);
    else{
      oval(c,violet,x,y,r);oval(c,lilac,x,y+2,r*.56);
      if(i<41&&i%7<4)box(c,spark,x,y-2,2,2);
    }
  }
  oval(c,ink,-13,0,15,12);oval(c,violet,-13,0,14,10);
  oval(c,lilac,-17,-2,10,7);
  box(c,ink,-30,1,20,7);box(c,violet,-27,8,18,2);
  for(let j=0;j<4;j++){
    box(c,white,-27+4*j,1,2,3);box(c,white,-25+4*j,5,2);
  }
  eye(c,-18,-4,calm,true);
  if(!calm)line(c,ink,-21,-8,-11,-12,2);
  for(let j=0;j<2;j++){
    const x=-9+j*6;
    line(c,ink,x,-7,x+5,-16,3);line(c,spark,x+1,-7,x+6,-15,2);
    box(c,spark,x+4,-15,7,2);
  }
  star(c,-32,3,spark,2);
}

export function beast(c,kind,x,y,k,t,calm=false,awake=true){
  switch(kind){
    case 's':monster(c,x,y,k*1.25,t,calm);break;
    case 'b':giant(c,x,y,k,t,calm);break;
    case 'r':stamp(c,'ray',90,55,41,31,x,y,k,-.04+.07*sin(t*4),v=>ray(v,t,calm));break;
    case 'c':stamp(c,'crab',80,51,40,44,x,y,k,0,v=>crab(v,t,calm));break;
    case 'p':stamp(c,'puffer',52,50,26,25,x,y,k,.05*sin(t*3),v=>puffer(v,t,awake,calm));break;
    default:stamp(c,'eel',80,48,40,25,x,y,k,.045*cos(5*t),v=>eel(v,t,calm));
  }
}

export function creatureTile(c,kind){
  const [size,y]={s:[.86,31],b:[.58,37],r:[.595,23],p:[.81,20],c:[.62,34],e:[.6,24],E:[.6,20]}[kind];
  beast(c,kind,23,y,size,.41);
  if(isEel(kind)){
    const v=kind==='e'?1:-1;
    const j=kind==='e'?36:3;
    for(const dx of [-1,1]){
      line(c,ink,21,j+v,21+dx*4,j-v*3,3);
      line(c,gold,21,j+v,21+dx*4,j-v*3,2);
    }
  }
}


// Rise is measured from the surface, in the same pixels as the boat's
// flight. Attack poses are driven by distance along the course, not FPS.
export function riseAt(e,run){
  const dist=abs(run.remaining(e)),near=clamp((1.1-dist)*1.5,0,1);
  if(e.kind==='p')return e.awake?mix(-8,run.height+8,clamp((run.time-e.woke)*5,0,1)):-9;
  if(e.kind==='r')return 52-31*near+Math.max(0,run.height-12)*near;
  if(isEel(e.kind))return e.kind==='e'?9:39;
  return 0;
}
export function labelHeight(kind){
  return {r:72,b:70,s:37,c:62,p:35,e:38,E:69,m:84,h:84}[kind]||42;
}
function wall(c,t,near){
  c.save();c.globalAlpha=.36+.64*near;
  const w=13+2*sin(5*t);
  for(let j=0;j<4;j++){
    const y=-25-j*19;
    const d=w-2*j;
    const x=-7+3*j;
    line(c,ink,x-d,y,x,y-12,3);line(c,ink,x,y-12,x+d,y,3);
    line(c,'#ff7437',x-d+1,y,x+1,y-12,2);line(c,'#ff7437',x+1,y-12,x+d+1,y,2);
    line(c,gold,x-d+1,y,x+1,y-12);line(c,gold,x+1,y-12,x+d+1,y);
  }
  box(c,'#ff973539',-18,-75,28,96);box(c,'#ffdf6755',-9,-89,12,115);
  c.restore();
}
function bolt(c,dx,t,high){
  const firing=abs(dx)<.23,x0=-27,y0=2,len=firing?129:56;
  const hot=high?'#aff9ff':'#fff68b';
  const charge=clamp((1.2-abs(dx))*1.06,.1,1);
  glow(c,x0,y0,27*charge,'#f8ed78d4');
  if(firing){
    for(let i=0;i<8;i++){
      const y=high?-9*i:4*i;
      box(c,hot+'30',-len-17,y-7,len+80,14);
    }
  }
  for(let i=0;i<len;i+=5){
    const v=q=>round((firing?7:3)*sin(q*7+t*10)*charge+sin(q*1.8-t*4)*4);
    if(!firing&&i%15===5)continue;
    const y=y0+v(i),z=y0+v(i+5);
    line(c,'#5b2698',x0-i,y,x0-i-5,z,firing?5:2);
    line(c,hot,x0-i,y+1,x0-i-5,z+1,firing?3:1);
    if(firing)line(c,'#ffffff',x0-i,y+2,x0-i-5,z+2);
  }
  star(c,x0-2,y0,white,round(charge*3)+1);
}
export function enemy(c,x,water,k,t,e,run){
  const dx=run.remaining(e),kind=e.kind;
  const v=t+e.id;
  const bob=sin(t*4+e.id)*1.4;
  const rise=riseAt(e,run);
  const y=water+k*(bob-rise+(kind==='s'?3:0));
  const near=clamp((1.23-abs(dx))*1.3,0,1);
  c.save();c.translate(round(x),round(y));c.scale(k,k);
  if(kind==='r'){
    oval(c,'#120e5057',0,rise,27,2);
    glow(c,5,0,38,'#24e6ff7d');
    for(let i=0;i<8;i++){
      const u=23+((i*7+t*65)%45);
      box(c,i%2?'#b8fcff':'#1cbfd8',u,-8+i*2,6+i%4*2);
    }
  }else if(isEel(kind)){
    if(dx>-.25)bolt(c,dx,t,kind==='E');
  }else if(kind==='p'){
    if(e.awake)glow(c,0,0,39,'#ff7324b5');
    else if(dx>-.3)sleepy(c,1,0,1,t);
  }else{
    if(kind==='c'&&dx<.97&&dx>-.36)wall(c,t,near);
    if(kind==='s'||kind==='b'){
      // Trailing arms make the lower lane visibly unsafe to dive through.
      const n=kind==='b'?8:4;
      for(let i=0;i<n;i++){
        for(let j=0;j<13;j++){
          const u=(i-(n-1)/2)*6+3*sin(t*4+i*7-j*.44);
          const a=j*2+2*sin(i+t*2);
          box(c,'#39174aae',u-2,a-1,5,3);box(c,j%3?'#cc418eac':'#ff877499',u-1,a,3,2);
        }
      }
    }
  }
  c.restore();
  if(kind!=='r'&&kind!=='p'&&!isEel(kind))foam(c,x,water,16*k,t,1,false);
  const swell=kind!=='p'?1:e.awake?.92+clamp((run.time-e.woke)*3.5,0,1)*.64:.96;
  beast(c,kind,x,y,k*swell,v,false,!!e.awake);
}

// The ship folds into a small diving bell. Keep the passenger, the colors
// of the hull, and the maker's Bitsy drawing visible through the dive.
export function bell(c,x,y,k,t,p,tilt){
  stamp(c,'bell',90,47,49,35,x,y,k,tilt,v=>{
    const silver=!spared(p,6),sun=silver?'#adc9e6':'#fff69d',body=silver?'#63739a':'#ffac21';
    const red=silver?'#394262':'#d73651';
    const glint='#a3fffa';
    box(v,ink,-32,-13,11,8);box(v,red,-33,-12,12,5);
    for(const s of [-1,1]){
      const h=(5+4*sin(t*25))*s;
      oval(v,ink,-32,h-9,3,5);oval(v,sun,-32,h-9,2,3);
    }
    oval(v,ink,2,-13,15,16);oval(v,'#48c6ed',2,-13,13,14);oval(v,'#2d618e',2,-13,11,12);
    box(v,glint,-4,-25,9,2);box(v,white,-7,-23,4,3);
    if(spared(p,3)&&p.cat>=0)cat(v,3,-9,p.cat,t,1);
    else{box(v,glint,-5,-17,5,7);box(v,glint,3,-17,5,7)}
    oval(v,ink,0,-7,27,11);oval(v,red,0,-7,25,9);oval(v,body,0,-9,25,7);
    box(v,sun,-19,-16,38,2);box(v,sun,18,-12,4,2);
    for(const q of [-14,-1,12]){
      oval(v,ink,q,-7,5);oval(v,'#28568f',q,-7,4);oval(v,glint,q-1,-8,2);
      box(v,white,q-2,-10,2);
    }
    if(spared(p,6)&&p.pixels!=='0000000000000000'){
      box(v,ink,-19,-12,10,10);pixel(v,p.pixels,-18,-11,palettes[p.palette][2]);
    }
  });
  for(let i=0;i<13;i++){
    const u=(i*.38+t*.92)%1;
    const x1=x-k*(31+u*39),y1=y-k*(4+u*u*23+6*sin(i*4+t*2));
    oval(c,'#9bf8ffb3',x1,y1,1+u*2);oval(c,'#4c87c1',x1,y1,u*2);box(c,white,x1-1,y1-1);
  }
}
export function wake(c,x,y,surface,k,t,run){
  const depth=clamp(-run.height/diveDepth,0,1);
  c.save();c.translate(round(x),round(y));c.scale(k,k);
  if(depth){
    glow(c,0,-8,48,'#21dfffd4');
    oval(c,'#0b336977',0,-9,33,19);
    for(let j=0;j<10;j++)box(c,'#afffffad',-39+j*8+(j%3)*3,(surface-y)/k+sin(t*7+j)*2,6,2);
    if(depth<.8)foam(c,8,(surface-y)/k,39,t,1,false);
  }
  if(run.dashing){
    const intensity=clamp(Math.min(run.burst*10,(.92-run.burst)*4),0,1);
    c.globalAlpha=intensity;
    glow(c,8,-12,58,'#ffaa2adc');
    for(let i=0;i<19;i++){
      const a=i*21%29-24;
      const u=-13-(t*204+17*i)%64;
      box(c,i%3===0?'#fff3ac':'#fd9b41',u,a,10+i%6*4,i%2+1);
    }
    for(let j=-20;j<21;j++){
      const u=37-abs(j)*.8;
      box(c,'#ff8a39',u,j-11,6);box(c,white,u+2,j-11,3);box(c,gold,u-4,j-11,3);
    }
    star(c,42,-11,white,3);
  }
  c.restore();
}
export function shards(c,x,y,k,a){
  for(let i=0;i<12;i++){
    const u=x+(i%2?1:-1)*k*(4+a*(20+i*6));
    const v=y+k*(-60*a*sin(1.2+i*.171)+80*a*a-14*(i%3));
    const d=5-i%3;
    c.save();c.translate(round(u),round(v));c.rotate(i+a*9);c.scale(k,k);
    box(c,ink,-d,-3,d*2+2,7);box(c,i%2?white:gold,-d+1,-2,d*2,5);
    box(c,rose,-d+1,0,d*2);c.restore();
  }
}
