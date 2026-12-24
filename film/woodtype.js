// A small cut alphabet for the four verbs. The counters are real holes, so
// we can look through the type and swing the sorts out of the printing bed.
import * as T from '../js/vendor/three.module.js';
import {group,ease} from './shared.js';

const glyphs={
  C:[[1.6,0,5.5,0,7,1.6,7,3.7,4.5,3.7,4.5,2.1,2.5,2.1,2.5,7.9,4.5,7.9,4.5,6.3,7,6.3,7,8.5,5.5,10,1.5,10,0,8.5,0,1.6]],
  D:[[0,0,5.1,0,7,1.9,7,8.1,5.1,10,0,10],[2.5,2.2,3.9,2.2,4.5,2.8,4.5,7.2,3.9,7.8,2.5,7.8]],
  E:[[0,0,6.8,0,6.8,2.15,2.5,2.15,2.5,3.94,6.04,3.94,6.04,6.03,2.5,6.03,2.5,7.85,6.8,7.85,6.8,10,0,10]],
  I:[[0,0,2.67,0,2.67,10,0,10]],
  J:[[2.4,0,6.8,0,6.8,8.44,5.24,10,1.6,10,0,8.4,0,5.97,2.42,5.97,2.42,7.8,4.29,7.8,4.29,2.14,2.4,2.14]],
  L:[[0,0,2.53,0,2.53,7.78,6.39,7.78,6.39,10,0,10]],
  M:[[0,0,2.88,0,4.12,4.04,5.41,0,8.25,0,8.25,10,5.91,10,5.91,4.81,4.46,9.15,3.8,9.15,2.35,4.81,2.35,10,0,10]],
  N:[[0,0,2.45,0,4.84,5.35,4.84,0,7.19,0,7.19,10,4.71,10,2.33,4.65,2.33,10,0,10]],
  P:[[0,0,5.68,0,7.03,1.35,7.03,5.08,5.68,6.44,2.53,6.44,2.53,10,0,10],[2.53,2.09,4.55,2.09,4.55,4.33,2.53,4.33]],
  Q:[[1.58,0,5.45,0,7,1.56,7,8.15,7.96,9.41,6.38,10.95,5.46,10,1.56,10,0,8.41,0,1.56],[2.44,2.18,4.55,2.18,4.55,6.51,3.94,6.05,3.11,7,3.72,7.79,2.44,7.79]],
  R:[[0,0,5.68,0,7.03,1.35,7.03,4.87,5.69,6.28,7.42,10,4.64,10,3.24,6.28,2.53,6.28,2.53,10,0,10],[2.53,2.09,4.55,2.09,4.55,4.21,2.53,4.21]],
  S:[[1.36,0,5.63,0,7,1.37,7,3.3,4.52,3.3,4.52,2.06,2.48,2.06,2.48,3.81,5.62,3.81,7,5.19,7,8.62,5.62,10,1.35,10,0,8.64,0,6.63,2.48,6.63,2.48,7.87,4.52,7.87,4.52,6.03,1.38,6.03,0,4.65,0,1.38]],
  T:[[0,0,7.23,0,7.23,2.23,4.9,2.23,4.9,10,2.34,10,2.34,2.23,0,2.23]],
  U:[[0,0,2.49,0,2.49,7.74,4.56,7.74,4.56,0,7.06,0,7.06,8.42,5.48,10,1.58,10,0,8.42]],
  X:[[0,0,2.81,0,3.8,2.98,4.81,0,7.58,0,5.28,4.87,7.68,10,4.8,10,3.8,6.92,2.8,10,0,10,2.38,4.93]]
};
const carved=new Map();
function sort(ch){
  if(carved.has(ch))return carved.get(ch);
  const [outside,...holes]=glyphs[ch];
  const width=Math.max(...outside.filter((v,i)=>i%2===0));
  function loop(row){
    const p=[];
    for(let j=0;j<row.length;j+=2)p.push(new T.Vector2(row[j]-width/2,5-row[j+1]));
    return p;
  }
  const shape=new T.Shape(loop(outside));
  for(const hole of holes)shape.holes.push(new T.Path(loop(hole)));
  const geo=new T.ExtrudeGeometry(shape,{bevelEnabled:false,depth:1.23});
  const keyline=new T.ExtrudeGeometry(shape,{bevelEnabled:true,depth:1.08,bevelSegments:1,
    bevelSize:.28,bevelThickness:.12});
  const entry={geo,width,keyline};
  carved.set(ch,entry);return entry;
}

export function types(parent,word,face,shadow,lane){
  const bar=group(parent),mats=[face,shadow].map(color=>new T.MeshBasicMaterial({color}));
  const outline=new T.MeshBasicMaterial({color:lane===3?'#fff3c8':'#08192c'});
  const designs=[...word].map(sort);
  let x=-designs.reduce((w,s)=>w+s.width+.81,-.81)/2;
  const list=designs.map(({geo,width,keyline},i)=>{
    const m=new T.Mesh(geo,mats);bar.add(m);
    if(lane>0){
      const rim=new T.Mesh(keyline,outline);m.add(rim);rim.position.z=-.11;
    }
    const offset=x+.5*width;x+=width+.81;
    return {m,offset,sign:i%2?1:-1,rank:i/(word.length-1)};
  });
  const {sin,cos,PI}=Math;
  return (t,from,to)=>{
    const age=t-from,left=to-t;
    bar.visible=t>=from&&t<to;
    if(!bar.visible)return;
    const h=ease(from,to,t);
    const size=[1.98,1.42,2.13,1.79][lane];
    bar.scale.setScalar(size);
    bar.rotation.set(.046*sin(4*h),.063*cos(h*4),[.105,-.057,.038,-.093][lane]);
    bar.position.set((h-.5)*4.31,[-2,3,2,2][lane]+Math.sin(h*PI)*1.8,13);
    for(const {m,offset,sign,rank} of list){
      const inTime=1-ease(rank*.34,.57+rank*.34,age);
      const out=ease(rank*.24,.66+rank*.24,.93-left);
      const hit=sin(PI*inTime);
      m.scale.set(1,1,1);
      if(lane===0){
        m.position.set(offset+(rank-.5)*out*64,31*sign*(inTime+out),hit*3.62+8.42*out);
        m.rotation.set(-inTime*1.74,.31*hit,sign*(out*2.7+inTime*.4));
      }else if(lane===1){
        m.position.set(offset+100*inTime,-56*out,hit*8+out*12);
        m.rotation.set(1.74*out,sign*1.48*inTime,sign*hit*.23);
      }else if(lane===2){
        const grow=1+.28*sin(h*PI);
        m.position.set(offset,42*out,11*hit);
        m.rotation.set(-inTime*PI*.5,.32*hit,sign*out*.44);
        m.scale.y=Math.max(.001,(1-inTime)*grow);
      }else{
        m.position.set(offset,0,-19*inTime+4*out);
        m.rotation.set(-1.57*inTime,PI*.5*out+inTime*1.52,0);
        m.scale.setScalar(Math.max(.0001,(1-out)*(1-inTime)));
      }
    }
  };
}
