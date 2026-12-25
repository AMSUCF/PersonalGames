import * as THREE from '../js/vendor/three.module.js';
import {ease,random} from './shared.js';
import {flare,sparks,stroke} from './radiance.js';
import {volume} from './books.js';

const { cos, sin, PI, round, min, max } = Math;
const tau = PI * 2;
// A multiplane camera. Artwork coordinates run down the page, from stage center.
function studio(color) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(color);
  const camera = new THREE.PerspectiveCamera(360 / PI * Math.atan(1/3),16/9,1,20000);
  function plane(w,h,z,draw,scale=1,pixels=false) {
    const canvas = document.createElement('canvas');
    canvas.width = w*scale;
    canvas.height = h*scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale,scale);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    if (pixels) map.magFilter = THREE.NearestFilter;
    // The film redraws only the animated cels. Avoid a fresh mip pyramid per frame.
    if (pixels || draw===mascot || draw===guide || draw===timeline) {
      map.minFilter = THREE.LinearFilter;
      map.generateMipmaps = false;
    }
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    mesh.paint = (...args) => {
      ctx.clearRect(0,0,w,h);
      ctx.save();
      draw(ctx,...args);
      ctx.restore();
      map.needsUpdate = true;
    };
    mesh.position.z = z;
    mesh.renderOrder = z;
    scene.add(mesh);
    return mesh;
  }
  return {scene,camera,plane};
}

const ink = '#271548';
const candy = ['#ff4f95','#ff8548','#ffe047','#6ef3c3','#1ebafa','#a57aff'];
function disc(c,x,y,r,fill,weight=0) {
  c.beginPath();
  c.arc(x,y,r,0,tau);
  c.fillStyle = fill;
  c.fill();
  if (weight) { c.lineWidth=weight; c.strokeStyle=ink; c.stroke(); }
}
function face(c,blink=false) {
  for (const s of [-1,1]) {
    disc(c,s*42,13,11,'#ff7890');
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(s*28,-6,7,blink ? 2 : 15,0,0,tau);
    c.fill();
    if (!blink) disc(c,s*28+2,-12,2.7,'white');
  }
  c.beginPath();
  c.arc(0,6,14,.14*PI,.86*PI);
  c.strokeStyle=ink;
  c.lineWidth=5;
  c.lineCap='round';
  c.stroke();
}
function mascot(c,morph,t) {
  // Vector tween: interpolate each control point from a circle to a star.
  c.translate(150,150);
  c.lineJoin='round';
  const outline = new Path2D();
  for (let i=0;i<10;i++) {
    const a=i*PI/5-PI/2, b=a+PI/5;
    const r=98+(i%2 ? -32 : 34)*morph, s=98+(i%2 ? 34 : -32)*morph;
    if(!i) outline.moveTo(0,-r);
    const d=98*(1-morph)/cos(PI/10);
    outline.quadraticCurveTo(d*cos(a+PI/10)+morph*(r*cos(a)+s*cos(b))/2,
      d*sin(a+PI/10)+morph*(r*sin(a)+s*sin(b))/2,s*cos(b),s*sin(b));
  }
  outline.closePath();
  c.strokeStyle=ink;
  c.lineWidth=20;
  c.stroke(outline);
  c.fillStyle='#ff8229';
  c.fill(outline);
  c.save();
  c.clip(outline);
  c.translate(-4,-12);
  c.fillStyle='#ffdf42';
  c.fill(outline);
  c.restore();
  disc(c,-53,-43,10,'#fffbd4');
  disc(c,-65,-23,5,'#fffbd4');
  face(c,t%3.8<.14);
}

function timeline(c,t,u) {
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  box(0,0,1320,150,ink);
  box(5,5,1310,140,'#ecebff');
  box(12,12,1296,126,'#d3cdec');
  const rows=['Motion','Shape'];
  const pen=(s,x,y,font)=>{c.font=font;c.fillStyle=ink;c.fillText(s,x,y);};
  for (let i=0;i<33;i++) {
    const x=210+i*33;
    if (i%4===0) pen(i===0 ? '1' : ''+(i+1), x+3,42,'bold 20px monospace');
    for(let j=0;j<2;j++) box(x,50+44*j,31,42,i%4===0?'#b5b3d3':'#fff');
  }
  rows.forEach((name,j)=>{
    const y=70+44*j;
    pen(name,66,y+10,'bold 28px sans-serif');
    box(26,y-12,24,24,ink);
    box(29,y-9,18,18,j?'#6ef3c3':'#a57aff');
    const k=ease(j?8.3:3.6,j?9.5:5,t),w=1056*k;
    if(k>0) {
      box(225,y-19,w,39,j?'#6ef3c3':'#b8a3ff');
      box(225,y-2,w,4,ink);
      c.fillStyle=ink;c.beginPath();c.moveTo(225+w,y);c.lineTo(209+w,y-10);c.lineTo(209+w,y+10);c.fill();
    }
    if(t>(j?8.3:.6)) disc(c,225,y,10,ink);
    if(t>(j?9.5:2.8)) disc(c,1281,y,10,ink);
  });
  const x=225+1056*u;
  box(x-2,10,4,134,'#ff284d');
  box(x-11,10,22,37,'#ff284d');
}

