// Two ways to make a world. All motion is sampled from the chapter clock.
import * as THREE from '../js/vendor/three.module.js';

import {flare,sparks,stroke} from './radiance.js';
import {random} from './shared.js';

const TAU = Math.PI * 2;
const mix = (a,b,u) => a + (b-a)*u;
const ramp = (a,b,t) => Math.min(1, Math.max(0, (t-a)/(b-a)));
function ease(a,b,t) {
  const u = ramp(a,b,t);
  return u*u*(3-2*u);
}

function paper(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function sheet(w,h,map,transparent = false) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({
    map, transparent, depthWrite:!transparent, side:THREE.DoubleSide
  }));
}

function makeTurtle() {
  const body = new THREE.Group(), flippers = [];
  const cube = new THREE.BoxGeometry();
  function voxel(x,y,z,w,h,d,color) {
    const m = new THREE.Mesh(cube, new THREE.MeshLambertMaterial({ color }));
    m.position.set(x,y,z);
    m.scale.set(w,h,d);
    body.add(m);
    return m;
  }
  const mint = '#70ffc9', leaf = '#1cb39a', eyes = '#0c1d3d', trim = '#deff60';
  voxel(0,2,-5,5,3,3,mint);
  voxel(0,1,-6.5,3,1,1,'#fff7b5');
  voxel(0,1,4,1,1,2,leaf);
  for (const s of [-1,1]) {
    voxel(2*s,2.4,-6.5,1,1.6,.4,eyes);
    voxel(2.5*s,2.4,-5.5,.25,1.6,1,eyes);
    for (const end of [-1,1]) {
      const paddle = voxel(4*s,.65,2.5*end,3,1.1,2,mint);
      flippers.push({ paddle,s,end });
    }
  }
  for (const side of [-1,1]) {
    voxel(0,1.75,3.5*side,5,1.5,1,trim);
    voxel(3.5*side,1.75,0,1,1.5,6,trim);
  }
  voxel(0,2,0,6,2.1,6,leaf);
  voxel(0,3,0,5,1.6,5,'#00887b');
  voxel(0,4,0,3,1,3,leaf);
  voxel(0,4.54,0,1,.1,1,trim);
  const shadow = sheet(22,22,paper(96,96,c=>{
    const light = c.createRadialGradient(48,48,1,48,48,48);
    light.addColorStop(0,'#30ff9fbc'); light.addColorStop(1,'#30ff9f00');
    c.fillStyle = light; c.fillRect(0,0,96,96);
  }),true);
  shadow.rotation.x = -Math.PI/2;
  body.add(shadow);
  return {body,walk(t){
    for(const {paddle,s,end} of flippers) {
      paddle.position.z = 2.5*end + .85*s*Math.sin(t);
      paddle.rotation.y = -.35*s*end + .45*Math.sin(t);
    }
  }};
}

// Batch the turtle's pen strokes into one mesh. Each stroke is revealed
// along its length. The soft halo and bright core share the same quad.
function pen() {
  const xyz=[], uv=[], starts=[], colors=[];
  function line(x,y,a,b,begin,end,color,width) {
    const len=Math.hypot(a-x,b-y);
    const dx=(b-y)*width/len, dy=(x-a)*width/len;
    const rgb = new THREE.Color(color);
    for(let i of [0,1,2,2,1,3]) {
      const side=i%2?1:-1, u=i>>1;
      xyz.push(mix(x,a,u)+dx*side,mix(y,b,u)+dy*side,0);
      uv.push(u,side);
      starts.push(mix(begin,end,u));
      colors.push(rgb.r,rgb.g,rgb.b);
    }
  }
  function finish() {
    const geo=new THREE.BufferGeometry();
    for(const [k,data,n] of [['position',xyz,3],['uv',uv,2],['when',starts,1],['color',colors,3]])
      geo.setAttribute(k,new THREE.Float32BufferAttribute(data,n));
    const material=new THREE.ShaderMaterial({
      transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide,
      uniforms:{progress:{value:0}, intensity:{value:1}, lift:{value:0}, clock:{value:0}},
      vertexShader:`
        uniform float lift,clock;
        attribute float when;
        attribute vec3 color;
        varying vec3 ink;
        varying vec2 trace;
        void main(){
          trace = vec2(when,uv.y);
          ink = color;
          vec3 p=position;
          float r=length(p.xy);
          p.z+=lift*r*sin(.31*when-.76*clock);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform float progress;
        uniform float intensity;
        varying vec3 ink;
        varying vec2 trace;
        void main() {
          float d=abs(trace.y);
          float dx=max(0.01,fwidth(trace.y));
          if (trace.x>progress) discard;
          float core=max(0.,min(.14,d+.5*dx)-max(-.14,d-.5*dx))/dx;
          float a=.32*exp(-3.8*d)+.86*core;
          gl_FragColor = vec4(ink, a*intensity);
          #include <colorspace_fragment>
        }`
    });
    return new THREE.Mesh(geo,material);
  }
  return {line,finish};
}

