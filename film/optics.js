// Compositing in display space. Capture the actual framebuffer (including the
// illustrated cels and the custom shaders) before adding halation and grain.
import * as T from '../js/vendor/three.module.js';

const vertexShader=`
  varying vec2 v;
  void main(){
    v=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }
`;

// Each handoff takes its shape from something inside the outgoing image.
// The masks have no time history: scrubbing and frame exports agree.
const joinShader=`
  varying vec2 v;
  uniform sampler2D before, after;
  uniform float phase;
  uniform int cut;
  float hash(vec2 p){
    vec3 p3=fract(p.xyx*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  mat2 rotation(float a){
    float c=cos(a),s=sin(a);
    return mat2(c,s,-s,c);
  }
  void main(){
    float p=phase, e=p*p*(3.-2.*p), lift=4.*e*(1.-e);
    vec2 uv=v, aspect=vec2(1.77778,1.), pos=(uv-.5)*aspect;
    vec2 a=uv,b=uv;
    float x=pos.x,y=pos.y, r=length(pos), az=atan(y,x+.0001);
    float cell=hash(floor(pos*66.));
    float size=.045, edge=0., rim=0., energy=0.;
    vec3 tint=vec3(1.,.52,.24);
    if(cut==1){
      // Each phosphor on the face of the monitor is a door into Logo.
      vec2 tile=floor(pos*21.)+.5;
      float d=length(tile/21.);
      edge=1.32*e-.12-d-.08*hash(tile);
      size=.065;
      a=.5+(uv-.5)*(1.-e*.81);
      b=.5+(uv-.5)*(1.+.46*(1.-e));
      tint=vec3(.42,1.,.78);
      rim=.58;
    }else if(cut==2){
      // The rosette becomes a one-bit print.
      vec2 q=(floor(pos*172.)+.5)/172.;
      float angle=atan(q.y,q.x);
      edge=1.59*e-.26-length(q)+.138*cos(angle*12.+e*5.)*(1.-e)+.16*(hash(q)-.5);
      size=.025;
      a=.5+rotation(e*.43)*(uv-.5)*(1.-.64*e);
      b=.5+(uv-.5)*(1.+.13*(1.-e));
      tint=vec3(1.,.98,.87);
      rim=.67;
    }else if(cut==3){
      // The planet on the last card deposits rings of process colour.
      float d=length(pos-vec2(.01,.02));
      edge=1.32*e-.13-d+.034*sin(az*12.+p*4.)*lift;
      size=.04;
      a=.5+(uv-.5)*(1.-.8*e);
      b=.5+rotation((e-1.)*.16)*(uv-.5)*(1.-.36*(1.-e));
      tint=.57+.46*cos(vec3(0.,2.,4.)+edge*51.);
      rim=1.;
    }else if(cut==4){
      // Power returns along a single scan line.
      float d=abs(y)+.07*abs(x)+.068*hash(vec2(floor(y*128.),1.));
      edge=.9*e-.15-d;
      a.y=.5+(a.y-.5)/(1.-.99*e);
      size=.075;
      tint=vec3(1.,.58,.16);
      rim=.52;
    }else if(cut==5){
      // The wall of rooms separates at the spine of a book.
      float seam=abs(x+.03*sin(4.*y));
      edge=1.18*e-.11-seam+.12*y;
      size=.035;
      a.x-=sign(x)*.39*e;
      a.y=.5+y*(1.-.25*e);
      b.y=.5+y*(1.+.28*(1.-e));
      tint=vec3(1.,.84,.53);rim=1.;
    }else if(cut==6){
      // Two brackets momentarily frame the next world.
      float xf=abs(x);
      edge=1.24*e-.14-xf-.12*abs(y);
      a.x+=sign(x)*.049*lift;
      b=.5+(uv-.5)*(.72+.28*e);
      tint=vec3(.32,.68,1.);rim=.54;
      if(abs(y)<.35 && (abs(edge)<.014 || abs(edge+.042)<.014 ||
          (abs(y)>.325 && edge>-.046 && edge<.1)))energy=lift;
    }else if(cut==7||cut==8||cut==12){
      // File to tile, tile to constellation, collision box to factory.
      float n=cut==7 ? 12. : cut==8 ? 72. : 23.;
      vec2 k=floor(pos*n)+.5;
      float z=hash(k);
      float d=cut==7?length(k/n):cut==8?1.-length(k/n):max(abs(k.x/n),abs(k.y/n)*1.5);
      edge=1.46*e-.09-d-.3*z;
      a+=lift*(k/n-pos)/aspect;
      b+=lift*(k/n-pos)/aspect;
      size=.088;
      tint=cut==7?vec3(.35,.55,1.):cut==8?vec3(1.,.55,.68):vec3(.46,1.,.97);
      rim=.55+.3*z;
    }else if(cut==9||cut==16){
      // A filament recedes through the pupil.
      edge=1.52*e-.2-r+.09*sin(az*4.+8.*e+6.*r)*lift;
      size=.22;
      a=.5+(rotation(-e*.34)*pos/aspect)*(1.-.61*e);
      b=.5+(rotation((1.-e)*.18)*pos/aspect)*(.65+.35*e);
      rim=.12;
    }else if(cut==10||cut==11||cut==14){
      // A wave lifts the camera over the water, later swallows the frame.
      float swell=.1*sin(5.*x+p*4.)+.025*sin(x*23.-p*6.)+.008*cos(53.*x);
      edge=1.6*e-.8+(cut==10?-y:y)+swell*lift;
      size=.096;
      a.y+=lift*swell*.29;
      b.y+=lift*swell*.12;
      tint=cut==11?vec3(.22,.84,1.):vec3(1.,.6,.29);
      rim=cut==14?.27:.62;
    }else if(cut==13){
      // A single frame breaks formation and fills the lens.
      float w=max(abs(x)/1.778,abs(y));
      edge=.84*e-.16-w;
      size=.13;
      a=.5+(uv-.5)*(1.-.87*e);
      b=.5+(uv-.5)*(1.-.34*(1.-e));
    }else{
      edge=e-.5+.34*x+.08*sin(y*7.+e*5.);
      size=.2;
      tint=vec3(.85,.38,.11);
      rim=.2;
    }
    float m=smoothstep(-size,size,edge);
    vec3 light=texture2D(before,clamp(a,0.,1.)).rgb;
    if(cut==4)light*=step(0.,a.y)*step(a.y,1.);
    vec3 next=texture2D(after,clamp(b,0.,1.)).rgb;
    vec3 color=mix(light,next,m);
    float l=abs(edge)/size;
    energy+=lift*rim*(.3*exp(-l*.49)+.71*exp(-l*5.));
    color+=tint*energy;
    gl_FragColor=vec4(color,1.);
  }
`;

