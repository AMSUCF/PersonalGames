// The type on Johnson and Salter’s jacket is cross-stitched. Take the
// moving star through the same craft before it becomes a sheet of prints.
import * as T from '../js/vendor/three.module.js';
import {group,plane,surface,ease,random} from './shared.js';
import {volume} from './books.js';
import {enamel,outline} from './enamel.js';
import {flare,stroke} from './radiance.js';

const {sin,cos,PI}=Math;
const spacing=1.46, radius=spacing*20;

function shadow(parent,w,h,round){
  const texture=surface(384,384,c=>{
    c.fillStyle='#050714';c.shadowColor=c.fillStyle;c.shadowBlur=28;
    c.beginPath();
    if(round)c.arc(192,192,128,0,2*PI);
    else c.rect(64,64,256,256);
    c.fill();
  });
  const shade=plane(parent,1.5*w,1.5*h,texture,.048*w,-.058*h,-.11*h);
  shade.material.opacity=.64;
  return shade;
}

// Aida cloth. Holes on the half steps register the ends of the two
// diagonal strands in each cell, even when the hoop tilts.
function linen(){
  const rand=random(1882);
  return surface(800,800,c=>{
    c.fillStyle='#ffedcc';c.fillRect(0,0,800,800);
    for(let j=0;j<2;j++){
      for(let i=0;i<800;i+=2){
        c.fillStyle='rgba(104,54,26,'+(.025+.16*rand())+')';
        c.fillRect(0,i,800,1);
        c.fillStyle='#fffffa71';c.fillRect(0,i+1,800,1);
      }
      c.translate(800,0);c.rotate(PI/2);
    }
    for(let i=10;i<800;i+=20)for(let j=10;j<800;j+=20){
      c.fillStyle='#fff6ce';c.fillRect(i-2,j-2,5,5);
      c.fillStyle='#89643e78';c.fillRect(i-2,j-2,4,4);
      c.fillStyle='#4116258e';c.fillRect(i-1,j-1,2,2);
    }
    const shade=c.createRadialGradient(400,400,296,400,400,400);
    shade.addColorStop(0,'#5e1e1000');shade.addColorStop(.8,'#5e1e1013');
    shade.addColorStop(1,'#491912a8');
    c.fillStyle=shade;c.fillRect(0,0,800,800);
  });
}

function hoop(parent){
  const outer=group(parent);
  const shade=shadow(outer,64,64,true);
  const cloth=new T.Mesh(new T.CircleGeometry(radius,128),
    new T.MeshBasicMaterial({map:linen(),transparent:true,depthWrite:false}));
  outer.add(cloth);
  const brass=new T.MeshPhongMaterial({color:0xffb452,specular:0xffe69c,shininess:28});
  function solid(g,m,x,y,z){
    const obj=new T.Mesh(g,m);
    obj.position.set(x,y,z);outer.add(obj);return obj;
  }
  for(const [r,width,z,color] of [[29.8,1.16,-.33,0x842d17],[30.45,1.58,.35,0xd06221],
    [29.63,.63,1.48,0xffd273],[30.63,.34,1.72,0xe38843],[31.44,.53,1.17,0xffcc6a]]){
    solid(new T.TorusGeometry(r,width,10,128),
      new T.MeshPhongMaterial({color,shininess:11,specular:0x733320}),0,0,z);
  }
  // Brass tightening screw.
  for(const s of [-1,1]){
    solid(new T.BoxGeometry(1.33,4.7,2.2),brass,3*s,32.7,1);
    solid(new T.BoxGeometry(3.4,1.36,2.6),brass,4*s,31,1.23);
  }
  const screw=new T.CylinderGeometry(.56,.56,14,16);
  const grip=new T.CylinderGeometry(1.32,1.32,3.5,20);
  solid(screw,brass,0,34.22,1).rotation.z=PI/2;
  solid(grip,brass,6.4,34.22,1).rotation.z=PI/2;
  return (t,zoom)=>{
    outer.rotation.z=-.56+.11*sin(t*1.39);
    outer.scale.set(1+3.12*zoom,1+3.12*zoom,1);
    shade.material.opacity=.64*(1-ease(4.23,4.49,t));
    cloth.material.opacity=1-ease(4.51,4.94,t);
  };
}

function stitches(parent){
  const border=outline(21);
  function inside(x,y){
    let hit=false;
    for(let i=0;i<border.length;i++){
      const [u,v]=border[i],[a,b]=border[(i+1)%border.length];
      if((v>y)!==(b>y)&&x<u+(a-u)*(y-v)/(b-v))hit=!hit;
    }
    return hit;
  }
  const crosses=[];
  for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){
    const x=spacing*i,y=spacing*j;
    if(!inside(x,y))continue;
    const eye=(Math.abs(i)===3||Math.abs(i)===4)&&j>=0&&j<=2;
    const smile=(Math.abs(i)===2&&j===-1)||(Math.abs(i)<2&&j===-2);
    const color=eye||smile?'#160c24':(i+2*j)%5?'#da1d19':'#fa3923';
    const at=1.47+(21-Math.hypot(x,y))*.071+.07*sin(i*16+j);
    crosses.push({x,y,color,at});
  }
  const floss=new T.InstancedMesh(new T.SphereGeometry(1,10,6),
    new T.MeshPhongMaterial({specular:0x633433,shininess:12}),crosses.length*2);
  parent.add(floss);floss.frustumCulled=false;
  const thread=new T.Object3D(),ink=new T.Color();
  for(const [i,{color}] of crosses.entries()){
    floss.setColorAt(i*2,ink.set(color).multiplyScalar(.82));
    floss.setColorAt(i*2+1,ink.set(color));
  }
  return t=>{
    const lift=ease(4.08,4.77,t);
    floss.visible=t>1.3&&lift<1;
    if(!floss.visible)return;
    floss.scale.setScalar(1-.75*lift);
    for(const [k,{x,y,at}] of crosses.entries()){
      for(let i=0;i<2;i++){
        const length=Math.max(.0001,ease(at+i*.064,at+.21+i*.064,t));
        const sign=i?1:-1,shift=.5*spacing*(1-length);
        thread.position.set(x-shift,y-shift*sign,.23+i*.21);
        thread.rotation.z=sign*PI/4;
        thread.scale.set(spacing*.732*length,.34*length,.193*length);
        thread.updateMatrix();floss.setMatrixAt(k*2+i,thread.matrix);
      }
    }
    floss.instanceMatrix.needsUpdate=true;
  };
}

