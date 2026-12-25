/* Three kinds of world-building, all evaluated against the film clock. */
import * as T from '../js/vendor/three.module.js';
import { group, random as seed, surface } from './shared.js';

import {flare,stroke,sparks,skyDust} from './radiance.js';
import {volume} from './books.js';

const { sin, cos, PI, floor } = Math;
const mix = T.MathUtils.lerp;
const unit = n => Math.max(0, Math.min(1, n));
const ease = (n, a = 0, b = 1) => T.MathUtils.smoothstep(n, a, b);
const appear = n => ease(n) + .15 * sin(PI * ease(n, 0, .8));
function stage(fov) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(fov, 16/9, .1, 300);
  scene.add(camera);
  return { scene, camera };
}
function place(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
const canvas = (w,h,draw=()=>{}) => surface(w,h,draw);
function plane(parent, w, h, map, ...pos) {
  return place(parent, new T.Mesh(new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({map, alphaTest:.01, transparent:true})), ...pos);
}
// One draw per rigid collection of boxes, from tiny books to a whole room of tiles.
function blocks(parent, draw, mat = new T.MeshLambertMaterial(), shape = new T.BoxGeometry()) {
  const list = [], tmp = new T.Object3D();
  draw((x,y,z,w,h,d,color,angle=0) => {
    tmp.position.set(x,y,z);
    tmp.scale.set(w,h,d);
    tmp.rotation.z = angle;
    tmp.updateMatrix();
    list.push([tmp.matrix.clone(), new T.Color(color)]);
  });
  const mesh = new T.InstancedMesh(shape,mat,list.length);
  list.forEach(([m,c],i)=>{ mesh.setMatrixAt(i,m); mesh.setColorAt(i,c); });
  parent.add(mesh);
  return mesh;
}
function dust(parent, count, span, color, size, random) {
  const pos = [];
  for (let n=0;n<count;n++) for (const k of span) pos.push((random()-.5)*k);
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  return place(parent,new T.Points(g,new T.PointsMaterial({color,size})));
}
function text(c, font, color, str, x, y, align = 'center') {
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.font = font;
  c.fillText(str,x,y);
}

function shade(parent,w,h,x,y,z) {
  const shadow=plane(parent,w,h,canvas(128,128,c=>{
    const fade=c.createRadialGradient(64,64,8,64,64,64);
    fade.addColorStop(0,'#40112588');
    fade.addColorStop(1,'#40112500');
    c.fillStyle=fade;
    c.fillRect(0,0,128,128);
  }),x,y,z);
  shadow.rotation.x=-PI/2;
  shadow.material.depthWrite=false;
  return shadow;
}

function makeBook(scene) {
  shade(scene,21,13,0,-.597,.25);
  const book = group(scene);
  blocks(book,b=>{
    // Leather, gilt, page edges and ribbon.
    b(0,-.47,0,13.6,.24,7.6,0x982947);
    b(0,-.42,0,13.66,.06,7.65,0xf1ab61);
    b(0,-.26,2,.54,.04,5.4,0xd63238);
    for (const side of [-1,1]) {
      for (let i=0;i<7;i++) {
        b(3.31*side,-.34+i*.055,0,6.5-i*.017,.055,7.2-i*.028,
          [0xc8955b,0xeebf77,0xedcb92,0xffe3b0,0xe9c493,0xffdb96,0xffedbb][i]);
      }
      for(const z of [-3.26,3.26]) {
        b(3.31*side,.026,z,5.96,.012,.032,0xca904e);
        b(3.31*side,.026,z*.976,5.96,.012,.016,0xca904e);
        b(6.27*side,.036,z,.18,.02,.18,0xc4844b);
      }
      for(const x of [.33,6.29]) b(x*side,.026,0,.03,.012,6.55,0xca904e);
    }
    [0xae412a,0x3d887c,0xf4a830,0x56659d,0x7b324d].forEach((c,i)=>b(6.65,-.14,i*.82-2,.64,.12,.65,c));
  });
  return book;
}

// First the pen underlines a sentence. Pull the two edges of that line
// apart to make the ground. Only then do the folded pieces stand upright.
function openPage(page,t) {
  const amount=ease(t,0,1.04);
  page.visible=amount>0;
  page.scale.set(1,ease(t,0,.52),amount);
  page.position.z=.58*(1-amount);
}
function hinge(page,x,y,z){
  const joint=group(page,x,y,z),part=group(joint,-x,-y,-z);
  return {joint,part};
}
function spring(n){
  // Paper bends just past its rest position before settling.
  return ease(n,0,.78)+.08*sin(PI*ease(n,.56,1));
}
function study(book, rnd) {
  const room = group(book,-3.35,.04,0);
  const rear=hinge(room,0,.22,-2.38), side=hinge(room,-2.65,.22,0);
  const desk=hinge(room,0,.3,0),lamp=hinge(desk.part,-1,1.42,-.18);
  const wood=0x6b3731, dark=0x391e2c, trim=0xffbd61, ivory=0xffe3b6;
  blocks(room,b=>{
    b(0,.1,0,5.46,.2,5,wood);
    for(let i=0;i<16;i++) b(0,.21,-2.32+i*.31,5.4,.04,.29,i%2?0xc57947:0xb96c45);
  });
  blocks(side.part,b=>{
    b(-2.65,1.82,0,.15,3.3,5,0x2c7774);
    for(const y of [.35,3.5]) b(-2.65,y,0,.24,.21,5,wood);
    b(-2.55,2,0,.12,2,2.56,wood);
    for(const z of [-.6,.6]) for(const y of [1.57,2.42]) b(-2.46,y,z,.08,.77,1.1,0x8edfec);
  });
  blocks(rear.part,b=>{
    b(0,1.82,-2.38,5.46,3.3,.2,0x20626b);
    for(let i=0;i<2;i++){
      const y=i?3.5:.35;
      b(0,y,-2.38,5.46,.2,.28,wood);
      b(0,y-.13,-2.24,5.46,.055,.055,trim);
    }
    // Bookcase with a varied collection of bound volumes.
    b(-.64,1.7,-2.08,3.32,3,.42,dark);
    for(let i=0;i<=4;i++) b(-.64,.3+i*.75,-1.94,3.52,.12,.63,wood);
    for(let i=0;i<4;i++){
      let x=-2.22;
      while(x<.86){
        const h=.38+rnd()*.22, w=.1+rnd()*.16, y=.36+i*.75;
        const col=[0xe65544,0x36907f,0x3a619d,0xc05128,0xfac25b,0x674167][floor(rnd()*6)];
        b(x+w/2,y+h/2,-1.79,w-.01,h,.28,col);
        b(x+w/2,y+.09,-1.64,w-.03,.03,.02,trim);
        x+=w;
      }
    }
    for(const x of [-2.36,1.08]) b(x,1.76,-1.84,.13,3.1,.48,wood);
    b(1.91,2.1,-2.22,1.08,1.54,.12,trim);
    b(1.91,2.1,-2.14,.88,1.34,.08,0x402445);
    b(1.91,2.18,-2.04,.48,.48,.04,0xffb04a,PI/4);
  });
  blocks(room,b=>{
    b(0,.24,.54,4.12,.04,3.06,0xa32f42);
    b(0,.268,.54,3.95,.02,2.87,trim);
    b(0,.28,.54,3.81,.02,2.74,0xa22b40);
    for(let i=0;i<13;i++) b(-1.65+i*.275,.30,1.68,.14,.02,.18,ivory);
  });
  blocks(desk.part,b=>{
    for(const x of [-1.28,1.28]) for(const z of [-.51,.57]) b(x,.8,z,.18,1,.18,wood);
    b(0,1.24,0,3.1,.2,1.55,wood);
    b(0,1.37,0,3.18,.1,1.64,0xc47032);
    b(.31,1.45,.23,1.06,.08,.76,0x6e1831);
    for(const x of [.07,.56]) b(x,1.51,.23,.46,.08,.7,ivory);
  });
  blocks(lamp.part,b=>{
    b(-1,1.5,-.18,.59,.16,.54,0xab6838);
    b(-1,1.97,-.18,.07,.93,.07,trim);
    for(let j=0;j<4;j++) b(-1,2.24+j*.14,-.18,.89-.11*j,.14,.84-.11*j,0xffcf66);
  });
  shade(desk.part,4.6,2.6,.26,.32,.04);
  const bulb=place(lamp.part,new T.PointLight(0xffa840,6,4),-1,2.08,.22);
  const glow=flare(lamp.part,'#ff9928',3.2);glow.position.set(-1,2.15,.4);
  return t=>{
    openPage(room,t);
    rear.joint.rotation.x=1.38*(1-spring((t-.37)/1.14));
    rear.joint.scale.set(1,ease(t,.29,.91),mix(.045,1,ease(t,.68,1.37)));
    rear.joint.visible=t>.29;
    side.joint.rotation.z=-1.24*(1-spring((t-.63)/1.08));
    side.joint.scale.set(mix(.045,1,ease(t,.9,1.42)),ease(t,.62,1.08),1);
    side.joint.visible=t>.62;
    desk.joint.scale.setScalar(spring((t-1.02)/.93));
    desk.joint.visible=t>1.02;
    lamp.joint.scale.setScalar(spring((t-1.51)/.79));
    lamp.joint.visible=t>1.51;
    const switchOn=ease(t,1.82,2.06)+.64*sin(PI*ease(t,1.92,2.37));
    bulb.intensity=6*switchOn;
    glow.material.opacity=.74*switchOn;
  };
}

function garden(book, rnd) {
  const land=group(book,3.35,.04,0);
  const fence=hinge(land,0,.23,-2.22),tree=hinge(land,1.57,.26,-1.12);
  const flowers=hinge(land,0,.26,0);
  blocks(land,b=>{
    b(0,.11,0,5.46,.22,5,0x658548);
    b(0,.23,0,5.46,.07,5,0x99bf57);
    for(let i=0;i<5;i++) b(-3.45+i*.72,.29,.42+sin(i*2)*.13,.63,.08,.6,0xffd698);
  });
  blocks(fence.part,b=>{
    for(let i=0;i<14;i++) b(-2.42+i*.38,.73,-2.22,.24,1,.14,0xffd898);
    b(0,.76,-2.13,5.35,.17,.12,0xe6b275);
  });
  blocks(flowers.part,b=>{
    for(let i=0;i<56;i++){
      const x=rnd()*5-2.48, z=rnd()*4.2-1.96;
      if(Math.abs(x)<1.6 && Math.abs(z)<1.36 || x<0 && Math.abs(z-.45)<.44)continue;
      const h=.2+.31*rnd();
      b(x,.26+h/2,z,.05,h,.06,0x337556);
      b(x,.26+h,z,.19,.19,.19,[0xff5675,0xffbf3d,0xffffff][i%3],.48);
    }
  });
  blocks(tree.part,b=>{
    b(1.57,1.48,-1.12,.47,2.5,.48,0x7f4731);
    b(1.1,1.91,-1.15,.27,1.26,.25,0x8b4a2c,.77);
  });
  blocks(tree.part,b=>{
    for(const [x,y,z,s,c] of [[1.75,3,-1.2,2.35,0x318052],[.82,2.65,-1.3,1.86,0x57a753],[1.65,3.8,-1.27,1.78,0x76bc4a],[2.1,2.95,-.78,1.6,0x52aa60]]){
      b(x,y,z,s,s,s,c);
    }
    for(let i=0;i<9;i++) b(.48+2*rnd(),2.24+1.25*rnd(),-.36+.5*rnd(),.3,.33,.31,0xfa4534);
  },new T.MeshLambertMaterial({flatShading:true}),new T.DodecahedronGeometry(.5));
  const shadow=shade(land,3.65,2.7,1.4,.308,-.77);
  function unfold(t){
    openPage(land,t);
    fence.joint.rotation.x=1.33*(1-spring((t-.43)/1.01));
    fence.joint.scale.y=ease(t,.32,.85);
    fence.joint.visible=t>.32;
    flowers.joint.scale.y=spring((t-.8)/.94);
    flowers.joint.visible=t>.8;
    tree.joint.scale.setScalar(spring((t-.67)/1.56));
    tree.joint.rotation.z=.88*(1-spring((t-.58)/1.6));
    tree.joint.visible=t>.67;
    shadow.material.opacity=ease(t,.69,1.48);
  }
  return {land,unfold};
}

function philosopher(land) {
  const bot=group(land,-.45,.32,.55), head=group(bot,0,1.46,0), arm=group(bot,.53,.98,0);
  shade(bot,1.85,1.45,0,.015,0);
  const red=0xd63225, orange=0xff6732, metal=0x443146;
  blocks(bot,b=>{
    b(0,.78,0,.83,.71,.62,red);
    b(0,.8,.32,.53,.34,.03,0xffd87c);
    for(let j=0;j<3;j++) b(-.14+.14*j,.8,.35,.06,.19,.02,metal);
    for(const d of [-1,1]){
      b(.25*d,.24,0,.18,.36,.19,metal);
      b(.25*d,.1,.02,.34,.2,.48,orange);
    }
    b(-.54,.77,0,.19,.56,.24,metal,-.25);
    b(-.63,.47,0,.27,.24,.31,orange);
  });
  blocks(arm,b=>{
    b(0,-.24,0,.19,.56,.24,metal);
    b(0,-.55,0,.28,.29,.31,orange);
  });
  blocks(head,b=>{
    b(0,.05,0,1.26,.82,.85,orange);
    b(0,.05,.42,1.03,.56,.07,0x231d39);
    b(0,.6,0,.055,.34,.055,metal);
    b(0,.82,0,.19,.19,.19,red,.25);
    for(const d of [-1,1]) b(.68*d,.06,0,.17,.32,.35,red);
  });
  const eyes=blocks(head,b=>{for(const d of [-1,1]) b(.22*d,0,.47,.13,.24,.04,0x7ffeff);},new T.MeshBasicMaterial());
  return t=>{
    bot.visible=t>15.1;
    bot.scale.setScalar(appear(t-15.1));
    bot.position.y=.32+.025*sin(5*t);
    bot.rotation.y=-.15+sin(t*1.6)*.22;
    eyes.scale.y=1-.94*ease(sin(t*3),.93,1);
    head.rotation.z=.06*sin(3*t)-.27*ease(t,20,23)+.32*ease(t,26,28);
    arm.rotation.z=ease(t,16,17)*(2.3+.25*sin(8*t))*(1-ease(t,19,20)+ease(t,28,29));
  };
}

// The first clauses leave their ink on the paper. The verb Inform cannot
// compile floats loose above the robot instead of becoming scenery.
function handwriting(book,scene,headlamp){
  const rnd=seed(132);
  const vellum=canvas(1800,960,c=>{
    c.fillStyle='#b6723a';
    for(let n=0;n<54;n++){
      c.globalAlpha=n%4?.16:.3;
      c.fillRect(0,n*18,1800,n%4?1:2);
    }
    for(let i=0;i<32000;i++){
      c.globalAlpha=rnd()*.32;
      c.fillRect(rnd()*1800,rnd()*960,2+rnd()*4,.8);
    }
    const spine=c.createLinearGradient(746,0,1050,0);
    spine.addColorStop(0,'#813b0900');spine.addColorStop(.49,'#75330c');spine.addColorStop(1,'#813b0900');
    c.globalAlpha=.52;c.fillStyle=spine;c.fillRect(0,0,1800,960);
  });
  plane(book,12.95,6.8,vellum,0,.031,0).rotation.x=-PI/2;
  const glyphs=[['The Study','is a room.'],['The Garden is','east of the Study.']];
  const phrases=glyphs.map((words,i)=>{
    const ink=canvas(960,512,c=>{
      c.font='italic '+(i?98:117)+'px Georgia,serif';
      for(let j=0;j<words.length;j++){
        c.fillStyle='#542038';c.textAlign='center';
        c.fillText(words[j],480,183+j*146,890);
      }
    });
    const obj=plane(book,6.08,3.77,ink,i?3.26:-3.3,.067,-.66);
    obj.rotation.x=-PI/2;return obj;
  });
  const pen=flare(book,'#ff9928',1.32,true);
  const underline=stroke(book,42,'#a51927',.094,{fadeTail:true,solid:true});
  const dust=sparks(scene,680);
  const seeds=Array.from({length:680},()=>[rnd(),rnd(),rnd()]);
  const verbs=Array.from({length:13},(_,i)=>{
    const letter=canvas(136,136,c=>text(c,'italic 120px Georgia,serif',i%3?'#ffefca':'#ff8057',i%3?'?':'!',68,68));
    return plane(scene,.65,.65,letter);
  });
  return t=>{
    const mark=t>12?2:t>6?1:0;
    const u=t-6*mark;
    const moving=ease(u,0,1.45);
    const x=mark?3.26:-3.3;
    for(const [i,p] of phrases.entries()){
      p.visible=i===mark&&mark<2;
      p.scale.x=moving;
      p.material.map.repeat.x=moving;
      p.position.x=x-3.04+3.04*moving;
      p.material.opacity=1-ease(u,2.4,3.2);
    }
    const sweep=ease(u,1.87,2.46);
    const trace=(r,v)=>v.set(x+2.85-5.7*r,.12,.51-.095*sin(r*PI));
    trace(sweep,pen.position);
    pen.position.x-=5.7*(1-moving);
    pen.position.z-=1-ease(u,1.85,2.06);
    pen.material.opacity=(1-ease(u,2.46,2.95))*(mark===2?0:1);
    underline.trace(trace,0,sweep,mark===2?0:1-ease(u,2.46,2.84));
    const a=ease(u,1.1,2.73)*(1-ease(u,4,5.87));
    dust.mesh.visible=a>0;
    if(a>0){
      seeds.forEach(([qx,qy,qz],i)=>{
        const q=(u*.61+qx)%1,angle=qz*2*PI+q*4.3+t*.2;
        const r=mark===2?.98:3.16;
        dust.set(i,x+r*cos(angle)*qy-(mark===2?.4:0),q*3,.33+r*sin(angle)*qy,.044+qy*.022,
          i%2?'#ffa945':'#fff271',a*sin(PI*q));
      });
      dust.commit();
    }
    const problem=ease(t,20,23)*(1-ease(t,25.15,26.5));
    headlamp.visible=t>15.1;
    headlamp.scale.setScalar(1.5*ease(t,15.1,16.1));
    headlamp.material.opacity=.22+problem*(.45+.26*cos(9*t));
    verbs.forEach((m,i)=>{
      const phase=2.4*i+t*1.6;
      const born=ease(t,19.8+i*.24,20.8+i*.24);
      const k=born*problem;
      m.visible=k>0;
      m.position.set(2.9+cos(phase)*(1+i*.066),2.62+sin(.82*phase)*.49+sin(t*.87)*.2,.47+.91*sin(phase));
      m.rotation.z=.4*sin(phase*.75);
      m.scale.setScalar((.6+.22*sin(phase))*k);
    });
  };
}


export function inform() {
  const {scene,camera}=stage(36), rnd=seed(2006);
  scene.background=new T.Color(0x2a1321);
  scene.add(new T.HemisphereLight(0xfff2dd,0xf3b4ba,1.54));
  place(scene,new T.DirectionalLight(0xffe5c0,1.98),-5,10,5);
  place(scene,new T.DirectionalLight(0xffb053,2.1),5,3,-6);
  blocks(scene,b=>{
    for(let i=-20;i<=20;i++) b(0,-.91,i*1.78,60,.57,1.758,[0x4d2631,0x4b2431,0x43202b][Math.abs(i)%3]);
    for(let i=0;i<500;i++) b(rnd()*28-14,-.615,rnd()*26-13,1+rnd()*8,.014,.02,0x532832);
  });
  const book=makeBook(scene), left=study(book,rnd), {land:right,unfold}=garden(book,rnd), robot=philosopher(right);
  const headlamp=flare(right,'#ff361c',1.5,true);headlamp.position.set(-.45,2.56,.65);
  const nib=handwriting(book,scene,headlamp);
  const motes=dust(scene,500,[28,10,15],0xffde98,.032,rnd);
  const ink=canvas(1600,156);
  const strip=plane(camera,1.78,.174,ink,0,-.321,-1.55);
  strip.renderOrder=20;
  strip.material.depthTest=false;
  const lines=[
    [12,'A philosophical robot is in the Garden.'],[20,'The robot wonders what it all means.'],
    [26,'> examine robot']
  ];
  let last;
  function update(t){
    const open=ease(t,0,4), wide=ease(t,6,11), push=ease(t,13,21), reset=ease(t,28,32);
    const glance=ease(t,4.7,6.35)*(1-ease(t,8.55,11.47));
    const x=mix(-3.27*(1-wide)+push*2.92*(1-reset),3.2,glance);
    const dist=mix(10+1.4*open+5.65*wide-9.5*push+8*reset,10.5,glance);
    const overhead=1-ease(t,2.25,4.1)+glance;
    const pitch=mix(.58+.18*wide-.32*push+.25*reset,1.19,overhead);
    const yaw=(.35*cos(t*.32)-.16*sin(t*.58))*(1-.85*overhead);
    camera.position.set(x+dist*sin(yaw),dist*sin(pitch),dist*cos(pitch)*cos(yaw));
    camera.lookAt(x,mix(1.05+.16*push,.21,overhead),-.19*overhead);
    camera.rotateZ(.045*sin(.33*t));
    motes.rotation.y=t*.07;
    nib(t);
    left(t-2.4);
    unfold(t-8.4);
    robot(t);
    const [start,str]=lines.filter(l=>t>=l[0]).at(-1)||lines[0];
    const n=Math.min(str.length,Math.max(0,floor((t-start)*Math.max(9,str.length/2.7))));
    const error=t>=23&&t<26;
    strip.material.opacity=t<12?0:ease(t-start,0,.42)*(1-ease(t-start,4.77,5.84))*(1-ease(t,29.5,31));
    strip.visible=strip.material.opacity>0;
    const shown=str.slice(0,n)+(n<str.length||floor(t*2)%2?'▏':'');
    if(t>=12&&last!==shown+error){
      const c=ink.image.getContext('2d');
      c.clearRect(0,0,1600,156);
      c.shadowColor='#11091a';c.shadowBlur=8;
      c.strokeStyle='#190b20c9';c.lineJoin='round';c.lineWidth=8;
      c.textBaseline='middle';c.textAlign='center';c.font=start===26?'72px VT323':'italic 60px Georgia, serif';
      c.strokeText(shown,800,80);
      text(c,start===26?'72px VT323':'italic 60px Georgia, serif',error?'#ff8e6a':'#ffe8bb',shown,800,80);
      if(error) {
        // A compiler diagnostic under the verb Inform cannot interpret.
        const x=800-c.measureText(shown).width/2+c.measureText('The robot ').width;
        const w=c.measureText('wonders').width;
        c.strokeStyle='#ff8161';
        c.lineWidth=4;
        c.beginPath();
        for(let i=0;i<w;i+=6)c.lineTo(x+i,114+4*(i%12?1:-1));
        c.stroke();
        c.fillStyle='#cf3024';
        c.beginPath();
        c.arc(1402,78,35,0,PI*2);
        c.fill();
        text(c,'bold 54px serif','#ffefce','!',1402,82);
      }
      ink.needsUpdate=true;
      last=shown+error;
    }
    book.position.x=.09*sin(t*45)*(1-ease(t,23,23.55))*(error?1:0);
  }
  return {scene,camera,update};
}

// Twine. Each passage has an emblem, so the reader's route can be followed
// without reading a dozen passages of prose from the back of the room.
function backdrop(scene, inner, outer, grid, rnd) {
  scene.background=canvas(1280,720,c=>{
    const gradient=c.createRadialGradient(640,360,44,640,360,760);
    gradient.addColorStop(0,inner);
    gradient.addColorStop(1,outer);
    c.fillStyle=gradient;
    c.fillRect(0,0,1280,720);
    c.fillStyle=grid;
    for(let x=0;x<1280;x+=40)for(let y=0;y<720;y+=40)c.fillRect(x,y,2,2);
    for(let i=0;i<100;i++){
      const x=rnd()*1280,y=rnd()*720;
      c.fillStyle=i%3?'#ffffff6d':'#8aeaff7d';
      c.fillRect(x-4,y,9,1);
      c.fillRect(x,y-4,1,9);
    }
  });
}
function inkPath(c,fill,...pts) {
  c.fillStyle=fill;
  c.beginPath();
  pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.closePath();
  c.fill();
}
function passageIcon(c,icon) {
  // A library, an archway and the objects one might find beyond it.
  const navy='#162351', gold='#ffb735', blue='#405fe3';
  c.fillStyle=navy;
  c.fillRect(0,0,126,126);
  if(icon===0){
    ['#6fa1ff','#fb6f93',gold,'#67dfcd'].forEach((color,i)=>{
      const h=[85,68,91,79][i];
      c.fillStyle=color;
      c.fillRect(i*23+19,107-h,17,h);
      c.fillStyle=navy;
      c.fillRect(i*23+19,94,17,3);
    });
  } else if(icon===1){
    c.fillStyle=gold;
    c.beginPath();
    c.arc(63,61,39,PI,2*PI);
    c.fill();
    c.fillRect(24,60,78,50);
    inkPath(c,blue,[24,45],[79,63],[79,110],[24,110]);
    c.fillStyle='white';
    c.fillRect(62,81,8,8);
  } else {
    text(c,'bold 94px serif',gold,['','', '☾','✧','♜','♥','♞','♣','☼','⚑'][icon],64,67);
  }
}
function panel(c,w,h,title){
  c.fillStyle='#f4f5ff';
  c.fillRect(0,0,w,h);
  c.fillStyle='#425bd6';
  c.fillRect(0,0,w,76);
  if(title)text(c,'52px VT323','#ffffff',title,33,37,'left');
  for(let n=0;n<3;n++){
    c.fillStyle='#a9ccff';
    c.fillRect(w-90+n*22,32,12,12);
  }
}
function editor(){
  const map=canvas(1024,640);
  let previous;
  return { map, type(t){
    const sentence='You wake up in the archive.', link='[[Open the door]]';
    const a=sentence.slice(0,floor(10*t)), b=link.slice(0,floor(6* Math.max(0,t-3)));
    const cursor=floor(t*2)%2?'▏':'';
    const key=a+b+cursor;
    if(previous===key) return;
    previous=key;
    const c=map.image.getContext('2d');
    panel(c,1024,640,'Archive');
    c.fillStyle='#e3e9fc';
    for(let y=154;y<608;y+=88)c.fillRect(40,y,944,2);
    text(c,'58px Georgia, serif','#222342',a+(t<3?cursor:''),76,285,'left');
    text(c,'bold 58px Georgia, serif','#3054de',b+(t>=3?cursor:''),76,372,'left');
    if(t>6.18){
      c.fillStyle='#3054de';
      c.fillRect(76,402,452,3);
    }
    map.needsUpdate=true;
  }};
}
async function network(scene,camera) {
  const map=group(scene);
  const pages=[
    // column, row, parent passage, icon, time of creation
    [0,0,-1,0,0], [1,0,0,1,8.3],
    [2, .5,1,2,10.2],[2,-.5,1,3,10.95],
    [3,1.5,2,4,12.1],[3,.5,2,5,12.5],[3,-.5,3,6,12.9],[3,-1.5,3,7,13.3],
    [4,2,4,9,13.7],[4,1,5,3,14],[4,0,5,8,14.25],[4,-1,6,4,14.5],[4,-2,7,1,14.85],
    [5,1.5,8,1,15],[5,.5,10,7,15.2],[5,-.5,11,2,15.45],[5,-1.5,12,5,15.65]
  ];
  const cards=[], links=[], route=[0,1,2,5,10,14];
  const active='#ffd851';
  for(const [col,row,parent,icon,start] of pages){
    const n=cards.length, x=col*5.6-14, y=row*3.37, z=sin(col*1.7)*.76;
    const point=new T.Vector3(x,y,z);
    const tile=group(map,x,y,z);
    const image=canvas(448,280,c=>{
      panel(c,448,280,['Archive','Open the door'][n]);
      if(n>1){
        c.fillStyle='#a5d5ff';
        c.fillRect(32,30,135,16);
      }
      c.save();
      c.translate(34,114);
      passageIcon(c,icon);
      c.restore();
      for(let i=0;i<4;i++){
        c.fillStyle=i===3?'#4460df':'#909ac0';
        c.fillRect(184,120+i*30,[202,165,222,115][i],11);
      }
    });
    const face=plane(tile,4,2.5,image,0,0,.04);
    face.material.transparent=false;
    const border=place(tile,new T.Mesh(new T.BoxGeometry(4.19,2.69,.25),
      new T.MeshBasicMaterial({color:0x7191dc})),0,0,-.13);
    const step=route.indexOf(n);
    cards.push({tile,point,face,border,step,start});
    if(parent===-1)continue;
    // Rounded elbow between the two passage boxes.
    const p=cards[parent].point;
    const path=new T.CubicBezierCurve3(p,new T.Vector3(x-1.3,p.y,p.z),
       new T.Vector3(p.x+1.3,y,z),point);
    const tube=new T.TubeGeometry(path,44,.065,6);
    const line=place(map,new T.Mesh(tube,new T.MeshBasicMaterial({color:0x86cfff})));
    const head=place(map,new T.Mesh(new T.ConeGeometry(.185,.41,8),line.material));
    line.position.z=-.6;
    head.position.copy(path.getPoint(.51));
    head.position.z-=.6;
    head.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),path.getTangent(.51));
    links.push({line,head,start,step,path});
  }
  const entry=editor(), first=cards[0].face, icon=first.material.map;
  const reader=place(map,new T.Mesh(new T.OctahedronGeometry(.43),
    new T.MeshBasicMaterial({color:active})));
  const glow=plane(reader,3,3,canvas(128,128,c=>{
    const g=c.createRadialGradient(64,64,5,64,64,62);
    g.addColorStop(0,'#ffdf4cce');g.addColorStop(1,'#ffb53700');
    c.fillStyle=g;
    c.fillRect(0,0,128,128);
  }));
  glow.material.depthWrite=false;
  const pathLights=links.map(({step,path})=>{
    if(step<0)return null;
    const beam=stroke(map,120,'#ffba35',.325);
    return (hop,t)=>{
      const len=unit(hop-step+1);
      beam.trace((u,p)=>{
        path.getPoint(u,p);
        p.y+=.18*sin(9*u+3*t)*sin(PI*u);
        p.z-=.17;
        return p;
      },0,len,1);
    };
  });
  const silk=Array.from({length:56},(_,j)=>stroke(map,90,j%3?'#549aff':'#79daef',j%4?.045:.12));
  const marker=flare(map,'#ffa31d',5,true);
  // Take a volume off the little shelf on the first passage. Its silver
  // and blue threads stay attached to that icon while the camera retreats.
  const shelf=group(camera),book=await volume(shelf,'twining'), from=new T.Vector3();
  const threads=[0,1,2].map(i=>stroke(shelf,84,i===1?'#ffeec3':'#7feaff',.013));
  return (t,spread)=>{
    const fold=ease(t,22.75,24.68), hop=unit((t-17)/4.96)*5;
    shelf.visible=spread>0;
    map.visible=fold<1;
    map.rotation.z=fold**2*1.14-.08*sin(t*.53)*ease(t,6,10);
    const weave=ease(t,8.8,18);
    map.rotation.y=weave*(.13*sin(t)+.23*sin(.36*t));
    map.rotation.x=weave*.28*cos(t*.71);
    silk.forEach((line,j)=>{
      const a=j*2.399963, ampl=3+(j%8)*1.45;
      const reach=unit((t-7-j*.07)/9);
      line.trace((u,p)=>{
        const q=(u-.5)*2;
        const angle=a+q*2.8+sin(t*.62+q*4);
        return p.set(q*19,cos(angle)*(.54+u*.7)*ampl,-5+sin(angle)*ampl*.54);
      },0,reach,.35*weave);
    });
    map.scale.setScalar(1-fold);
    if(!map.visible)return;
    first.material.map=t<7.55?entry.map:icon;
    if(t<7.55)entry.type(t);
    cards.forEach(({tile,point,border,start,step},i)=>{
      const scale=i?appear((t-start)*1.68):1;
      tile.visible=scale>0;
      tile.scale.setScalar(scale);
      tile.rotation.y=i?-.9*(1-ease(t,start,start+.55)):PI*sin(PI*ease(t,7.23,7.87))*.5;
      tile.position.z=point.z+.12*sin(i+t*1.5);
      const hit=step!==-1&&t>=17&&step<=hop;
      border.material.color.set(hit?active:0x7398ff);
      border.scale.setScalar(hit?1.07:1);
    });
    links.forEach(({line,head,start,step,path})=>{
      const u=ease(t,start-1.07,start+.13);
      line.visible=u>0;
      line.geometry.setDrawRange(0,floor(44*u)*36);
      head.visible=u>.55;
      line.material.color.set(step!==-1&&step<hop+.5?active:0x97daff);
      if(step>0&&hop>=step-1&&hop<=step){
        reader.position.copy(path.getPoint(ease(hop-step+1)));
        reader.position.z+=1.38;
      }
    });
    if(hop===0)reader.position.set(-14,0,1.38);
    pathLights.forEach(animate=>animate?.(hop,t));
    marker.position.copy(reader.position);marker.material.opacity=ease(t,16.7,17.03);
    reader.visible=t>=16.86;
    reader.rotation.z=t*4;
    reader.scale.setScalar(1+.13*cos(t*8));
    if(!shelf.visible)return;
    const age=t-8.85,arc=sin(PI*spread);
    first.localToWorld(from.set(-1.11,-.32,.06));
    camera.worldToLocal(from);
    from.multiplyScalar(-4/from.z);
    const x=mix(from.x,-1.47+.055*sin(age*1.6),spread);
    const y=mix(from.y,.08*cos(age*1.8),spread)+.37*arc;
    book(age,x,y,-4,(1.49+.06*cos(2*age))*(spread+.12*arc),
      -.11+.13*cos(age*1.23),1.48*(1-spread)+.27*sin(age*1.35),.1+.092*sin(2*age)-.43*arc);
    threads.forEach((thread,i)=>thread.trace((u,p)=>{
      const wave=sin(PI*u),phi=5*u+age*3+i*2.09;
      return p.set(mix(from.x,x,u)+.055*wave*cos(phi),
        mix(from.y,y,u)+wave*(.14*sin(phi)-.23*cos(age*1.5)),-4.01+.08*wave*cos(phi));
    },0,1,spread*.85));
  };
}
// One html file. Its printed passages become the creases in a folded dart.
function publish(scene, rnd){
  const page=canvas(640,788,c=>{
    c.fillStyle='#fff7dc';c.fillRect(0,0,640,788);
    c.strokeStyle='#4366c7';c.lineWidth=3;
    c.strokeRect(26,26,588,736);
    for(const y of [68,652]){
      c.beginPath();c.moveTo(55,y);c.lineTo(585,y);c.stroke();
    }
    for(let x=68;x<589;x+=48)for(let y=111;y<644;y+=48){
      c.fillStyle='#2b579c47';c.fillRect(x,y,4,4);
    }
    const points=[[320,142],[201,275],[439,275],[82,410],[320,410],[558,410],[220,554],[420,554]];
    for(const [a,b] of [[0,1],[0,2],[1,3],[1,4],[2,4],[2,5],[3,6],[4,7],[5,7]]){
      const [x,y]=points[a],[i,j]=points[b],k=(j+y)*.5;
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x,k,i,k,i,j);c.stroke();
    }
    for(const [i,[x,y]] of points.entries()){
      c.fillStyle='#4161ca';c.fillRect(x-41,y-32,82,64);
      c.fillStyle=i===6?'#ff7269':'#fff5cc';c.fillRect(x-36,y-17,72,44);
    }
    text(c,'92px VT323','#2a4294','story.html',320,705);
  });
  const geo=new T.PlaneGeometry(4.6,5.66,4,1);
  const mat=new T.MeshBasicMaterial({map:page,side:T.DoubleSide});
  const paper=place(scene,new T.Mesh(geo,mat));
  const edges=new Float32Array(10*3).fill(1);
  const shade=geo.setAttribute('color',new T.BufferAttribute(edges,3)).attributes.color;
  mat.vertexColors=true;
  const copies=Array.from({length:52},(_,i)=>({
    mesh:place(scene,new T.Mesh(geo,mat)),angle:i*2.39996,r:2+rnd()*9,speed:1.05+1.18*rnd(),delay:rnd()*2.04
  }));
  const tail=[-1,1].map(()=>stroke(scene,98,'#87ecff',.079,{fadeTail:true}));
  function flight(t,p,wing){
    const k=ease(t,26.4,28.23);
    return p.set(k*(2.62*sin(1.29*t)+wing*1.36),.32*sin(t*2)+k*(1.16*sin(2*t)-.48+wing*.55),k*(1.66*cos(t*1.41)+.5));
  }
  return t=>{
    const fold=ease(t,26.04,27.65),leave=ease(t,30.1,32);
    const scale=appear((t-24.23)/.93);
    paper.visible=t>24.23;
    if(!paper.visible){for(const {mesh} of copies)mesh.visible=false;
      for(const line of tail)line.mesh.visible=false;
      return;
    }
    const p=geo.attributes.position;
    for(let row=0;row<2;row++)for(let n=0;n<5;n++){
      const j=row*5+n;
      const x=(n-2)*1.15;
      const ridge=n===2;
      const wing=n===0||n===4;
      const tx=row?(wing?x:x*.22):x*.012;
      const y=row?(-2.83+fold*(wing?-.2:1.23)):2.83+fold*.94;
      p.setXYZ(j,mix(x,tx,fold),y,fold*row*(ridge?-1.14:wing?.52:.26));
      const k=ridge?.26:n===1?.61:n===4?.68:1;
      const f=mix(1,k,fold);
      shade.setXYZ(j,f,f,mix(f,1,.61));
    }
    geo.attributes.position.needsUpdate=shade.needsUpdate=true;
    paper.scale.setScalar(scale*(1-.36*fold+.9*leave));
    flight(t,paper.position,0);
    paper.position.x-=leave*1.8;
    paper.rotation.set(-fold*.79,sin(t*1.6)*(.19+.64*fold),-fold*(.66+.3*sin(t*2.8)));
    for(const [i,line] of tail.entries()){
      line.trace((u,q)=>{flight(u,q,i?1:-1);q.z-=7*(t-u)+.87;q.y-=1.05;return q;},
        t-1.5,t,fold*(1-leave));
    }
    for(const {mesh,angle,r,speed,delay} of copies){
      const k=t-26.7-delay;
      mesh.visible=k>0;
      if(k<=0)continue;
      const a=angle+k*.42,travel=ease(k,0,2);
      const radius=r*travel;
      mesh.position.set(cos(a)*radius*1.23,sin(a)*radius*.71,-.86-k*speed);
      mesh.scale.setScalar(.12+.16*travel);
      mesh.rotation.set(-.55+.86*cos(a),.34*sin(a),a-1.57);
    }
  };
}

