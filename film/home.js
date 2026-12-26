import * as T from '../js/vendor/three.module.js';
import {random,clamp,ease,group,plane,surface,blocks,heart} from './shared.js';

import {sparks,stroke,flare,skyDust} from './radiance.js';
import {volume} from './books.js';

function sky(c){
  const rand=random(31);
  const wash=c.createLinearGradient(0,0,0,360);
  for(const [k,v] of [[0,'#0b0b29'],[.32,'#27205b'],[.57,'#604097'],[.7,'#cf639d'],[.8,'#ff9672'],[1,'#35184e']]) wash.addColorStop(k,v);
  c.fillStyle=wash;c.fillRect(0,0,640,360);
  function glow(x,y,r,rgb){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,rgb);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  glow(78,185,325,'#120d39f7');glow(463,113,196,'#514abc77');
  for(let i=0;i<480;i++){
    const x=rand()*640|0,y=rand()*250|0;
    c.fillStyle=['#aa9ad580','#ffd9ff99','#a7ccff70','#f6ccab'][i%4];c.fillRect(x,y,1,1);
  }
  // Terraced backlit cloud banks with small detached wisps
  function cloud(x,y,w,h,col){
    const lobes=Array.from({length:14},()=>[rand(),rand()*.14+.04,rand()*.65+.35]);
    for(let i=0;i<w;i+=2){
      const a=i/w;
      const m=Math.max(...lobes.map(([u,b,k])=>k*Math.sqrt(Math.max(0,1-((a-u)/b)**2))))*Math.sin(a*Math.PI);
      const v=Math.round(h*m/2)*2;
      if(!v)continue;
      for(let j=0;j<col.length;j++){
        c.fillStyle=col[j];const z=Math.ceil(v*[1,.84,.55][j]);
        c.fillRect(x+i,y-z,2,z);
      }
    }
    for(let i=0;i<8;i++){
      c.fillStyle=col[i%col.length];
      c.fillRect(x+Math.floor((rand()-.12)*w),y+(rand()*7|0),rand()*w*.32|0,1);
    }
  }
  const lavender=['#9563b8','#7551a2','#5c438e'];
  const pink=['#ffb290','#ef82a1','#c460a0'];
  cloud(519,132,211,52,lavender);cloud(285,180,123,23,lavender);
  cloud(520,213,172,61,pink);cloud(240,238,208,36,pink);
  cloud(-75,246,200,39,['#bf72a5','#8b5298','#714391']);
  cloud(333,82,68,11,['#564c9b','#534799','#4e4292']);
  cloud(555,172,87,11,['#e884aa','#cd73a7','#b866a7']);
  for(let j=0;j<4;j++){
    let n=0;
    for(let x=0;x<640;x+=2){
      n=n*.94+rand()*3-1.5;
      const y= Math.round(276+j*20+12*Math.sin(x*.037+j*3)+5*Math.sin(x*.1+j*2)+n-25*Math.cos(x*.011+j*.6));
      c.fillStyle=['#824581','#573377','#34215a','#211b43'][j];
      c.fillRect(x,y,2,360-y);
      if(j>=2&&rand()>.6){
        const h=rand()*18|0;
        for(let k=0;k<h;k+=3)c.fillRect(x-(k/4|0),y-h+k,1+2*(k/4|0),6);
      }
    }
  }
  const shade=c.createLinearGradient(0,0,350,0);
  shade.addColorStop(0,'#13123078'); shade.addColorStop(.65,'#17133c70'); shade.addColorStop(1,'#19173a00');
  c.fillStyle=shade;c.fillRect(0,0,350,360);
}
function island(parent){
  const rand=random(235), b=blocks(parent);
  const choose=a=>a[Math.floor(rand()*a.length)];
  const grass=['#75b95b','#a3cb52','#94c657','#7fb34f','#91c265'];
  const earth=['#624561','#593848','#855059','#674054','#473449'];
  function flower(x,y,z){
    const h=1.5+rand()*1.9,col=choose(['#ff9bbf','#fff8d6','#ffb42d','#ff6b55','#ffffc9']);
    b(x,y+h*.5,z,.32,h,.32,'#42814d');
    b(x-.3,y+h*.56,z,.78,.48,.35,'#abd336');
    b(x,y+h,z,1.6,.62,.5,col);b(x,y+h,z,.62,1.64,.51,col);
    b(x,y+h,z+.1,.6,.6,.65,'#ffba3e');
  }
  for(let i=-9;i<=9;i++)for(let j=-7;j<=7;j++){
    const r=(Math.abs(i/9)**3+Math.abs(j/7)**3)**(1/3);
    if(r>1+rand()*.06)continue;
    const x=i*3,z=j*3, y=r<.75?0:Math.floor(rand()*2)-1;
    const depth=4+Math.floor(4*(1-r)+rand()*2)*3;
    b(x,y-depth/2-1,z,3.01,depth,3.01,choose(earth));
    b(x,y-2-rand(),z,3.06,2,3.06,choose(['#a9624a','#945245','#713847']));
    b(x,y-1.65,z,3.09,1.5,3.09,choose(['#407647','#3e8646','#527846']));
    const shadow=x> -13&&x<18&&j<4||x>-14&&x<12&&j<6;
    b(x,y-.68,z,3.11,1.36,3.11,shadow?'#52874b':choose(grass));
    if(r>.94&&rand()>.65){
      const k=3+rand()*7|0;
      for(let l=0;l<k;l++)b(x+1.65*Math.sign(i),y-l*1.2-.6,z+1.5*Math.sign(j),1+rand(),1.35,1.15,choose(['#548e45','#317550','#90bc49']));
    }
    if(!shadow&&r>.7){
      for(let k=0;k<3;k++){
        const h=rand()*1.6;
        b(x+rand()*2-1,y+h/2,z+rand()*2-1,.54,h,.54,choose(['#519742','#b5dc54','#f0dc51']));
      }
      if(rand()<.38)flower(x,y,z);
    }
  }
  for(const [x,z,s] of [[-22,-5,.73],[21,-10,1],[24,-6,.52],[-18,-12,.46]]){
    b(x,3,z,2,9,2,'#81503b');
    for(let l=0;l<7;l++){
      const w=(11-l*1.4)*s;
      b(x,4*s+l*2.55*s,z,w,3*s,w,l>4?'#99c946':l%2?'#509953':'#307554');
    }
  }
  for(const [x,z,s] of [[-20,11,1],[-17,13,.62],[20,5,.83]]){
    b(x,s,z,s*1.6,3*s,s*1.6,'#ffeac0');
    b(x,3*s,z,4*s,1.5*s,4*s,'#ef443d');b(x,4*s,z,2.8*s,s,2.8*s,'#fc6540');
    b(x-.7*s,3.2*s,z+2*s,s,.8*s,.1,'#fff3ca');b(x+.9*s,4.5*s,z,s,.1,s,'#fff3ca');
  }
  b.finish();
}

