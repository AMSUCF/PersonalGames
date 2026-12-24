import {hull,mailpiece} from './vessel.js';
// The Unread Sea. The boat stays near the origin while the ocean races past.
import * as THREE from '../js/vendor/three.module.js';

const {sin, cos, PI, abs} = Math;
const ease = (t, from, to) => THREE.MathUtils.smoothstep(t, from, to);
const arch = (t, start, end) => t > start && t < end ? sin(PI * (t - start) / (end - start)) : 0;

// Draw the distant sky at one texel per art pixel. The sun follows the pan.
function sunset() {
  const canvas = document.createElement('canvas');
  canvas.width = 640; canvas.height = 224;
  const g = canvas.getContext('2d');
  let seed = 121;
  function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  const sky = g.createLinearGradient(0, 0, 0, 117);
  ['#14144a','#392379','#9647ad','#fb6789','#ff9960','#ffd87e'].forEach((c,i)=>sky.addColorStop(i/5,c));
  g.fillStyle = sky; g.fillRect(0,0,640,224);
  for (let i=0;i<280;i++) {
    const x = Math.floor(rand()*640), y = Math.floor(rand()*61);
    g.fillStyle = ['#a867c7','#e0a9ff','#ffebbd'][i%3];
    g.fillRect(x,y,1,1);
    if (i%21===0) { g.fillRect(x-1,y,3,1); g.fillRect(x,y-2,1,5); }
  }
  const glow = g.createRadialGradient(390,85,20,390,85,112);
  glow.addColorStop(0,'#ffb343bf'); glow.addColorStop(1,'#fe6c5500');
  g.fillStyle = glow; g.fillRect(0,0,640,224);
  for(let y=-36;y<=36;y++){
    if (y>1 && (y%7===1 || y>14 && y%7===2)) continue;
    const w = Math.round(Math.sqrt(36**2-y*y));
    g.fillStyle = y<5?'#fffac6':'#ffe395'; g.fillRect(390-w, 88+y, 2*w, 1);
  }
  for(let i=0;i<52;i++){
    let x = Math.round(rand()*650), y=36+Math.round(rand()*66);
    if (abs(x-390)<55 && y<90) continue;
    const h = 2+Math.floor(rand()*7);
    for(let j=-4;j<=5;j++){
      const k=Math.ceil(rand()*h*(1-abs(j)*.15));
      g.fillStyle = y<55?'#593185':'#c34b94'; g.fillRect(x+j*6,y-k,10,k);
      g.fillStyle = y<55?'#d25d9d':'#ff9775'; g.fillRect(x+j*6,y,10,1);
    }
    g.fillStyle='#ff9a85'; g.fillRect(x-18,y+3,20,1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.minFilter = texture.magFilter = THREE.NearestFilter;
  texture.repeat.set(.625,1);
  return texture;
}

function water(scene) {
  const uniforms={time:{value:0}, sun:{value:0}, boat:{value:new THREE.Vector2()}};
  // Give the nearby waves most of the vertices and stretch the outer
  // rows towards the horizon.
  const geometry = new THREE.PlaneGeometry(2,2,96,74).rotateX(-PI/2);
  const points = geometry.attributes.position;
  for(let i=0;i<points.count;i++){
    const x=points.getX(i), z=points.getZ(i);
    points.setXYZ(i,31*x+44*x*x*x,0,22*z+Math.min(0,92*z**3)-3);
  }
  const surface=new THREE.Mesh(geometry,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader:`
        uniform float time;
        varying vec3 pos;
        varying vec4 clip;
        void main(){
          pos=position;
          float x=pos.x+time*6., z=pos.z;
          pos.y=.21*sin(1.2*x+.4*z+.3*sin(z))+.15*sin(.72*x-z-time*2.)+.08*sin(2.7*x+2.3*z);
          clip=projectionMatrix*modelViewMatrix*vec4(pos,1.);
          gl_Position=clip;
        }`,
      fragmentShader:`
        varying vec3 pos;
        varying vec4 clip;
        uniform float time, sun;
        uniform vec2 boat;
        void main() {
          float x=pos.x+time*6., z=pos.z;
          float n=pos.y+.11*sin(x*2.6+sin(z*3.)+z*6.);
          vec3 c=vec3(.065,.12,.32);
          if(n>-.14)c=vec3(.085,.20,.47);
          if(n>.05)c=vec3(.105,.32,.64);
          if(n>.27)c=vec3(.15,.56,.80);
          if(n>.41)c=vec3(.38,.86,.96);
          c=mix(c,vec3(.86,.31,.59),.68*smoothstep(2.,44.,-z));
          float dx=abs(clip.x/clip.w-sun);
          if(dx < .24+.21*sin(z*5.+time)+n*.18 && n>mix(.36,-.05,smoothstep(0.,60.,-z)))
            c=mix(vec3(1.,.42,.52),vec3(1.,.92,.49),step(.3,n));
          vec2 d=pos.xz-boat;
          c*=1.-.6*(1.-smoothstep(.55,1.55,length(d*vec2(.47,1.))));
          if(abs(abs(d.y)+d.x*.18-.95)<.31+n*.62 && d.x<.58 && d.x>-7.+4.*n) c=vec3(.55,.88,1.);
          gl_FragColor=vec4(c,1.);
        }`
    }));
  scene.add(surface);
  return uniforms;
}