function corner(i,r,n=36) {
  // Four turns return to the origin. Each new square turns another ten degrees.
  const a=Math.floor(i/4)*TAU/n;
  const x=i%4>1?r:0, y=i%4===1||i%4===2?r:0;
  return [x*Math.cos(a)+y*Math.sin(a), y*Math.cos(a)-x*Math.sin(a)];
}

export function logo() {
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(46,16/9,.05,200);
  scene.add(camera, new THREE.HemisphereLight('#ffffff','#207d62',2.25));
  const sun=new THREE.DirectionalLight('#fff5c7',2.2);
  sun.position.set(-4,8,3);
  scene.add(sun);
  scene.background=paper(800,450,c=>{
    const g=c.createLinearGradient(0,0,0,300);
    g.addColorStop(0,'#060d29');g.addColorStop(.52,'#072039');g.addColorStop(1,'#0d6963');
    c.fillStyle=g;c.fillRect(0,0,800,450);
  });
  scene.fog = new THREE.FogExp2('#073232',.023);

  const grid=paper(512,512,c=>{
    c.fillStyle='#031815'; c.fillRect(0,0,512,512);
    for(let i=0;i<512;i+=64) {
      c.fillStyle= i?'#08342c':'#095444';
      c.fillRect(0,i,512,1); c.fillRect(i,0,1,512);
      for(let j=0;j<512;j+=64) {
        c.fillStyle='#23845c';
        c.fillRect(i-1,j-1,3,3);
        if(i%256+j%256===0) {
          c.fillRect(i-8,j-1,17,3); c.fillRect(i-1,j-8,3,17);
        }
      }
    }
  });
  grid.wrapS=grid.wrapT=THREE.RepeatWrapping; grid.repeat.set(24,24);
  const floor=sheet(192,192,grid);
  floor.rotation.x=-Math.PI/2;
  floor.material.transparent=true;
  floor.material.depthWrite=false;
  floor.renderOrder=-1;
  scene.add(floor);

  const turtle=makeTurtle();
  scene.add(turtle.body);
  const main=pen(), field=pen();
  const palette=['#75ffb2','#68faef','#5eb9ff','#c686ff','#ff6bac','#ffbc61','#eff976'];
  for(let i=0;i<36*4;i++) {
    main.line(...corner(i,4), ...corner(i+1,4), i,i+1,palette[Math.floor(i/21)],.14);
  }
  const flower=main.finish();
  scene.add(flower);
  const echo=flower.clone();
  echo.material=flower.material.clone();
  scene.add(echo);
  const centerGlow=flare(scene,'#51fdc8',8);
  const stamen=flare(scene,'#ffca75',1.1,true);
  const fire=sparks(scene,1600),seed=random(1967);
  const seeds=Array.from({length:1600},()=>[seed(),seed(),seed(),seed()]);
  const ghostLines=[0,1,2].map(i=>stroke(scene,150,palette[2*i+1],.055,{fadeTail:true}));
  const flowers=new THREE.Group();
  scene.add(flowers);
  for(let row=0;row<5;row++) {
    const p=pen();
    for(let i=-6;i<=6;i++) {
      const x=i*9+row%2*4.5;
      // Reserve a clear silhouette for the original flower as the camera rises.
      if(x>-9 && x<9+row) continue;
      const y=6+Math.sin(row*3+i*2)*3+row*2;
      const r=1.3+.7*Math.cos(row*3+i*1.65)+row*.14;
      const start=21.12+row*.39+Math.abs(i)*.295;
      const index=Math.abs(2*i+row+4);
      p.line(x,0,x,y,start,start+1,'#36da90',.15);
      for(const s of [-1,1]) {
        const h=y*.35+s*.5, a=x+1.7*s;
        p.line(x,h,a,h+1,start+.4,start+1,'#79ffb0',.1);
        p.line(a,h+1,x+s*.5,h+1,start+1,start+1.3,'#79ffb0',.1);
        p.line(x+s*.5,h+1,x,h,start+1.3,start+1.5,'#79ffb0',.1);
      }
      for(let k=0;k<72;k++) {
        const [u,v]=corner(k,r,18),[a,b]=corner(k+1,r,18);
        p.line(x+u,y+v,x+a,y+b,start+1+k*.023,start+1+(k+1)*.023,palette[(index+Math.floor(k/36))%palette.length],.09);
      }
    }
    const layer=p.finish();
    layer.position.z=-row*6;
    layer.material.uniforms.intensity.value=1-row*.095;
    flowers.add(layer);
  }
  field.line(0,0,0,8,20.5,23,'#29fa8e',.18);
  field.line(0,2,-2,4,22,22.6,'#92ff95',.14);
  field.line(-2,4,-.5,3.6,22.6,23,'#92ff95',.14);
  field.line(-.5,3.6,0,2,23,23.3,'#92ff95',.14);
  flowers.add(field.finish());
  const stars=[];
  for(let i=1;i<950;i++) stars.push(Math.sin(i*23)*46,Math.cos(i*63)*24+25,Math.sin(i*19)*26-11);
  const stardust=new THREE.BufferGeometry();
  stardust.setAttribute('position',new THREE.Float32BufferAttribute(stars,3));
  const pollen=new THREE.Points(stardust,new THREE.PointsMaterial({size:.07,color:'#82edd2'}));
  scene.add(pollen);

  const text=paper(1280,92,()=>{});
  text.generateMipmaps=false; text.minFilter=THREE.LinearFilter;
  const caption=sheet(1.36,.098,text,true);
  caption.position.set(0,-.292,-1);
  caption.renderOrder=20; caption.material.depthTest=false; caption.material.fog=false;
  camera.add(caption);
  let printed;
  function command(cmd,t) {
    const caret=t%1<.55;
    if (printed===cmd+caret) return;
    printed=cmd+caret;
    const c=text.image.getContext('2d');
    c.clearRect(0,0,1280,92);
    c.font='58px "VT323"';
    const w=c.measureText(cmd).width;
    c.shadowBlur=15; c.shadowColor='#53ff99'; c.fillStyle='#d1ffe9';
    c.fillText(cmd,640-w/2,64);
    if (caret) c.fillRect(650+w/2,27,20,39);
    text.needsUpdate=true;
  }
  return {scene,camera,update(t) {
    const retreat=ease(2,9,t), zoom=ease(12.5,16,t), rise=ease(20,24.5,t), wide=ease(22,30,t);
    let progress=ease(1.5,5,t)+ease(6.3,7.7,t)+ease(7.95,9.2,t)+ease(9.4,10.65,t);
    if(t>=11.85) progress=4*ease(11.85,13.8,t)+140*Math.pow(ease(15,21.6,t),1.55);
    const i=Math.floor(progress), f=progress-i;
    const [x,y]=corner(i,4),[a,b]=corner(i+1,4);
    const size=(.142-.055*retreat-.052*zoom)*(1-ease(15,17,t));
    turtle.body.visible=size>0;
    turtle.body.scale.setScalar(size);
    turtle.body.position.set(mix(x,a,f),.068,-mix(y,b,f));
    turtle.body.rotation.y=-Math.PI/2*(i+ease(.83,1,f))-(Math.floor(i/4))*TAU/36;
    turtle.walk(23*progress+t*1.2);
    flower.material.uniforms.progress.value=progress;
    const bloom=ease(16,22,t),fly=ease(25,30,t);
    flower.material.uniforms.clock.value=t;
    flower.material.uniforms.lift.value=.48*bloom*(1-.65*fly);
    flower.material.uniforms.intensity.value=1.1-.31*bloom;
    floor.material.opacity=1-.81*rise;
    flower.position.y=.035+rise*8;
    flower.rotation.set((rise-1)*Math.PI/2,0,(t-21)*.09*ease(20,22,t));
    flowers.children.forEach(layer=>{layer.material.uniforms.progress.value=t;});
    const winding=bloom*(1-ease(27,30,t));
    echo.visible=bloom>0;
    echo.material.uniforms.progress.value=progress;
    echo.material.uniforms.lift.value=-.58*bloom;
    echo.material.uniforms.intensity.value=.22*bloom;
    echo.material.uniforms.clock.value=t;
    echo.position.copy(flower.position);
    echo.rotation.copy(flower.rotation);
    echo.rotation.z+=t*.26;
    echo.scale.setScalar(1.09+.06*Math.cos(t*2));
    pollen.rotation.y=t*.065;
    centerGlow.position.copy(flower.position);
    centerGlow.position.z=.02;
    centerGlow.material.opacity=(.55+.22*Math.sin(2.8*t))*bloom;
    stamen.position.copy(turtle.body.position);
    stamen.position.y+=size*4.4;
    stamen.material.opacity=.6+.27*Math.sin(t*6);
    stamen.scale.setScalar(1+ease(10,20,t)*2);
    if(t>15)stamen.position.copy(flower.position);
    const wind=ease(14.8,21.8,t);
    let current=0;
    for(const [a,b,h,q] of seeds){
      const age=(a+t*.246)%1;
      if(!wind){
        if(a>.13)continue;
        const d=Math.max(0,progress-a*4),k=Math.floor(d);
        const [x,y]=corner(k,4),[u,v]=corner(k+1,4);
        fire.set(current++,mix(x,u,d-k)+(q-.5)*a*3,.03+6*a*h,-mix(y,v,d-k),
          .044*(1-a*5),palette[1],1-a*7);
      }else{
        const r=.42+10*age,q1=b*TAU+age*1.6+t*.47;
        fire.set(current++,r*Math.cos(q1),flower.position.y+r*Math.sin(q1)*rise+age*1.6*h,
          (1-rise)*r*Math.sin(q1)+r*(q-.5)*1.8,.052+.046*age,palette[Math.floor(b*7)],wind*(.12+Math.sin(age*Math.PI)*.66));
      }
    }
    fire.commit(current);
    ghostLines.forEach((line,j)=>{
      line.trace((k,p)=>{
        const a=k*TAU*2+.69*t+j*TAU/3, r=(k+.15)*(4.6+j*1.23);
        return p.set(r*Math.sin(a),flower.position.y+r*Math.cos(a),r*.83*Math.sin(a*2.4+t*.95));
      },0,1,.67*winding);
    });
    const centerX=mix(0,2,retreat)*(1-zoom), centerZ=mix(0,-3.2,ease(1,5,t))*(1-retreat)-2*retreat*(1-zoom);
    camera.position.set(
      centerX+3.3*(1-retreat)-5*wide+2.6*Math.sin(4.4*wide),
      mix(2.2+retreat*7+zoom*10,5.2+wide*4.4,rise),
      centerZ+3.5+2*retreat-4*zoom+19*rise+wide*19-fly*19
    );
    camera.lookAt(centerX,.1+rise*7.0,centerZ);
    camera.rotateZ(-.18*Math.sin(retreat*Math.PI)+.16*Math.sin(bloom*Math.PI)-.21*Math.sin(wide*Math.PI));
    caption.visible=t<21;
    caption.material.opacity=1-ease(20,21,t);
    command(t<5.1?'? FORWARD 44':t<11?'? RIGHT 90   FORWARD 44':t<14?'? REPEAT 4 [FORWARD 44 RIGHT 90]':t<16?'? TO FLOWER': 'REPEAT 36 [SQUARE RIGHT 10]',t);
  }};
}

