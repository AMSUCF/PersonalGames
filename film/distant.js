import * as T from '../js/vendor/three.module.js';
import {group,plane,ease,random,blocks,surface,clamp,heart} from './shared.js';
import {space,mint,lilac,gold,coral as red,blue,cream,mix,text,sprite} from './field.js';
import {sparks,stroke,flare} from './radiance.js';
import {hull,mailpiece,model} from './vessel.js';
import {coral} from './coral.js';
import {typewater} from './typewater.js';

const {sin,cos,PI}=Math;
function reading(parent){
  const page=group(parent);
  const lines=['function update() {','  move(ship);','  if (hit(ship, mail)) {','    ship.damage();','  }','}'];
  const segments=lines.map((str,i)=>{
    const texture=surface(1600,150,c=>{
      c.font='128px "VT323"';c.textBaseline='middle';c.fillStyle=[lilac,cream,mint,gold,mint,lilac][i];
      c.fillText(str,0,75);
    });
    const p=plane(page,16,1.5,texture,1.7,(2-i)*1.21,0);
    return {p,str};
  });
  const c=blocks(page);c(0,0,0,.061,1.03,.04,mint);
  const cursor=c.finish();
  const feeler=flare(cursor,blue,3.7);feeler.material.opacity=.41;
  const ruler=stroke(page,40,mint,.067);
  const trace=flare(page,'#167978',36);
  trace.position.set(0,0,-1.4);
  const motes=sparks(page,970),rnd=random(624);
  for(let i=0;i<970;i++)motes.set(i,38*(rnd()-.5),24*(rnd()-.5),-rnd()*11,
    rnd()*.062,i%4===0?mint:'#4471a3',.58*rnd());
  motes.commit();
  return t=>{
    page.visible=t<11.72;
    if(!page.visible)return;
    const f=ease(.68,4.23,t),back=ease(4.62,9.5,t);
    const caret=-5.28+Math.floor(f*22)*.512;
    const j=ease(3.94,4.67,t);
    cursor.position.set(mix(caret,2.93,j),-1.21*j,.035);
    cursor.visible=t<5.62||t%1<.51;
    ruler.trace((u,p)=>p.set(-5.3+u*11.3,-.58,0),0,f,1-ease(4,5.1,t));
    page.position.set(0,-15,5);
    segments.forEach(({p},i)=>{
      const off=i===2?1:ease(1.33+Math.abs(i-2)*.45,2.9+Math.abs(i-2)*.5,t);
      p.material.opacity=(1-ease(7.67,11.61,t))*off;
      p.position.z=-Math.abs(2-i)*(.33*(1-off)+.35*back);
    });
    trace.material.opacity=.35*(1-back);
    motes.uniforms.fade.value=1-back;
  };
}
function overview(parent){
  const label=group(parent);
  const words='Distant coding';
  const letters=[...words].map((ch,i)=>text(label,ch,7.15,(i-6.5)*3.82,0,0,cream,'Pixelify Sans'));
  return t=>{
    const progress=ease(11.4,14.3,t),out=ease(19.47,22.5,t);
    label.visible=t>11.4&&t<22.46;
    if(!label.visible)return;
    label.position.set(-44+progress*4,-28,-94);
    letters.forEach((l,i)=>{
      const f=ease(i*.038,.49+i*.038,progress),drift=ease(.027*i,.64+.027*i,out);
      l.material.opacity=(1-drift)*f;
      l.position.y=4*(f-1)+sin(i)*drift*9;
      l.position.z=-8*(1-f)+drift*9*cos(i);
      l.rotation.set(.8*(1-f),sin(i)*drift,drift*i*.52);
    });
  };
}
export function distant(){
  const {scene,camera,world,stars,drift}=space('#112b41','#03030f');
  const book=group(world);
  scene.add(camera);
  const branch=coral(book),read=reading(book),name=overview(camera);
  const loss=flare(book,'#ff1a28',32,true);
  loss.position.copy(branch.scar);
  const sun=flare(book,'#1cc4b2',124);
  sun.position.set(-4,-36,-21);
  const hunt=group(scene);
  const debug=collision(hunt);
  const gaze=new T.Vector3(),view=new T.Vector3();
  return {scene,camera,update(t){
    drift(t);
    const far=ease(3.82,13.2,t),near=ease(.02,5.85,t);
    const focus=ease(20.6,26,t),change=ease(24.33,26.72,t);
    stars.material.uniforms.fade.value=.51*far;
    name(t);
    book.visible=t<26.76;
    if(book.visible){
      const dim=1-change;
      branch.update(t);read(t);
      sun.material.opacity=.49*ease(6.9,13,t)*dim;
      loss.material.opacity=ease(20.82,24.6,t)*dim*(.76+.23*sin(t*4));
    }
    const look=branch.scar;
    const turn=.43*sin((t-10)*.27)*far+.21*cos(t*.49)*(1-far);
    const x=(near-1)*3.58-far*12.3;
    const dist=mix(4.07+near*7.56,112+6*sin(t*.5),far);
    gaze.set(x,-15+far*12.7,5-5*far);
    view.set(x+dist*sin(turn),gaze.y+dist*.093*cos(t*.37),gaze.z+dist*cos(turn));
    gaze.lerp(look,focus);
    view.lerp(new T.Vector3(look.x,look.y,look.z+1.65),focus);
    hunt.position.copy(look);
    hunt.position.z+=.3;
    hunt.scale.setScalar(.018*change);
    hunt.visible=t>24.33;
    if(hunt.visible)debug(t-24.33);
    camera.position.copy(view);camera.lookAt(gaze);
    camera.rotateZ((1-focus)*(.24*sin(t*.573)*(1-far)+.08*cos(t*.379)));
  }};
}