function stage(c) {
  c.fillStyle=ink;c.fillRect(0,0,1320,560);
  c.fillStyle='#fff9ee';c.fillRect(6,6,1308,548);
  for(let y=28;y<550;y+=28) for(let x=26;x<1310;x+=28) disc(c,x,y,1.6,'#decee0');
  for (let i=0;i<6;i++) {
    disc(c,1259,100+i*69,24,candy[i],4);
    disc(c,1252,92+i*69,6,'#ffffff88');
  }
  for(let j=0;j<5;j++){
    c.fillStyle='#ecebff'; c.fillRect(31,107+j*69,58,58);
    c.lineWidth=3;c.strokeStyle=ink;c.strokeRect(31,107+j*69,58,58);
    c.fillStyle=ink;c.font='bold 36px sans-serif';c.textAlign='center';
    if (j===0) c.fill(new Path2D('M45 119L77 142L62 144L53 154Z'));
    else c.fillText(['','◯','T','✎','▨'][j],61,148+j*69);
  }
}
const bounce = x => [880*(x-.5),225-193*sin(x*PI)];
function guide(c,t){
  c.translate(550,330);
  for(let i=0;i<=40*ease(3,5,t);i++) disc(c,...bounce(i/40),4,'#916bff');
  c.lineWidth=3;c.strokeStyle='#007ee8';
  for (const s of [-1,1]) {
    if (s>0 && t<2.8) continue;
    c.save();c.translate(440*s,225);
    if (s>0 || t>5) disc(c,0,0,70,'#ffdb4055');
    c.strokeRect(-78,-78,156,156);
    for(const x of [-78,78]) for (const y of [-78,78]) {
      c.fillStyle='white';c.fillRect(x-7,y-7,14,14);c.strokeRect(x-7,y-7,14,14);
    }
    c.restore();
  }
  if(t<4) {
    c.translate(-440+880*ease(.9,2.8,t),245-130*sin(ease(.9,2.8,t)*PI));
    c.lineJoin='round'; c.lineWidth=6;c.strokeStyle=ink;
    const p=new Path2D('M0 0L52 36L30 40L42 68L26 75L14 46L0 61Z');
    c.fillStyle='white';c.fill(p);c.stroke(p);
  }
}

// Collect the spinning, unrelated little icons of the early web.
function sticker(c,i) {
  c.translate(150,150);
  switch(i%5) {
    case 0:
      for(let j=0;j<9;j++) {
        c.rotate(tau/9);disc(c,0,-83,42,'#fff',7);
      }
      disc(c,0,0,65,'#ff5d99',8);
      c.scale(.8,.8);face(c);break;
    case 1:
      c.rotate(-.4);
      disc(c,0,0,82,'#9c88fd',9);
      disc(c,-26,-35,17,'#c5b5ff');
      disc(c,6,-55,8,'#c5b5ff');
      c.beginPath();c.ellipse(0,0,133,31,0,-.2,PI+.2);
      c.strokeStyle=ink;c.lineWidth=23;c.stroke();
      c.strokeStyle='#5bffdf';c.lineWidth=10;c.stroke();break;
    case 2:
      c.fillStyle='#ff6fbd'; c.lineJoin='round';
      c.lineWidth=10;c.strokeStyle=ink;
      const notes=new Path2D('M-63 60 V-81 L99 -106 V37 A42 34 0 1 1 74 11 V-50 L-38 -32 V70 A42 34 0 1 1 -63 34 Z');
      c.stroke(notes); c.fill(notes);break;
    case 3:
      disc(c,0,0,99,'#81fec1',10);
      disc(c,0,0,78,'#fff',6);
      disc(c,10,0,59,ink);
      disc(c,25,-18,19,'white'); disc(c,-16,17,9,'white');break;
    case 4:
      const spark=new Path2D('M0 -129 Q10 -9 120 0 Q10 13 0 129 Q-8 9 -120 0 Q-9 -4 0 -129Z');
      c.fillStyle='#fff5bf';c.fill(spark);c.strokeStyle=ink;c.lineWidth=7;c.stroke(spark);
  }
}