const black='#12131a', white='#fffef1';

// One-bit paint on each card. Seeded halftone skies, cut-paper mountains,
// the same path turning into water, the same sun turning into a planet.
function print(c,w,h,number) {
  function texture(n) {
    const tile=document.createElement('canvas');
    tile.width=tile.height=4;
    const g=tile.getContext('2d');
    g.fillStyle=white; g.fillRect(0,0,4,4); g.fillStyle=black;
    [0,10,2,8,5,15,7,13,1,11,3,9,4,14,6,12].slice(0,n)
      .forEach(i=>g.fillRect(i%4,i>>2,1,1));
    return c.createPattern(tile,'repeat');
  }
  const light=texture(2),grey=texture(6),dark=texture(12);
  function rect(x,y,w,h,color=black) {
    c.fillStyle=color; c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function path(points,color=black) {
    c.beginPath(); points.forEach(([x,y])=>c.lineTo(x,y));
    c.closePath(); c.fillStyle=color; c.fill();
  }
  function disk(x,y,r,color) {
    c.fillStyle=color;
    for(let j=-r;j<=r;j++) {
      const l=Math.round(Math.sqrt(r*r-j*j));
      c.fillRect(x-l,y+j,2*l+1,1);
    }
  }
  function tree(x,y,s) {
    rect(x-2,y-s,4,s);
    for(let i=0;i<4;i++) {
      const dx=s*(.15+i*.035), mid=y-s*(1.25-.21*i);
      path([[x,mid],[x+dx,mid+s*.44],[x-dx,mid+s*.44]]);
    }
  }
  const night=number%3===2, sea=number%3===1;
  const seed=number*33;
  const sky=night?black:light;
  rect(0,0,w,h,sky);
  for(let i=0;i<52;i++) {
    const x=Math.floor(205+203*Math.sin(i*22.3+seed));
    const y=Math.floor(65+58*Math.sin(i*56.8+seed));
    if(night) {
      const d=i%4?0:2;
      rect(x-d,y,2*d+1,1,white); rect(x,y-d,1,2*d+1,white);
    } else if(i%4===0) {
      for (let k=0;k<3;k++) rect(x-6*k,y+3*k,24+k*16,4,white);
    }
  }
  const sun=number>2?90+Math.floor(Math.abs(Math.sin(seed))*175):night?188:sea?243:272;
  disk(sun,night?74:88,night?40:36,night?white:black);
  if(night) {
    c.save(); c.translate(sun,74); c.rotate(-.28);
    for(let i=-77;i<78;i++) {
      const y=11*Math.sqrt(1-(i/78)**2);
      if(Math.abs(i)>38) rect(i,-y,1,3,white);
      rect(i,y,1,6,black); rect(i,y+2,1,3,white);
    }
    c.restore();
  }
  for(let j=0;j<2;j++) {
    let x=-95;
    for(let i=0;i<6;i++) {
      const height=24+(i*23+seed+19*j)%49, y=146+j*22;
      path([[x,y],[x+70,y-height],[x+95,y-height*.54],[x+113,y-height*.63],[x+162,y],[x+162,200],[x,200]],black);
      path([[x+70,y-height+3],[x+73,y-height*.57],[x+94,y-height*.48],[x+135,y],[x+158,y],[x+111,y-height*.58],[x+94,y-height*.5]],j?dark:grey);
      path([[x+48,y-height*.7],[x+70,y-height+3],[x+80,y-height*.72],[x+66,y-height*.83],[x+62,y-height*.7],[x+58,y-height*.79]],white);
      x+=73+(i*34+seed+j)%48;
    }
  }
  if(sea) {
    rect(0,153,w,h,white);
    for(let i=0;i<100;i++) rect(202+204*Math.cos(seed+i*14.7),156+(i*33)%93,i%19+4,1,i%2?dark:black);
    // A little sloop
    path([[97,170],[218,170],[195,187],[120,187]]);
    path([[112,166],[167,73],[167,166]],black);
    path([[117,163],[165,84],[165,163]],white);
    rect(169,64,3,110); path([[174,113],[206,165],[174,165]]);
    path([[172,65],[194,71],[172,78]]);
    for(let i=0;i<4;i++) rect(123+16*i,175,5,4,white);
  } else {
    rect(0,167,w,h,night?dark:grey);
    for(let i=0;i<37;i++) tree(i*11,171,12+(i*19+seed)%47);
    path([[151,175],[176,175],[209,194],[159,210],[246,243],[118,243],[105,211],[191,193]],white);
    if (!night) {
      rect(146,102,11,39);
      path([[109,151],[158,102],[206,151],[198,151],[198,176],[116,176],[116,151]]);
      path([[121,145],[158,110],[193,145],[193,173],[121,173]],white);
      rect(151,146,15,28);rect(132,146,12,13);rect(173,146,12,13);
      for(const x of [132,173]) {rect(x+5,146,2,13,white);rect(x,152,12,1,white);}
      disk(145,91,5,white); disk(135,81,7,white); disk(118,72,9,white);
    }
    for(const x of [18,58,329,388]) tree(x,205,70+(x*12+seed)%90);
  }
  rect(0,0,w,20,white);rect(0,20,w,2);
  for(let i=3;i<19;i+=3) rect(3,i,w-6,1);
  rect(9,1,18,19,white); rect(12,4,12,12); rect(13,5,10,10,white);
  rect(w/2-18,1,36,19,white);
  c.font='19px "VT323"'; c.textAlign='center'; c.fillStyle=black;
  c.fillText(String(number+1).padStart(2,'0'),w/2,16);
  rect(0,0,w,2); rect(0,0,2,h); rect(w-2,0,2,h);rect(0,h-2,w,2);
}

function buttonArt(inverted) {
  return paper(96,36,c=>{
    c.fillStyle=black; c.beginPath(); c.roundRect(0,0,96,36,7); c.fill();
    c.fillStyle=white; c.beginPath(); c.roundRect(2,2,92,32,5); c.fill();
    if(inverted) { c.fillStyle=black; c.fillRect(3,3,90,30); }
    c.fillStyle=inverted?white:black;
    c.font='25px "VT323"'; c.fillText('Next',14,25);
    c.beginPath(); c.moveTo(70,10); c.lineTo(79,18); c.lineTo(70,26); c.fill();
  });
}

function handArt() {
  return paper(20,24,c=>{
    const outline=['   XX','  X..X','  X..X','  X..X','  X..X','  X..XXX','  X..X..XXX','  X..X..X..XXX','  X..X..X..X..X','  X.....X..X..X','XXX...........X','X..X..........X',' X..X.........X',' X............X','  X...........X','   X..........X','    X........X','     X.......X','     X..XX.X.X','     X..XX.X.X','     XXXXXXXXX'];
    outline.forEach((s,y)=>[...s].forEach((ch,x)=>{
      c.fillStyle=ch==='X'?black:white;
      if(ch!==' ') c.fillRect(x,y,1,1);
    }));
  });
}

export function hypercard() {
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(40,16/9,.1,150);
  // The branching desktop uses the same one-bit marks as the cards.
  const bg=paper(1280,720,c=>{
    const g=c.createRadialGradient(640,360,3,640,360,690);
    g.addColorStop(0,'#fffef1');g.addColorStop(1,'#666674');
    c.fillStyle=g;c.fillRect(0,0,1280,720);
    for(let j=0;j<360;j++)for(let i=0;i<640;i+=2){
      c.fillStyle=(j*2+i)%4?'#edf1fc54':'#0c0c2733';c.fillRect(2*i+(j%2)*2,j*2,2,2);
    }
  });
  scene.background=bg;
  const topography=new THREE.Group();scene.add(topography);
  const field=[];
  for(let j=0;j<74;j++){
    const a=j*2*Math.PI/74;
    let old=null;
    for(let k=0;k<68;k++){
      const r=4+46*k/68;
      const th=a+1.14*Math.sin(.132*r)+.09*Math.sin(r*.35+3*a);
      const p=[r*Math.cos(th)*1.26,r*Math.sin(th),Math.sin(6*a+r*.27)*2.6];
      if(k)field.push(...old,...p);
      old=p;
    }
  }
  const waves=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(field,3)),
    new THREE.LineBasicMaterial({color:black,opacity:.33,transparent:true}));
  waves.position.z=-12; topography.add(waves);
  const stack=new THREE.Group();
  scene.add(stack);
  const button=buttonArt(false),active=buttonArt(true);
  const cards=[];
  // A stack becomes a network. The nodes are the actual cards we've just seen.
  const spots=[[-10,2],[11,-1],[0,0],[1,6],[3,-6],[-9,-5],[11,5],[-19,6],[19,-6],[-18,-2]];
  spots.forEach((_,i)=>{
    const map=paper(400,240,(c,w,h)=>print(c,w,h,i));
    map.magFilter=THREE.NearestFilter;
    const card=sheet(8,4.8,map), shadow=sheet(8,4.8,null);
    shadow.material.color.set(black);
    shadow.position.set(.12,-.12,-.04);
    card.add(shadow);
    // Front matter is on another cel: a flock, a wisp, falling stars.
    const flock=sheet(5.9,1.28,paper(296,64,c=>{
      for(let n=0;n<7;n++){
        c.fillStyle=i%3===2?white:black;
        const x=18+36*n,y=20+Math.round(11*Math.sin(8*n+i+1));
        if(i%3===2){
          c.fillRect(x-1,y-3,2,7);c.fillRect(x-3,y-1,7,2);
        }else{
          for(let u=-3;u<4;u++)c.fillRect(x+u,y-Math.min(2,Math.abs(u)),1,2);
        }
      }
    }),true);
    flock.material.map.magFilter=THREE.NearestFilter;
    card.add(flock);
    const next=sheet(1.92,.72,button);
    next.position.set(2.48,-1.48,.04);
    card.add(next);
    cards.push({card,next,flock});
    stack.add(card);
  });

  const script=sheet(6.6,2.72,paper(660,272,(c,w,h)=>{
    c.fillStyle=black; c.fillRect(0,0,w,h);
    c.fillStyle=white; c.fillRect(4,4,w-16,h-16);
    c.fillStyle=black;
    for(let i=10;i<43;i+=5) c.fillRect(12,i,w-32,2);
    c.fillRect(4,47,w-12,3); c.fillStyle=white; c.fillRect(24,4,42,42);
    c.strokeStyle=black; c.lineWidth=3; c.strokeRect(32,12,26,26);
    c.fillStyle=black; c.font='58px "VT323"';
    c.fillText('on mouseUp',36,109);
    c.fillText('go to next card',92,170);
    c.fillText('end mouseUp',36,231);
  }));
  cards[0].card.add(script);
  const hand=handArt();
  hand.magFilter=THREE.NearestFilter;
  const pointer=sheet(.92,1.104,hand,true);
  stack.add(pointer);

  const edges=[[2,0],[2,1],[2,3],[0,3],[0,5],[2,4],[3,6],[4,5],[1,4],[1,6],[0,7],[1,8],[0,9],[5,9],[7,9]];
  const links=edges.map(([a,b])=>{
    const thread=sheet(1,.115,null);
    thread.material.color.set(black);
    const bead=sheet(.32,.32,null);
    bead.material.color.set(white);
    stack.add(thread,bead);
    return {a,b,thread,bead};
  });

  return {scene,camera,update(t) {
    const intro=ease(.3,5.6,t), popup=ease(9.6,10.25,t)-ease(14.1,14.7,t);
    const spread=ease(21,27,t), out=ease(22,30,t);
    const flip1=ease(15.6,17.6,t), flip2=ease(18.9,20.7,t);
    const progress=flip1+flip2;
    stack.rotation.set(-.55*(1-intro)+.21*out, .75*(1-intro)-.08*Math.sin(t*.36)-.24*out,-.18*(1-intro)+.06*out);
    camera.position.set(0,0,11.8-2.9*intro-popup*.94+.28*Math.sin(t*1.35)+20*out);
    waves.rotation.z=.087*t;
    waves.position.set(2.3*Math.sin(t*.68),2.7*Math.cos(.35*t),-12);
    waves.material.opacity=.35-.2*intro+.23*out;
    const curl=ease(24,30,t);
    camera.position.x=-1.73*curl;
    camera.position.y=2*curl;
    camera.lookAt(0,0,0);
    camera.rotateZ(-.1*Math.sin(curl*Math.PI));
    cards.forEach(({card,next,flock},i)=>{
      const [x,y]=spots[i];
      const offset=i-progress;
      const flip=i===0?flip1:i===1?flip2:0;
      const air=Math.sin(flip*Math.PI);
      const fan=(1-intro)*Math.sin(t*.53+i*.27);
      const z=-Math.abs(offset)*(.47-.29*intro)+air*3.2;
      card.position.set(
        mix(offset*(.12+.4*fan)-15*flip,x,spread),
        mix(-.12*offset+1.55*fan+air,y,spread)+out*.32*Math.sin(t+i),
        mix(z,Math.cos(i*6.8),spread)
      );
      card.position.z+=curl*(3*Math.cos(x*.36)+.26*x);
      card.rotation.set(curl*y*.075,-.56*air-.027*x*curl,.1*fan*i+.21*air);
      flock.position.set(.86*Math.sin(.7*t+i),1.43+.21*Math.cos(t+4*i),.045);
      flock.rotation.z=.13*Math.cos(.78*t);
      card.visible=(flip<1 || spread>0)&&(intro<1 || i<=Math.ceil(progress)+1 || i===9 || spread>0);
      const drag=i?1:ease(6.6,8.35,t);
      next.visible=drag>0;
      next.scale.set(drag,drag,1);
      next.position.set(1.52+.96*drag,-1.12-.36*drag,.04);
      next.material.map=(i===0&&t>15.15&&t<15.6)||(i===1&&t>18.5&&t<18.9)?active:button;
    });
    script.visible=popup>0;
    script.position.set(-.37,.34,.34);
    script.scale.setScalar(popup);
    pointer.visible=t>=5&&t<20;
    const draw=ease(6.6,8.35,t), settle=ease(8.45,9.4,t);
    const press=ease(14.6,15.35,t)-ease(15.6,16.35,t)+ease(17.7,18.6,t)-ease(18.9,19.6,t);
    pointer.position.set(
      mix(-.65,1.52,ease(5,6.45,t))+1.92*draw-.94*settle+.27,
      mix(.26,-1.12,ease(5,6.45,t))-.72*draw+.36*settle-.55+.09*Math.sin(t*4),
      .22-.11*press
    );
    links.forEach(({a,b,thread,bead},i)=>{
      const p=cards[a].card.position, q=cards[b].card.position;
      const dx=q.x-p.x, dy=q.y-p.y;
      const length=ease(22.4+.22*i,24.6+.22*i,t);
      thread.visible=length>0;
      thread.position.set(p.x+dx*length/2,p.y+dy*length/2,-1.6-5.3*curl);
      thread.scale.x=length*Math.hypot(dx,dy);
      thread.rotation.z=Math.atan2(dy,dx);
      bead.visible=length===1;
      const u=(t*.56+.37*i)%1;
      bead.position.set(mix(p.x,q.x,u),mix(p.y,q.y,u),-1.54-5.3*curl);
      bead.rotation.z=Math.PI/4;
    });
  }};
}