function machine(parent){
  const b=blocks(parent);
  const cream='#ffe1ac',light='#fff1cd',tan='#c78b6a',shadow='#965e54',dark='#382539';
  // Modulated bevels, vents and moulded front of the case
  b(0,1,0,27,2,21,shadow); b(0,2,0,29,2,22,tan);
  b(0,18,-1,30,31,21,cream); b(0,18,-1,31.4,29,20,cream);
  b(0,18,9.6,30.8,30,2,tan);b(0,18,10,31,29.5,2,cream);
  b(0,18,11,30,29,1,light);
  for(let i=0;i<9;i++){
    b(15.74,28,3-i*1.32,.15,5.1,.67,shadow);
    b(15.75,27.7,3-i*1.32,.18,4.6,.32,dark);
    b(15.75,7,3-i*1.32,.15,3,.7,shadow);
    b(0,33.54,-9+i*.73,20,.1,.35,tan);
  }
  b(0,21,11.6,26.8,19.7,.25,tan); b(0,21,11.8,25.8,18.8,.3,shadow);
  b(0,20.95,12,25,18,.3,dark);
  b(0,21,12.2,23,17,.39,'#16233c');b(0,21,12.2,24,15.2,.39,'#16233c');
  b(6.5,7.8,11.55,12.8,1.8,.3,tan);b(6.5,7.9,11.8,12,1,.4,dark);
  b(11.1,6,11.56,2.6,.75,.4,shadow);b(11.1,6.2,11.74,2.4,.65,.4,cream);
  b(-11,7.6,11.57,3.6,3.6,.25,tan);
  for(let i=0;i<4;i++)b(-11,8.64-i*.71,11.8,2.7,.72,.3,['#fc7357','#ffbe37','#64c56c','#529ace'][i]);
  b(-6.6,7.05,11.6,1.4,.85,.44,'#3a8c66');b(-6.7,7.25,11.9,1,.58,.4,'#74ff93');
  b.finish();
  const screen=surface(256,180,c=>{
    const g=c.createRadialGradient(128,90,10,128,90,128);
    g.addColorStop(0,'#ad4271');g.addColorStop(.55,'#422556');g.addColorStop(1,'#15203a');
    c.fillStyle=g;c.fillRect(0,0,256,180);
    c.fillStyle='#fff3';c.fillRect(7,9,3,33);c.fillRect(10,6,23,3);
    for(let i=0;i<180;i+=4){c.fillStyle='#130a2b50';c.fillRect(0,i,256,1)}
  });
  plane(parent,23,16,screen,0,21,12.45);
  const beat=group(parent,0,21,12.7), pixel=blocks(beat);
  heart.forEach((line,y)=>[...line].forEach((p,x)=>{
    if(p==='#')pixel((x-5)*1.22,(4-y)*1.21,0,1.23,1.22,.27,x===2&&y===1||x===1&&y===2?'#fff4de':y>6?'#e92e5d':y>4?'#ff3955':y<2?'#ff8881':'#ff535a');
  }));
  pixel.finish();
  return beat;
}
function keyboard(parent){
  const keys=group(parent,-3,1.25,17.5);
  keys.rotation.x=.13;
  const b=blocks(keys);
  b(0,-.5,0,24,1.6,7,'#a36857');b(0,.12,0,24.4,.9,7.3,'#ffe2ae');b(0,.61,0,23,.18,6,'#995c55');
  for(let row=0;row<4;row++)for(let k=0;k<15;k++){
    if(row===3&&k>3&&k<11)continue;
    const space=row===3&&k===3;
    b(space?-.76:(k-7)*1.51,.98,(row-1.5)*1.46,space?11.8:1.28,.72,1.22,k===0&&row===0?'#fd6e54':row===3||k===14?'#e0af85':'#fff0c6');
  }
  b(17,.1,0,3.5,1.8,5,'#e6b184');b(17,1,0,3.2,.8,4,'#ffebbb');
  b(17,1.45,-1,2.8,.13,1.4,'#c3846e');b.finish();
  const cord=new T.CatmullRomCurve3([[14,1,17],[15,1,14],[18,1,12],[18,.7,9],[14,.7,8]].map(a=>new T.Vector3(...a)));
  parent.add(new T.Mesh(new T.TubeGeometry(cord,28,.26,5,false),new T.MeshBasicMaterial({color:'#694347'})));
}
// A compact, hand-lettered bitmap wordmark
const letters={
  P:[62,63,51,51,63,62,48,48,48],e:[0,0,30,63,51,63,48,63,31],r:[0,0,55,63,56,48,48,48,48],
  s:[0,0,31,63,48,30,3,63,62],o:[0,0,30,63,51,51,51,63,30],n:[0,0,62,63,51,51,51,51,51],
  a:[0,0,30,63,3,31,51,63,31],l:[6,6,6,6,6,6,6,7,3],
  G:[31,63,48,48,55,55,51,63,30],m:[0,0,246,255,219,219,219,219,219],
  '?':[30,63,51,15,14,0,0,12,12]
};
function title(c,closing){
  function line(word,y){
    let x=8;
    for(const ch of word){
      const width=ch==='l'?3:ch==='m'?8:6;
      for(let k=0;k<9;k++)for(let i=0;i<width;i++){
        if(letters[ch][k]&(1<<(width-1-i)))c.fillRect(x+i*16,y+k*16,16,16);
      }
      x+=(width+1)*16;
    }
  }
  for(const [word,y,ink,edge] of [['Personal',8,'#fff6d8','#df9786'],['Games?',190,'#ffcf64','#f17c48']]){
    for(const [depth,col] of [[16,'#25153e'],[12,'#913d53'],[7,edge],[0,ink]]){
      c.fillStyle=col;line(word,y+depth);
    }
  }
  c.fillStyle='#f4eeff';c.font='500 49px Arial, sans-serif';
  if(closing){
    c.fillText('Anastasia Salter',8,453);
    c.fillStyle='#ffd592';c.font='48px Arial, sans-serif';
    c.fillText('anastasiasalter.net',8,525);
    return;
  }
  c.fillText('Distant Coding and the Future',8,449);
  c.fillText('of Procedural Authorship',8,512);
  c.fillStyle='#ff9785';c.fillRect(9,578,63,5);
  c.font='39px "Silkscreen"'; c.fillStyle='#fff0d8';
  c.fillText('Anastasia Salter',99,596);
  c.font='38px Arial, sans-serif';c.fillStyle='#ffe0a4';
  c.fillText('University of Central Florida',99,649);
}
// The cold, unlit side of a planet drifts past the top of the computer.
// Irregular flecks in the ring are a first glimpse of the pen trace.
function eclipse(parent){
  const moon=group(parent,39,6,-102);
  const map=surface(1408,1408,c=>{
    const r=401,rand=random(301);
    c.translate(704,704);
    const g=c.createRadialGradient(0,0,r*.85,0,0,702);
    g.addColorStop(0,'#ffba5a');g.addColorStop(.18,'#ff7a80a2');
    g.addColorStop(.39,'#ff54884b');g.addColorStop(.85,'#d025820e');g.addColorStop(1,'#ec629800');
    c.fillStyle=g;c.fillRect(-704,-704,1408,1408);
    c.save();c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip();
    const s=c.createLinearGradient(-240,-390,130,370);
    s.addColorStop(0,'#ffe297');s.addColorStop(.38,'#ff868b');
    s.addColorStop(.65,'#dd4e94');s.addColorStop(.91,'#633277');s.addColorStop(1,'#573576');
    c.fillStyle=s;c.fillRect(-404,-404,808,808);
    for(let y=-360;y<404;y+=15){
      c.fillStyle='#422468';c.globalAlpha=.08+.18*rand();
      c.fillRect(-402,y,804,1+Math.pow((y+360)/760,2)*13);
    }
    c.globalAlpha=1;
    const dark=c.createLinearGradient(0,-400,0,400);
    dark.addColorStop(0,'#31225e');dark.addColorStop(.6,'#6a3888');dark.addColorStop(1,'#c75c8c');
    c.fillStyle=dark;c.beginPath();c.arc(73,81,446,0,Math.PI*2);c.fill();
    for(let i=0;i<5400;i++){
      const x=rand()*800-400,y=rand()*800-400;
      c.fillStyle=i%2?'#ffa28121':'#6439702f';c.fillRect(x|0,y|0,rand()**6*42+1,2);
    }
    c.restore();
    for(const [d,w,col] of [[401,3,'#ffbe89cc'],[421,1,'#ffddaf99'],[453,1,'#f78a9dbb']]){
      c.beginPath();c.arc(0,0,d,0,Math.PI*2);c.lineWidth=w;c.strokeStyle=col;c.stroke();
    }
  });
  const disc=plane(moon,99,99,map);disc.renderOrder=-9;
  const belt=group(moon);
  belt.rotation.z=.41;belt.rotation.x=1.29;
  const specks=sparks(belt,2450);
  const rng=random(8);
  for(let i=0;i<2450;i++){
    const a=rng()*Math.PI*2,r=40+7*rng()**2+2*Math.cos(33*i);
    specks.set(i,r*Math.cos(a),r*Math.sin(a),rng()*1.8,.12+rng()**5*.48,['#ffb873','#ffdae3','#c47894'][i%3],rng()*.79+.19);
  }
  specks.mesh.renderOrder=-6;specks.uniforms.fade.value=.62;specks.commit();
  for(const [r,color,width] of [[37,'#ff7c60',.08],[39,'#ffc66e',.37],[40,'#ffd484',.16],[46,'#e279bc',.16]]){
    const orbit=stroke(belt,200,color,width);
    orbit.mesh.renderOrder=-7;orbit.uniforms.alpha.value=.65;
    orbit.trace((a,p)=>p.set(r*Math.cos(a*Math.PI*2),r*Math.sin(a*Math.PI*2),0));
  }
  return (t,drift,down)=>{
    belt.rotation.order='ZXY';
    belt.rotation.z=.31+.14*Math.sin(t*.24);
    belt.rotation.x=1.27+.074*Math.sin(.46*t);
    moon.position.x=39+2*Math.sin(t*.27)-drift*31-down*38;
    moon.position.y=5.2+1.45*Math.sin(.42*t)-down*28;
    disc.rotation.z=t*.034;
  };
}
function afterimage(parent){
  const axis=group(parent);
  const flow=sparks(axis,1680),rand=random(54);
  const seeds=Array.from({length:1680},(_,i)=>{
    const a=rand()*Math.PI*2,r=6+rand()*17;
    return [r*Math.cos(a),rand(),r*Math.sin(a)*.66,.45+rand()*.42,rand(),i%4];
  });
  return t=>{
    seeds.forEach(([x,y,z,s,u,i],j)=>{
      const k=(y+s*t*.44)%1;
      const bend=Math.cos(k*5-3*t);
      flow.set(j,x*(1-k*.32)+bend*k*2,-10-27*k,z+Math.sin(k*3+t)*k*4,
        (.074+u**5*.37)*(1-.55*k),['#ff5a65','#ffac43','#b957ff','#f5cc9e'][i],.88*(1-k)**1.25);
    });
    flow.commit();
  };
}
function handwriting(parent){
  const strands=['#ff7946','#ffb42e','#fff7ce','#ff486d','#ff644e'].map((ink,i)=>
    stroke(parent,200,ink,i===2?.86:.27,{fadeTail:true}));
  const pen=flare(parent,'#ffb267',11,true);
  const glints=sparks(parent,420);
  const point=new T.Vector3();
  function curve(t,i,p){
    const a=t*.94+1.05;
    const h=(i-2)*.66;
    const r=32+6*Math.sin(t*1.36)+h*Math.sin(3*t);
    return p.set(r*Math.cos(a),11*Math.sin(a+.49)+13*Math.cos(1.83*t)+h*Math.cos(t*2.3),r*Math.sin(a));
  }
  return t=>{
    const k=.67*(1-ease(6.8,12,t));
    parent.visible=k>0;
    if(!k)return;
    strands.forEach((m,i)=>m.trace((u,p)=>curve(u,i,p),t-4.4,t,k));
    curve(t,2,pen.position);
    pen.material.opacity=.82*k;
    pen.scale.setScalar(10+4*Math.sin(t*6));
    for(let i=0;i<420;i++){
      const lag=i*1.7854%1;
      const d=lag*.9;
      curve(t-lag*3.41,2,point);
      glints.set(i,point.x+Math.sin(i*54)*d*3,point.y+Math.sin(i*21)*d*4,point.z+Math.cos(i*76)*d*4,
        .1+.31*(i%7)/7,['#ffa947','#fff397','#ff825e'][i%3],(1-lag*.92)*k);
    }
    glints.commit();
  };
}

