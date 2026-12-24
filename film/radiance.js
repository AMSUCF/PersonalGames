// Thin luminous strokes, sparks and point clouds. Coordinates are local to
// their parent. All the paths are evaluated at a specified time so scrubbing
// backwards never leaves old particles behind.
import * as T from '../js/vendor/three.module.js';
import {surface,random} from './shared.js';

const blank=new T.Vector3();
const warm='#ff8c49';
const {sin,cos,PI}=Math;
export function flare(parent,color=warm,r=12,spikes=false){
  const texture=surface(192,192,c=>{
    const gradient=c.createRadialGradient(96,96,0,96,96,96);
    for(const [p,a] of [[0,1],[.035,.85],[.11,.47],[.23,.23],[.54,.07],[1,0]])
      gradient.addColorStop(p,'rgba(255,255,255,'+a+')');
    c.fillStyle=gradient;c.fillRect(0,0,192,192);
    if(spikes){
      c.translate(96,96);
      for(let i=0;i<4;i++){
        c.rotate(PI/2);c.fillStyle='#ffffdeb0';
        c.beginPath();c.moveTo(-3.8,0);c.lineTo(0,i%2?54:92);c.lineTo(3.8,0);c.fill();
      }
    }
  });
  const glow=new T.Sprite(new T.SpriteMaterial({map:texture,color,blending:T.AdditiveBlending,
    depthWrite:false,transparent:true}));
  parent.add(glow); glow.scale.setScalar(r);
  return glow;
}

// A ruled strip always faces the lens, even when the pen's path leaves the
// page. Width is in world units. Each point stores its neighbour as a tangent.
export function stroke(parent,count,color=warm,radius=.2,{solid=false,fadeTail=false,depth=true}={}){
  const geometry=new T.BufferGeometry(),uv=[],indices=[];
  const pos=new T.BufferAttribute(new Float32Array(count*6),3);
  const dir=new T.BufferAttribute(new Float32Array(count*6),3);
  for(let j=0;j<count;j++){
    const k=j*2;
    uv.push(j/(count-1),-1,j/(count-1),1);
    if(j)indices.push(k-2,k-1,k,k-1,k+1,k);
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position',pos);
  geometry.setAttribute('dir',dir);
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const uniforms={ink:{value:new T.Color(color).convertLinearToSRGB()},width:{value:radius},alpha:{value:1}};
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,depthWrite:false,depthTest:depth,
    blending:solid?T.NormalBlending:T.AdditiveBlending,transparent:true,
    vertexShader:`
      attribute vec3 dir;
      uniform float width;
      varying vec2 v;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 tangent=mat3(modelViewMatrix)*dir;
        vec2 normal=normalize(vec2(-tangent.y,tangent.x)+vec2(.000001));
        v=uv;
        p.xy+=normal*width*uv.y*length(modelViewMatrix[0].xyz)${fadeTail?'*(.16+.84*uv.x)':''};
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader:`
      varying vec2 v;
      uniform float alpha;
      uniform vec3 ink;
      void main(){
        float h=abs(v.y);
        float d=1.-smoothstep(.0,1.,h);
        float core=1.-smoothstep(.0,max(.125,fwidth(h)),h);
        float opacity=${solid?'d':'.23*d+.84*core'};
        gl_FragColor=vec4(ink+vec3(core*.21),alpha*opacity${fadeTail?'*v.x':''});
      }
    `
  });
  material.forceSinglePass=true;
  const mesh=new T.Mesh(geometry,material);
  mesh.frustumCulled=false;
  parent.add(mesh);
  function trace(get,from=0,to=1,opacity=1){
    mesh.visible=opacity>.002&&to>from;
    if(!mesh.visible)return;
    uniforms.alpha.value=opacity;
    const va=pos.array,vd=dir.array;
    for(let j=0,k=0;j<count;j++,k+=6){
      const p=get(from+(to-from)*j/(count-1),blank);
      va[k]=va[k+3]=p.x;va[k+1]=va[k+4]=p.y;va[k+2]=va[k+5]=p.z;
    }
    for(let j=0,k=0;j<count;j++,k+=6){
      const a=j?k-6:k,b=j<count-1?k+6:k;
      vd[k]=vd[k+3]=va[b]-va[a];vd[k+1]=vd[k+4]=va[b+1]-va[a+1];vd[k+2]=vd[k+5]=va[b+2]-va[a+2];
    }
    pos.needsUpdate=dir.needsUpdate=true;
  }
  return {mesh,trace,uniforms};
}

export function sparks(parent,count,{add=true,soft=false,depth=true}={}){
  const geo=new T.BufferGeometry();
  const positions=new T.BufferAttribute(new Float32Array(count*3),3);
  const pigments=new T.BufferAttribute(new Float32Array(count*4),4);
  const sizes=new T.BufferAttribute(new Float32Array(count),1);
  geo.setAttribute('position',positions);
  geo.setAttribute('pigment',pigments);
  geo.setAttribute('radius',sizes);
  const uniforms={viewport:{value:1},fade:{value:1}};
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,depthTest:depth,
    blending:add?T.AdditiveBlending:T.NormalBlending,
    vertexShader:`
      uniform float viewport,fade;
      attribute float radius;
      attribute vec4 pigment;
      varying vec4 data;
      void main(){
        vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=p;
        float size=radius*length(modelViewMatrix[0].xyz)*viewport*projectionMatrix[1][1]/max(.01,p.w);
        data=vec4(pigment.rgb,pigment.a*min(size,1.)*fade);
        gl_PointSize=clamp(size,1.,280.);
      }
    `,
    fragmentShader:`
      varying vec4 data;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float k=${soft?'max(0.,exp(-19.*dot(q,q))-.009)':'1.'};
        gl_FragColor=vec4(data.rgb,data.a*k);
      }
    `
  });
  const mesh=new T.Points(geo,mat),drawingBuffer=new T.Vector2();
  mesh.frustumCulled=false;
  mesh.onBeforeRender=renderer=>{
    uniforms.viewport.value=.5*renderer.getDrawingBufferSize(drawingBuffer).y;
  };
  parent.add(mesh);
  const colors=new Map();
  function set(i,x,y,z,r,color,a=1){
    if(!colors.has(color))colors.set(color,new T.Color(color).convertLinearToSRGB());
    const c=colors.get(color);
    positions.setXYZ(i,x,y,z);
    pigments.setXYZW(i,c.r,c.g,c.b,a);
    sizes.setX(i,r);
  }
  function commit(n=count){
    geo.setDrawRange(0,n);
    positions.needsUpdate=pigments.needsUpdate=sizes.needsUpdate=true;
  }
  return {mesh,set,commit,positions,pigments,sizes,uniforms};
}

export function skyDust(parent,count,span,seed=77,colors=['#fff9d5','#9aabff','#fe9895']){
  const rnd=random(seed);
  const p=sparks(parent,count);
  for(let i=0;i<count;i++){
    p.set(i,(rnd()-.5)*span[0],(rnd()-.5)*span[1],(rnd()-.5)*span[2],
      span[0]*(.0004+.0016*rnd()**5),colors[i%colors.length],.26+rnd()*.64);
  }
  p.commit();return p.mesh;
}