// The bookmark feeds a loop of scarlet cotton through the eye of the
// needle. Both endpoints follow the real objects in the shot.
function needlework(stage,frame){
  const pin=group(frame);
  const silver=new T.MeshPhongMaterial({color:0x293654,specular:0xe3ffff,shininess:23});
  const shaft=new T.Mesh(new T.CylinderGeometry(.055,.42,10.5,12),silver);
  shaft.position.y=6;
  const eye=new T.Mesh(new T.TorusGeometry(.5,.26,9,24),silver);
  eye.scale.y=2.05;pin.add(shaft,eye);
  const wink=flare(pin,'#fff6bd',6,true);wink.position.set(-.18,1.3,.47);
  const thread=stroke(stage,107,'#da1722',.65,{solid:true});
  const points=Array.from({length:7},()=>new T.Vector3());
  const cord=new T.CatmullRomCurve3(points),taut=new T.Vector3();
  const slack=new T.Vector3(8,-1.8,1);
  return (t,tab)=>{
    const sew=ease(1.48,3.29,t),pull=ease(3.75,4.52,t);
    pin.position.set(-20+3*sew-25*pull,-9-12*sew-36*pull,7.5-3*sew);
    pin.rotation.set(-.41*sew,0,-1.39+.76*sew+.54*pull,'ZXY');
    wink.material.opacity=Math.exp(-((t-2.97)**2)*35);
    stage.worldToLocal(tab.localToWorld(points[0].set(.022,-.118,0)));
    points[1].copy(points[0]).add(slack);
    points[2].set(3,-22+2*cos(t*2),2);
    points[3].set(.5+sin(t*2),-16,1);
    points[4].set(-5.6,-21,5);
    points[5].set(-.4,-28-3*sew,6);
    stage.worldToLocal(pin.localToWorld(points[6].set(0,0,.1)));
    for(let i=1;i<6;i++){
      points[i].lerp(taut.lerpVectors(points[0],points[6],i/6),pull);
    }
    thread.trace((u,p)=>cord.getPoint(u,p),0,ease(1.01,1.86,t),1-ease(4.21,4.46,t));
  };
}

export async function needlepoint(scene){
  const stage=group(scene),cover=group(stage),frame=group(stage);
  const book=await volume(cover,'making');
  shadow(cover,.67,1,false);
  const rim=hoop(frame),embroider=stitches(frame),thread=needlework(stage,frame);
  const {star,update}=enamel(stage);
  const sun=new T.DirectionalLight(0xffeccf,2.12);
  sun.position.set(-4,7,6);
  stage.add(sun,new T.HemisphereLight(0xfff6da,0xdeb2c6,1.89));
  return t=>{
    stage.visible=t<5.12;
    if(!stage.visible)return;
    const turn=ease(.34,1.48,t),enter=ease(.2,1.22,t),out=ease(3.98,4.98,t);
    const sway=sin(t*1.51),arc=sin(PI*turn);
    cover.visible=enter>0;
    // Keep both bylines above the scrub bar in the paused player.
    cover.position.set(-26.6+1.18*sway-43*(1-enter)-87*out,4.7+.52*sin(1.89*t)-14*sin(PI*enter),6+3*sway+19*out);
    cover.rotation.set(.025+.089*cos(t*1.35)+.51*sin(PI*enter),.29-.19*sway-1.79*(1-enter)-1.38*out,
      .035+.062*sin(t*1.68)+.42*sin(PI*enter)+.54*out,'ZXY');
    cover.scale.setScalar(enter*(57.8+.82*cos(t*1.8)+23*out));
    const tab=book(t-.39,0,0,0,1,0,0,0);
    const settle=ease(.55,1.53,t),zoom=ease(3.88,5.03,t);
    frame.scale.setScalar(Math.max(.0001,1.11*settle));
    frame.position.set((32+19*(1-settle)+sin(t*1.54))*(1-ease(3.98,4.61,t)),-13*(1-settle)-.9*cos(2*t),-12);
    frame.rotation.set(.12*sin(1.77*t)*(1-zoom),(-.23+.1*cos(t))*(1-zoom),
      .13*sway*(1-zoom),'ZXY');
    rim(t,zoom);embroider(t);thread(t,tab);
    const shrink=ease(1.43,2.98,t);
    star.visible=shrink<1;
    star.position.set(frame.position.x*turn,2.2*(1-turn)+10*arc,-4*turn);
    star.rotation.set(.11*(1-turn),-.13+PI*2*turn,.12*cos(2*t)-arc*.37);
    star.scale.setScalar((1.09-.26*turn)*(1-shrink));
    update(20+t,1,1,1-ease(1.51,2.45,t),0,shrink);
  };
}