export async function twine() {
  const {scene,camera}=stage(38),rnd=seed(2009);
  backdrop(scene,'#263279','#090926','#ffffff34',rnd);
  const stars=dust(scene,860,[56,36,14],0x91e6ff,.044,rnd);
  stars.position.z=-8;
  const animate=await network(scene,camera),send=publish(scene,rnd);
  const stars2=skyDust(scene,1300,[68,34,44],50);
  stars2.position.z=-13;
  function update(t){
    const door=ease(t,6.72,9.8), grow=ease(t,9.56,16.9), close=ease(t,22.96,25.43);
    const follow=ease(t,15.6,17.65)*(1-ease(t,21.63,23.85));
    const x=-14+2.8*door+11.2*grow+follow*mix(-13,13,unit((t-17)/5));
    const d=5.8-.67*ease(t,0,6)+6*door+19.5*grow-18.6*close+2*ease(t,26,32)-16*follow;
    const sway=.16*cos(t*.48)*(1-.46*grow);
    const spread=ease(t,8.85,10.68)*(1-ease(t,15.35,16.92));
    const center=x-.264*d*spread;
    camera.position.set(center+d*sin(sway),.082*d*sin(t*.7),d*cos(sway)*(1+.4*spread));
    camera.lookAt(center,follow*.71,0);
    camera.rotateZ(follow*.16*cos(.93*t));
    stars.rotation.z=t*.03;
    stars2.rotation.x=t*.057;
    animate(t,spread);
    send(t);
  }
  return {scene,camera,update};
}

