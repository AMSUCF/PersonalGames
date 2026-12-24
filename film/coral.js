// A source tree seen at two scales. The same position field drives the
// branching lines, the alphabet on the twigs and the pulses through them.
import * as T from '../js/vendor/three.module.js';
import {random,surface,ease} from './shared.js';
import {sparks} from './radiance.js';

const {sin,cos,PI}=Math;
const current=`
  uniform float time,growth,alarm,alpha;
  vec3 sway(vec3 p){
    float height=smoothstep(-30.,38.,p.y);
    vec3 tide=vec3(1.42*sin(p.z*.11+time*.84+p.y*.08),
                   .76*cos(p.x*.16+time*.79+p.z*.036),
                   2.4*cos(p.y*.13+time*.56));
    return p+tide*height;
  }
  vec4 paint(float life,vec3 ink,float vein){
    float pulse=fract(.29*time-life*.86);
    float spark=exp(-pulse*17.);
    float gate=smoothstep(life-.095,life+.02,growth);
    float hot=vein*alarm;
    vec3 crimson=vec3(1.,.09,.046);
    vec3 rgb=mix(ink,crimson,hot);
    float shine=1.+.46*hot*(.74+.26*sin(time*4.1));
    return vec4(rgb*(shine+spark*.61)+.21*spark,gate*alpha*(1.-.6*alarm*(1.-vein)));
  }
`;
function canopyMaterial(uniforms){
  return new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:current+`
      attribute vec3 pigment,flow;
      varying vec4 tone;
      void main(){
        tone=paint(flow.y,pigment,flow.z);tone.a*=flow.x;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(sway(position),1.);
      }
    `,
    fragmentShader:`varying vec4 tone;void main(){gl_FragColor=tone;}`
  });
}
function fruitMaterial(uniforms){
  return new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:current+`
      attribute vec4 address;
      attribute vec3 pigment,flow;
      varying vec4 tone;
      varying vec2 st;
      void main(){
        tone=paint(flow.y,pigment,flow.z);
        float ch=address.w;
        st=vec2((mod(ch,8.)+uv.x)/8.,(7.-floor(ch/8.)+uv.y)/8.);
        vec4 p=modelViewMatrix*vec4(sway(address.xyz),1.);
        float scale=flow.x*(.89+.11*cos(ch+time*3.));
        p.xy+=position.xy*scale;
        tone.a*=.79;
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader:`
      uniform sampler2D alphabet;
      varying vec4 tone;
      varying vec2 st;
      void main(){
        gl_FragColor=vec4(tone.rgb,tone.a*texture2D(alphabet,st).a);
      }
    `
  });
}
export function coral(parent){
  const rnd=random(2001);
  const strokes={xyz:[],ink:[],flow:[]},buds={xyzn:[],ink:[],flow:[]};
  const ends=[];
  const chars='{}()[]_./*+;:<>0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const alphabet=surface(512,512,c=>{
    c.textAlign='center';c.textBaseline='middle';c.font='72px "VT323"';
    c.fillStyle='#ffffff';
    [...chars].forEach((ch,i)=>c.fillText(ch,(i%8)*64+32,Math.floor(i/8)*64+32));
  });
  const uniforms={time:{value:0},growth:{value:0},alarm:{value:0},alpha:{value:0},alphabet:{value:alphabet}};
  const base=new T.Vector3(-3,-33,-4);
  const scar=new T.Vector3(46,17,14);
  const dyes=[[.17,.95,.88],[.17,.57,1],[.72,.92,1],[.96,.6,.32],[.6,.39,1]];
  function leaf(p,hue,size,life,vein){
    buds.xyzn.push(...p,Math.floor(rnd()*chars.length));
    buds.ink.push(...hue);buds.flow.push(size,life,vein);
  }
  function strand(p1,p2,hue,alpha,life,len,red){
    strokes.xyz.push(...p1,...p2);strokes.ink.push(...hue,...hue);
    strokes.flow.push(alpha,life,red,alpha,life+len,red);
  }
  function limb(start,theta,r,lvl,depth,life,shade,vein=0,focus=false){
    const dx=r*sin(theta),dy=r*cos(theta),dz=r*depth;
    const end=focus?scar.clone():start.clone().add(new T.Vector3(dx,dy,dz));
    const bend=(rnd()-.5)*.44;
    const span=focus?.31:Math.abs(r)*.009;
    const tw=PI*2*rnd();
    const color=dyes[shade];
    function track(f,k){
      const bow=sin(PI*f);
      const q=focus?7:Math.abs(r)*.15;
      const u=k===0?0:sin(k*781)*bow*q*(focus?.54:.49);
      const th=tw+f*6.28+k*41;
      const vec=start.clone().lerp(end,f);
      vec.x+=bow*dy*bend+u*cos(th);
      vec.y+=-bow*dx*bend*.69+u*sin(th);
      vec.z+=bow*dz*bend+u*cos(th*1.2);
      return vec;
    }
    const detail=lvl===0?4:lvl===1?6:lvl===2?11:24;
    const strands=focus?18:[1,2,4,8,13][lvl];
    for(let k=0;k<strands;k++){
      let a=start;
      for(let j=1;j<=detail;j++){
        const b=track(j/detail,k);
        strand(a,b,k===0?dyes[2]:color,k===0?.69:.277,life+span*(j-1)/detail,span/detail,vein);
        if(!k&&j%2===0)leaf(b,color,.66+1.42*rnd(),life+span*j/detail,vein);
        a=b;
      }
    }
    if(!lvl){
      ends.push({p:end,col:shade,l:life+span,vein});
      for(let i=0;i<5;i++){
        const p=end.clone().add(new T.Vector3((rnd()-.5)*2.81,(rnd()-.5)*3.59,(rnd()-.5)*5.81));
        leaf(p,i%3===0?dyes[2]:color,.41+rnd()**3*1.68,life+span+rnd()*.09,vein);
      }
      return;
    }
    const n=lvl>=3?5:3;
    for(let i=0;i<n;i++){
      const f=i===0?1:.21+.78*(i/n)+.14*rnd();
      const tilt=theta*.91+(i===0?(rnd()-.5)*.44:(i%2?1:-1)*(.41+.57*rnd()));
      const dist=r*(i===0?.67:.53+.19*rnd());
      limb(track(f,0),tilt,dist,lvl-1,(rnd()-.5)*1.52,life+span*f,
        rnd()>.74?Math.floor(rnd()*dyes.length):shade,vein);
    }
  }
  for(let i=0;i<9;i++){
    const theta=(i-4)*.319;
    limb(base,theta,22+6.5*rnd(),3,(rnd()-.5)*1.76,0,[4,1,0,2,0,1,1,0,4][i]);
  }
  limb(base,.763,23,2,.61,0,3,1,true);
  for(let i=0;i<67;i++){
    const v=(rnd()-.5)*103,k=rnd()*18+6,b=(rnd()-.5)*47;
    let p=base;
    for(let j=1;j<=22;j++){
      const u=j/22;
      const n=new T.Vector3(-3+v*u,-33-9*u+(cos(u*5+i)-.8)*u*k*.47,-4+b*u);
      strand(p,n,dyes[i%3],.22,.3*u,.014,0);p=n;
    }
  }
  const lineGeometry=new T.BufferGeometry();
  lineGeometry.setAttribute('position',new T.Float32BufferAttribute(strokes.xyz,3));
  lineGeometry.setAttribute('pigment',new T.Float32BufferAttribute(strokes.ink,3));
  lineGeometry.setAttribute('flow',new T.Float32BufferAttribute(strokes.flow,3));
  const lines=new T.LineSegments(lineGeometry,canopyMaterial(uniforms));parent.add(lines);
  const berries=new T.InstancedBufferGeometry(),g=new T.PlaneGeometry();
  berries.index=g.index;berries.setAttribute('position',g.attributes.position);berries.setAttribute('uv',g.attributes.uv);
  berries.instanceCount=buds.xyzn.length/4;
  for(const [k,data,n] of [['address',buds.xyzn,4],['pigment',buds.ink,3],['flow',buds.flow,3]])
    berries.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(data),n));
  const flowers=new T.Mesh(berries,fruitMaterial(uniforms));flowers.frustumCulled=false;parent.add(flowers);
  // The letter buds come off the canopy at slightly different times.
  const n=4274,pollen=sparks(parent,n,{soft:true});
  const drift=Array.from({length:n},()=>[ends[Math.floor(rnd()*ends.length)],rnd(),rnd(),rnd()]);
  const pigment=['#19f7d2','#36c7ff','#aaffd9','#ffcb46','#a65cff'];
  return {scar,update(t){
    const spring=ease(9.2,14.3,t)*(1-ease(19.48,23.18,t));
    pollen.mesh.visible=spring>.001;
    if(pollen.mesh.visible){
      for(let j=0;j<n;j++){
        const [{p,col,l},r,h,v]=drift[j];
        const u=(r+t*(.076+.18*h))%1,a=6.28*v+t*.37+u*1.2;
        const size=(2+19*v)*u;
        const x=p.x+size*(.82+cos(a))+.7*sin(p.z*.11+t*.94);
        const y=p.y+size*(.47+sin(a))*u;
        const z=p.z+u*(v-.3)*43+2*cos(p.y*.13+t*.56);
        pollen.set(j,x,y,z,.35+2.09*v**3,pigment[col],
          spring*(.33+.59*h)*Math.sin(u*PI)*ease(l*2+9,l*2+11,t));
      }
      pollen.commit();
    }
    uniforms.time.value=t;
    uniforms.growth.value=ease(5,17.3,t)*.86;
    uniforms.alarm.value=ease(18.1,22.91,t);
    uniforms.alpha.value=ease(4.6,8.8,t)*(1-ease(24.6,26.33,t));
  }};
}
