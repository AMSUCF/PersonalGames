// The unread messages are living animals here. The bells contract before
// each stroke, with the motion arriving at the ends of the tentacles later.
import * as T from '../js/vendor/three.module.js';
import {group,plane,surface,random,ease,clamp} from './shared.js';
import {matinee,credit} from './portal.js';
import {stroke,sparks,flare} from './radiance.js';
import {model,hull,mailpiece} from './vessel.js';

const {sin,cos,PI}=Math,tau=2*PI;
function depth(scene){
  const clock={value:0};
  const water=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{clock},depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,.9999,1.);}
    `,
    fragmentShader:`
      varying vec2 v;
      uniform float clock;
      void main(){
        float t=clock*.54;
        vec2 p=(v-.5)*vec2(1.7778,1.);
        float up=v.y;
        float x=p.x-.25+.14*cos(t*.62);
        float key=x/(1.47-up);
        float a=sin(key*41.+sin(key*14.-t)+t);
        float b=sin(key*14.+cos(key*5.+t*.43)+t*1.23);
        float c=sin(key*66.+sin(key*9.+t*.87)+2.*t);
        float d=pow(max(.0,1.-abs(x)*.65),2.)*pow(up,1.55);
        float rays=d*(.6+.21*a+.42*b+.07*c);
        vec3 shade=mix(vec3(.012,.017,.109),vec3(.01,.26,.5),up);
        shade+=vec3(.09,.54,.56)*rays*.75;
        shade+=vec3(.4,1.,1.)*d*pow(up,7.)*.48;
        shade*=1.-.52*p.x*p.x;
        gl_FragColor=vec4(shade,1.);
      }
    `
  }));
  water.frustumCulled=false;water.renderOrder=-100;scene.add(water);
  return t=>{clock.value=t;};
}
function bell(parent,index,weak){
  const clock={value:0},pink=index%3!==2;
  const cap=new T.Mesh(new T.SphereGeometry(1,56,29,0,tau,0,1.79),new T.ShaderMaterial({
    uniforms:{clock,ink:{value:new T.Color(pink?'#ff3984':'#6d59fc').convertLinearToSRGB()},
      power:{value:weak?.59:1}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`
      uniform float clock;
      varying vec3 look,norm;
      varying vec2 v;
      void main(){
        v=uv;
        float a=uv.x*6.283185;
        vec3 p=position;
        float w=1.-uv.y;
        float swell=sin(clock-1.48*w);
        float rib=sin(13.*a+.61*cos(clock*.34));
        p.xz*=1.+.11*swell+.026*rib*w;
        p.y*=.77-.083*swell;
        p.y+=w*w*w*(.056*rib-.06*swell);
        vec4 pt=modelViewMatrix*vec4(p,1.);
        look=normalize(-pt.xyz);
        norm=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*pt;
      }
    `,
    fragmentShader:`
      varying vec3 look,norm;
      varying vec2 v;
      uniform vec3 ink;
      uniform float clock,power;
      void main(){
        float a=6.283185*v.x;
        float f=pow(1.-abs(dot(normalize(look),normalize(norm))),2.);
        float rib=.5+.5*sin(13.*a+.61*cos(clock*.34));
        float vein=.5+.5*sin(26.*a+3.*v.y+.8*sin(7.*v.y-clock));
        float gill=pow(vein,9.)*(1.-v.y)+.76*pow(rib,12.);
        float rim=exp(-v.y*27.)+.27*exp(-v.y*7.);
        float pulse=pow(.5+.5*cos(v.y*9.-clock),3.);
        vec3 color=ink*(.48+.36*gill+.29*pulse);
        color+=vec3(.48,.75,.95)*(rim+.83*f);
        gl_FragColor=vec4(color,power*(.48+.09*rim+.25*f));
      }
    `
  }));
  parent.add(cap);
  const heart=flare(parent,pink?'#ff4782':'#9f71ff',3.18);
  heart.position.set(0,.03,-.45);heart.material.opacity=weak?.26:.66;
  const message=model(parent,mailpiece);message.scale.setScalar(.46);message.position.y=.195;
  const filaments=Array.from({length:weak?6:16},(_,i)=>stroke(parent,weak?25:48,
    i%5===0?'#fff5db':pink?'#ff639b':'#a08ffa',i%5===0?.047:.031,{fadeTail:true}));
  return t=>{
    clock.value=t;
    message.rotation.set(.31*cos(t),.21*sin(t),.13*sin(.84*t));
    filaments.forEach((line,i)=>{
      const a=i*tau/filaments.length,offset=sin(i*7);
      line.trace((v,p)=>{
        const u=1-v,phase=t-u*6.1-1.48;
        const r=(i%2?.88:.62)*(.98+.11*sin(phase))*(1-.58*u);
        return p.set(r*cos(a)+u*.51*sin(phase+a*.67)+u*u*.32,
          -.11-u*(2.5+.77*offset+.23*sin(t*.5+i)),sin(a)*r+.39*u*cos(phase+a));
      },0,1,weak?.56:.93);
    });
  };
}
function subject(parent,words){
  const tex=surface(684,108,c=>{
    c.shadowBlur=9;c.shadowColor='#140629';c.fillStyle='#fff4c3';
    c.textAlign='center';c.textBaseline='middle';c.font='86px "VT323"';
    c.fillText(words,342,54);c.fillText(words,342,54);
  });
  const label=plane(parent,2.58,.407,tex,0,1.046,.37);
  label.renderOrder=15;
  return label;
}
function shoal(scene,rnd){
  const creatures=Array.from({length:16},(_,i)=>{
    const jelly=group(scene);
    const draw=bell(jelly,i,i>1);
    const label=i<2?subject(jelly,i?'FOLLOWING UP':'ACTION REQUIRED'):null;
    return {jelly,draw,label,x:rnd(),y:rnd(),z:rnd(),s:rnd()};
  });
  return t=>{
    creatures.forEach(({jelly,draw,x,y,z,s,label},i)=>{
      const a=t*(2.1+.72*s)+x*45;
      if(i<2){
        const start=i===0?4.24:8.44,dt=t-start;
        jelly.position.set(22-dt*13.3,2.18+3*sin(.43*dt)+2*cos(a)+3.42*dt,
          -3+8*sin(dt*.87));
        jelly.scale.setScalar(10.7+1.3*cos(a*.57));
        jelly.rotation.set(.02,0,.06*sin(t*1.5));
        label.material.opacity=ease(-1.12,-.46,dt)*(1-ease(2.28,3.05,dt));
        jelly.visible=dt>-4.05&&dt<7.8;
      }else{
        jelly.position.set(163*x+18-10.75*t,-53+82*y+2.63*t+sin(a)*2.6,-47-102*z);
        jelly.scale.setScalar(3.1+7.3*s);
        jelly.rotation.z=.29*sin(y*42+t*.44);
      }
      if(jelly.visible)draw(a);
    });
  };
}
function current(scene,rnd){
  const n=4300,stream=sparks(scene,n,{soft:true});
  const grain=Array.from({length:n},()=>[rnd(),rnd(),rnd(),rnd()]);
  const weeds=Array.from({length:50},(_,i)=>{
    const f=stroke(scene,28,['#1db2a4','#0f4e82','#2454a3','#13967f'][i%4],.7+rnd(),{solid:true});
    return {f,x:rnd()*264,z:rnd()*108-87,h:5+rnd()*19};
  });
  return t=>{
    grain.forEach(([x,y,z,q],i)=>{
      const u=(x+1-.065*t)%1;
      stream.set(i,(u-.5)*242,((y+t*.029)%1-.5)*140,z*208-157,.092+q**3*.7,
        i%7===0?'#ffd494':'#81f1fe',.21+sin(PI*u)*q*.7);
    });
    stream.commit();
    weeds.forEach(({f,x,z,h},i)=>f.trace((u,p)=>{
      const reach=sin(u*PI);
      return p.set(x-102-t*8+u*sin(t*1.48+i-u*5.19)*2-3*u,
        -45+(5-z)*.05+u*h+reach*.5,z+cos(u*4+t));
    },0,1,.73));
  };
}
export function abyss(){
  const {scene,camera}=matinee(42),rnd=random(319);
  const sky=depth(scene),animals=shoal(scene,rnd),drift=current(scene,rnd);
  const boat=group(scene);
  const sub=model(boat,hull);sub.scale.setScalar(3.58);sub.position.y=-2.66;
  const lamp=flare(boat,'#fabe3d',24,true);lamp.position.set(7.7,.1,2.5);
  const cloud=sparks(boat,382,{soft:true});
  const foam=Array.from({length:382},()=>[rnd(),rnd(),rnd(),rnd()]);
  const title=credit(camera,'The Unread Sea','#58edf9');
  const trail=Array.from({length:4},(_,i)=>stroke(scene,67,i%2?'#61e4ff':'#f4fdff',.19,{fadeTail:true}));
  function run(t,p){
    const speed=ease(8.97,12.8,t);
    return p.set(-16.8+4.71*sin(t*1.03)+36*speed,3.84*cos(t*1.39)-5.6-4.1*sin(1.12*t)+speed*10,
      12+6.8*sin(t*.71)+13*speed);
  }
  return {scene,camera,update(t){
    sky(t);animals(t);drift(t);
    title(t-2.68);
    run(t,boat.position);
    boat.rotation.set(.09*cos(2*t),-.39+.42*sin(.7*t),-.166*sin(1.39*t)-.2*cos(1.12*t));
    lamp.material.opacity=.56+.12*sin(t*5.14);
    foam.forEach(([x,y,z,q],i)=>{
      const u=(x+t*.39)%1;
      cloud.set(i,-7-29*u,2*u+(y-.5)*(2+10*u),6*(z-.5),q**2*1.28+.34,
        i%3===0?'#f6fff2':'#65ffff',.78*sin(PI*u));
    });
    cloud.commit();
    trail.forEach((w,i)=>w.trace((v,p)=>{
      const u=1-v;run(t-.62*u,p);
      p.x-=7.7+27*u;p.y+=(i-1.5)*.61+1.53*sin(u*5.5+t*4.8+i*.4)*u;p.z-=.7;return p;
    },0,1,.67));
    camera.position.set(3*sin(t*.71),4.2*cos(.8*t),79-9.3*sin(.67*t));
    camera.lookAt(0,1.52*sin(.86*t),0);
    camera.rotateZ(.056*sin(1.09*t));
  }};
}
