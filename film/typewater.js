import * as T from '../js/vendor/three.module.js';
import {surface,random} from './shared.js';

// Instanced text, with the crest of each wave lit from below. The camera can
// cross the surface and dive down among the individual letters.
export function typewater(parent,seed=861){
  const rnd=random(seed);
  const glyphs='{}[]()/<>.;=+*-~!?@0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  const atlas=surface(1024,512,c=>{
    c.textAlign='center';c.textBaseline='middle';c.font='65px "VT323"';
    c.fillStyle='white';
    for(let i=0;i<glyphs.length;i++)c.fillText(glyphs[i],32+64*(i%16),32+64*Math.floor(i/16));
  });
  const geo=new T.InstancedBufferGeometry();
  const sheet=new T.PlaneGeometry(1,1);
  geo.index=sheet.index;geo.setAttribute('position',sheet.attributes.position);
  geo.setAttribute('uv',sheet.attributes.uv);
  const addresses=[];
  for(let j=0;j<94;j++)for(let i=0;i<174;i++)addresses.push((i-87)*2.1,j*3.2,
    Math.floor(rnd()*glyphs.length),rnd());
  geo.instanceCount=addresses.length/4;
  geo.setAttribute('address',new T.InstancedBufferAttribute(new Float32Array(addresses),4));
  const uniforms={atlas:{value:atlas},clock:{value:0},alpha:{value:1},tide:{value:1},swell:{value:1}};
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 address;
      uniform float clock,tide,alpha,swell;
      varying vec2 v;
      varying vec4 ink;
      void main(){
        float t=clock;
        float x=address.x;
        float z=70.-mod(address.y-8.*t,300.8);
        float code=address.z;
        float r=address.w;
        float wave=sin(x*.095+z*.082-1.86*t)+.57*cos(x*.17-z*.16+t*2.32);
        wave+=.33*sin(x*.275+z*.19+.7*sin(z)-2.36*t);
        float height=wave*tide;
        float hum=cos(.21*z+.25*x+2.5*t);
        float drift=pow(max(0.,sin(r*21.+t*1.41)),12.)*max(0.,r-.84)*90.;
        vec3 p=vec3(x,height*3.+drift*swell,z);
        v=vec2((mod(code,16.)+uv.x)/16.,(7.-floor(code/16.)+uv.y)/8.);
        vec3 crest=mix(vec3(.055,.35,.86),vec3(.35,1.,.97),smoothstep(-.55,1.3,wave));
        vec3 lit=mix(crest,vec3(1.,.51,.29),smoothstep(.92,1.,hum)*.55);
        float falloff=smoothstep(-227.,-55.,z)*(1.-smoothstep(47.,70.,z));
        float shine=.27+.43*smoothstep(.32,1.95,wave)+.17*hum;
        ink=vec4(lit,alpha*falloff*shine*(.44+.56*r));
        vec4 view=modelViewMatrix*vec4(p,1.);
        view.xy+=position.xy*3.76*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*view;
      }
    `,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec2 v;
      varying vec4 ink;
      void main(){gl_FragColor=vec4(ink.rgb,ink.a*texture2D(atlas,v).a);}
    `
  });
  mat.forceSinglePass=true;
  const ocean=new T.Mesh(geo,mat);parent.add(ocean);
  ocean.frustumCulled=false;
  return (t,level,amplitude,opacity)=>{
    ocean.position.y=level;ocean.visible=opacity>.001;
    uniforms.clock.value=t;uniforms.tide.value=amplitude;
    uniforms.swell.value=Math.min(amplitude,1);uniforms.alpha.value=opacity;
  };
}