// The very same 8 × 8 sprite in the paint tool and in the 16 × 16 room.
// Each row of a tile becomes a handful of extruded runs instead of 8 meshes.
const avatar=[
  ['..####..','.######.','.#.##.#.','.######.','..####..','.######.','..#..#..','.##..##.'],
  ['..####..','.######.','.#.##.#.','.######.','.######.','..####..','..#..#..','..#..#..']
];
const kitten=[
  ['........','.#...#..','.#####..','.#.#.#.#','.#####.#','..######','..#####.','..#..#..'],
  ['........','.#...#..','.#####.#','.#.#.#.#','.#####.#','..#####.','..#####.','..#..#..']
];
const heart=['.##..##.','########','########','########','.######.','..####..','...##...'];
const palettes=[
  ['#17359a','#669bff','#ffffe7'],
  ['#401755','#e469ab','#ffeb96'],
  ['#0d4549','#63bd91','#ffefb1'],
  ['#581835','#f68758','#ffe9a1'],
  ['#201246','#8963dd','#ffcf4e']
];
function stamp(b,pattern,x,y,z,d=1) {
  pattern.forEach((row,j)=>{
    for(const run of row.matchAll(/#+/g)){
      const w=run[0].length;
      b(x+run.index+w/2,y-j-.5,z+d/2,w,1,d,0xffffff);
    }
  });
}
function grove(scene,rnd,[paper,tile,actor]){
  const meadow=group(scene);
  const forest=[
    '................',
    '................',
    '................',
    '................',
    '................',
    'p..p.........p.p',
    'pp.pp.pp.....ppp',
    '.pp......pppp..p',
    'p.oo..f.......op',
    '..o..........o..',
    '.f....f......f..',
    '...o....f...o..p',
    'po..f......f.o.p',
    'op..o.f...ooo.p.',
    'ppp...oo...pp.pp',
    'pppppppppppppppp',
  ];
  const tiles={
    p:['...##...','..####..','.######.','..####..','.######.','########','...##...','...##...'],
    o:['........','........','..###...','.#####..','#######.','#######.','.#####..','........'],
    f:['........','...#....','..#.#...','...#....','...#.#..','.#.##...','..##....','........']
  };
  // Cabin, hills and stars, rendered with the same three inks as the editor.
  blocks(meadow,b=>{
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      b(8*i-60,8*j-60,-1.8,8.014,8.014,3,0xffffff);
    }
  },paper);
  blocks(meadow,b=>{
    for(let n=0;n<16;n++)for(const d of [-1,1]){
      b(8*n-60,d*65,0,7.5,1.8,2,0xffffff);
      b(d*65,8*n-60,0,1.8,7.5,2,0xffffff);
    }
    for(let i=0;i<128;i++){
      const hill=.5+.5*sin(i*.109);
      const h=floor(3+hill*12+3*sin(i*.27));
      b(i-63.5,6+h,0,1.03,2.1,.55,0xffffff);
    }
    for(let n=0;n<67;n++){
      const x=floor(120*rnd())-60,y=23+floor(rnd()*38);
      if(x>9&&x<36&&y>29)continue;
      if(n%5)b(x+.5,y+.5,0,1,1,.6,0xffffff);
      else stamp(b,['.#.','###','.#.'],x,y,0);
    }
    for(let n=0;n<102;n++){
      const x=floor(116*rnd())-58, y=floor(rnd()*45)-42;
      if(x>-52&&x<33&&y<-6&&y>-26) continue;
      stamp(b,n%5?['#.#','.##']:['###'],x,y,-.2,.71);
    }
  },tile);
  blocks(meadow,b=>{
    forest.forEach((row,j)=>[...row].forEach((ch,i)=>{
      if(tiles[ch])stamp(b,tiles[ch],i*8-64,64-j*8,.56,1.1);
    }));
    for(let i=0;i<13;i++)b(-25,i+14,2,31-2*i,1,1.4,0xffffff);
    b(-25,4.5,1,24,18,1.9,0xffffff);
    b(-17,22,1,4,11,1,0xffffff);
  },tile);
  blocks(meadow,b=>{
    b(-29,2.5,2,6,14,.6,0xffffff);
    b(-20,5,2,6,6,.6,0xffffff);
    for(let i=0;i<11;i++)b(-25,i+14,2.78,25-2*i,1,.2,0xffffff);
  },paper);
  blocks(meadow,b=>{
    b(-20,5,2.46,1,6,.4,0xffffff);
    b(-20,5,2.46,6,1,.4,0xffffff);
    b(-27.5,3,2.4,1,1,.4,0xffffff);
    b(-25,18,3,4,4,.7,0xffffff);
  },tile);
  const moon=blocks(meadow,b=>{
    const crescent=[];
    for(let y=10;y>-10;y--){
      let row='';
      for(let x=-10;x<10;x++)row+=x*x+y*y<100&&(x-4)**2+(y-4)**2>75?'#':'.';
      crescent.push(row);
    }
    stamp(b,crescent,12,54,0,1.5);
  },actor);
  const chimney=Array.from({length:4},()=>blocks(meadow,b=>stamp(b,['.##.','####','.##.'],-2,1,1),tile));
  // The room is printable in three inks. Unset the type in a spiral, from
  // the border inwards. Its little hand-stamped pieces go past the camera.
  const objects=meadow.children;
  const parts=objects.map(mesh=>{
    const data=mesh.instanceMatrix.array.slice(), spec=[];
    for(let i=0;i<mesh.count;i++){
      const x=data[16*i+12], y=data[16*i+13];
      const r=Math.hypot(x-18,y+14);
      const base=mesh===objects[0];
      spec.push([30.7-r*.026+rnd()*.46-(base?.7:0),.7+rnd()*.6,Math.atan2(y+14,x-18),r,rnd()]);
    }
    mesh.frustumCulled=false;
    return {mesh,data,spec};
  });
  const motes=sparks(meadow,3400);
  const mist=Array.from({length:3400},()=>[rnd()*6.28,rnd(),rnd(),rnd(),rnd()]);
  const glow=flare(meadow,'#ffc740',43,true);
  glow.position.set(24,-10,2);
  function release(t){

    glow.material.opacity=ease(t,22.6,23.1)*(1-ease(t,27,30))*(.57+.2*cos(5*t));
    const rise=ease(t,24,28.7), loosed=ease(t,29.3,31.8);
    if(t<24&&!motes.mesh.visible)return;
    motes.mesh.visible=t>=24;
    for(const {mesh,data,spec} of parts){
      const m=mesh.instanceMatrix.array;
      for(let i=0,j=0;i<spec.length;i++,j+=16){
        const [start,vel,a,r,fr]=spec[i];
        const u=ease(t,start,start+3.1);
        const rot=2.45*u*(.57+vel)+a, out=r+u*(15+fr*87);
        const x=data[j+12], y=data[j+13];
        const arc=rise*(1.75*sin(r*.15-3.7*t)+.037*r*sin(.94*t+r*.048)+6);
        const paper=mesh===objects[0];
        const size=paper?1-ease(u,0,.55):1-.25*u-.75*ease(u,.86,1),angle=u*vel*9;
        m[j]=data[j]*size*cos(angle);m[j+1]=data[j]*size*sin(angle);
        m[j+4]=-data[j+5]*size*sin(angle);m[j+5]=data[j+5]*size*cos(angle);
        m[j+10]=data[j+10]*size;
        m[j+12]=mix(x,18+out*cos(rot),ease(u,0,.18));
        m[j+13]=mix(y,-14+out*sin(rot),ease(u,0,.18));
        m[j+14]=data[j+14]+(paper?-u*64:arc*(1-u)+u*u*285*vel);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
    for(let i=0;i<mist.length;i++){
      const [phi,depth,offset,sz,d]=mist[i];
      const h=(depth+.112*t+.25*loosed)%1;
      const r=(10+offset*66)*(1+.5*sin(h*4+offset))+.18*offset;
      const a=phi+2.6*h+t*.17;
      const w=ease(t,24+offset*5.8,27.4+offset*3.3)*sin(PI*h);
      motes.set(i,24*(1-loosed)+r*cos(a),-11*(1-loosed)+r*sin(a),
        h*h*213-5,sz*sz*.95+.19,i%6===0?'#fff494':i%2?'#b689ff':'#f274ff',w*(.19+.66*d));
    }
    motes.commit();
  }
  return t=>{
    meadow.visible=t>7.65;
    release(t);
    meadow.scale.setScalar(ease(t,7.65,8.52));
    meadow.position.set(-44*(1-meadow.scale.x),-20*(1-meadow.scale.x),0);
    moon.position.y=sin(t)*1.34;
    chimney.forEach((puff,i)=>{
      const u=((t+i)%4)/4;
      puff.visible=u>0;
      puff.scale.setScalar(sin(u*PI)*1.24);
      puff.position.set(-17+u*6+sin(t+i),28+19*u,2);
    });
  };
}
function paint(hero,[paper,tile,actor]){
  // Build individually addressable voxels in the order they will be painted.
  const path=[];
  const painted=blocks(hero,b=>{
    avatar[0].forEach((row,j)=>[...row].forEach((ch,i)=>{
      if(ch==='#'){
        const x=i-3.5,y=3.5-j;
        path.push([x,y]);
        b(x,y,.19,.97,.97,.38,0xffffff);
      }
    }));
  },actor);
  const tools=group(hero);
  blocks(tools,b=>{
    b(0,0,-.33,8.3,8.3,.19,0xffffff);
    for(let i=0;i<=8;i++){
      b(i-4,0,.003,.05,8,.005,0xffffff);
      b(0,i-4,.003,8,.05,.005,0xffffff);
    }
  },tile);
  blocks(tools,b=>b(0,0,-.11,8,8,.21,0xffffff),paper);
  const palette=group(tools,5.34,0,0);
  blocks(palette,b=>b(0,0,-.21,1.57,4.32,.37,0xffffff),actor);
  [paper,tile,actor].forEach((mat,i)=>{
    blocks(palette,b=>b(0,1.36-i*1.36,0,1.26,1.26,.29,0xffffff),mat);
  });
  const cursor=group(tools);
  const pen=[
    '.......yy.', '......yyr.', '.....yyo..', '....yyo...', '...yyo....',
    '..yyo.....','.wwo......','.ww.......','K.........'
  ];
  blocks(cursor,b=>{
    pen.forEach((row,j)=>[...row].forEach((ch,i)=>{
      if(ch!=='.')b(i*.2,(8-j)*.2,0,.204,.204,.204,{y:0xffce58,r:0xef4276,w:0xffefd6,o:0xff8329,K:0x1b1138}[ch]);
    }));
  },new T.MeshBasicMaterial());
  return t=>{
    const u=unit((t-.51)/6.7)*path.length;
    painted.count=floor(u);
    painted.visible=t<8.89;
    tools.visible=t<8.89;
    const [x,y]=path[Math.min(path.length-1,floor(u))];
    const [a,b]=path[Math.max(0,floor(u)-1)];
    cursor.position.set(mix(a,x,ease(u%1,0,.61)),mix(b,y,ease(u%1,0,.61)),.66+.28*sin(u*PI)**2);
    cursor.visible=t<7.8;
    cursor.scale.setScalar(1-ease(t,7.25,7.8));
    palette.visible=t<7.9;
    palette.position.x=5.34+13*ease(t,7,8);
  };
}

export function bitsy(){
  const {scene,camera}=stage(38),rnd=seed(2017);
  backdrop(scene,'#4747ad','#100f35','#ffffff25',rnd);
  // Front faces hold the three palette colors. Slightly darker cut edges
  // become visible as the camera moves over and around the tiles.
  const materials=palettes[0].map(color=>new T.MeshLambertMaterial({color}));
  scene.add(new T.HemisphereLight(0xffffff,0x9986d8,1.61));
  place(scene,new T.DirectionalLight(0xffffff,2.24),-20,38,96);
  const groveFrame=grove(scene,rnd,materials);
  const hero=group(scene,-44,-20,3);
  const cat=group(scene,28,-20,3);
  const toolFrame=paint(hero,materials);
  function sprite(parent,frames){
    return frames.map(frame=>blocks(parent,b=>stamp(b,frame,-4,4,0,.94),materials[2]));
  }
  const player=sprite(hero,avatar), pet=sprite(cat,kitten);
  const joy=sprite(cat,[heart])[0];
  const speech=plane(scene,29,9,canvas(754,234,c=>{
    c.fillStyle='#fffdf0';
    c.fillRect(0,0,754,184);
    c.fillRect(424,184,56,30);
    c.fillRect(451,214,29,20);
    c.fillStyle='#201244';
    c.fillRect(8,8,738,168);
    text(c,'60px "Press Start 2P"','#fffdf0','I’m a cat.',377,93);
  }),23,-7,7);
  const walk=[[2,10],[3,10],[4,10],[5,10],[5,9],[6,9],[7,9],[8,9],[9,9],[10,9],[10,10]];
  function update(t){
    toolFrame(t);
    groveFrame(t);
    const step=Math.min(10,Math.max(0,floor((t-12)/.54)));
    const [i,j]=walk[step];
    hero.position.set(i*8-60,60-j*8,3+ease(t,24,28.7)*9);
    cat.position.z=hero.position.z;
    const beat=floor(t*2.25)%2;
    player.forEach((m,k)=>m.visible=t>=8.89&&beat===k);
    pet.forEach((m,k)=>m.visible=t>8.89&&beat===k);
    const talk=appear((t-17.94)/.75)*(1-ease(t,22.1,22.63));
    speech.visible=talk>0;
    speech.scale.setScalar(talk);
    joy.visible=t>22.61;
    const flight=ease(t,27.1,33.4),grow=ease(t,23.7,30.5);
    const beatSize=1+.083*Math.pow(Math.max(0,sin(t*5)),5);
    joy.position.set(-4-24*flight,9+10*flight+sin(t*3)*.71,13*grow+flight*55);
    joy.scale.setScalar((.73+grow*1.4+flight*3.15)*appear((t-22.61)/.44)*beatSize);
    joy.rotation.y=.24*sin(t)*grow+2*PI*ease(t,29.1,32.4);
    for(const m of [...pet,...player]) m.scale.setScalar(1-ease(t,29.76,30.82));
    const change=unit((t-24)/8.5)*4;
    const current=floor(change),next=Math.min(4,current+1);
    materials.forEach((mat,k)=>{
      mat.color.set(palettes[current][k]).lerp(new T.Color(palettes[next][k]),ease(change%1,.43,.94));
    });

    // Zoom out from the grid, follow the encounter, then pull back to the room.
    const pull=ease(t,7.55,11.05), close=ease(t,12.35,18), reveal=ease(t,23.6,27.5);
    const x=-44*(1-pull)+23*(close-reveal);
    const y=-20*(1-pull)-16*(close-reveal);
    const dist=17.44+206*pull-153*close+151*reveal;
    const orbit=ease(t,24,28)*(1-ease(t,28,33.6));
    const angle=.16*cos(t*.57)+.58*orbit, tilt=.12*sin(t*.63)-.37*orbit;
    camera.position.set(x+dist*sin(angle),y+dist*sin(tilt),3+dist*cos(angle));
    camera.lookAt(x,y,3+68*flight);
    camera.rotateZ(.24*orbit*sin(t-.7));
  }
  return {scene,camera,update};
}
