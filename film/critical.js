// The screen becomes a printing bed. An edition of identical stars, a slash
// of red ink, a garden of cut paper, and finally an eye examining the print.
import * as T from '../js/vendor/three.module.js';
import {group,random,ease,heart} from './shared.js';
import {sprite} from './field.js';
import {flare,stroke,sparks} from './radiance.js';
import {outline} from './enamel.js';
import {needlepoint} from './stitch.js';
import {types} from './woodtype.js';
const {sin,cos,PI}=Math,tau=PI*2;
const dark='#0c2330',cream='#ffebc6',blue='#155881',teal='#109585',red='#eb3828',yellow='#ffbd2b';

function print(scene){
  const clock={value:0};
  const mat=new T.ShaderMaterial({
    uniforms:{clock},depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}
    `,
    fragmentShader:`
      uniform float clock;
      varying vec2 st;
      mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
      void main(){
        float t=clock;
        vec2 p=(st-.5)*vec2(1.7778,1.);
        vec2 d=p*turn(.26);
        float grain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        float dots=1.-smoothstep(.21,.32,length(fract(d*97.)-.5));
        vec3 chalk=vec3(.99,.912,.748);
        vec3 coral=vec3(.94,.18,.084);
        vec3 sea=vec3(.008,.20,.25);
        vec3 black=vec3(.026,.024,.081);
        float a=atan(p.y,p.x),r=length(p);
        vec3 color=chalk;
        float page=smoothstep(4.26,4.83,t);
        // A gridded cutting mat under the book. As the camera passes
        // through the embroidery hoop its linen becomes the printing bed.
        if(t<4.83){
          vec2 uv=d*10.+vec2(.06*t,-.087*t);
          vec2 grid=abs(fract(uv)-.5);
          vec2 tick=abs(fract(uv*5.)-.5);
          float line=1.-smoothstep(.0,.021,min(grid.x,grid.y));
          float fine=1.-smoothstep(.0,.07,min(tick.x,tick.y));
          vec3 mat=vec3(.027,.18,.251)+vec3(.012,.194,.154)*(1.-r);
          mat+=vec3(.35,.83,.76)*(.127*line+.048*fine);
          color=mix(black,vec3(.141,.074,.296),max(0.,1.-r));
          color=mix(color,mat,smoothstep(-.012,.012,2.5*smoothstep(.19,1.66,t)-1.22-d.x));
          color=mix(color,chalk,page);
        }
        float contrast=smoothstep(3.5,5.9,t);
        color-=dots*vec3(.09,.24,.25)*page*smoothstep(.32,.72,r)*contrast;
        float flash=1.-smoothstep(0.,.025,r+.008*grain+.05*sin(a*6.+t*1.4)-1.2*smoothstep(6.8,8.85,t));
        flash*=smoothstep(6.79,7.02,t);
        color=mix(color,vec3(1.,.668,.084),flash);
        float roundel=1.-smoothstep(-.009,.009,length(p+vec2(.011,.06))-.54*smoothstep(7.2,9.,t));
        color=mix(color,coral,roundel*smoothstep(7.18,7.43,t));
        color-=.052*dots*flash;
        vec2 q=p*turn(.18*t);
        float rays=smoothstep(-.05,.07,cos(24.*a+.88*t));
        vec3 field=sea+.065*rays+.085*dots*rays;
        float enter=smoothstep(-.013,.013,1.32*smoothstep(10.75,12.49,t)-st.y-.14-.11*q.x);
        color=mix(color,field,enter);
        float pupil=smoothstep(15.36,16.76,t);
        color=mix(color,coral-.11*dots*rays,pupil);
        float finalRing=smoothstep(.07,.85,smoothstep(19.5,22.79,t)-r);
        color=mix(color,black,finalRing);
        gl_FragColor=vec4(color+(grain-.5)*.063,1.);
      }
    `
  });
  const back=new T.Mesh(new T.PlaneGeometry(2,2),mat);back.renderOrder=-100;back.frustumCulled=false;scene.add(back);
  return t=>clock.value=t;
}
function edition(scene){
  const stamps=group(scene),shape=new T.Shape();
  const p=outline(5.76);
  shape.moveTo(...p[0]);for(const q of p.slice(1))shape.lineTo(...q);shape.closePath();
  const cutter=new T.ExtrudeGeometry(shape,{depth:.51,bevelEnabled:false});
  const cast=new T.InstancedMesh(cutter,new T.MeshBasicMaterial({color:red}),249);
  stamps.add(cast);cast.frustumCulled=false;
  const piece=new T.Object3D();
  const slash=stroke(scene,133,red,6.8,{solid:true});
  return t=>{
    stamps.rotation.z=.096*sin(t*1.46);
    stamps.visible=t>4.18&&t<9.3;
    if(!stamps.visible){slash.mesh.visible=false;return;}
    const divide=ease(4.61,5.84,t);
    let n=0;
    for(let j=-6;j<=6;j++)for(let i=-9;i<=9;i++){
      const r=Math.hypot(i,j),key=Math.abs(cos(i*.55+j*124));
      const born=ease(4.36+r*.079,4.79+r*.079,t);
      const exit=ease(6.23+key*.61,7.66+key*1.09,t);
      const x=i*12.79,y=j*12.19;
      const f=Math.sign(y-x*.085)||1;
      const push=f*divide*(18-Math.min(15,Math.abs(y)*.22));
      piece.position.set(x+(key-.52)*214*exit,y+push+f*exit*85,-8+9*exit*sin(i));
      piece.scale.setScalar(Math.max(.0001,born*(1-exit)));
      piece.rotation.set(PI*(1-born),exit*i,.19*(1-born)+2.89*exit*f);
      piece.updateMatrix();cast.setMatrixAt(n++,piece.matrix);
    }
    cast.count=n;cast.instanceMatrix.needsUpdate=true;
    slash.trace((u,p)=>p.set((u-.5)*203,(u-.5)*83+2*sin(u*4),8),ease(6.76,7.8,t),ease(5.63,6.55,t),.99);
  };
}

// One leaf has a central fold and two differently inked sides.
function blade(){
  const points=[],faces=[];
  for(let i=0;i<=14;i++){
    const u=i/14,d=sin(u*PI)**.69;
    points.push(-d*.27,u,-.16*d,0,u,.044*d,d*.27,u,-.16*d);
    if(i<14){
      const n=3*i;
      faces.push(n,n+1,n+3,n+3,n+1,n+4,n+1,n+2,n+4,n+2,n+5,n+4);
    }
  }
  const g=new T.BufferGeometry();g.setIndex(faces);
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const pigment=[];
  for(let i=0;i<=14;i++)pigment.push(.72,.58,.47,1,1,1,1,.83,.83);
  g.setAttribute('color',new T.Float32BufferAttribute(pigment,3));
  return g;
}
function garden(scene,rnd){
  const parent=group(scene);
  const colors=[teal,red,yellow,'#479180',cream,'#fb795c',blue,'#ffcea2'];
  const leaves=new T.InstancedMesh(blade(),new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),1300);
  const kernels=new T.InstancedMesh(new T.CylinderGeometry(1,1,.74,25),new T.MeshBasicMaterial(),120);
  for(const obj of [leaves,kernels]){parent.add(obj);obj.frustumCulled=false;}
  const stems=Array.from({length:57},(_,i)=>{
    const s=i%2?1:-1;
    const distance=32+rnd()*55,phi=tau*rnd();
    const x=distance*cos(phi),y=distance*.697*sin(phi);
    const begin=i<20?7.01+rnd()*2.04:10.56+2.66*rnd();
    return {x,y,phi,begin,s,delay:rnd(),size:3.55+6.46*rnd(),buds:7+Math.floor(rnd()*6),
      color:colors[[1,2,4,5,6][i%5]],ink:stroke(parent,54,i%2?'#fac84d':teal,.59,{solid:true})};
  });
  const m=new T.Object3D(),c=new T.Color(),point=new T.Vector3(),pt=new T.Vector3();
  let count,flowers;
  function leaf(p,angle,l,fold,twist,tint,slender=1){
    if(l<.005)return;
    m.scale.set(l*slender,l,l);m.position.copy(p);
    m.rotation.set(fold,twist,angle,'ZXY');m.updateMatrix();
    leaves.setColorAt(count,c.set(tint));leaves.setMatrixAt(count++,m.matrix);
  }
  return t=>{
    parent.visible=t>6.88&&t<17.46;
    if(!parent.visible)return;
    parent.rotation.z=.088*sin(1.26*t)+.24*ease(10,15.26,t);
    count=flowers=0;
    for(const {ink,phi,x,y,begin,s,size,buds,color,delay} of stems){
      const k=ease(begin,begin+1.69,t);
      const bloom=ease(begin+.72,begin+2.66,t);
      const depart=ease(15.07+.59*delay,16.64+.81*delay,t);
      function curl(u,p){
        const r=u*(1+1.5*depart);
        const b=(9.5+5.81*sin(5*u+1.26*t))*sin(PI*u)*s;
        return p.set(x*r+cos(phi+1.51)*b,y*r+sin(phi+1.51)*b,-8.1+7.16*delay+sin(phi+4*u+t)*2.1);
      }
      ink.trace(curl,0,k,(1-depart)*.97);
      if(k<=0||depart===1)continue;
      for(let i=0;i<7;i++){
        const u=.24+.095*i;
        const side=i%2?1:-1;
        curl(u,pt);
        leaf(pt,phi-PI/2+side*.94,(5.62+delay*3.71)*ease(u,u+.19,k)*(1-depart),.78*sin(t*2+phi+i)*.39,
          .28*sin(i+t),i%2?'#62b789':'#189377',.78);
      }
      if(!bloom)continue;
      curl(1,point);
      const r=size*bloom*(1-depart);
      for(let j=0;j<buds;j++){
        const a=j*tau/buds+phi+t*.43*s;
        leaf(point,a,r*(.9+.11*sin(t*3.29+j*2.55)),1.31*(1-bloom)+.19*sin(j*2+t),
          .47*cos(a),color,1.07);
      }
      m.position.copy(point);m.position.z+=.87;
      m.rotation.set(PI*.5,.08,.12);m.scale.set(r*.28,.52,r*.28);
      m.updateMatrix();kernels.setMatrixAt(flowers,m.matrix);
      kernels.setColorAt(flowers++,c.set(s===1?dark:yellow));
    }
    for(const obj of [leaves,kernels]){
      obj.count=obj===leaves?count:flowers;
      obj.instanceMatrix.needsUpdate=true;
      if(obj.instanceColor)obj.instanceColor.needsUpdate=true;
    }
  };
}
function inspection(scene,rnd){
  const sight=group(scene,0,0,0);
  const eyeShape=new T.Shape();
  eyeShape.moveTo(-69,0);eyeShape.bezierCurveTo(-32,46,37,46,69,0);
  eyeShape.bezierCurveTo(32,-46,-37,-46,-69,0);
  const white=new T.Mesh(new T.ShapeGeometry(eyeShape,50),new T.MeshBasicMaterial({color:cream}));
  sight.add(white);
  const iri=group(sight,0,0,1);
  const clock={value:0};
  const iris=new T.Mesh(new T.PlaneGeometry(66,66),new T.ShaderMaterial({
    uniforms:{clock},
    vertexShader:`
      varying vec2 st;
      void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 st;
      uniform float clock;
      void main(){
        float a=atan(st.y,st.x),r=length(st);
        if(r>1.)discard;
        float t=clock;
        float ring=smoothstep(.37,.57,r);
        float edge=smoothstep(.85,.999,r);
        vec3 field=vec3(.054,.62,.57);
        float thread=cos(83.*a+.243*t+.27*sin(20.*r+43.*a));
        field+=.17*cos(a*219.+r*11.+t)+.17*thread;
        field=mix(vec3(.04,.075,.153),field,ring*(1.-edge));
        field+=vec3(.72,.42,.07)*exp(-26.*abs(r-.62+.046*sin(a*13.+t)));
        float size=.27+.19*smoothstep(17.85,20.35,t)+.035*sin(t*2.4);
        vec3 pupil=vec3(.042,.032,.102);
        vec3 color=mix(pupil,field,smoothstep(size,size+.026,r));
        float gleam=1.-smoothstep(.11,.116,length(st-vec2(-.32,.31)));
        gleam+=1.-smoothstep(.041,.045,length(st-vec2(-.46,.19)));
        gl_FragColor=vec4(color+.93*gleam,1.);
      }
    `
  }));iri.add(iris);
  const token=sprite(iri,heart,{'#':'#fa353a'},.71,1.38);token.position.z=1.7;
  const highlight=group(token,-2.01,1.73,.78);
  const pixel=new T.Mesh(new T.BoxGeometry(.85,.81,.27),new T.MeshBasicMaterial({color:'#fff5c5'}));
  highlight.add(pixel);
  const halo=flare(iri,'#fd3a32',26);halo.position.z=1.2;
  const mote=sparks(iri,1700);
  const noise=Array.from({length:1700},()=>[rnd(),rnd(),rnd(),rnd()]);
  const cuts=group(sight);
  const b=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:dark}),32);
  const piece=new T.Object3D();
  for(let i=0;i<32;i++){
    const x=((i%16)/15-.5)*108,s=i<16?1:-1;
    const y=34.53-26*(x/60)**2;
    piece.position.set(x,s*y,1.12);
    piece.rotation.z=-x*s*.014;piece.scale.set(1.32,6.6-2.33*Math.abs(x/52),.76);
    piece.updateMatrix();b.setMatrixAt(i,piece.matrix);
  }
  cuts.add(b);
  return t=>{
    const rise=ease(15.71,17.08,t),dive=ease(20.39,24.04,t);
    sight.visible=rise>.001;
    if(!sight.visible)return;
    clock.value=t;
    const blink=1-.985*Math.exp(-((t-19.68)**2)*72);
    const slide=1-ease(18.92,20.58,t);
    const zoom=1+3.07*dive;
    sight.scale.set(zoom,zoom*blink*rise,1);
    sight.rotation.z=.078*cos(t*1.68)*(1-dive);
    iri.position.x=6.4*sin(t*2.53)*slide;
    iri.rotation.z=.094*t-2.25;
    const pulse=1+.14*Math.max(0,cos(t*4.58))**4;
    const focus=ease(19.54,21.14,t);
    token.visible=focus>.001;
    token.scale.setScalar((.52+.82*dive)*focus*pulse);
    token.rotation.z=-iri.rotation.z;
    halo.material.opacity=.64*focus;
    noise.forEach(([u,q,a,r],i)=>{
      const h=(u+.29*t)%1,f=t*.17+tau*a;
      const it=4+14*h;
      mote.set(i,it*cos(f),it*sin(f),2+5*h,.02+.12*q,i%2?cream:yellow,focus*r*.77*sin(h*PI));
    });
    mote.commit();
  };
}
export async function critical(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,16/9,.12,810);
  const sew=await needlepoint(scene);
  const rnd=random(427),page=print(scene),stamp=edition(scene),flowers=garden(scene,rnd),look=inspection(scene,rnd);
  const words=['REJECT','SUPPLEMENT','EXTEND','CRITIQUE'].map((w,i)=>
    types(scene,w,[dark,cream,yellow,dark][i],[blue,dark,red,'#ffd232'][i],i));
  const dates=[[4.56,7.83],[7.76,11.63],[11.62,15.68],[15.68,19.84]];
  return {scene,camera,update(t){
    page(t);sew(t);stamp(t);flowers(t);look(t);
    words.forEach((show,i)=>show(t,...dates[i]));
    const focus=ease(19.23,23.42,t);
    camera.position.set(3.12*sin(t*.87)*(1-focus),2.4*cos(.86*t)*(1-focus),100+1.79*cos(1.55*t));
    camera.lookAt(0,0,0);
    camera.rotateZ(.027*sin(t*1.62)*(1-focus));
  }};
}