function collision(parent){
  const base=group(parent),craft=model(base,hull);
  craft.scale.setScalar(6.38);craft.position.set(-8,-10,0);
  const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({
    color:red,transparent:true,opacity:.1,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending
  }));base.add(mesh);
  const frame=blocks(mesh);
  for(const a of [-.5,.5])for(const b of [-.5,.5]){
    frame(0,a,b,1,.006,.012,cream);
    frame(a,0,b,.006,1,.012,cream);
    frame(a,b,0,.006,.006,1,cream);
    for(const c of [-.5,.5])frame(a,b,c,.031,.041,.056,cream);
  }
  const rim=frame.finish();
  const wire=mesh.material,warning=new T.Color('#ff3442'),pass=new T.Color(mint);

  const letters=Array.from({length:5},()=>model(base,mailpiece));
  const wet=typewater(base,493);
  const snap=flare(base,'#ff2a37',37,true);
  const wakes=Array.from({length:4},(_,i)=>stroke(base,81,i===0?'#ff5b32':gold,.45,{fadeTail:true}));
  const aligned=flare(base,mint,20,true);
  const location=new T.Vector3();
  const hitPlane=group(base),shock=stroke(hitPlane,130,'#ff2d2a',.8);
  const life=sprite(hitPlane,heart,{'#':red},.67,.88);
  const minus=text(hitPlane,'−1',6.4,6.43,0,0,cream,'Silkscreen');
  const shrapnel=sparks(hitPlane,360),rnd=random(984);
  const bits=Array.from({length:360},()=>[rnd()*2*PI,rnd(),rnd()]);
  const trace=new T.GridHelper(241,30,'#3e8ed9','#38649f');
  trace.material.transparent=true;
  trace.material.opacity=.35;
  trace.position.set(0,-16,0);
  base.add(trace);
  // Calculate the box from the actual hull. The mistake is extra padding
  // around the sprite. The running model and mail keep the same trajectory.
  craft.computeBoundingBox();
  const bounds=craft.boundingBox.clone();
  craft.updateMatrix();
  bounds.applyMatrix4(craft.matrix);
  const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  const wrong=new T.Vector3(48,43,24),excess=new T.Vector3(-8,-4,0);
  const point=excess.x+wrong.x*.5;
  const radius=8*.84;
  const hit=4.86,move=9.17;
  const guide=stroke(base,42,'#86fde0',.27);
  const sparksOnPlane=flare(base,'#009eb1',119);sparksOnPlane.position.set(-7,-17,-33);
  function go(t){
    const fix=ease(7.41,9,t);
    const shockwave=clamp((t-hit)/1.91);
    const redLight=ease(hit-.36,hit,t)*(1-ease(hit,hit+.87,t));
    const steady=ease(5.5,7.72,t)*(1-ease(8.2,10.79,t));
    const exit=ease(11.29,13.72,t);
    base.rotation.set(.029+.16*steady,-.09+.68*steady-.23*exit,.011*cos(t*2)+.052*steady);
    base.position.set(0,0,6*steady+23*exit);
    const scale=.99+.044*steady;
    base.scale.setScalar(scale);
    wet(.56*t,-25.9,.67,.38);
    mesh.position.lerpVectors(excess,center,fix);
    mesh.scale.lerpVectors(wrong,size,fix);
    mesh.material.opacity=.044+.221*redLight+.048*steady;
    wire.color.lerpColors(warning,pass,fix);
    rim.material.color.lerpColors(warning,pass,fix);
    // A brief recoil, held on the contact point while the camera goes round.
    craft.material.color.setRGB(1,1-.92*redLight,1-.9*redLight);
    craft.position.y=-10-redLight*2.08;
    craft.rotation.z=redLight*.168;
    mesh.rotation.z=.014*redLight*sin(t*43);
    location.set(point,14,1);
    snap.position.copy(location);snap.material.opacity=.98*redLight;
    hitPlane.position.copy(location);
    hitPlane.visible=t>=hit&&t<hit+1.91;
    if(hitPlane.visible){
      const u=shockwave;
      const expand=12*u+21*Math.sqrt(u);
      shock.trace((a,p)=>p.set(expand*cos(PI*2*a),expand*sin(PI*2*a),.3),0,1,1-u);
      bits.forEach(([phi,r,h],i)=>{
        const radius=expand*(.36+r*.84);
        shrapnel.set(i,radius*cos(phi),radius*sin(phi),radius*(h-.5),.22+h*.66,i%4?'#ff3a56':gold,1-u);
      });
      shrapnel.commit();
      const s=ease(0,.1,u)*(1-ease(.56,.85,u));
      life.position.set(-9,3+10*u,1+u*2);
      life.rotation.z=.23*sin(u*PI);
      life.scale.setScalar(s);
      minus.position.set(-1.98,life.position.y,2+u*2);
      minus.scale.setScalar(s);
    }
    aligned.position.copy(mesh.position).addScaledVector(mesh.scale,.5);
    aligned.material.opacity=ease(6.42,7.21,t)*(1-ease(9.28,10.45,t));
    const x=point+radius+22*(Math.max(hit-t,0)-Math.max(t-move,0));
    letters.forEach((letter,i)=>{
      let ax=i===0?x:62+(move+.72*i-t)*26;
      const y=14+(i%3)*4.3;
      letter.visible=ax>-95&&ax<94;
      letter.position.set(ax,y,i===0?0:5*sin(i*2.5));
      letter.scale.setScalar(i===0?8:6);
      letter.rotation.set(0,0,i===0?0:.19*sin(t*5+i));
      if(i<4){
        const visible=letter.visible?i?.55:.67:0;
        wakes[i].trace((v,p)=>p.set(ax+6+17*(1-v),y+.28*sin(v*5+7*t),0),0,1,visible);
      }
    });
    guide.trace((v,p)=>p.set(-58+116*v,14-8*.555,0),0,1,.83*steady);
  }
  return go;
}