export function sea() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38,16/9,.08,170);
  const sky = scene.background = sunset();
  const ocean=water(scene);
  // Baked side tints keep the pixel palette consistent as the camera moves.
  const cube = new THREE.BoxGeometry();
  const tints=[];
  for(const hex of [0xf9b3a2,0xffd7c5,0xffffe8,0x9990b4,0xffedea,0x9991bb]){
    const c=new THREE.Color(hex);
    for(let i=0;i<4;i++) tints.push(c.r,c.g,c.b);
  }
  cube.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  const enamel = new THREE.MeshBasicMaterial({vertexColors:true});
  const temp=new THREE.Object3D(), color = new THREE.Color();
  function blocks(capacity) {
    const mesh = new THREE.InstancedMesh(cube,enamel,capacity);
    mesh.frustumCulled=false; scene.add(mesh);
    let i=0;
    function box(c,x,y,z,w,h=w,d=w,roll=0){
      if(w<=0 || h<=0 || d<=0) return;
      temp.position.set(x,y,z); temp.scale.set(w,h,d); temp.rotation.set(0,0,roll);
      temp.updateMatrix(); mesh.setMatrixAt(i,temp.matrix); mesh.setColorAt(i++,color.set(c));
    }
    function commit(){
      mesh.count=i; i=0;
      mesh.instanceMatrix.needsUpdate=true; mesh.instanceColor.needsUpdate=true;
    }
    return {mesh,box,commit};
  }

  // Three bands of yellow enamel, rivets, a striped periscope and a little pennant.
  const craft=blocks(120), b=craft.box;
  const cream=0xfff4ca, ink=0x282042, red=0xff304c;
  hull(b);
  craft.commit();

  // Envelopes are moving objects, each with a folded flap and a wax seal.
  const mail=blocks(42), m=mail.box;
  mailpiece(m);
  mail.commit();
  const letters = [mail.mesh];
  for(let i=1;i<18;i++){
    const letter=mail.mesh.clone(); scene.add(letter); letters.push(letter);
  }

  const beast=blocks(220), k=beast.box;
  const magenta=0xe4286f, purple=0x841359;
  k(purple,0,.1,0,8.4,3.6,4.8);
  k(magenta,0,2.94,0,8.7,3.9,5.3);
  k(magenta,0,4.95,0,7.7,1.6,4.7);
  k(0xff497e,0,6,0,6.35,.8,4.28);
  k(0xff6c8e,0,6.6,0,4.66,.41,3.47);
  k(0xff929a,0,6.93,0,2.74,.27,2.64);
  for(const sign of [-1,1]){
    k(0xff6989,sign*4.1,3,0,.95,2.21,3.5);
    k(0xff92a1,sign*2.4,5.53,2.37,.81,.37,.21);
    k(0xff92a1,sign*3.18,5.15,2.37,.37,.37,.21);
    k(0xb51961,sign*3.69,2.74,2.66,.62,.56,.16);
    k(ink,sign*1.79,3.55,2.64,2.65,2.12,.29);
    k(ink,sign*1.79,3.55,2.64,2.06,2.69,.29);
    k(cream,sign*1.79,3.55,2.79,2.32,1.79,.28);
    k(cream,sign*1.79,3.55,2.79,1.79,2.32,.28);
    k(ink,sign*1.71,4.91,2.75,2.88,.35,.34,sign*.23);
  }
  k(ink,0,1.42,2.65,5.52,1.06,.28);
  k(ink,0,1.42,2.65,4.38,1.62,.28);
  k(red,0,.87,2.8,2.25,.48,.31);
  for(let i=-2;i<=2;i++){
    k(cream,i*.89,2.04,2.93,.55,.51,.21);
    k(cream,i*.89,1.73,2.93,.27,.23,.21);
  }
  for (const sign of [-1,1]) {
    k(0xb61f62,3.34*sign,.72,2.44,.56,.63,.12);
    k(0xe3317b,3.11*sign,1.23,2.44,.45,.33,.11);
    k(0xb61f62,2.78*sign,.3,2.44,.31,.32,.11);
  }
  beast.commit();
  const limbs=blocks(300), foam=blocks(320);
  const tentacles = [
    // root x, reach, height, z, emergence time
    [-3,-7,6.3,-1,4.9], [2.7,7.8,8,0,5.6], [-3.1,-6,4.5,4,6.3],
    [3.2,11,5.4,5,7.1], [-2,-2.2,4.2,5,7.8], [2.2,6.7,4.1,4.9,10.65]
  ];

  function update(t){
    const reveal=ease(t,2,7.3), jump=arch(t,11.65,14.47);
    const surge=ease(t,10.6,14);
    const sx=.75+2.55*reveal+.82*sin(1.84*t)+.65*sin(4*t),
      sz=1.82*sin(t*1.65)-.96*arch(t,8.4,10.8)+3*surge;
    // Float with the two largest waves, then jump the final arm.
    const waveX=sx+6*t;
    const sy=.08+.17*sin(1.2*waveX+.4*sz+.3*sin(sz))+.12*sin(.72*waveX-sz-2*t)+jump*3.8;
    craft.mesh.position.set(sx,sy,sz);
    craft.mesh.rotation.set(.09*sin(3.4*t)+.12*jump,-.3+.17*sin(1.65*t)-.24*surge,
      .11+.1*cos(6.24*t)+.28*jump*cos((t-11.65)*1.11));

    const dist=8.4+12*reveal-10.1*surge;
    const angle=.73-.47*reveal-.17*sin(t*.52)+.31*surge;
    const tx=THREE.MathUtils.lerp(sx+.18,0,reveal*(1-surge));
    const ty=1.24+1.74*reveal+surge*(sy-1.68);
    const tz=THREE.MathUtils.lerp(sz,-1.8,reveal*(1-surge));
    camera.position.set(tx+dist*sin(angle),ty+dist*(.16-.075*reveal+.025*surge),tz+dist*cos(angle));
    camera.lookAt(tx,ty,tz);
    camera.rotateZ(.024*sin(2.4*t)+.048*jump);
    sky.offset.x=.195+.145*(angle-.4); sky.offset.y=-.055-.07*(1-reveal);
    ocean.time.value=t; ocean.boat.value.set(sx,sz);
    ocean.sun.value=2*(390/640-sky.offset.x)/.625-1;

    const bx=-5.8+sin(t*1.4), bz=-8+.46*cos(t);
    const rise=ease(t,4.1,7.28);
    const by=-8+9.41*rise+.48*sin(t*3.25);
    beast.mesh.position.set(bx,by,bz);
    beast.mesh.rotation.y=.23;
    const blink=arch(t,8.75,9.0);
    for(const s of [-1,1]){
      const x=bx+s*1.74+1.01+.13*sin(t*4), y=by+3.32+.1*sin(t*4)+.49*jump, z=bz+2.93-s*.41;
      limbs.box(ink,x,y,z,1.19,1.48,.55);
      limbs.box(0xffffff,x-.21,y+.31,z+.32,.46,.45,.18);
      limbs.box(0x699bce,x+.31,y-.3,z+.32,.21,.21,.16);
      if(blink>0) limbs.box(magenta,x-.18,by+4.91-1.4*blink,z+.5,2.65,2.83*blink,.22);
    }
    for(const [i,[start,span,h,d,at]] of tentacles.entries()){
      const grow=ease(t,at,at+1.15);
      const slam=arch(t,at+1.26,at+2.75)**3;
      const splash = arch(t,at+1.84,at+2.54);
      if(splash>0){
        for(let j=0;j<24;j++){
          const a=j*1.64;
          const x=bx+start+span*.82+Math.sign(span)*2.42;
          foam.box(0xb4f7ff,x+1.75*cos(a),splash*(1.8+sin(3*a)),bz+d+sin(a),.3*splash);
        }
      }
      const count=36;
      for(let j=0;j<count;j++){
        const u=j/(count-1), phase=2.85*t+i*7-5*u;
        const width=2.08-u*1.39;
        const curl = 1.1*sin(6.5*u+1.92*t+i)*u;
        const x=bx+start+span*(.82*u+.2*sin(PI*u))+curl+Math.sign(span)*2.42*slam*u;
        const y=-1.25+(h+.95)*grow*(u*u+.105*u)*(1-1.08*slam)+.84*grow*u*cos(phase)-5*(1-grow);
        const z=bz+d*Math.sqrt(u)+1.2*u*cos(phase);
        limbs.box(j%11===0?0xff5986:magenta,x,y,z,width);
        if(j%4===1)limbs.box(0xffac9f,x,y,z+.49*width,width*.59,width*.59,width*.24);
      }
    }
    limbs.commit();

    for(let i=0;i<letters.length;i++){
      const phase=(t*.29+i*.381966)%1;
      const low=i%4===0;
      const x=20-36*phase;
      const y=low ? 1.48+1.2*sin(phase*7+i)**2+1.95*arch(phase,.24,.63)+.94*jump
        : 2.9+3*sin(i)**2+3.8*sin(phase*3.6+i*6.7);
      const z=low?2.7*cos(i*3.4)+.5:-4-(i%3)*4+1.8*cos(phase*6);
      const f=letters[i];
      f.position.set(x,y,z);
      f.rotation.set(.29*sin(9*phase+i),.55*cos(7*phase+i)+.27,.53*sin(phase*8+i));
      f.scale.setScalar((.86+.4*cos(i*31))*ease(phase,0,.13)*(1-ease(phase,.84,1)));
    }
    for(let i=0;i<232;i++){
      const q=(i*.617+t*(1.5+.54*sin(i)))%1, sign=i%2?1:-1;
      const c=i%3===1?0x78dbff:0xf4fff8;
      if(i<144){
        const x=sx-1.32-7*q+.97*cos(i*21);
        const y=.1+(1.16+.67*sin(i*63))*sin(q*PI);
        const z=sz+sign*(.4+q*(1.75+sin(i*2.3))+.24*cos(i*7));
        foam.box(c,x,y,z,(.22+.11*sin(i*7))*(1-q)*(1-jump));
      }else{
        const a=i*1.75, r=3.2+3*q;
        const y=.06+sin(PI*q)*(.84+3.1*arch(t,4.7,7.96)+.66*sin(i*13));
        foam.box(c,bx+r*sin(a),y,bz+r*cos(a),.37*(1-q)*ease(t,4.7,5.7));
      }
    }
    foam.commit();
  }
  return {scene,camera,update};
}