// The lettering is the material of the film. Its samples enter eight orbits
// at different times, then lock onto the red phosphors inside the machine.
function orbitType(scene,words,beat,closing){
  const src=words.material.map.image;
  const data=src.getContext('2d').getImageData(0,0,src.width,src.height).data;
  const points=[],rnd=random(47);
  for(let y=6;y<src.height;y+=11)for(let x=6;x<src.width;x+=11){
    const base=(x+y*src.width)*4;
    if(data[base+3]<128)continue;
    const seed=rnd();
    points.push([x*.04-36.8,27.2-y*.04,seed,(rnd()-.5)*2,(seed*8)|0,
      data[base+1]>221?'#ffedd5':data[base]>226?'#ffbe36':'#ff7867']);
  }
  const cloud=sparks(scene,points.length);
  const ink=['#ffd964','#fc885f','#ff5868','#ffa976','#e188ff','#70e3ff','#ffeab0','#ffad45'];
  const destination=new T.Vector3();
  const scale=new T.Vector3();
  const {sin,cos,PI}=Math;
  return function lift(t,root){
    const u=closing?20.4-t:t;
    const alpha=ease(5.7,6.58,u)*(1-ease(17.6,19.35,u));
    cloud.mesh.visible=alpha>0;
    if(!cloud.mesh.visible)return;
    beat.getWorldPosition(destination);
    beat.getWorldScale(scale);
    const center=root.position;
    const orbit=6.28*(u-7)/6.3;
    const radius=root.scale.x;
    for(let i=0;i<points.length;i++){
      const [x,y,s,v,j,color]=points[i];
      const a=orbit+j*PI/4+v*.71+.23*sin(j*2.6+v);
      const k=ease(6.3,11.35,u+x*.021+v*.35);
      const h=ease(13.92,18.84,u-v*.59+.138*j);
      const l=Math.sin(PI*k),r=radius*(33+4*sin(j+a*1.4)+s*5);
      const xx=center.x+cos(a)*r, yy=center.y+(.46*sin(a+.4)+.25*cos(j*3.35+u))*r+v*1.52;
      const zz=center.z+sin(a)*r;
      const dx=destination.x+(s-.5)*4.5*scale.x,dy=destination.y+v*1.36*scale.y;
      const x1=x+words.position.x,y1=y+words.position.y;
      const X=x1+(xx-x1)*k,Y=y1+(yy-y1)*k+l*(14*sin(2*j+.68*u+v*.3)+v*3);
      const z1=82+(zz-82)*k;
      const size=(.25+.27*cos(i)**4)*radius*(1-.44*h);
      cloud.set(i,X+(dx-X)*h,Y+(dy-Y)*h,z1+(destination.z-z1)*h,size,
        k>.28+i%13*.021?ink[j]:color,alpha*(.9-.64*k)*(1-.84*h));
    }
    cloud.commit();
  };
}

