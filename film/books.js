import * as T from '../js/vendor/three.module.js';
import {group, surface, ease, random} from './shared.js';
import {flare,sparks} from './radiance.js';

// The jackets are Salter’s own book images. Keep the printed aspect
// ratios. A unit here is the height of one volume, including the boards.
const bindings={
  quest:     ['quest.jpg',    'WHAT IS YOUR QUEST?', '#5b345b','#ffce78'],
  outsider:  ['outsider.jpg', 'ADVENTURE GAMES',     '#242458','#ffbc44'],
  undertale: ['undertale.jpg','UNDERTALE',           '#431132','#ff645a'],
  flash:     ['flash.jpg',    'F L A S H',           '#32255d','#ff488e'],
  twining:   ['twining.png',  'T W I N I N G',       '#183b83','#76eaff'],
  making:    ['making.jpg',   'CRITICAL MAKING IN THE AGE OF AI', '#12413d','#ec382e']
};

function spineLabel(base,foil,name){
  return surface(128,1024,c=>{
    const grad=c.createLinearGradient(0,0,128,0);
    for(const [u,color] of [[0,'#211433'],[.2,base],[.78,base],[1,'#150f2e']])grad.addColorStop(u,color);
    c.fillStyle=grad;c.fillRect(0,0,128,1024);
    c.fillStyle=foil;
    for(const y of [33,46,972,985])c.fillRect(14,y,100,4);
    c.translate(64,512);c.rotate(Math.PI/2);c.textAlign='center';c.textBaseline='middle';
    c.fillStyle='#fff6de';c.font='bold 62px Arial';c.fillText(name,0,0,800);
  });
}

// The circles in TWINING form a miniature passage map on the jacket.
// Trace that route before the reader steps into the larger network.
function followType(parent,w){
  const letters=[[202,189],[517,419],[202,598],[517,828],[202,1007],[517,1236],[832,1466]];
  const rings=letters.map(([u,v])=>{
    const ring=new T.Mesh(new T.RingGeometry(.066,.073,56),
      new T.MeshBasicMaterial({color:'#237cd1',transparent:true,depthWrite:false}));
    ring.position.set((u/1100-.5)*w,.5-v/1650,.069);
    parent.add(ring);
    return ring;
  });
  return age=>rings.forEach((ring,i)=>{
    const q=(age-1.87)*1.74-i;
    ring.geometry.setDrawRange(0,6*Math.round(56*ease(0,.8,q)));
    ring.material.opacity=.85-.52*ease(.87,1.43,q);
  });
}

function stardust(parent,foil){
  const cloud=sparks(parent,96);
  return age=>{
    for(let j=0;j<96;j++){
      const phase=(j*.618+age*.71)%1,a=j*21+phase*2.2;
      const r=phase*(.12+.16*Math.sin(j*17)**2);
      cloud.set(j,r*Math.cos(a),-.126-.54*phase,r*Math.sin(a),
        .0035+.008*Math.cos(j*1.38)**6,j%2?foil:'#fff19e',.78*(1-phase));
    }
    cloud.commit();
  };
}

// Distinct folios and a narrow shadow just inside each overhanging cover.
function leaves(){
  const rand=random(2014);
  return surface(64,512,c=>{
    for(let i=0;i<512;i++){
      const edge=Math.min(1,i/35,(512-i)/35), shade=edge*(.74+rand()*.25);
      c.fillStyle='hsl('+(25+rand()*21)+' 67% '+(26+shade*62)+'%)';
      c.fillRect(0,i,64,1);
    }
  });
}

