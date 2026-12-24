import * as T from '../js/vendor/three.module.js';
import {group,ease} from './shared.js';
import {stroke,flare} from './radiance.js';

const {sin,cos,PI}=Math;
export function outline(r=25){
  return Array.from({length:10},(_,i)=>{
    const a=i*PI/5,k=i%2?r/2:r;
    return [sin(a)*k,cos(a)*k];
  });
}

// The star has three independently addressable parts. A path, its finish,
// and a face that begins to move when the last program comes back.
export function enamel(parent){
  const star=group(parent),edges=group(star),points=outline();
  const path=new T.Shape();
  path.moveTo(...points[0]);for(const p of points.slice(1))path.lineTo(...p);path.closePath();
  const mesh=new T.ExtrudeGeometry(path,{depth:4.4,bevelThickness:1.07,bevelSize:.96,bevelSegments:3});
  mesh.translate(0,0,-2.2);
  const uniforms={paint:{value:0},stain:{value:0},blue:{value:0}};
  const coat=new T.Mesh(mesh,new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec3 n,p;
      varying float edge;
      void main(){
        n=normalize(normalMatrix*normal);p=position;edge=abs(normal.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec3 p,n;
      varying float edge;
      uniform float paint,stain,blue;
      void main(){
        float level=(p.y+.6*sin(4.*p.x)+25.)/51.;
        if(level>paint)discard;
        vec3 normal=normalize(n);
        float s=dot(normal,normalize(vec3(-.35,.75,.6)));
        float cut=smoothstep(.04,.12,1.-edge);
        vec3 gold=mix(vec3(1.,.44,.055),vec3(1.,.96,.32),.28+level*.89);
        vec3 color=mix(gold,vec3(.88,.31,.042),cut);
        color=mix(color,vec3(.26,.32,.57),blue);
        color=mix(color,vec3(.98,.15,.103),stain);
        color*=.83+.24*s;
        float sheen=pow(max(0.,dot(normal,normalize(vec3(-.08,.36,1.)))),16.);
        color+=vec3(.38,.22,.15)*sheen;
        color+=vec3(1.,.88,.65)*(1.-smoothstep(.0,.08,paint-level));
        gl_FragColor=vec4(color,1.);
      }
    `
  }));star.add(coat);
  const face=group(star,0,0,3.74);
  const eyes=[];
  const ball=new T.SphereGeometry(1,21,14);
  function orb(p,color,x,y,z,w,h,d){
    const m=new T.Mesh(ball,new T.MeshBasicMaterial({color}));p.add(m);
    m.position.set(x,y,z);m.scale.set(w,h,d);return m;
  }
  for(const s of [-1,1]){
    const eye=group(face,5.21*s,1.06,0);
    orb(eye,'#241637',0,0,0,1.38,2.77,.91);orb(eye,'#fff9cf',.34,1.29,.91,.46,.46,.23);
    orb(face,'#ff5e57',s*8,-2.17,-.03,1.99,1.89,.53);
    eyes.push(eye);
  }
  const smile=stroke(face,52,'#211129',.72,{solid:true});
  smile.trace((f,p)=>p.set((f-.5)*5.24,-1.97-1.74*sin(f*PI),.21));
  const glint=orb(star,'#fffbd5',-10.3,7.1,3.51,1.73,1.81,.56);
  const marks=Array.from({length:3},(_,i)=>stroke(edges,241,i===0?'#b6ffe8':'#46adff',i===0?.79:.57));
  const weld=flare(edges,'#8affdc',16,true),joints=stroke(edges,100,'#66c5f8',.62);
  function around(u,p,z){
    const n=Math.min(9,Math.floor(10*u)),f=u*10-n,a=points[n],b=points[(n+1)%10];
    return p.set(a[0]*(1-f)+f*b[0],a[1]*(1-f)+f*b[1],z);
  }
  function update(t,path,finish,act,blue=0,stain=0){
    const wire=1-ease(.65,1,finish);
    edges.visible=wire>0;
    if(edges.visible){
      marks.forEach((s,i)=>s.trace((u,p)=>around(u,p,3.51-3.52*i),0,path,wire));
      joints.trace((u,p)=>{
        const k=u*10,n=Math.min(9,Math.floor(k));
        const v=k-n;
        return around((n+Math.max(0,v-.5)*2)/10,p,(n%2?1:-1)*(6.9*Math.min(1,v*2)-3.45));
      },0,path,.56*wire);
      around(path,weld.position,4.1);weld.material.opacity=wire;
    }
    coat.visible=finish>.001;
    // Hide the small enamel highlight until its layer has been painted.
    glint.visible=finish>.7&&stain<.57;
    uniforms.paint.value=finish*1.16;uniforms.blue.value=blue;uniforms.stain.value=stain;
    face.visible=act>.001;
    face.scale.setScalar(act);
    const blink=1-.963*Math.pow(Math.max(0,sin(t*2.84)),59);
    eyes.forEach(e=>e.scale.y=blink);
  }
  return {star,update};
}