// Sample the tween itself. When the player disappears the last frame stays
// visible for a moment as independent phosphors, then becomes a broken trace.
function afterStar(scene,plane){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=300;
  const c=canvas.getContext('2d');
  mascot(c,1,20);
  const src=c.getImageData(0,0,300,300).data;
  const rnd=random(96),dots=[];
  for(let j=0;j<300;j+=3)for(let i=0;i<300;i+=3){
    const n=4*(i+j*300);
    if(!src[n+3])continue;
    const x=i-150,y=150-j;
    const color=(src[n]<<16)|(src[n+1]<<8)|src[n+2];
    dots.push([x,y,color,(x+y)/360+rnd()*.24,rnd(),rnd()]);
  }
  const particles=sparks(scene,dots.length,{add:false});
  particles.mesh.renderOrder=290;
  const title=plane(600,120,340,ctx=>{
    ctx.fillStyle='#ffce9b';ctx.font='44px "VT323"';
    ctx.textAlign='center';ctx.fillText('1996    –    2020',300,76);
  });
  title.paint();title.position.y=-170;
  const ember=flare(scene,'#ff772f',120,true);
  ember.renderOrder=510;
  const filament=stroke(scene,420,'#ff8658',6);
  const scan=stroke(scene,220,'#ffc359',3);
  filament.mesh.renderOrder=500;
  scan.mesh.renderOrder=501;
  return t=>{
    const wake=ease(26,27.15,t), breakage=ease(30,35.1,t);
    particles.mesh.visible=t>=26;
    title.visible=t>28;ember.visible=t>28;
    title.material.opacity=ease(28.5,30,t)*(1-ease(35,36.95,t));
    const end=ease(34,38,t);
    const width=ease(27.45,28.2,t)*(1-ease(35.13,37,t));
    ember.position.set(82*sin(2.03*t)*(1-end),sin(3.4*t)*3,490);
    ember.scale.setScalar(85+30*cos(2.6*t)+110*end);
    ember.material.opacity=(.62+.18*sin(t*3.4))*ease(31.4,35,t);
    const amplitude=12*wake+133*breakage*(1-end);
    filament.trace((u,p)=>{
      const x=u*2-1,wave=sin(46*x+9*t)*cos(9*x+2*t)*sin(PI*u);
      return p.set(600*x,amplitude*wave*.62*sin(t*1.94)*Math.exp(-2*x*x),420);
    },0,1,width);
    scan.trace((u,p)=>p.set(1020*(2*u-1),15*sin(u*14+t),419),0,1,width*.35);
    if(t<26)return;
    const lift=ease(26,28.6,t);
    const ax=300*sin(26*1.12)*(1-lift);
    const ay=-145*sin(52)*(1-lift)+44*lift;
    const angle=.26*sin(78)*(1-lift);
    const k=1.14+lift*.66;
    for(let i=0;i<dots.length;i++){
      const [x,y,color,a,b,d]=dots[i];
      const blast=ease(29.3+3.6*a,33.9+3.6*a,t);
      const f=blast*blast;
      const drift=sin(PI*blast);
      const dx=x*cos(angle)-y*sin(angle),dy=y*cos(angle)+x*sin(angle);
      particles.set(i,ax+dx*k+(b-.5)*1370*blast+80*drift*sin(y*.05+t),
        ay+dy*k+d*185*drift+420*(d-.53)*f-440*f,
        230+lift*140+drift*(d-.4)*710,
        k*(3.23+.21*cos(22*d+t))*(1-.76*blast),
        blast>.23&&b>.46?candy[i%6]:color,wake*(1-blast));
    }
    particles.commit();
  };
}