// Four bilinear samples preserve very thin lines in the downsample.
const extractShader=`
  varying vec2 v;
  uniform sampler2D image;
  uniform vec2 stepSize;
  vec3 bright(vec3 c) {
    float l=max(c.r,max(c.g,c.b));
    return c*c*smoothstep(.48,.98,l);
  }
  void main(){
    vec2 h=stepSize*.265;
    vec3 x=bright(texture2D(image,v+h).rgb)+bright(texture2D(image,v-h).rgb)
          +bright(texture2D(image,v+vec2(h.x,-h.y)).rgb)+bright(texture2D(image,v+vec2(-h.x,h.y)).rgb);
    gl_FragColor=vec4(x*.25,1.);
  }
`;
const blurShader=`
  varying vec2 v;
  uniform sampler2D image;
  uniform vec2 stepSize;
  void main(){
    vec3 a=texture2D(image,v).rgb*.2;
    for(int i=1;i<=4;i++){
      vec2 d=(1.55*float(i)-.15)*stepSize;
      a+=(texture2D(image,v+d).rgb+texture2D(image,v-d).rgb)*(.18-.032*float(i));
    }
    gl_FragColor=vec4(a,1.);
  }
`;
const finishShader=`
  varying vec2 v;
  uniform sampler2D image, halo;
  uniform float gain, grain;
  void main(){
    vec2 p=v*2.-1.;
    vec3 raw=texture2D(image,v).rgb;
    vec3 glow=texture2D(halo,v).rgb;
    // Retain fine lettering and the few true whites in the palette.
    vec3 color=raw+gain*glow*(1.-raw*.93);
    color+=vec3(.009,.007,.019)*(1.-color);
    color=clamp((color-.22)*1.041+.22,0.,1.);
    color*=mix(1.,.78,smoothstep(.25,2.1,dot(p,p)));
    float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+grain));
    gl_FragColor=vec4(color+(noise-.5)*.012,1.);
  }
`;

const pass=(fragmentShader,values)=>new T.ShaderMaterial({
  vertexShader,fragmentShader,depthTest:false,depthWrite:false,
  uniforms:Object.fromEntries(Object.entries(values).map(([name,value])=>[name,{value}]))
});
export function optics(renderer){
  const camera=new T.Camera(), screen=new T.Mesh(new T.PlaneGeometry(2,2));
  screen.frustumCulled=false;
  const join=pass(joinShader,{before:null,after:null,phase:0,cut:0});
  const extract=pass(extractShader,{image:null,stepSize:new T.Vector2()});
  const blur=pass(blurShader,{image:null,stepSize:new T.Vector2()});
  const finish=pass(finishShader,{image:null,halo:null,gain:0,grain:0});
  const joined=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const plates=[],haze=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false}));
  let w=0,h=0;
  function resize(width,height){
    if(w===width&&h===height)return;
    w=width;h=height;joined.setSize(w,h);
    for(let i=0;i<2;i++){
      plates[i]?.dispose();
      const texture=plates[i]=new T.FramebufferTexture(w,h);
      texture.minFilter=texture.magFilter=T.LinearFilter;
      haze[i].setSize(Math.ceil(w/5),Math.ceil(h/5));
    }
    extract.uniforms.stepSize.value.set(1/haze[0].width,1/haze[0].height);
  }
  function draw(material,output=null){
    screen.material=material;
    renderer.setRenderTarget(output);
    renderer.render(screen,camera);
  }
  function capture(index){
    renderer.copyFramebufferToTexture(plates[index]);
  }
  function compose(time,cut,progress,gain){
    if(cut){
      join.uniforms.before.value=plates[0];
      join.uniforms.after.value=plates[1];
      join.uniforms.phase.value=progress;
      join.uniforms.cut.value=cut;
      draw(join,joined);
    }
    const image=cut?joined.texture:plates[0];
    extract.uniforms.image.value=image;
    draw(extract,haze[0]);
    for(let i=0;i<2;i++){
      blur.uniforms.stepSize.value.set((1-i)/haze[0].width,i/haze[0].height);
      blur.uniforms.image.value=haze[i].texture;
      draw(blur,haze[1-i]);
    }
    finish.uniforms.image.value=image;
    finish.uniforms.halo.value=haze[0].texture;
    finish.uniforms.gain.value=gain;
    finish.uniforms.grain.value=(Math.floor(time*12)*.61803399)%1;
    draw(finish);
  }
  return {resize,capture,compose};
}
