// A website, copied until it becomes architecture. Each piece of its wall
// is a single tile in the weave of an object made for a particular person.
import * as T from '../js/vendor/three.module.js';
import {group,plane,surface,ease,random,heart} from './shared.js';
import {space,sprite,mix} from './field.js';
import {stroke,flare,sparks} from './radiance.js';
const {sin,cos,PI}=Math,tau=2*PI;

function defaultSite(){
  return surface(640,360,c=>{
    c.fillStyle='#fff';c.fillRect(0,0,640,360);
    c.fillStyle='#ebeafe';c.fillRect(0,45,640,180);
    c.fillStyle='#7647eb'; c.fillRect(26,14,17,17);
    for(let i=0;i<3;i++)c.fillRect(356+60*i,19,40,6);
    c.fillRect(544,11,75,23);
    c.fillStyle='#241648';c.font='bold 18px Arial';c.fillText('Acme',50,30);
    c.font='bold 38px Arial';c.textAlign='center';c.fillText('Build the future.',320,123);
    c.fillStyle='#9391aa';c.fillRect(182,142,276,6);
    c.fillStyle='#7647eb';c.beginPath();c.roundRect(255,166,130,36,18);c.fill();
    c.fillStyle='#fff';c.font='bold 15px Arial';c.fillText('Get started',320,189);
    for(let i=0;i<3;i++){
      const x=52+i*187;
      c.fillStyle='#f4f4ff';c.fillRect(x,245,164,96);
      c.fillStyle='#7647eb';c.fillRect(x+13,260,23,23);
      c.fillStyle='#9391aa';c.fillRect(x+14,300,110,7);c.fillRect(x+14,318,78,6);
    }
  });
}
function sheets(parent,n){
  const g=new T.PlaneGeometry(1,1);
  const tone=new T.InstancedBufferAttribute(new Float32Array(4*n),4);
  g.setAttribute('tone',tone);
  const mat=new T.ShaderMaterial({
    uniforms:{website:{value:defaultSite()}},side:T.DoubleSide,
    vertexShader:`
      attribute vec4 tone;
      varying vec4 ink;
      varying vec2 st;
      void main(){
        st=uv;ink=tone;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D website;
      varying vec4 ink;
      varying vec2 st;
      void main(){
        vec3 generic=texture2D(website,st).rgb;
        generic=pow(generic,vec3(.4545));
        float cane=sin(st.x*71.+st.y*5.);
        float light=.93+.045*cane+.07*cos((st.y-.5)*6.28);
        float seam=smoothstep(0.,.045,min(st.x,1.-st.x));
        vec3 hat=vec3(light*(.88+.12*seam));
        gl_FragColor=vec4(mix(generic,hat,ink.a)*ink.rgb,1.);
      }
    `
  });
  const paper=new T.InstancedMesh(g,mat,n);
  paper.frustumCulled=false;
  parent.add(paper);
  return {paper,tone};
}
function pointer(parent){
  const bulb=flare(parent,'#5e36ee',12);
  const icon=plane(parent,2.1,2.48,surface(153,180,c=>{
    c.beginPath();c.moveTo(12,10);c.lineTo(16,140);c.lineTo(47,116);c.lineTo(75,169);
    c.lineTo(103,153);c.lineTo(71,99);c.lineTo(117,97);c.closePath();
    c.fillStyle='#191422';c.fill();c.strokeStyle='white';c.lineWidth=8;c.stroke();
  }));
  icon.material.alphaTest=.3;
  return t=>{
    const k=ease(0,1.69,t),p=ease(1.61,1.82,t)*(1-ease(1.88,2.12,t));
    icon.position.set(9-8.5*k,-5+3.43*k+.6*sin(k*PI),.44);
    icon.visible=t<2.53;icon.scale.setScalar((1-.19*p)*(1-ease(2.23,2.53,t)));
    bulb.position.set(0,-.41,.38);
    bulb.material.opacity=.44*p;
  };
}
function ribbons(parent,rnd){
  const cords=Array.from({length:12},(_,i)=>stroke(parent,195,i%2?'#ef8842':'#ffa74c',.163,{fadeTail:true}));
  const count=4400;
  const gold=sparks(parent,count);
  const dust=Array.from({length:count},()=>[rnd(),rnd(),rnd(),rnd()]);
  return t=>{
    const arrive=ease(10.4,15.85,t);
    const fade=ease(17,22,t);
    const opacity=(1-fade)*arrive;
    parent.visible=opacity>0;
    if(!parent.visible)return;
    const a=t*1.56;
    for(const [i,path] of cords.entries()){
      path.trace((u,p)=>{
        const f=u*6+i*.82+a,r=38+7*sin(f*.5+i);
        return p.set(r*cos(f),i*2-14+10*sin(f*2+.4*i)+6*cos(a),r*sin(f));
      },0,1,.64*opacity);
    }
    dust.forEach(([r,b,h,x],i)=>{
      const k=(b+t*.057)%1;
      const f=t*(.38+x*.28)+r*tau;
      const radius=22+18*h+29*k;
      gold.set(i,radius*cos(f),k*85-43+sin(f*4)*6,radius*sin(f),.16+x**3*.47,
        i%4===0?'#ff925c':'#ffe389',sin(k*PI)*opacity);
    });
    gold.commit();
  };
}
export function defaults(){
  const {world,scene,camera,drift,stars}=space('#752e47','#120d2a');
  const wheel=group(world);
  const rows=48,cols=28,w=23.5,h=w*.5625,R=w*.512/Math.tan(PI/cols);
  const {paper,tone}=sheets(wheel,rows*cols);
  const screen=group(wheel,0,0,-R),move=pointer(screen);
  const rand=random(882);
  const atmosphere=flare(world,'#a557d8',248);
  atmosphere.position.set(0,0,-334);
  const ember=flare(world,'#ffb44e',158,true);
  ember.position.set(0,0,-21);
  const wind=ribbons(group(wheel),rand);
  const pin=sprite(wheel,heart,{'#':'#f34246'},.48,.52);
  pin.position.set(0,-2.79,20.52);
  const petal=new T.Object3D();
  const weave=Array.from({length:rows*cols},(_,i)=>{
    const row=Math.floor(i/cols),col=i%cols;
    const phi=tau*(col+(row%2)*.5)/cols;
    let radius,y,vertical,xangle;
    if(row<14){ // the brim
      radius=34.5-row;
      y=-6.5+(radius-21)**2*.011;
      vertical=1.16;xangle=PI/2+(radius-21)*.02;
    }else if(row<35){
      y=-6.2+(row-14)*.876;
      radius=20.86-(row-14)*.099;
      xangle=-.117;vertical=.933;
    }else{ // the crown
      radius=(47.5-row)*1.53;
      y=11.8+.41*cos(radius*.35);vertical=1.8;
      xangle=PI/2;
    }
    const delay=rand();
    const tint=rand()*.15+.89;
    const dye=row>14&&row<21?[.15,.101,.17]:[1,.786+.037*delay,.39+.086*delay];
    const rotation=new T.Quaternion().setFromEuler(new T.Euler(xangle,phi+PI,.018*(delay-.5),'YXZ'));
    return {row,col,phi,radius,y,vertical,rotation,delay,tint,dye};
  });
  return {scene,camera,update(t){
    drift(t);
    // At the click the single site is already one wall of the tunnel.
    const tow=ease(1.75,7.5,t),rise=ease(4.28,10.01,t),spin=ease(2.97,12.65,t);
    const foldDown=ease(11.31,17.5,t),dive=ease(18.9,22.74,t);
    const iris=ease(8.5,13.6,t),gold=ease(13.8,17.85,t);
    stars.material.uniforms.fade.value=foldDown*.76;
    camera.position.set(0,0,100);
    move(t);wind(t);
    wheel.position.set(0,-14*rise*(1-foldDown)+4*gold+2.6*gold*cos(2*t),
      100+R-(15.5+2.4*tow)*(1-tow)-R*tow-100*foldDown+19*dive);
    wheel.rotation.set(mix(-1.52*rise,.34+.24*sin(t*1.44),foldDown),
      -.42*foldDown*sin(t*2)-.092*tow*(1-foldDown),
      -spin*2.36*(1-foldDown)+.17*gold*sin(t*1.9),'ZXY');
    const surge=144*ease(6.3,14.25,t);
    atmosphere.material.opacity=.49*rise*(1-foldDown);
    ember.material.opacity=.82*iris*(1-ease(15.3,19.5,t));
    pin.visible=t>16.78;pin.scale.setScalar(ease(16.78,17.87,t));
    pin.position.z=20.78;
    for(let i=0;i<weave.length;i++){
      const {row,col,phi,radius,y,vertical,rotation,delay,tint,dye}=weave[i];
      const shape=ease(11.26+delay*2.8,16.54+delay*1.58,t);
      const map=ease(10.5+delay*3.7,14.86+delay*2.4,t);
      const path=sin(shape*PI);
      const twist=spin*(.175*(row-9)*sin(t*.69+.16*row)+t*.4);
      const theta=col*tau/cols+twist+path*(.5+delay)*PI;
      const offset=(row-9)*h*1.048-surge;
      const taper=1-.96*rise*ease(22,355,offset);
      const rad=taper*(R+spin*(3*cos(5*theta+row*.24+t)+6.4*sin(.84*row-t*2.04)));
      const axis=phi+path*tau*.83;
      petal.position.set(mix(rad*sin(theta),radius*sin(axis),shape),
        mix(offset,y,shape)+path*(delay-.5)*86,
        mix(-rad*cos(theta),radius*cos(axis),shape));
      petal.scale.set(mix(w*taper,2.047*radius*Math.tan(PI/cols),shape),mix(h,vertical,shape),1);
      petal.rotation.set(.1*spin*sin(row+t+.2*col)+path*PI*delay,-theta,.18*spin*sin(.67*t+.15*row)+path*col*.33,'YXZ');
      petal.quaternion.slerp(rotation,shape);petal.updateMatrix();paper.setMatrixAt(i,petal.matrix);
      const brightness=(.94-.56*tow+.15*spin*cos(.82*row+t*1.8))*Math.max(.21,1-Math.abs(offset)*.00174);
      const light=tint*(.81+.14*cos(phi+.82)+.145*cos(t*.83+phi*2));
      const cast=1-.67*map*(1-shape);
      const amber=rise*(1-taper)**2*(1-map);
      tone.setXYZW(i,mix(.87*amber+brightness*(1-.27*tow),dye[0]*light,map)*cast,
        mix(.51*amber+brightness*(1-.48*tow),dye[1]*light,map)*cast,
        mix(brightness*(1+.62*tow),dye[2]*light,map)*cast,map);
    }
    tone.needsUpdate=true;
    paper.instanceMatrix.needsUpdate=true;
  }};
}