export async function volume(parent,id){
  const [file,name,base,foil]=bindings[id],url='images/books/'+file;
  const map=await new T.TextureLoader().loadAsync(window.filmAssets?.[url]??url);
  // Filter the tiny coloured stitches as ink coverage. Linear-light
  // mipmaps on the glossy bindings would wash them into the pale cloth.
  const linen=id==='making';
  map.colorSpace=linen?T.NoColorSpace:T.SRGBColorSpace;map.anisotropy=4;
  const w=map.image.width/map.image.height,depth=.115;
  const root=group(parent);
  const cloth=new T.MeshBasicMaterial({color:base});
  function box(x,y,z,a,b,d,material){
    const mesh=new T.Mesh(new T.BoxGeometry(a,b,d),material);
    mesh.position.set(x,y,z);root.add(mesh);
    return mesh;
  }
  const paper=leaves(),edge=paper.clone();
  edge.center.set(.5,.5);edge.rotation=Math.PI/2;edge.needsUpdate=true;
  const fore=new T.MeshBasicMaterial({map:edge}),top=new T.MeshBasicMaterial({map:paper});
  const spine=new T.MeshBasicMaterial({map:spineLabel(base,foil,name)});
  box(.006,0,0,w-.038,.968,depth,[fore,cloth,top,top,cloth,cloth]);
  box(-w/2+.009,0,0,.021,1,depth+.018,[cloth,spine,cloth,cloth,cloth,cloth]);
  box(0,0,-depth/2-.005,w,1,.011,cloth);
  // The specular band moves in the jacket's local coordinates as it turns.
  // Convert to display RGB here, before the film's bloom and grain pass.
  const shine={value:0};
  const jacket=new T.ShaderMaterial({
    defines:linen?{LINEN:1}:{},
    uniforms:{jacket:{value:map},shine},
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform sampler2D jacket;
      uniform float shine;
      void main(){
        vec3 ink=texture2D(jacket,v).rgb;
        #ifdef LINEN
          float dye=max(ink.r,max(ink.g,ink.b))-min(ink.r,min(ink.g,ink.b));
          vec3 c=.92*pow(ink,vec3(1.33+1.82*smoothstep(.04,.21,dye)));
        #else
          vec3 c=pow(ink,vec3(.45455));
        #endif
        float fold=1.-smoothstep(.0,.021,abs(v.x-.041));
        float rim=1.-smoothstep(.0,.012,abs(v.x-.022));
        float x=v.x+.49*v.y-shine;
        float glint=.12*exp(-50.*x*x)+.16*exp(-460.*x*x);
        #ifdef LINEN
          glint*=.14;
        #endif
        float edge=min(min(v.x,1.-v.x),min(v.y,1.-v.y));
        c*=.93+.06*v.y-.23*fold;
        c+=vec3(1.,.94,.84)*(glint+.16*rim+.15*(1.-smoothstep(.0,.006,edge)));
        gl_FragColor=vec4(c,1.);
      }`
  });
  box(0,0,depth/2+.005,w,1,.011,[cloth,cloth,cloth,cloth,jacket,cloth]);

  const tab=group(root,.19*w,-.48,0);
  const ribbon=new T.Shape();
  ribbon.moveTo(-.033,0);ribbon.lineTo(.033,0);ribbon.lineTo(.033,-.138);
  ribbon.lineTo(0,-.102);ribbon.lineTo(-.033,-.138);
  tab.add(new T.Mesh(new T.ShapeGeometry(ribbon),new T.MeshBasicMaterial({color:foil,side:T.DoubleSide})));
  const glint=flare(root,foil,.47,true);
  glint.position.set(w*.46,.486,.08);
  // In the hoop scene a real length of thread takes the place of the sparks.
  const illuminate=id==='twining'?followType(root,w):linen?null:stardust(tab,foil);
  root.visible=false;
  return (age,x,y,z,height,pitch,yaw,roll)=>{
    root.visible=height>.0001;
    if(!root.visible)return;
    root.position.set(x,y,z);
    root.scale.setScalar(height);
    root.rotation.set(pitch,yaw,roll,'ZXY');
    tab.rotation.z=.18*Math.sin(5*age)+roll*.5;
    tab.rotation.x=.28*Math.sin(3.91*age);
    illuminate?.(age);
    const sweep=ease(1.06,2.74,age);
    shine.value=-.5+2.6*sweep;
    glint.material.opacity=.97*Math.exp(-80*(sweep-.74)**2);
    return tab;
  };
}