export async function flash() {
  const {scene,camera,plane}=studio('#120f25');
  const backdrop=plane(3800,3800,-650,c=>{
    c.translate(1900,1900);
    c.fillStyle='#7542ee'; c.fillRect(-1900,-1900,3800,3800);
    c.fillStyle='#6834d9';
    for(let j=0;j<32;j++){
      c.rotate(tau/32);
      c.beginPath();c.moveTo(0,0);c.lineTo(-105,2090);c.lineTo(105,2090);c.fill();
    }
    for(let y=-1800;y<1800;y+=32) for(let x=-1800;x<1800;x+=32) disc(c,x,y,4,'#885bf8');
  },.5);
  backdrop.paint();
  const board=plane(1320,560,-15,stage);
  board.position.y=-96; board.paint();
  const tracks=plane(1320,150,10,timeline);
  tracks.position.y=277;
  const path=plane(1100,660,0,guide);
  path.position.y=0;
  const star=plane(300,300,230,mascot,1.6);
  const script=plane(440,86,30,c=>{
    c.fillStyle=ink;c.fillRect(0,0,440,86); c.fillStyle='#70f4c3';
    c.font='bold 43px monospace';c.fillText('gotoAndPlay(1);',28,59);
  });
  script.paint();script.position.y=-287;
  const ghosts=afterStar(scene,plane);
  const book=await volume(scene,'flash');

  const rand=random(22);
  const icons=Array.from({length:32},(_,i)=>{
    const m=plane(300,300,55+i,sticker,.75);m.paint(i);
    return {m,i,a:i*2.4,r:300+rand()*480,rate:.23+rand()*.11,size:.4+rand()*.52};
  });

  // Make room in the star's flight for the book. Sample this path again
  // for each band of the rainbow, so its tail brushes the binding.
  const burst=t=>ease(14.7,16.35,t)*(1-ease(22.9,24.9,t));
  function fly(t) {
    const u=ease(12,15,t),k=burst(t);
    const [x,y]=bounce((1-cos(PI*max(0,t-5)/2))*.5);
    return [x*(1-u)+((300-152*k)*sin(t*1.12)+200*k)*u,y*(1-u)+(145-25*k)*sin(2*t)*u,230*u];
  }
  const trails=candy.map((color,i)=>{
    const g=new THREE.PlaneGeometry(1,1,36,1);
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,depthWrite:false}));
    m.renderOrder=1;
    m.frustumCulled=false;
    scene.add(m);
    return {m,p:g.attributes.position,i};
  });

  let guideTime,starShape,blink;
  function update(time) {
    const t=min(time,26), flight=ease(12,15,t), fall=ease(26,30,time);
    const u=(1-cos(PI*max(0,t-5)/2))*.5;
    const fade=1-ease(26.3,29,time);
    backdrop.rotation.z=t*.055;
    backdrop.material.opacity=fade;
    backdrop.scale.y=1-.996*ease(26,28.12,time);
    backdrop.rotation.z*=1-ease(26,28.12,time);
    backdrop.visible=fade>0;
    if (t<13.9) {
      tracks.paint(t,u);
      if (guideTime!==min(t,5)) {
        guideTime=min(t,5);
        path.paint(guideTime);
      }
    }
    for(const m of [tracks,board,path,script]) {
      m.material.opacity=1-ease(12.2,13.9,t);
      m.visible=m.material.opacity>0;
    }
    script.visible=t>10.3 && t<13.9;
    const [x,y,z]=fly(t);
    const k=burst(t),age=t-14.7,spin=sin(PI*k);
    book(age,(-159+28*cos(age*1.3))*k+x*(1-k),17*sin(age*1.6)*k-y*(1-k)+74*spin,352,
      307*(k+.16*spin)*(1+.06*sin(age*2.1)),-.14+.2*cos(age*1.46),
      1.68*(1-k)+.27*sin(age*1.8),.14+.113*sin(age*1.98)-spin*.48);
    const shape=ease(8.7,10.8,t);
    if (starShape!==shape || blink!==(t%3.8<.14)) {
      starShape=shape;
      blink=t%3.8<.14;
      star.paint(shape,t);
    }
    const lift=ease(26,28.6,time);
    star.position.set(x*(1-lift),-y*(1-lift)+44*lift,z+140*lift);
    star.scale.setScalar(.68+.4*flight+.12*sin(t*3)*flight);
    star.rotation.z=.26*sin(3*t)*(1-lift)+tau*ease(11.7,13.75,t);
    star.material.opacity=1-ease(26.1,27.24,time);
    star.visible=time<27.25;
    ghosts(time);
    for(const {m,p,i} of trails){
      m.visible=t>5 && fade>0;
      if(!m.visible) continue;
      m.material.opacity=ease(5,6,t)*fade;
      for(let j=0;j<=36;j++) {
        const q=j/36;
        const [tx,ty,tz]=fly(t-q*(.55+1.7*flight));
        const tie=k*ease(.27,1,q);
        const px=tx+tie*(-159+28*cos(age*1.3)-tx);
        const py=-ty+tie*(17*sin(age*1.6)+ty);
        for(let edge=0;edge<=1;edge++) p.setXYZ(j+37*edge,px,py+(3-i-edge)*22*(1-q+.52*tie)-1100*fall*fall,tz-5-q*82);
      }
      p.needsUpdate=true;
    }
    for (const {m,i,a,r,rate,size} of icons) {
      const v=ease(12.3+i*.1,13.7+i*.1,t);
      m.visible=v>0;
      const angle=a+rate*t, depth=sin(a+t*1.3);
      const d=ease(26+i*.06,28+i*.06,time);
      m.position.set(cos(angle)*r,-sin(angle)*r*.61-1550*d*d,65+depth*240);
      m.scale.set(size*v*(.9+.3*depth),size*v*(.9+.3*depth)*(1-.99*d),1);
      m.rotation.set(.32*cos(a+t),.42*sin(t*2+a),t*rate*1.5+a+d*4);
      m.material.opacity=fade;
    }
    const intro=1-ease(0,3,t), retreat=ease(26,38,time);
    camera.position.set(190*intro+sin(t*.45)*76,148*intro+cos(t*.5)*42,1310-210*intro-170*flight+415*retreat);
    camera.lookAt(-210*intro,118*intro,0);
    camera.rotateZ(-.093*sin(t*.93)*flight*(1-retreat)+.071*intro);
  }
  return {scene,camera,update};
}

