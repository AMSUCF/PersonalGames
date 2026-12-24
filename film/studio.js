import * as T from '../js/vendor/three.module.js';
import {ease,plane,surface} from './shared.js';
import {chapters,chapterAt} from './timeline.js';
import {optics} from './optics.js';

export async function prepare(){
  await Promise.all(['Pixelify Sans','Press Start 2P','Silkscreen','VT323'].map(async (name,i)=>{
    const path='fonts/'+['PixelifySans','PressStart2P','Silkscreen','VT323'][i]+'.woff2';
    const font=new FontFace(name,'url('+(window.filmAssets?.[path]??path)+')');
    document.fonts.add(await font.load());
  }));
}

// Negative space for the dates is part of the shot. No title cards.
function datelines(){
  const layer=new T.Scene(),cam=new T.OrthographicCamera(-80,80,45,-45,.1,100);
  cam.position.z=10;
  const labels=chapters.map(([,name,,,year])=>{
    if(!year)return;
    const width=1050;
    const tex=surface(width,156,c=>{
      c.shadowBlur=10;c.shadowColor="black";c.shadowOffsetY=3;
      c.fillStyle='#fff9ea';
      c.font='43px "Silkscreen"';
      c.fillText(year,20,62);
      c.fillStyle='#ffb677';
      c.fillRect(177,46,58,4);
      c.font='bold 50px Arial, sans-serif';
      c.fillStyle='#fff9ea';
      c.fillText(name,23,124);
    });
    return plane(layer,width/19,8.2,tex,-47,36,1);
  });
  return (renderer,i,t)=>{
    if(!labels[i]||t<1.05||t>5.95)return;
    labels.forEach((l,j)=>{if(l)l.visible=j===i});
    const label=labels[i],ink=ease(1.05,2.04,t),out=ease(4.43,5.95,t);
    label.material.opacity=(1-out)*ease(1.05,1.62,t);
    label.position.y=36-1.2*(1-ink)+1.6*out;
    renderer.render(layer,cam);
  };
}

const exposure=[.38,.63,.08,.18,.37,.23,.23,.35,.65,.54,.32,.62,.14,.29,.4,.59,.47];
// Radius (seconds either side of a chapter mark) of each overlap.
const overlap=[0,1.03,1.12,.81,.94,.96,.79,.96,1.19,.88,1.05,.93,.78,1.16,1.09,.97,1.3];
export function studio(canvas,antialias=true){
  const renderer=new T.WebGLRenderer({canvas,antialias,alpha:false});
  renderer.autoClear=false;
  const cache=new Map(),opt=optics(renderer),identify=datelines();
  function load(i){
    if(!cache.has(i)){
      const [start,,module,fn]=chapters[i];
      cache.set(i,import('./'+module+'.js').then(lib=>lib[fn](start===458)));
    }
    return cache.get(i);
  }
  function shoot(shot,local,index){
    shot.update(local);
    shot.frame?.(canvas.width/canvas.height);
    renderer.clear();
    renderer.render(shot.scene,shot.camera);
    opt.capture(index);
  }
  let generation=0;
  async function draw(time){
    const id=++generation,i=chapterAt(time),local=time-chapters[i][0];
    const left=(chapters[i+1]?.[0]??500)-time;
    const cut=local<overlap[i]?i:left<overlap[i+1]?i+1:0;
    if(cut){
      const [a,b]=await Promise.all([load(cut-1),load(cut)]);
      if(id!==generation)return;
      const h=overlap[cut],p=.5+(time-chapters[cut][0])/(2*h);
      // Both shots are moving throughout the overlap. Ease out the departing
      // camera and ease in the next one without shortening either scene.
      shoot(a,chapters[cut][0]-chapters[cut-1][0]-h*(1-p)*(1-p),0);
      shoot(b,h*p*p,1);
      opt.compose(time,cut,p,T.MathUtils.lerp(exposure[cut-1],exposure[cut],p));
    }else{
      const shot=await load(i);
      if(id!==generation)return;
      shoot(shot,local,0);
      opt.compose(time,0,0,exposure[i]);
    }
    identify(renderer,i,local);
    if(left<4&&i+1<chapters.length&&!cache.has(i+1))load(i+1);
  }
  function resize(w,h){
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    opt.resize(w,h);
  }
  return {draw,load,resize};
}
