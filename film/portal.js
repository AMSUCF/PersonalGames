import * as T from '../js/vendor/three.module.js';
import {surface,ease,plane} from './shared.js';

// The original pixel art is the entrance to each world. Its picture fills
// the negative, then opens up around the object we're going to follow.
export function portal(scene,map,mode,focus=[.5,.5],zoom=1){
  const uniforms={
    print:{value:map},target:{value:new T.Vector2(...focus)},
    factor:{value:1},open:{value:1},clock:{value:0},mode:{value:mode}
  };
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,transparent:true,
    vertexShader:`
      varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,.01,1.);}
    `,
    fragmentShader:`
      varying vec2 v;
      uniform vec2 target;
      uniform sampler2D print;
      uniform float factor,open,clock;
      uniform int mode;
      float hash(vec2 p){return fract(sin(dot(p,vec2(19.76,85.79)))*48.712);}
      void main(){
        vec2 uv=(v-target)/factor+target;
        vec2 cell=floor(v*vec2(144.,81.));
        float h=hash(cell);
        float d=1.-length((v-.5)*vec2(1.77,1.));
        if(mode==3){
          d=v.y*.82+.044*sin(9.*v.x+clock*3.)+.035*cos(v.x*23.+clock*4.);
        }else if(mode==4){
          d=1.-1.66*abs(v.x-.5)+.036*sin(v.y*5.+clock);
        }else if(mode==1){
          d=.78*(1.-v.y)+.074*cos(11.*v.x+clock*2.)+.024*sin(46.*v.x+clock*7.);
        }else if(mode==2){
          d=.6*abs(v.x-.5)+.5*v.y;
        }
        float w=open*1.45-.22-d-.08*h;
        float rim=(1.-smoothstep(.0,.1,abs(w)))*4.*open*(1.-open);
        vec3 ink=texture2D(print,uv).rgb;
        ink=pow(ink,vec3(.45454));
        vec3 shine=mode==1||mode==3?vec3(.16,.7,1.):vec3(1.,.66,.23);
        gl_FragColor=vec4(ink+shine*rim,smoothstep(-.104,.08,w));
      }
    `
  }));
  screen.frustumCulled=false;screen.renderOrder=1310;
  scene.add(screen);
  return (t,open)=>{
    screen.visible=open>0;
    uniforms.factor.value=1+(zoom-1)*ease(.32,3.84,t);
    uniforms.open.value=open;
    uniforms.clock.value=t;
  };
}

export function matinee(fov=42){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(fov,16/9,.12,1620);
  scene.add(camera);
  return {scene,camera};
}

// A short, small film credit as the camera crosses into each stage.
export function credit(camera,words,accent,side=1){
  const w=1024,h=172,k=2*Math.tan(camera.fov*Math.PI/360)*6;
  const texture=surface(w,h,c=>{
    c.font='bold 59px "Pixelify Sans"';
    c.textBaseline='middle';c.textAlign=side===1?'left':'right';
    const edge=side===1?22:w-22;
    c.shadowColor='#10051c';c.shadowBlur=18;c.shadowOffsetY=4;
    c.fillStyle='#fffeef';c.fillText(words,edge,h/2);c.fillText(words,edge,h/2);
    c.fillStyle=accent;c.fillRect(edge,137,side*112,5);
  });
  const m=plane(camera,.889*k,.889*h/w*k,texture,-side*.39*k,0,-6);
  m.renderOrder=1290;
  m.material.depthTest=false;
  return (t,y=-.375)=>{
    m.visible=t>0&&t<4.2;
    m.material.opacity=ease(0,.7,t)*(1-ease(2.96,4.2,t));
    m.position.y=(y-.034*(1-ease(0,1,t)))*k;
  };
}
