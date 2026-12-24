// A mechanical shutter closes over the star from Flash. Behind it we can
// author a shape again, layer by layer, on the open web.
import * as T from '../js/vendor/three.module.js';
import {group,plane,surface,random,ease,clamp} from './shared.js';
import {stroke,flare,sparks} from './radiance.js';
import {space,mix,text,mint,gold,cream,blue} from './field.js';
import {enamel} from './enamel.js';

const {sin,cos,PI}=Math,tau=PI*2;
function shutter(parent){
  const plates=[];
  for(let i=0;i<10;i++){
    const pivot=group(parent);
    pivot.rotation.z=i*tau/10;
    const plate=group(pivot,0,0,18+i*.011);
    const sh=new T.Shape();
    sh.moveTo(0,0);sh.lineTo(138,0);sh.lineTo(151,83);sh.lineTo(17,124);sh.lineTo(-16,59);sh.closePath();
    const g=new T.ShapeGeometry(sh);
    const m=new T.ShaderMaterial({
      vertexShader:`
        varying vec2 p;
        void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `,
      fragmentShader:`
        varying vec2 p;
        void main(){
          float r=length(p);
          vec3 base=mix(vec3(.011,.006,.046),vec3(.23,.17,.41),.7*smoothstep(.0,41.,p.y));
          base+=vec3(.6,.19,.28)*exp(-p.y*3.);
          base+=vec3(.022,.015,.035)*smoothstep(.44,.51,fract(r*1.81));
          gl_FragColor=vec4(base,1.);
        }
      `
    });
    const blade=new T.Mesh(g,m);plate.add(blade);
    plates.push(plate);
  }
  const tip=flare(parent,'#fc5351',17,true);
  tip.position.z=21;
  return t=>{
    const shut=ease(3,7.71,t),open=ease(9.32,11.38,t),pinch=ease(7.36,8.51,t);
    parent.visible=t>3&&t<11.38;
    const r=mix(116,8,shut)-pinch*9+115*open;
    for(const blade of plates){
      blade.position.x=r;
      blade.rotation.z=.96+.052*sin(PI*(shut+open));
    }
    parent.rotation.z=.24*t+shut*1.04-open*.78;
    tip.material.opacity=.99*ease(7.3,8.5,t)*(1-ease(9.54,10.88,t));
    tip.scale.setScalar(15-7*pinch+33*open);
  };
}
function memory(parent,rnd){
  const bands=Array.from({length:6},(_,i)=>stroke(parent,117,
    ['#ff296a','#fc783b','#ffc846','#33e9ae','#12beff','#9942ff'][i],1.69,{solid:true,fadeTail:true}));
  const glow=flare(parent,'#9d3cee',181);
  glow.position.z=-30;
  const n=4780,trail=sparks(parent,n),grains=Array.from({length:n},()=>[rnd(),rnd(),rnd(),rnd()]);
  function path(t,p){
    const held=1-ease(2.25,5.22,t);
    return p.set(21*sin(t*1.75)*held,10.4*sin(t*3.16)*held,4*cos(t*1.51)*held);
  }
  return (t,m)=>{
    parent.visible=t<9;
    const fade=1-ease(3.07,6.93,t);
    glow.material.opacity=.82*fade;
    path(t,m.position);
    bands.forEach((line,i)=>{
      line.trace((v,p)=>{
        path(t-(1-v)*2.3,p);
        p.x-=(1-v)*122;p.y+=i*2.36-6;p.z-=4.2+(1-v)*30;
        return p;
      },0,1,fade);
    });
    grains.forEach(([u,q,d,s],i)=>{
      const h=(u+t*.35)%1;
      const x=80+45*q-229*h;
      trail.set(i,x,33*sin(x*.047+.66*t+q)+(d-.5)*21,31*cos(h*tau+s*3)-37,
        .12+.51*s*s,i%2?gold:'#ef6feb',.76*fade*d*sin(h*PI));
    });
    trail.commit();
  };
}
function codebands(parent){
  const texts=[
    '<svg>  <path d="M0,-25 L7,-10 24,-8 12,4 15,20 0,12 -15,20 -12,4 -24,-8 -7,-10 Z" />  </svg>',
    '.star { fill: gold; stroke: coral; stroke-width: 2px; }',
    'function tick(t) { star.style.rotate = t / 8 + "deg"; requestAnimationFrame(tick); }'
  ];
  const colors=[mint,gold,blue];
  const hoops=Array.from({length:12},(_,i)=>{
    const j=i%3;
    const tex=surface(2048,94,c=>{
      c.fillStyle=colors[j];c.font='70px "VT323"';c.textAlign='center';c.textBaseline='middle';
      c.fillText(texts[j],1024,47,2020);
    });
    tex.repeat.x=-1;tex.offset.x=1;
    // Set the type on the inner wall of an orbit. Only the far half is inked.
    const geo=new T.CylinderGeometry(65,65,6.66,108,1,true,-PI/2,PI);
    const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide,
      blending:T.AdditiveBlending});
    mat.forceSinglePass=true;
    const ribbon=new T.Mesh(geo,mat);parent.add(ribbon);
    return ribbon;
  });
  const names=['star.html','star.css','star.js'].map((word,i)=>text(parent,word,7.74,0,-31,6,colors[i],'VT323'));
  const ring=Array.from({length:6},(_,i)=>stroke(parent,184,colors[i%3],.34,{fadeTail:true}));
  return t=>{
    const wake=ease(9.12,11.68,t),end=ease(17.36,19.74,t);
    parent.visible=t>9.12;
    hoops.forEach((strip,i)=>{
      const u=i/11;
      const k=t*.37+i*.45;
      strip.rotation.set(.17*sin(k),.61*sin(k+u)+PI,.16*cos(.47*t+i*.31));
      strip.position.set(0,(u-.5)*87,-17);
      strip.material.opacity=(.15+.29*Math.max(0,cos((t-11.41)*.83-i%3*2.26)))*wake*(1-end);
    });
    ring.forEach((r,i)=>{
      r.trace((u,p)=>{
        const a=u*5.6+t*1.72+1.7*i;
        const rad=36+3*i+13*(1-wake);
        return p.set(rad*cos(a),(.24+.17*i)*rad*sin(a),rad*cos(a*2+i)-16);
      },0,1,.68*ease(10.72,12.32,t)*(1-end));
    });
    names.forEach((m,i)=>{
      const dt=t-[10.12,12.91,15.7][i];
      const on=ease(0,.51,dt)*(1-ease(2.36,2.82,dt));
      m.visible=on>.01;
      m.material.opacity=on;
      m.position.set(2.78*(dt-1.45),-31+2.21*on,5);
    });
  };
}
export function files(){
  const {scene,camera,world,stars,drift}=space('#271c62','#07051a');
  const cut=shutter(group(world)),old=memory(group(world),random(1996)),fresh=codebands(group(world));
  const {star,update}=enamel(world);
  const brush=flare(world,'#ffc344',27,true);
  const dawn=flare(world,'#ff8846',127);
  dawn.position.set(0,0,-9);
  return {scene,camera,update(t){
    drift(t);
    const newStar=t>=9.09;
    star.visible=t<8.51||t>9.2;
    const rebuild=ease(9.38,11.2,t),solid=ease(12.83,15.57,t),live=ease(15.65,16.58,t);
    stars.material.uniforms.fade.value=(1-ease(4.3,7.36,t))*.64+.62*rebuild;
    old(t,star);cut(t);fresh(t);
    const slow=ease(2.4,5.7,t),away=ease(17.68,19.45,t),match=ease(18.92,19.76,t);
    if(!newStar){
      star.scale.setScalar(.91-.22*slow);
      star.rotation.set(.18*cos(2*t),.63*sin(t*1.78),.24*cos(t*2.2));
      update(t,1,1,1,ease(3.36,6.21,t));
    }else{
      const k=ease(9.97,12.83,t),jump=sin(away*PI);
      star.position.set(0,mix(2.31+8.86*jump+1.23*sin(t*3)*live,2.2,match),0);
      star.scale.setScalar(.91+.18*away);
      star.rotation.set(mix(.15*cos(t),.11,match),mix(.63*sin(t*1.56),-.13,match)+tau*away,
        mix(.18*sin(2*t),.12,match));
      update(t,k,solid,live);
    }
    brush.visible=t>12.81&&t<15.57;
    brush.position.set(-6,-19+solid*44,6);
    brush.material.opacity=sin(PI*solid);
    dawn.material.opacity=.57*live;
    camera.position.set(0,2.4*match,mix(100+8.6*slow-9*rebuild-10.5*away,101.79,match));
    camera.lookAt(0,0,0);
  }};
}