// The returning machine keeps a souvenir from Rue Saint-Paul. The hat takes
// the same orbit as the title dust and bounces once on the top of the case.
function souvenir(pc){
  const hat=group(pc),b=blocks(hat);
  const {sin,cos,sqrt,PI}=Math;
  const flight=new T.CatmullRomCurve3([
    [-98,-8,14],[-52,8,24],[-38,30,27],[-23,39,19],[-13,39,9],[-3.7,34.3,1]
  ].map(a=>new T.Vector3(...a)),false,'catmullrom',.62);
  const straw=['#eeb150','#ffda6f','#ffca5a','#fac966','#ffe28b'];
  function ring(y,r,depth,ink,h,curve=0){
    for(let j=-depth;j<=depth;j++){
      const x=Math.round(sqrt(1-(j/(depth+.68))**2)*r*2)*.5;
      b(0,y+curve*j*j,j,2*x,h,1.03,typeof ink==='string'?ink:ink[(j+depth)%ink.length]);
    }
  }
  ring(.25,10.9,8,'#bc632d',.66,.004);
  ring(.72,11.4,8,straw,.71,.005);
  ring(1.66,7.63,6,'#45253a',1.4);
  ring(2.41,7.56,6,'#281832',.58);
  for(let i=0;i<5;i++)ring(3.04+.74*i,7.45-.24*i,6,i===4?'#ffe397':straw,.77);
  const pin=group(hat,1.1,2.11,6.84);
  const heartPin=blocks(pin);
  heart.forEach((row,j)=>[...row].forEach((mark,i)=>{
    if(mark==='#')heartPin(.281*(i-5),.28*(4-j),0,.29,.29,.36,j>4?'#dd1b45':j===1&&i===2?'#ffefc9':'#ff4357');
  }));
  heartPin.finish();b.finish();
  const shadow=plane(pc,24,18,surface(192,192,c=>{
    const g=c.createRadialGradient(96,96,28,96,96,96);
    g.addColorStop(0,'#4f162775');g.addColorStop(1,'#6b283100');c.fillStyle=g;c.fillRect(0,0,192,192);
  }),-3.5,33.62,0);
  shadow.rotation.x=-PI/2;
  const tail=Array.from({length:3},(_,i)=>stroke(pc,87,['#fffbbc','#ffa35b','#ff6882'][i],.31,{fadeTail:true}));
  const star=flare(pin,'#ffc137',8,true);
  star.position.set(0,0,.34);
  const dust=sparks(pc,397),rand=random(253);
  const burst=Array.from({length:397},()=>[rand(),rand(),rand(),rand()]);
  return t=>{
    const arrival=9.98;
    const u=ease(3.54,arrival,t);
    hat.visible=u>0;
    shadow.visible=t>7.74;
    flight.getPoint(u,hat.position);
    const bounce=sin(PI*ease(arrival,arrival+1.31,t));
    hat.position.y+=2.73*bounce;
    hat.rotation.set(.52*(1-u)*sin(t*2.7)-.11*bounce,
      2*PI*u+.19,.58*(1-u)*cos(7.8*u)+.083*bounce);
    hat.scale.setScalar(.57+.43*u);
    shadow.material.opacity=ease(7.74,9.98,t)*(1-.63*bounce);
    star.material.opacity=.84*sin(PI*ease(9.88,11.38,t));
    tail.forEach((r,i)=>r.trace((v,p)=>{
      const f=ease(3.54,arrival,v);
      flight.getPoint(f,p);
      p.y+=i-1;p.z-=3.5;return p;
    },t-1.11,t,.84*ease(3.75,5.75,t)*(1-ease(8.67,9.88,t))));
    const k=clamp((t-arrival)/2.72);
    dust.mesh.visible=k>0&&k<1;
    if(!dust.mesh.visible)return;
    burst.forEach(([a,b,c,d],i)=>{
      const r=k*(12+b*23)+6;
      dust.set(i,-3.67+r*cos(a*2*PI),34+sin(k*PI)*(2.7+9*d)-k*k*(18*c+4.7),1+r*sin(a*2*PI),
        .17+.41*b,[0xff5771,0xffeb7a,0x6affe1,0xffa52c][i%4],sin(PI*k)**.65);
    });
    dust.commit();
  };
}