// Adventure Game Studio. Pixel-painted scenery on separate depth planes.
const deep='#180f28', amber='#ffc657', ivory='#fff8bf', wood='#713341', lilac='#a295e4';
function pen(c) {
  const box=(x,y,w,h,color)=>{
    c.fillStyle=color;
    c.fillRect(round(x),round(y),round(w),round(h));
  };
  const oval=(x,y,w,h,color)=>{
    for(let i=-h;i<=h;i++){
      const dx=round(w*Math.sqrt(1-i*i/(h*h)));
      box(x-dx,y+i,dx*2+1,1,color);
    }
  };
  const star=(x,y,color,s=1)=>{
    box(x,y-s,1,s*2+1,color);
    box(x-s,y,s*2+1,1,color);
  };
  const glow=(x,y,r,color)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    box(x-r,y-r,2*r,2*r,g);
  };
  return {box,oval,star,glow};
}
function study(c) {
  const {box,oval,star}=pen(c);
  const rand=random(30);
  const wallpaper=c.createLinearGradient(0,0,0,118);
  wallpaper.addColorStop(0,'#1b143a');wallpaper.addColorStop(.56,'#51316e');wallpaper.addColorStop(1,'#2e194a');
  box(0,0,320,123,wallpaper);
  for(let j=0;j<10;j++) for(let i=0;i<34;i++) {
    const x=i*10+(j%2)*5,y=8+j*10;
    star(x,y,'#c79cfc33');
    box(x,y-3,1,1,'#c79cfc33');
  }
  box(0,113,320,13,deep);box(0,114,320,5,wood);box(0,114,320,1,'#b76355');
  box(0,121,320,1,'#552338');
  box(0,123,320,60,'#48233f');
  for(let j=0,y=125;y<180;j++,y+=4+j) {
    for(let x=-60+(j%2)*24;x<320;x+=62) {
      box(x,y,61,4+j,'#633044');
      box(x,y,61,1,'#874348');
      for(let i=0;i<4;i++) box(x+rand()*42,y+2+j*rand(),3+16*rand(),1,rand()>.5?'#582642':'#723344');
    }
  }
  // Concentric medallions and fringe of a woven rug.
  for(let i=0;i<8;i++) oval(164,148,106-i*9,22-i*2,[deep,'#eeaa5a','#7e2950','#bd3b5c','#702448','#d0515d','#eeaa5a','#882548'][i]);
  for(let i=0;i<34;i++) star(164+85*cos(i*tau/34),148+17*sin(i*tau/34),'#ffd082');
  for(let i=-2;i<=2;i++) star(164+i*14,148,'#ffbb8c',3-Math.abs(i));
  for(const s of [-1,1]) for(let j=-7;j<=7;j++) box(160+s*(106-j*j*.4),148+j*2,9,1,'#ffd183');
}
function books(c) {
  const {box,star}=pen(c);
  const rand=random(45);
  box(14,33,72,95,'#1a102c99');
  box(19,30,62,98,deep);
  box(20,32,60,92,'#673041');
  box(24,33,52,86,deep);
  for(let j=0;j<4;j++){
    const y=51+j*22;
    for(let x=25;x<72;) {
      const w=2+Math.floor(rand()*4),h=9+Math.floor(rand()*9);
      const color=['#247783','#aa3b52','#6952a4','#379688','#d77549','#a45e68'][Math.floor(rand()*6)];
      box(x,y-h,w,h,color);
      box(x,y-h,1,h,'#ffffff44');box(x,y-h,w,1,'#f2b772');
      box(x,y-3,w,1,'#23132e88');
      if(w>3) box(x+1,y-h+3,w-2,3,amber);
      x+=w+1;
    }
    box(21,y,58,4,'#864145');box(21,y,58,1,'#dd7e49');box(22,y+4,56,2,'#180f28cc');
  }
  box(16,27,68,6,deep);box(17,28,66,3,'#8f4248');box(17,28,66,1,'#e78955');
  box(23,22,20,5,'#cc7557');box(23,23,19,3,'#fbc278');box(21,18,24,4,'#4c92a7');
  for(let j=0;j<18;j++){
    const x=58+j*2,y=22+Math.sin(j)*4+Math.max(0,j-10)*3;
    box(x,y,2,4,'#407770');box(x+1,y,4,2,'#56be89');
  }
  star(62,18,'#f89785');star(76,20,'#faf39b');star(84,26,'#f891a0');
}
function nightWindow(c) {
  const {box,oval,star,glow}=pen(c);
  const rand=random(60);
  box(162,25,69,77,deep);
  const sky=c.createLinearGradient(0,22,0,96);
  sky.addColorStop(0,'#17225f');sky.addColorStop(.6,'#585ce7');sky.addColorStop(1,'#e09afa');
  box(166,29,61,67,sky);
  for(let j=0;j<60;j++) box(167+rand()*58,32+rand()*46,1,1,ivory);
  for(let j=0;j<8;j++) star(168+rand()*53,32+rand()*38,'#ffffff');
  glow(211,45,30,'#aedfffaa');oval(211,45,10,10,'#fffedd');
  for(let i=0;i<17;i++){
    const x=166+i*3.5, h=8+rand()*15;
    box(x,96-h,4,h,'#322962');
    box(x+1,98-h,1,2,'#ffb881');
  }
  box(195,26,3,70,'#402047');box(164,60,64,3,'#402047');
  box(195,26,1,70,lilac);box(164,60,64,1,lilac);
  box(153,23,87,3,amber);box(155,26,84,2,wood);
  for(const s of [-1,1]) {
    oval(196+44*s,24,3,3,amber);
    for(let i=0;i<79;i++){
      const w=8+round(i<44?17*(1-i/44)**.65:(i-44)*.2);
      const x=196+38*s;
      box(x-(s===1?w:0),27+i,w,1,'#9e224d');
      box(x-(s===1?w:0)+2,27+i,w-4,1,'#d44664');
      box(x-(s===1?w:0)+w*.55,27+i,3,1,'#7c1b46');
    }
    box(190+34*s,69,13,4,amber);
    box(191+34*s,69,11,1,ivory);
  }
  box(161,96,71,4,'#59315b');box(161,96,71,1,lilac);
  glow(200,80,80,'#7672ff4c');
}
function desk(c) {
  const {box,oval}=pen(c);
  oval(120,131,58,5,'#150e2aaa');
  for(const x of [78,153]){
    box(x,107,6,26,deep);box(x+1,109,2,22,'#843f44');
  }
  box(82,104,27,21,deep);
  for (let i=0;i<2;i++) {
    box(83,106+i*9,25,8,'#873e3e');box(83,106+i*9,25,1,'#bb6253');
    box(94,109+i*9,4,2,amber);
  }
  box(74,100,89,8,deep);box(75,101,87,4,'#9f4b48');box(75,101,87,1,amber);
  // A beige CRT and a little mechanical keyboard.
  box(103,95,34,5,'#ae7774');box(104,95,32,3,'#ffdda2');
  box(104,68,32,27,deep);box(105,69,30,25,'#d59883');box(106,69,28,22,'#ffdda2');
  box(108,72,24,18,'#582e46');box(109,73,22,16,'#192338');
  box(103,98,35,3,'#fff1bd');
  for(let x=106;x<137;x+=3) box(x,98,2,2,'#cb8f74');
  box(88,81,3,19,'#c67e56');box(82,98,15,2,amber);
  for(let j=0;j<13;j++) box(82-j*.38,69+j,14+j*.8,1,j<10?'#ffad49':'#ffce52');
  box(77,82,24,2,ivory);oval(89,84,3,2,'#fff8be');
  box(144,91,10,9,'#3799a2');box(144,92,2,7,'#7eddc2');box(154,93,3,5,'#3799a2');
}
function portal(c) {
  const {box,star,glow}=pen(c);
  const rand=random(881);
  box(243,41,51,84,deep);box(245,43,47,80,'#8e4651');
  box(246,44,45,1,amber);box(248,47,41,76,deep);
  const sky=c.createLinearGradient(0,48,0,123);
  sky.addColorStop(0,'#6751e9');sky.addColorStop(.6,'#ff9ee1');sky.addColorStop(.92,'#fff496');
  box(249,48,39,75,sky);
  for(let i=0;i<18;i++) star(251+rand()*34,50+rand()*48,'#fff');
  for(let x=249;x<288;x++){
    const y=round(103+9*sin(x*.2)+3*sin(x*.4));
    box(x,y,1,123-y,'#6848a7');
    box(x,y,1,1,'#ffa9d9');
  }
  for(let i=0;i<10;i++) box(249,106+i*2,39,2,i%2?'#f48ea9':'#ac51b9');
  for(let i=0;i<7;i++) box(264-i*1.5,105+i*2,6+i*2,1,ivory);
  glow(267,98,23,'#ffee86ce');
}
function doorLeaf(c) {
  const {box,oval,star}=pen(c);
  box(0,0,39,75,'#592441');
  for(let i=0;i<6;i++){
    box(1+i*6,1,5,73,'#844049');
    box(1+i*6,1,1,73,'#ac5751');
  }
  for(const y of [5,39]){
    box(5,y,29,31,wood);box(5,y,29,2,'#ac5751');
    box(5,y,2,31,'#ac5751');box(7,y+2,26,28,'#4d2043');box(8,y+3,25,27,wood);
  }
  star(19,20,amber,7);star(19,20,ivory,3);
  oval(6,54,4,4,deep);oval(6,53,3,3,amber);box(4,51,2,2,ivory);
}
function heroine(c,phase,reach,t=1) {
  const {box}=pen(c);
  const portrait=[
    '    HHHHHHH','  HHhhhhhHHH',' HHhhHHHHHHHH',' HHhHHHHHHHHHH',
    'HHHHHHHHHHHHHH','HHHHHHHHSSSSHH','HHHHHHHSSSSSSS','HHHHHHHGGGGGGGG',
    'HHHHHHHGSSEGGSE','HHHHHHHGGGGGGGG','HHHHHHHSSSSSS','HHHHHHHssSSM',
    'HHHHHHHsSSSS','HHHHHHHYYYY','HHHHHJYYYYYJ','HHHHjJJJyJJJ',
    'HHHjjJJJyJJJ','HHjJJJJJyJJJ','  JJJJJJyJJJ','  jJJJJJyJJJ','  jjjjjjjjjj'
  ];
  const palette={H:deep,h:'#8362a8',S:'#ffda9e',G:'#75dace',E:deep,s:'#de8372',M:'#c74865',Y:amber,y:wood,J:'#28aa9a',j:'#1a5f72'};
  const swing=round(sin(phase)*4);
  for(const s of [1,-1]){
    for(let j=0;j<10;j++) box(6+s*(2+swing*j/10),20+j,4,1,s>0?'#323059':deep);
    box(6+s*(2+swing),29,6,2,deep);
    box(8+s*(2+swing),29,3,1,'#986464');
  }
  portrait.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!==' ')box(i,j,1,1,palette[ch]);}));
  if (t%3.5<.2) box(10,8,5,1,palette.S);
  for(let j=0;j<10;j++){
    const x=6-swing*j/9+reach*j*1.42, y=15+j*(.74-1.12*reach);
    box(x,y,4,3,j>7?palette.S:palette.j);
  }
}
function cat(c,t) {
  const {box}=pen(c);
  const coat='#ffd57a';
  for(let i=0;i<5;i++)box(22-i,4+i*2,2*i,1+i,coat);
  box(5,9,19,8,coat);box(5,14,4,5,coat);box(18,14,3,5,coat);
  box(2,4,10,10,coat);
  for(let j=0;j<4;j++){
    box(2,j+1,j+1,1,coat);box(11-j,j+1,j+1,1,coat);
  }
  for(let j=0;j<7;j++)box(21+j*.7+sin(t*3)*j*.4,12-j,3,2,coat);
  box(3,7,2,2,deep);box(9,7,2,2,deep);box(6,9,2,1,'#dd5b65');
}

