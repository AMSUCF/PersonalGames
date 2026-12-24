import * as T from '../js/vendor/three.module.js';

export const clamp = x => Math.min(1, Math.max(0, x));
export function ease(a,b,t) {
  const x = clamp((t-a)/(b-a));
  return x*x*(3-2*x);
}
export function random(seed) {
  return () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
}
export function surface(w,h,paint,nearest=false) {
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d');
  paint(ctx);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  if(nearest) tex.minFilter=tex.magFilter=T.NearestFilter;
  tex.generateMipmaps=!nearest;
  return tex;
}
export function plane(parent,w,h,texture,x=0,y=0,z=0) {
  const geo = new T.PlaneGeometry(w,h);
  const mat = new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
  const mesh=new T.Mesh(geo,mat);
  mesh.position.set(x,y,z); parent.add(mesh);
  return mesh;
}
export function group(parent,x=0,y=0,z=0) {
  const obj=new T.Group();
  obj.position.set(x,y,z); parent.add(obj); return obj;
}
// Batch static voxels. Paint top, face and edge separately to hold a
// warm key and cool shadows even on devices without shadow maps.
export function blocks(parent) {
  const items=[];
  function box(x,y,z,w,h,d,color) { items.push([x,y,z,w,h,d,color]); }
  box.finish=()=>{
    const geo=new T.BoxGeometry();
    const colors=[];
    for(const ink of [0xb6a2c3,0xe3c2cc,0xfffbea,0x817491,0xfff3f2,0x998cb8]){
      const c=new T.Color(ink);
      for(let i=0;i<4;i++) colors.push(c.r,c.g,c.b);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial({vertexColors:true}),items.length);
    items.forEach(([x,y,z,w,h,d,c],i)=>{
      mesh.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
      mesh.setColorAt(i,new T.Color(c));
    });
    parent.add(mesh);
    return mesh;
  };
  return box;
}
export const heart=[
 '.###...###.',
 '#####.#####',
 '###########',
 '###########',
 '.#########.',
 '..#######..',
 '...#####...',
 '....###....',
 '.....#.....',
];