// The title breaks into filaments. Three volumes emerge along those same
// orbits, then the red jacket drops into the phosphor heart on the monitor.
async function library(scene,beat){
  const books=await Promise.all(['quest','outsider','undertale'].map(id=>volume(scene,id)));
  const target=new T.Vector3();
  return (t,width)=>{
    beat.getWorldPosition(target);
    // As the player opens its widescreen matte on a phone, widen the
    // orbits continuously and leave a clear margin for the outer jackets.
    const {sin,cos,PI}=Math, fit=Math.min(1,width/160);
    books.forEach((book,i)=>{
      const side=[-1,1,0][i],age=t-[7.86,10.31,14.07][i];
      const rise=ease(0,1.97,age),fall=ease(16.19+i*.83,18.42+i*.84,t);
      const arc=sin(PI*rise),crest=sin(PI*fall);
      const span=side*(47+3.7*cos(age*1.04));
      const x=(span+side*(13*arc+8*crest)+2*sin(age))*fit;
      const y=(side?6+side*5:7)+3.3*sin(age*1.52)-38*(1-rise)+arc*21+crest*14;
      const height=(side?46:54)*(1+.085*cos(age*1.5))*(rise+.14*arc)*(1-fall);
      book(age, x+(target.x-x)*fall, y+(target.y-y)*fall, 93+i*12+28*rise,
        height*Math.max(.65,fit),-.17+.14*sin(age*1.3)+.53*crest,
        (side||1)*(-1.68*(1-rise)+.3*fall)-.12+.28*cos(age*1.38),
        -side*.13+.088*sin(1.84*age)+(side||1)*(arc*.43-crest*.67));
    });
  };
}