function effects(c,t,open,walking) {
  const {box,oval,star,glow}=pen(c);
  c.globalAlpha=ease(4,5,t);
  glow(89,83,57,'#ff99369e');
  glow(89,83,13,'#fff486a1');
  const heart=['0110110','1111111','1111111','0111110','0011100','0001000'];
  heart.forEach((row,y)=>[...row].forEach((bit,x)=>{
    if(+bit)box(113+x*2,75+y*2+sin(t*3),2,2,'#59ffd3');
  }));
  glow(120,81,32,'#28ffdd6d');
  for(let i=0;i<4;i++)box(147+sin(t*4+i),88-i*3,2,2,'#ffeabb84');
  for(let i=0;i<32;i++){
    const x=10+i*9+sin(t*.5+i)*4, y=30+(i*59+t*8)%90;
    if(sin(t*2+i)>0) box(x,y,1,1,'#fff4b8ab');
  }
  c.globalAlpha=open;
  for(let j=0;j<36;j++) box(250-j*1.7,123+j,38+j*2.8,1,'#ffb56944');
  glow(267,109,65,'#f886bbac');
  for(let j=0;j<17;j++) {
    const x=257+11*sin(t+j*3);
    star(x,121-(t*17+j*19)%61,ivory,sin(t*4+j*8)>0 ? 1:0);
  }
  c.globalAlpha=ease(10,11,t);
  oval(40+194*walking,140-10*walking,18,3,'#160f2ccc');
  c.globalAlpha=ease(22.8,23.3,t);
  oval(265,139,13,2,'#2f0f44bb');
  c.globalAlpha=ease(23.1,23.7,t);
  heart.forEach((row,y)=>[...row].forEach((bit,x)=>{
    if(+bit)box(254+x*2,100+y*2-9*ease(23,25,t),2,2,'#ff3673');
  }));
  c.globalAlpha=ease(21.4,22.2,t);
  star(258,98+sin(t*4)*2,'#fff7ad');
}

