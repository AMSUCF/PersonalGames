// Marginalia's shop. The terminal command lives above an open book, and
// the answer sets every other book in the room free.
import * as T from '../js/vendor/three.module.js';
import {blocks,random,plane,group,surface,ease,clamp} from './shared.js';
import {stroke,sparks,flare} from './radiance.js';
import {matinee,credit} from './portal.js';
import {text} from './field.js';

const {sin,cos,PI}=Math,tau=PI*2;
const gilt='#fdc25e',cocoa='#472034',brass='#a55239',ivory='#ffefbe';
const covers=['#1c7379','#a23144','#8269b4','#30467f','#c68635','#357257','#bc4740','#425159'];
function place(p,obj,x=0,y=0,z=0){
  obj.position.set(x,y,z);p.add(obj);return obj;
}
function shade(p,x,y,z,w,d){
  const tex=surface(128,128,c=>{
    const g=c.createRadialGradient(64,64,12,64,64,64);
    g.addColorStop(0,'#260a27cc');g.addColorStop(1,'#2b072500');c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const m=plane(p,w,d,tex,x,y,z);m.rotation.x=-PI/2;return m;
}
function library(scene,rnd){
  scene.background=new T.Color('#240e2d');
  const b=blocks(scene);
  b(0,12,-34,163,96,5,cocoa);
  for(let shelf=-4;shelf<=4;shelf++){
    const x=shelf*18.5;
    if(shelf===-1)continue;
    b(x,15,-30,18.42,64,2,'#2d1028');
    for(let i=0;i<7;i++){
      const y=-9+i*8.93;
      b(x,y,-26.4,18.7,.93,7.1,'#834032');
      b(x,y+.24,-22.74,18.72,.31,.42,'#c97944');
      for(let j=0;j<10;j++){
        if((j===9||j===0)&&rnd()<.58)continue;
        const h=4.49+3.17*rnd(),xx=x-7.13+j*1.56,yy=y+h*.5+.41;
        const ink=new T.Color(covers[Math.floor(rnd()*covers.length)]).multiplyScalar(.34+.45*rnd());
        b(xx,yy,-26.31,1.46,h,4.84,ink);
        for(const sign of [-1,1]){
          b(xx,yy+sign*(h/2-.86),-23.84,1.36,.15,.16,'#dd9752');
          b(xx,yy+sign*(h/2-1.21),-23.84,1.36,.07,.19,'#9f6c49');
        }
        if(rnd()<.54)b(xx,yy,-23.82,1.24,.86,.22,'#b0845b');
      }
    }
    for(const dx of [-8.61,8.61])b(x+dx,17,-26,1.05,60,7,'#682f2f');
  }
  // Arched night window with a thin crescent among the roofs.
  const window=plane(scene,18.5,36,surface(406,788,c=>{
    const g=c.createLinearGradient(0,0,0,770);
    g.addColorStop(0,'#1d1d61');g.addColorStop(.57,'#5b57ac');g.addColorStop(1,'#ff9263');
    c.fillStyle=g;c.fillRect(0,0,406,788);
    for(let i=0;i<117;i++){
      const x=rnd()*406,y=rnd()*610;
      c.fillStyle='#eff3ffaa';c.fillRect(x,y,2,3);
      if(i%16===0){c.fillRect(x-8,y,17,2);c.fillRect(x,y-8,2,18);}
    }
    c.fillStyle='#fff5ac';c.beginPath();c.arc(145,274,62,0,tau);c.fill();
    c.fillStyle='#3f3e91';c.beginPath();c.arc(172,254,58,0,tau);c.fill();
    for(let i=0;i<10;i++){
      const x=49*i-8,y=520+rnd()*164;
      c.fillStyle=i%2?'#342250':'#28214f';c.fillRect(x,y,50,278);
      c.beginPath();c.moveTo(x,y);c.lineTo(x+24,y-63);c.lineTo(x+49,y);c.fill();
      for(let j=0;j<5;j++){
        c.fillStyle=rnd()<.5?'#ffd078':'#775590';c.fillRect(x+12,y+19+j*23,11,12);
      }
    }
    c.lineWidth=21;c.strokeStyle='#7d3a34';
    c.beginPath();c.moveTo(5,788);c.lineTo(5,209);c.arc(203,209,198,PI,2*PI);c.lineTo(401,788);c.stroke();
    c.fillStyle='#351732';c.beginPath();c.moveTo(0,0);c.lineTo(0,209);
    c.arc(203,209,203,PI,2*PI);c.lineTo(406,0);c.fill();
  }),-18.5,10.4,-27.13);
  window.material.depthWrite=true;window.material.transparent=false;
  b(-18.5,8.2,-25,.55,31,1,cocoa);
  for(let j=0;j<3;j++)b(-18.5,1.2+7.38*j,-25,18.5,.46,.59,cocoa);
  // Bevelled wooden counter and a few piled-up volumes.
  b(0,-8,3.5,75,15.1,21.9,'#522331');
  b(0,-1.16,3.5,78,1.78,24.32,'#9d492b');
  b(0,-.81,15.72,78,.16,.16,gilt);
  b(0,-2.62,14.75,75,.21,.35,'#b87042');
  for(let i=0;i<13;i++)b(0,-.24,-7.22+1.81*i,78,.48,1.77,i%2?'#ab5d3b':'#a15533');
  for(const s of [-1,1])for(let j=0;j<4;j++){
    const x=s*24.5+rnd()*2,y=.86+1.91*j,k=8.6+rnd()*1.3;
    b(x,y,2,k,1.65,6.82,covers[(j+3)%8]);
    b(x,y,5.46,k-.79,1.16,.34,'#d7924c');
    b(x-.38*k,y,5.6,1.04,1.36,.17,'#693647');
  }
  b.finish();
  // A string of little triangular flags like the one above the game's shop.
  const cord=stroke(scene,121,'#efb071',.076,{solid:true});
  const arch=(u,p)=>p.set(123*(u-.5),19.7+7.2*(cos(tau*u)+1)*.5-3.2*sin(tau*u),-9);
  cord.trace(arch);
  const shape=new T.Shape();shape.moveTo(-1.52,.25);shape.lineTo(0,-2.81);shape.lineTo(1.52,.25);shape.closePath();
  const paper=new T.ShapeGeometry(shape);
  const flags=[],p=new T.Vector3();
  for(let i=0;i<21;i++){
    arch(i/20,p);
    const tri=new T.Mesh(paper,new T.MeshBasicMaterial({side:T.DoubleSide,color:['#c04332','#459f86','#f9b32b'][i%3]}));
    flags.push(place(scene,tri,...p));
    const bulb=flare(scene,'#ffae3f',6.5);bulb.position.set(p.x-2.8,p.y,.11+p.z);bulb.material.opacity=.81;
  }
  const lamp=group(scene,-24,7,2),base=blocks(lamp);
  base(0,1,0,3,.6,2,brass);base(0,5,0,.57,8,.73,gilt);base.finish();
  place(lamp,new T.Mesh(new T.CylinderGeometry(1.8,4.5,5.8,12),
    new T.MeshBasicMaterial({color:'#ffc864'})),0,9.1,0);
  const gleam=flare(lamp,'#ffa634',29);
  gleam.position.set(0,6.2,4.67);gleam.material.opacity=.71;
  shade(scene,0,.11,2,78,29);
  return t=>{
    flags.forEach((f,i)=>{f.rotation.set(.16*sin(2.9*t+i),.21*cos(2.9*t+i),.1*sin(t+i));});
    gleam.material.opacity=.73+.11*sin(t*4.3);
  };
}
function cat(parent){
  const fur='#373453',soft='#585477',berry='#eb967f',black='#170e29';
  const sphere=new T.SphereGeometry(1,28,18);
  const mat=new Map();
  function round(p,x,y,z,a,b,d,color,unlit=false){
    if(!mat.has(color)){
      const m=unlit?new T.MeshBasicMaterial({color}):new T.MeshPhongMaterial({color,shininess:10,specular:0x160b1a});
      mat.set(color,m);
    }
    const piece=place(p,new T.Mesh(sphere,mat.get(color)),x,y,z);
    piece.scale.set(a,b,d);return piece;
  }
  const root=group(parent,8.2,.06,4.7);
  const face=group(root,-2.46,7.55,1.64);
  shade(root,1,.14,0,22,12.7);
  round(root,2.27,3.31,-.78,6.64,3.44,3.86,fur);
  round(root,-1.73,3.72,.75,3.04,3.76,3.23,soft);
  round(root,3.78,.8,1.78,2.62,.89,1.8,fur);
  round(face,0,0,0,4.96,4.1,3.77,fur);
  const eyes=[],ears=[],paws=[];
  for(const side of [-1,1]){
    const ear=group(face,side*2.98,2.2,-.35);
    const point=new T.ConeGeometry(2.38,5.63,4);
    const outside=place(ear,new T.Mesh(point,new T.MeshLambertMaterial({color:fur})),0,1.49,-.03);
    outside.rotation.y=PI/4;outside.scale.set(1.23,1,.94);
    const inner=place(ear,new T.Mesh(point,new T.MeshLambertMaterial({color:berry})),0,1.71,.82);
    inner.rotation.y=PI/4;inner.scale.set(.66,.63,.58);
    ears.push({ear,side});
    const eye=group(face,side*1.97,.13,3.26);
    eye.rotation.y=side*.31;
    round(eye,0,0,0,1.02,1.38,.37,'#161225');
    round(eye,0,0,.09,.93,1.25,.39,'#a6cc6b',true);
    const pupil=group(eye);
    round(pupil,0,.01,.38,.49,1.11,.22,black,true);
    round(pupil,-.21,.53,.64,.238,.245,.079,'#fff6d9',true);
    round(pupil,.18,-.49,.601,.093,.105,.067,'#fff2b1',true);
    eyes.push({eye,pupil});
    round(face,side*.56,-.99,3.54,.77,.55,.32,soft);
    for(let i=0;i<3;i++){
      const w=stroke(face,20,'#ffdbae',.046,{solid:true});
      w.trace((u,p)=>p.set(side*(2.1+4.37*u),-1.52+.24*i+u*(i-1)*.84+.32*sin(u*PI),3.97-1.31*u),0,1,.75);
    }
    const paw=group(root,-1.9+side*1.73,2.75,2.46);
    round(paw,0,-1.57,.06,1.03,2.04,1.21,fur);
    round(paw,0,-2,1.39,1.27,.82,1.57,soft);
    paws.push(paw);
  }
  round(face,0,-.6,3.89,.49,.27,.22,berry,true);
  round(root,-1.88,4,4.96,.64,.64,.58,'#efb23f',true);
  const band=place(root,new T.Mesh(new T.TorusGeometry(2.99,.236,10,44),
    new T.MeshBasicMaterial({color:'#bd3541'})),-1.97,4.12,1.61);band.rotation.x=PI/2;
  const tailMat=new T.MeshLambertMaterial({color:fur});
  const n=52,m=14,tube=new T.BufferGeometry();
  const pts=new T.BufferAttribute(new Float32Array((n+1)*m*3),3);
  const triangles=[];
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=i*m+j,b=i*m+(j+1)%m;
    triangles.push(a,b,a+m,b,b+m,a+m);
  }
  tube.setIndex(triangles);tube.setAttribute('position',pts);
  const tail=new T.Mesh(tube,tailMat);root.add(tail);tail.frustumCulled=false;
  const tip=round(root,0,0,0,.72,.72,.72,fur);
  const shape=Array.from({length:n+1},()=>new T.Vector3());
  const axis=new T.Vector3(),z=new T.Vector3(0,0,1),u=new T.Vector3(),v=new T.Vector3();
  function flick(t){
    for(let i=0;i<=n;i++){
      const p=i/n,a=p*2.7+.62*sin(2*t-p*3)*p*p;
      shape[i].set(6.21+4.61*sin(a),3.43+4.22*(1-cos(a))+.82*p*p*sin(t*2.9),-.44+1.34*sin(4*p+t));
    }
    tip.position.copy(shape[n]);
    for(let i=0;i<=n;i++){
      axis.subVectors(shape[Math.min(n,i+1)],shape[Math.max(0,i-1)]).normalize();
      u.crossVectors(axis,z).normalize();v.crossVectors(axis,u);
      for(let j=0;j<m;j++){
        const a=j*tau/m,r=.93-.22*i/n;
        const p=shape[i],x=cos(a)*r,y=sin(a)*r;
        pts.setXYZ(i*m+j,p.x+x*u.x+y*v.x,p.y+x*u.y+y*v.y,p.z+x*u.z+y*v.z);
      }
    }
    pts.needsUpdate=true;tube.computeVertexNormals();
  }
  return t=>{
    const charm=ease(6.65,7.93,t)*(1-ease(8.1,9.42,t));
    const look=ease(4.12,5.89,t)-ease(7.23,9.15,t);
    const up=ease(7.3,11.54,t);
    face.rotation.set(-.065+.157*look-.32*up,-.12-.5*look+.186*sin(t*1.6),.17*sin(t*.86)-.19*look);
    face.position.y=7.89+.21*sin(2.77*t)+.34*up;
    for(const {ear,side} of ears)ear.rotation.z=-side*(.28+.092*cos(t*3+side)+.15*charm);
    for(const {eye,pupil} of eyes){
      const blink=Math.exp(-((t-4.4)**2)*99)+Math.exp(-((t-8.79)**2)*99)+Math.exp(-((t-11.17)**2)*86);
      eye.scale.y=1-.95*blink;
      pupil.position.set(-.22*look+.097*cos(t*1.65),-.18*look+.28*up,0);
    }
    paws[0].rotation.set(-.63*charm,0,-1.35*charm);
    paws[0].position.y=2.75+1.5*charm;
    flick(t);
  };
}
function volume(scene,color){
  const book=group(scene);
  const sides=[-1,1].map(s=>{
    const wing=group(book);
    const b=blocks(wing);
    b(s*2.92,0,0,5.84,.34,8.44,color);
    b(s*2.81,.42,0,5.62,.62,8.09,ivory);
    for(let i=0;i<9;i++){
      const w=3.23+1.06*cos(5*i);
      b(s*(2.91+(i%2)*.167),.75,-2.94+i*.7,w,.046,.138,'#d7985c');
    }
    b(s*3,-.22,-3.63,5.18,.075,.21,gilt);
    b(s*3,-.22,3.58,5.18,.075,.21,gilt);
    b.finish();
    return wing;
  });
  const b=blocks(book);b(0,.11,0,.53,.58,8.51,color);b(0,.39,3.46,.39,.21,3.95,'#ef3843');b.finish();
  return {book,flap(k){sides[0].rotation.z=-k;sides[1].rotation.z=k;}};
}
function enchant(scene,rnd){
  const hero=volume(scene,'#b82c3e');
  const ink=group(scene,-8.34,6,6.1);
  const glow=plane(ink,31,19,surface(192,128,c=>{
    c.scale(1.5,1);
    const g=c.createRadialGradient(64,64,20,64,64,64);
    g.addColorStop(0,'#180f2bfe');g.addColorStop(1,'#180f2b00');c.fillStyle=g;c.fillRect(0,0,128,128);
  }),0,1,0);
  const type=[...'$ pwd'].map((ch,i)=>text(ink,ch,4.35,1.67*(i-2),3,1,i===0?'#76ffd6':'#fff0bf','VT323'));
  const word=text(ink,'/bookshop',3.78,0,-.61,1,'#8effe6','VT323');
  const cursor=text(ink,'_',5,0,3,1,'#fff5d1','VT323');
  const cast=flare(scene,'#ffab49',29);
  const fairy=flare(scene,'#ffda72',6.62,true);
  const writing=stroke(scene,66,'#efb948',.24,{fadeTail:true});
  const flight=Array.from({length:18},(_,i)=>({
    ...volume(scene,covers[i%covers.length]),time:rnd(),radius:13+rnd()*17,y:rnd(),phase:rnd()*tau
  }));
  const dots=sparks(scene,2651),specks=Array.from({length:2651},()=>[rnd(),rnd(),rnd(),rnd()]);
  function spell(t,v){
    const u=ease(4.1,11.27,t);
    return v.set(-7.96+u*(12+12.5*cos(8.7*u)),2.45+18*u+1.9*sin(4.1*t),5+3*sin(10*u));
  }
  const core=group(scene);
  const star=new T.Shape();
  for(let j=0;j<10;j++){
    const a=tau*j/10,r=j%2?1.52:3.17;
    star[j?'lineTo':'moveTo'](r*sin(a),r*cos(a));
  }
  star.closePath();
  const charm=new T.Mesh(new T.ExtrudeGeometry(star,{depth:.42,bevelThickness:.09,bevelSize:.13,bevelSegments:1}),
    new T.MeshBasicMaterial({color:'#ffe357'}));
  core.add(charm);const light=flare(core,'#ffbd3e',26,true);
  light.position.z=-.11;
  return t=>{
    const lift=ease(6.3,10.52,t),up=ease(10.07,13.86,t);
    const shown=ease(3.48,4.15,t)*(1-ease(7.54,8.1,t));
    const chars=t<4.39?1:t<4.67?2:t<5.05?3:t<5.45?4:5;
    ink.visible=shown>.001;
    glow.material.opacity=shown;
    ink.position.y=6+ease(4,6.4,t);
    ink.rotation.y=.16*cos(t*.6);
    type.forEach((letter,i)=>{letter.visible=i<chars;letter.material.opacity=shown;});
    word.material.opacity=shown*ease(5.75,6.19,t);
    word.position.y=-.61-.66*(1-ease(5.75,6.19,t));
    cursor.visible=t<5.75&&t%1<.84;
    cursor.material.opacity=shown;
    cursor.position.x=1.67*(chars-2);
    hero.book.position.set(-8.22+7.11*up,.31+lift*8.57+sin(t*2.08)*lift,6.41+10.07*up);
    hero.book.rotation.set(.46*lift+.38*up,.21-lift*1.79+1.67*up,.34*lift*(1-up));
    hero.flap(.12+lift*(.3+.26*sin(t*5.76)));
    hero.book.scale.setScalar(1.32+.45*lift);
    flight.forEach(({book,flap,time,radius,y,phase},i)=>{
      const k=ease(6.56+time*2.81,9.11+time*2.62,t);
      const a=phase+.86*t;
      book.visible=k>0;
      book.position.set(radius*cos(a)*k-7.2*(1-k),.74+k*(14.8+10.31*y+3.59*cos(1.35*a)),
        4.71+(radius*sin(a)*.78-5.81)*k);
      book.rotation.set(.47+.57*sin(a),a,.28*cos(t*3.4+i));
      book.scale.setScalar(k*(.35+.38*time));
      flap(.66+.51*cos(t*5.31+i));
    });
    cast.position.copy(hero.book.position);cast.position.y+=2;
    cast.material.opacity=.82*ease(3.02,5.3,t)*(1-.36*lift);
    spell(t,fairy.position);fairy.material.opacity=.91*ease(3,4.8,t)*(1-up);
    writing.trace((u,p)=>spell(u,p),t-1.19,t,.94*lift*(1-up));
    const burst=ease(5.68,9.76,t);
    specks.forEach(([r,s,q,h],i)=>{
      const u=(r+t*(.12+.15*h))%1;
      const rad=u*(4+s*28)*burst;
      const a=q*tau+t-.7*u;
      const x=-8+rad*cos(a)+u*8;
      dots.set(i,x,u*(8+24*burst),5.56+rad*sin(a),.054+.16*h*h,i%4===0?'#83ffdd':'#ffa72a',
        (.56+.44*h)*sin(PI*u)*(.14+.86*burst));
    });
    dots.commit();
    const big=ease(11.12,13.92,t);
    core.visible=big>0;
    core.scale.setScalar(2.44*big);
    core.position.set(-4.71*(1-up),11.5+3.64*big,10.74+21.44*big);
    charm.rotation.set(.28*(1-big),tau*big,.26*sin(t*2.8));
    light.material.opacity=.88;
  };
}
export function shop(){
  const {scene,camera}=matinee(40),rnd=random(75);
  scene.add(new T.HemisphereLight('#fff7dc','#7c4872',1.36));
  place(scene,new T.DirectionalLight('#ffc582',2.37),-6,10,8);
  place(scene,new T.DirectionalLight('#db89ff',3.49),6,9,-13);
  place(scene,new T.PointLight('#e7a6ff',456,30),-4,7,9);
  const room=library(scene,rnd),pet=cat(scene),spell=enchant(scene,rnd);
  const title=credit(camera,'Shellf Life','#ffa457');
  return {scene,camera,update(t){
    const open=ease(2,6.7,t),fly=ease(7,12.47,t);
    room(t);pet(t);spell(t);title(t-2.86,-.413);
    camera.position.set(-12+20*open-12*fly,16-7*open+10*fly,51-7.19*open+20*fly);
    camera.lookAt(5-4.19*open,6.5+fly*6.26,4);
    camera.rotateZ(.025*sin(t));
  }};
}