export async function home(closing=false){
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-80,80,45,-45,.1,700);
  camera.position.z=300;
  scene.background=surface(640,360,sky,true);
  const root=group(scene),model=group(root,0,-11,0);
  const halo=eclipse(scene);
  const fountain=afterimage(model);
  const track=handwriting(group(root));
  const starlight=skyDust(scene,580,[208,128,60],189);
  starlight.position.z=-56;
  starlight.renderOrder=-3;
  island(model);keyboard(model);
  const pc=group(model,0,0,-3),beat=machine(pc);
  const token=closing?souvenir(pc):null;
  const words=plane(scene,73.6,54.4,surface(1840,1360,c=>{c.scale(2,2);title(c,closing)}),-30,1,80);
  words.renderOrder=8;
  const lift=orbitType(scene,words,beat,closing);
  const read=closing?null:await library(scene,beat);
  let lastTime=0;
  const sparkle=surface(13,13,c=>{
    c.fillStyle='#ffe288';c.fillRect(6,0,1,13);c.fillRect(0,6,13,1);c.fillRect(5,3,3,7);c.fillRect(3,5,7,3);
    c.fillStyle='#fffbd6';c.fillRect(5,5,3,3);
  },true);
  const stars=[[-71,19,3],[-36,33,2],[5,23,3],[11,32,2.4],[9,-6,2],[60,28,2],[70,12,3.6],[68,-15,2],[-2,2,3.6],[-58,-29,2],[28,-31,3],[-2,-29,1.6]];
  const twinkles=stars.map(([x,y,w])=>plane(scene,w,w,sparkle,x,y,70));
  const rand=random(9), debris=Array.from({length:16},(_,i)=>{
    const obj=group(root),b=blocks(obj),k=rand()*1.7+.45;
    b(0,0,0,k,k,k,['#ffae5c','#84d773','#ff7870','#9e8afb'][i%4]);b.finish();
    return [obj,(i%2?-1:1)*(27+rand()*7),rand()*39-24,rand()*20-10];
  });
  return {scene,camera,frame(aspect){
    const portrait=aspect<1.02;
    const w=portrait?Math.max(91,154*aspect):Math.max(160,90*aspect);
    const h=w/aspect;
    Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
    camera.updateProjectionMatrix();
    halo(closing?21.8-lastTime:lastTime,closing?1-ease(4,13,lastTime):ease(5.8,13.4,lastTime),portrait?words.material.opacity:0);

    if(portrait){
      const show=words.material.opacity;
      words.position.set(2,Math.min(h*.23,40),80);
      root.position.x*=1-show;
      root.position.y-=28*show;
      root.scale.multiplyScalar(1-.15*show);
      twinkles.forEach(p=>p.visible=Math.abs(p.position.x)>32);
    }else twinkles.forEach(p=>p.visible=true);
    lift(lastTime,root);
    read?.(lastTime,w);
  },update(t){
    const drift=closing?1-ease(4,13,t):ease(5.8,13.4,t);
    const zoom=closing?1-ease(-1,5,t):ease(16,24,t);
    const clock=closing?21.8-t:t;
    lastTime=t;
    starlight.rotation.z=clock*.013;
    fountain(t);
    track(clock);
    token?.(t);
    root.position.set(36.8-drift*35,-1.2+Math.sin(t*1.1)*.78-zoom*30,0);
    root.rotation.order='XYZ';
    root.rotation.x=.286+.092*Math.sin(clock*.41)+.205*drift-.44*zoom;
    root.rotation.y=-.46+.11*Math.sin(clock*.55)+drift*.78-zoom*.32;
    root.rotation.z=.077*Math.sin(clock*.62)*drift*(1-zoom);
    root.scale.setScalar(1+.18*drift+zoom*3.4);
    beat.scale.setScalar(1+Math.pow(Math.max(0,Math.sin(t*3.8)),6)*.1);
    words.material.opacity=1-ease(6.07,7.64,closing?20.4-t:t);
    words.position.set(-30,1,80);
    twinkles.forEach((p,i)=>{p.scale.setScalar(.74+.26*Math.sin(2.8*t+i*5));p.material.opacity=(1-zoom)*(.85+.15*Math.cos(i+t*4));});
    debris.forEach(([obj,x,y,z],i)=>{
      obj.position.set(x,y+1.2*Math.sin(t+i),z);
      obj.rotation.set(.2*t+i,t*.3+i*6,.2*i+t*.2);
    });
  }};
}