function overlay(c,t) {
  const {box,star}=pen(c);
  // A brush paints the mask. Each step shows the corresponding walk target.
  const u=ease(6,9.3,t);
  c.globalAlpha=1-ease(11,13,t);
  for(let y=130;y<169;y++) {
    const left=round(29-(y-130)*.4);
    const w=round((320-2*left)*u);
    box(left,y,w,1,'#3677ff66');
    for(let x=0;x<w;x++)if((x+y)%3===0)box(left+x,y,1,1,'#6ce2ff');
    if(y===130 || y===168)box(left,y,w,1,'#a8ffff');
  }
  c.globalAlpha=1;
  const spots=[[17,27,66,99],[103,67,34,34],[157,23,78,82],[244,42,49,82]];
  let x=23+274*u, y=148+12*sin(t*14);
  const accent=['#f6c761','#64ffdc','#88d8ff','#ff9492'];
  spots.forEach(([a,b,w,h],i)=>{
    const k=ease(9.8+i*1.23,10.75+i*1.23,t);
    x+=k*(a+w/2-x);y+=k*(b+h/2-y);
    if(k===1){
      const m=accent[i];
      c.globalAlpha=1-ease(15.1,16,t);
      box(a,b,w,h,m+'48');
      box(a,b,w,1,m);box(a,b+h,w,1,m);box(a,b,1,h,m);box(a+w,b,1,h,m);
      for(const dx of [a,a+w])for(const dy of [b,b+h])box(dx-1,dy-1,3,3,ivory);
    }
  });
  if(t>5.2&&t<15.7) {
    c.globalAlpha=ease(5.2,6,t)*(1-ease(15,15.7,t));
    star(x,y,deep,7);star(x,y,'#ffffff',5);box(x-1,y-1,3,3,deep);
  }
  if (t>15.7 && t<21) {
    c.globalAlpha=ease(15.7,16.2,t)*(1-ease(19,21,t));
    for(let i=0;i<4;i++) star(256+sin(t*4+i*PI/2)*7,97+cos(t*4+i*PI/2)*7,ivory);
  }
}

// Each community room is an alternate set, assembled from the same assets.
function community(c,seed) {
  const rand=random(seed*125+1);
  const {box,oval,star}=pen(c);
  const colors=['#64ebb3','#f7898c','#ffad62','#608adb','#c388ff','#e56592'];
  const color=colors[Math.floor(rand()*colors.length)];
  const sky=c.createLinearGradient(0,0,0,135);
  sky.addColorStop(0,deep);
  sky.addColorStop(1,color);
  box(0,0,320,180,sky);
  const outdoor=rand()>.4;
  if(outdoor) {
    oval(32+rand()*246,38+rand()*38,24,24,ivory);
    for(let j=0;j<45;j++) star(2+rand()*312,4+rand()*80,'#ffffcc');
    for(let j=0;j<22;j++){
      const x=j*16,h=20+rand()*50;
      if(seed%2) {
        box(x,135-h,16,h,deep);
        for(let i=0;i<10;i++)box(x+rand()*12,140-h+i*4,2,2,i%3?color:amber);
      } else {
        for(let k=0;k<h;k++) box(x-k*.34,132-h+k,2+k*.68,4,deep);
      }
    }
  } else {
    if(seed%3) books(c);
    else { c.save();c.translate(-145,0);nightWindow(c);c.restore(); }
    if (rand()<.5) nightWindow(c);
    else { c.save();c.translate(116,0);books(c);c.restore(); }
    portal(c);
    if(seed%3) desk(c);
  }
  box(0,128,320,52,deep);box(0,128,320,2,color);
  for(let i=0;i<60;i++)box(rand()*320,132+45*rand(),rand()*16,2,color+'77');
  c.save();c.translate(38+rand()*191,112);heroine(c,seed,0);c.restore();
  if(seed%3){c.save();c.translate(110+rand()*165,136);cat(c,seed);c.restore();}
  box(0,0,320,180,color+'29');
}

