// Rue Saint-Paul as a miniature stage. The shop and street signs are cut
// from the birthday game. Each guest can wave, jump and throw their hat.
import * as T from '../js/vendor/three.module.js';
import {blocks,group,plane,random,surface,ease,clamp} from './shared.js';
import {matinee,credit} from './portal.js';
import {flare,sparks,stroke} from './radiance.js';
const {sin,cos,PI}=Math,tau=PI*2;
const gold='#ffd081',chocolate='#642e3e',wine='#96334b',snow='#fff0cf',dark='#301d39';
function skyline(scene,rnd){
  scene.background=surface(1024,576,c=>{
    const sky=c.createLinearGradient(0,0,0,480);
    for(const [i,color] of [[0,'#281f50'],[.23,'#965380'],[.39,'#ff7764'],[.58,'#ffc567'],[1,'#8b374c']])
      sky.addColorStop(i,color);
    c.fillStyle=sky;c.fillRect(0,0,1024,576);
    for(let i=0;i<300;i++){
      c.fillStyle=i%2?'#fda27475':'#ffffc98c';c.fillRect(rnd()*1024,rnd()*230,2,2);
    }
    for(let i=0;i<69;i++){
      c.fillStyle=i%2?'#f99a7158':'#fe50803f';
      c.fillRect(rnd()*1024-60,111+rnd()*174,rnd()*165,1+6*rnd());
    }
  },true);
  const b=blocks(scene);
  for(let i=0;i<74;i++){
    const x=(i-36)*4.81,h=10+rnd()**2*21;
    b(x,h*.5-5,-117+rnd()*5,6,h+8,5,i%2?'#ce6962':'#b55c6e');
    if(i%5===0)b(x,h-1,-117,1.46,6,4,'#b55b64');
  }
  b(0,-2,-66,156,3,144,'#245684');
  for(let i=0;i<178;i++)b((rnd()-.5)*124,-.44+rnd()*.12,-38-rnd()*74,rnd()*15,.22,.44,i%4===0?'#ffae61':'#88accc');
  b(0,7,-69,205,.75,4,'#77475b');
  for(let i=-21;i<=21;i++){
    b(i*5,8.55,-69,.35,2.95,2,'#68a398');
    if(i%4===0)b(i*5,3,-69,1.7,8,3,'#4c566a');
  }
  b(0,10,-69,205,.5,2,'#7dc7a8');
  b(0,9.6,-67,205,.19,.44,'#fee2a9');
  b.finish();
  const solar=plane(scene,31,31,surface(128,128,c=>{
    c.beginPath();c.arc(64,64,63,0,tau);c.fillStyle='#fff49f';c.fill();
  },true),13,24,-108);
  solar.material.depthWrite=false;
  const light=flare(scene,'#ff8b30',135);
  light.position.set(13,23,-92);light.material.opacity=.89;
  return t=>{
    light.position.y=solar.position.y=27-1.03*t;
    solar.visible=true;
    light.material.opacity=.81+.075*sin(t*2);
  };
}
function street(scene,map,rnd){
  const b=blocks(scene);
  function sign(x,y,z,w,h,sx,sy,sw,sh){
    const tex=surface(sw,sh,c=>c.drawImage(map.image,sx,sy,sw,sh,0,0,sw,sh),true);
    const s=plane(scene,w,h,tex,x,y,z);
    s.material.transparent=false;s.material.depthWrite=true;
    b(x,y,z-.31,w+.34,h+.39,.48,chocolate);
  }
  // Stage boards and inlaid cobblestones.
  b(0,-1.12,14,185,2,67,'#81505b');
  for(let i=-42;i<=42;i++)for(let j=-8;j<33;j++){
    b(i*2.25+1.13*(j%2),-.12,j*1.58,2.18,.29,1.53,
      new T.Color(['#b87464','#d38867','#b56c64','#e59a74','#bb7370'][Math.floor(5*rnd())]).multiplyScalar(1-.65*ease(8,27,j)));
  }
  b(0,.048,-7,148,.044,1.83,'#efad79');
  b(0,.071,-7,148,.066,.31,snow);
  // A stepped facade and bell tower.
  const x=-34;
  b(x,9.45,-25,34,19,16,'#ddac79');
  for(let j=0;j<9;j++){
    b(x,19.3+j*.91,-25,35-3*j,.99,16,'#fbce8f');
    b(x,19.6+j*.91,-16.74,35-3*j,.46,.7,'#9e5960');
  }
  for(let i=0;i<7;i++)b(x,2+i*2.44,-16.79,34,.15,.76,'#ab6b62');
  for(const d of [-1,1]){
    for(let i=0;i<3;i++)b(x+12*d,6+i*5.24,-16.08,2.6,3.46,.66,chocolate);
    b(x+13*d,21.7,-24,4.7,5.2,10,'#fbd1a0');
    for(let j=0;j<8;j++)b(x+13*d,24.5+j*.57,-24,4.72-j*.58,.66,10,wine);
  }
  b(x,25.1,-19,7,18.5,7,'#dda471');
  b(x,25.2,-15.24,3.66,6,1,chocolate);b(x,24.96,-14.51,1.74,4,1,gold);
  b(x,34.3,-19,8,1.4,8,'#ab6b62');
  for(let j=0;j<10;j++)b(x,35.13+j*.83,-19,7.8-j*.83,.88,6.8-j*.69,'#3c806a');
  b(x,6,-16.13,8,12,2,'#b53742');
  b(x,6,-14.99,6.51,10.88,.63,'#fdc07c');
  b(x,5,-14.57,5.54,10.12,.41,'#82404b');
  b(-15.45,8,-9,1.12,17.68,1.18,'#935751');
  sign(-15.42,16.18,-8.16,14,4.46,452,216,132,40);
  b(-54,14,-20,13,28,22,'#c77871');
  sign(-53.81,18,-8.6,10.8,4.3,136,106,124,42);
  sign(-50.2,8,-8.27,5.6,3.41,206,208,72,44);
  // Storefront, marquee and a striped tangerine awning.
  b(36.7,13.63,-23,34.7,27.26,22,'#ad463f');
  b(36.7,27.81,-23,35.7,1.12,22.65,'#ffc075');
  for(let j=0;j<20;j++)for(let i=0;i<11;i++)b(20+3*i+(j%2),j*1.27+.32,-11.98,2.69,.92,.23,
    j%3===0?'#b44746':'#b65240');
  for(let j=0;j<5;j++){
    const xx=22.84+5.48*j;
    b(xx,6.56,-11.07,5.29,10.85,1.1,chocolate);
    b(xx,6.56,-10.27,4.94,9.98,.68,j%2?'#764450':'#5c3e58');
    b(xx,6.64,-9.88,.22,9.98,.33,gold);
    b(xx,9.07,-9.88,4.94,.31,.36,gold);
    const shade=flare(scene,'#ffaa42',11);shade.position.set(xx,9.83,-9.72);shade.material.opacity=.69;
  }
  for(let i=0;i<16;i++)b(20.78+1.73*i,12.2,-9.02,1.74,.88,7.41,i%2?'#fef2b6':'#f53d3d');
  sign(33.2,16.74,-11.32,26.23,6.96,896,118,212,68);
  sign(50.22,15.47,-11.19,3.5,14.3,1112,98,28,116);
  sign(32.91,23.33,-11.36,15.58,4.86,955,64,149,47);
  for(const s of [-1,1]){
    const x=s*43.7,z=3.31;
    b(x,6.53,z,.47,13,1,dark);b(x,1,z,1.49,2,1.32,dark);
    b(x,13,z,2.27,.51,2.3,dark);
    b(x,14.6,z,1.53,3.25,1.73,'#ffefab');b(x,16.03,z,2.47,.53,2.55,dark);b(x,16.56,z,1.21,.65,1.45,dark);
    const lamp=flare(scene,'#ffac45',17,true);lamp.position.set(x,14.51,z+1);lamp.material.opacity=.8;
  }
  b.finish();
}
function fete(parent,rnd){
  const lantern=blocks(parent);
  const positions=[],glints=sparks(parent,42,{soft:true});
  const colors=['#ff8f5f','#fff6bc','#ffcf58'];
  for(let j=0;j<2;j++){
    const path=stroke(parent,128,'#56243b',.13,{solid:true});
    function point(u,p){
      const x=(u-.5)*132;
      return p.set(x,23.5+j*2.04+9.5*(2*u-1)**2+x*.128*(j?1:-1),-4-j*22);
    }
    path.trace(point);
    for(let i=0;i<21;i++){
      const p=point(i/20,new T.Vector3());
      lantern(p.x,p.y-.18,p.z,.37,.93,.43,chocolate);
      lantern(p.x,p.y-1.2,p.z,1.03,1.35,.92,j?'#e57647':'#dd3444');
      lantern(p.x,p.y-1.2,p.z+.52,.64,.81,.13,'#fff8a5');
      positions.push(p);
    }
  }
  lantern.finish();
  const count=610,geo=new T.BoxGeometry(1,1,1);
  const paper=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),count),data=[];
  parent.add(paper);paper.frustumCulled=false;
  for(let i=0;i<count;i++){
    data.push([rnd(),rnd(),rnd(),rnd(),rnd()]);
    paper.setColorAt(i,new T.Color(['#ffca3f','#ff575c','#fff5da','#ed6bb5','#28bfa8'][i%5]));
  }
  const tile=new T.Object3D();
  return t=>{
    positions.forEach((p,i)=>{
      glints.set(i,p.x,p.y-1.2,p.z+.56,6.96+2.16*sin(3*t+i),colors[i%3],.84);
    });
    glints.commit();
    paper.visible=t>6.3;
    if(paper.visible){
      for(let i=0;i<count;i++){
        const [u,r,k,h,f]=data[i];
        const age=t-7.02-4.56*k;
        const a=clamp(age/5.6);
        const sign=i%2?-1:1;
        tile.position.set(sign*(35-(23+r*43)*a)+5*cos(4*u+t),1+(20+27*f)*sin(PI*a),-6+29*h);
        tile.rotation.set(u*6+4*t,h+cos(7*t+u),i+2.8*t);
        const size=ease(0,.22,age)*(1-ease(4.75,5.53,age))*(.31+.55*h);
        tile.scale.set(size,size*.44,size*.13);tile.updateMatrix();
        paper.setMatrixAt(i,tile.matrix);
      }
      paper.instanceMatrix.needsUpdate=true;
    }
  };
}
function guest(parent,index,x,z,cloth,hair,dress,skin='#f8bf91'){
  const pivot=group(parent,x,0,z);
  const person=group(pivot);
  const b=blocks(person),face=group(person,0,20.14),head=blocks(face);
  const shade=plane(pivot,18.5,8.18,surface(128,64,c=>{
    const g=c.createRadialGradient(64,32,0,64,32,60);
    g.addColorStop(0,'#421639bd');g.addColorStop(1,'#430c2100');c.fillStyle=g;c.fillRect(0,0,128,64);
  }),0,.31,0);shade.rotation.x=-PI/2;
  for(const s of [-1,1]){
    b(s*2.17,4.4,0,3.11,8.5,3.93,index%2?dark:'#324065');
    b(s*2.15,.99,.62,3.77,1.39,5,'#281b30');
    if(dress)for(let i=0;i<5;i++){
      b(0,8+i,0,11.51-i*.77,1.09,6,cloth);
      b(s*(4-.26*i),8+i,3.04,1,1,.33,i%2?snow:cloth);
    }
    head(s*5.28,-.66,0,1.16,2.63,2.83,skin);
    // Each guest has the tiny V-shaped smile in the original game.
    head(s*2,-1,3.75,2,1,1,'#311d35');
    head(s*1.5,-2,3.75,1,1,1,'#311d35');
    const up=index%2===0?s===-1:s===1;
    if(!up){b(s*5,11.6,0,1.97,6,3.37,cloth);b(s*5,8,0,2,2.2,3.31,skin);}
  }
  b(0,12,0,8.81,8,5,cloth);
  if(!dress){
    b(-.5,13,2.58,1,5.67,.41,dark);
    b(-.5,11.4,2.89,2.33,2.61,.42,snow);
    b(-.5,11.66,3.17,1.17,.86,.23,cloth);
  }
  head(0,0,0,10,8,7,skin);head(0,4,0,10,2,7,hair);
  head(-1,2,3.25,8,2.11,.97,hair);
  head(0,-3,3.75,2,1,1,'#993745');
  head(4.32,1.5,.56,1.53,4.64,6.32,hair);
  if(dress||index%3===0){
    head(-4.94,0,.41,1.53,7.6,6.53,hair);
    head(0,-1.67,-3.29,10.46,12.39,2.29,hair);
  }
  b.finish();head.finish();
  const up=index%2===0?-1:1,arm=group(person,up*4.93,14,-1.28);
  const wave=blocks(arm);
  wave(0,3.16,0,2.36,7.1,3.55,cloth);wave(0,7.72,0,2.21,2.29,3.46,skin);wave.finish();
  const hat=group(face,0,5.83),h=blocks(hat);
  h(0,0,0,14,1.32,10.5,'#f6cf6f');
  h(.62,.26,.36,12.7,1.13,10.7,'#ffeb8e');
  h(0,3,0,8.44,4.6,7.89,'#ffde88');
  h(0,1.07,0,8.7,1.51,8.32,dark);
  h(-1.2,3.36,4,.95,1.3,.5,'#ffeeb8');
  h(1.2,4.36,4,.95,1.3,.5,'#eab85c');
  h.finish();
  pivot.scale.setScalar(.398*(1+.072*sin(index*7)));
  return t=>{
    const r=t-8.4-.091*index,high=Math.max(0,sin(clamp(r/3.41)*PI));
    const hop=Math.max(0,cos(t*4.1-index*1.14))**4;
    person.position.y=hop*(1+ease(6.8,8.8,t)*4);
    person.rotation.y=.33*cos(t*1.62+index*.88);
    face.rotation.z=.077*sin(t*2.7+index);
    arm.rotation.z=-up*(.36+.27*cos(t*5.39+index));
    hat.position.set(high*7*cos(index*7),6.2+high*(32+15*sin(index)),high*7);
    hat.rotation.set(high*.45,r>0?clamp(r/3.41)*tau:0,high*.53*cos(t+index));
    shade.material.opacity=1-hop*.31;
  };
}
export function birthday(map){
  const {scene,camera}=matinee(39),rnd=random(1431);
  const title=credit(camera,'Two Memories of Mark Marino','#ffc957');
  const sunset=skyline(scene,rnd);
  street(scene,map,rnd);
  const party=fete(scene,rnd);
  const visitors=[
    [-39,-2,'#57b680','#c98e6c'],[-32,1,'#aacfff','#b9a093'],
    [-24,-3,'#dd9e6b','#6f4332'],[-20.6,2,'#35455b','#653638'],
    [-6.76,0,'#343c5a','#e34c72'],[2,2,'#808391','#321f2c'],
    [11,0,'#c2e190','#df8c4a',true],[19.3,-2,'#be4f3f','#cda06b',true,'#cd845b'],
    [29.7,2,'#ef90be','#49282e',true],[36.7,-.8,'#324885','#c16641',true,'#cd845b']
  ].map((p,i)=>guest(scene,i,...p));
  return {scene,camera,update(t){
    sunset(t);party(t);visitors.forEach(f=>f(t));
    const close=ease(5.16,9.64,t),follow=ease(8.4,10.8,t)*(1-ease(10.8,12.49,t));
    const leave=ease(10.91,14,t);
    const roll=ease(2.1,11.7,t);
    camera.position.set(-12+26*roll+13*close,17-11*close+6*follow+15*leave,76-31*close+17*leave);
    camera.lookAt(-6+11*roll,10.51-3*close+8.27*follow+1.55*leave,0);
    camera.rotateZ(.029*sin(1.62*t)-.079*follow);
    title(t-3.46);
  }};
}