export function ags() {
  const {scene,camera,plane}=studio('#0f0820');
  const layer=(z,draw)=>plane(320,180,z,draw,1,true);
  const scenery=[study,nightWindow,portal,books,desk].map((draw,i)=>{
    // Limit transparent overdraw when the camera pushes in to the doorway.
    const [x,y,w,h]=[
      [0,0,320,180],[118,0,164,166],[241,40,56,88],[8,12,92,121],[56,64,132,74]
    ][i];
    const m=plane(w,h,i,c=>{ c.translate(-x,-y);draw(c); },1,true);
    m.geometry.translate(x+w/2-160,90-y-h/2,0);
    m.paint();
    return m;
  });
  const door=plane(39,75,2.4,doorLeaf,1,true);
  door.paint();
  door.geometry.translate(-19.5,0,0);
  const lighting=layer(5,effects);
  const mask=layer(6,overlay);
  const author=plane(26,32,8,heroine,1,true);
  author.scale.setScalar(1.55);
  const kitten=plane(32,20,7,cat,1,true);
  const threads=[0,1,2].map(i=>stroke(scene,200,['#fd8750','#ffbc66','#ffeda8'][i],.72,{fadeTail:true}));
  const torch=flare(scene,'#ffd485',39,true);
  const fall=sparks(scene,620);
  const rooms=[];
  for(let x=-3;x<=3;x++) for(let y=-3;y<=3;y++){
    if(!x&&!y)continue;
    const m=layer(-5,community);
    m.paint((x+3)*7+y+4);
    rooms.push({m,x,y});
  }
  function update(t) {
    const open=ease(20.3,21.9,t);
    const u=ease(5.65,9.81,t), fade=ease(5.35,6,t)*(1-ease(10,11,t));
    const here=(q,i,p)=>p.set(-137+275*q,-55+11*sin(q*28)+i*.94,7);
    threads.forEach((thread,i)=>thread.trace((a,p)=>here(a,i,p),Math.max(0,u-.34),u,fade));
    torch.position.set(105,-9,28);
    torch.material.opacity=.82*open*(1-ease(22,23.7,t));
    torch.scale.setScalar(22+26*open+16*sin(4*t));
    fall.mesh.visible=t>20;
    if(t>20){
      for(let i=0;i<620;i++){
        const q=(i*.478183+t*.54)%1,v=(1+cos(i*.718))*.5;
        const a=(i*2011%163)*.133;
        fall.set(i,104-64*q*v+q*cos(a)*35,-18+sin(a)*q*35+q*v*14,
          9+q*v*73,.36+v*.64,['#ff9847','#ffccc3','#ffffa0'][i%3],
          open*(1-q)*(1-ease(23,26,t)));
      }
      fall.commit();
    }
    const walk=ease(15.3,20.1,t)-.022*ease(21.1,22,t);
    const retreat=ease(24,32,t);
    scenery.forEach((m,i)=>{
      const v=i ? ease(i-.5,i+.72,t):1;
      m.position.y=130*(1-v)-6*sin(v*PI);
      m.material.opacity=v;
    });
    door.position.set(128,4.5+scenery[2].position.y,2.4);
    door.material.opacity=scenery[2].material.opacity;
    door.rotation.y=open*1.48;
    lighting.visible=t>4;
    if(lighting.visible)lighting.paint(t,open,walk);
    author.visible=t>=10;
    const step=ease(15.3,20.1,t)*PI*15;
    if(author.visible)author.paint(step,ease(19.8,20.3,t)-ease(20.65,21.45,t),t);
    author.position.set(-112+194*walk,-27+10*walk+Math.abs(sin(step))*2+sin(4*t)*.45,8);
    author.material.opacity=ease(10,11,t);
    mask.visible=t>=5.2 && t<=21;
    if(mask.visible)mask.paint(t);
    kitten.visible=t>=21.3;
    const hop=ease(21.3,23.3,t);
    if(kitten.visible)kitten.paint(t);
    kitten.position.set(110-3*hop,-24-16*hop+sin(hop*PI)*12,7);
    kitten.material.opacity=ease(21.3,22,t);

    // Push in to meet the visitor. Pull back through a wall of other games.
    const push=ease(16,23,t);
    const center=71*push*(1-ease(23,26,t));
    const intro=1-ease(0,6,t);
    camera.position.set(center-20*intro+10*sin(t*.38)+retreat*160,14*intro-20*push+retreat*86,
      264+intro*32-124*push+retreat*1320);
    camera.lookAt(center,-.31*center,0);
    camera.rotateZ(.09*sin(PI*retreat));
    for(const {m,x,y} of rooms) {
      const r=Math.hypot(x,y), v=ease(24+r*.7,25.2+r*.7,t);
      m.visible=v>0;
      m.material.opacity=v;
      // Curl the rooms into a panorama, with the author's room at its hinge.
      const angle=x*.275*retreat;
      const wave=sin(y*1.7-t*1.28);
      m.position.set(330*x*(1-retreat)+1250*sin(angle),y*191+wave*10,
        -6-278*(1-v)+1250*(1-cos(angle))+42*cos(x*2+y+t));
      m.rotation.y=(1-v)*1.5-angle;
      m.rotation.x=wave*.21;
    }
  }
  return {scene,camera,update};
}
