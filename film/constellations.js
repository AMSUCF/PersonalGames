// All seven memories use the same population of particles. A bright grain in
// a shell becomes the corner of a card, a star point, a door hinge, a letter.
import {ease,random,surface,heart,blocks} from './shared.js';
import {space,cream,gold,coral,blue,mint,mix} from './field.js';
import {stroke,sparks,flare} from './radiance.js';

const {cos,sin,PI}=Math, tau=PI*2;
function imprint(n){
  return surface(304,224,c=>{
    c.translate(152,112);
    function box(x,y,w,h,ink='#fff'){
      c.fillStyle=ink;c.fillRect(x,y,w,h);
    }
    function line(p,w=6,color='#fff',closed=false){
      c.beginPath();c.moveTo(p[0],p[1]);
      for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
      if(closed)c.closePath();
      c.lineWidth=w;c.strokeStyle=color;c.stroke();
    }
    function dot(x,y,r,col='#fff'){
      c.beginPath();c.arc(x,y,r,0,tau);
      c.fillStyle=col;c.fill();
    }
    function pixels(rows,k){
      rows.forEach((row,j)=>[...row].forEach((a,i)=>{
        if(a==='#')box((i-row.length/2)*k,(j-rows.length/2)*k,k,k);
      }));
    }
    switch(n){
      case 0: pixels(heart,15);break;
      case 1:{ // The turtle from above. A geometric shell and four flippers.
        dot(0,-71,24);
        for(const d of [-1,1]){
          c.save();c.scale(d,1);c.rotate(-.12);
          line([42,-30,61,-43,80,-32,95,-4,71,-15,52,-12],8,'#fff',true);
          line([38,53,60,58,58,78,39,71,30,56],8,'#fff',true);
          c.restore();
        }
        const ring=[0,-45,42,-26,46,15,28,56,0,72,-28,56,-46,15,-42,-26];
        line(ring,9,'#fff',true);
        line(ring.map((v,i)=>v*.48+(i%2?6:0)),7,'#aaa',true);
        for(let j=0;j<8;j++){
          const x=ring[j*2],y=ring[j*2+1];
          line([x,y,x*.48,y*.48+6],5,'#bbb');
        }
        c.clearRect(-13,-80,6,9);c.clearRect(7,-80,6,9);break;
      }
      case 2:{
        for(let i=0;i<3;i++){
          c.translate(14,10);
          c.clearRect(-138,-94,184,139);
          c.lineWidth=6;c.strokeStyle='#fff';
          c.strokeRect(-138,-94,184,139);
          box(-138,-76,184,4);
        }
        box(-35,14,62,16,'#999');
        line([-126,5,-84,-43,-70,-22,-52,-35,-20,5],6);
        dot(-3,-41,13);break;
      }
      case 3:{
        const points=[];
        for(let i=0;i<10;i++){
          const a=i*PI/5,r=i%2?36:80;
          points.push(r*sin(a),-r*cos(a)-10);
        }
        line(points,10,'#fff',true);
        box(-97,76,194,5,'#888');
        for(const x of [-97,97])dot(x,78,10);
        dot(-12,-12,5);dot(12,-12,5);break;
      }
      case 4:{
        line([-72,80,-72,-79,72,-79,72,80,-72,80],8);
        line([-60,-70,14,-45,14,104,-60,70],7,'#fff',true);
        dot(-4,29,9);box(25,12,36,4,'#aaa');box(40,15,5,55,'#aaa');
        line([30,-39,56,-39,62,-13,24,-13],6,'#aaa',true);break;
      }
      case 5:{
        c.font='italic bold 220px Georgia, serif';c.fillStyle='#fff';c.textAlign='center';
        c.fillText('“ ”',-11,53);
        box(-72,6,138,6,'#888');dot(82,8,7);
        box(-72,35,107,6,'#888');break;
      }
      case 6:{
        for(let i=0;i<2;i++){
          const x=i*15;
          line([-72-x,-63,-96-x,-64,-96-x,63,-72-x,63],6);
          line([72+x,-63,96+x,-64,96+x,63,72+x,63],6);
        }
        c.rotate(-PI*.25);c.lineWidth=9;c.strokeStyle='white';
        for(const x of [-64,2]){
          c.beginPath();c.roundRect(x,-20,62,40,21);c.stroke();
        }
        box(-25,-4,50,8);break;
      }
      case 7:{
        pixels(['.#...#..','.#...#..','.#####.#','.#.#.#.#','.#####.#','..######','..#####.','..#..#..'],20);
        break;
      }
      case 8:{
        // The last glow has exactly the same aspect as the waiting prompt.
        box(-6,-14,12,28);
      }
    }
  }).image;
}
const hues=[
  [gold,'#ff9439'],[mint,'#40b7ac'],[cream,'#9faad9'],[gold,'#ff6957'],['#fc6fba',coral],
  [cream,'#fa8862'],[blue,'#6b66fd'],['#ffdc67','#d469dd'],[mint,'#1cc3aa']
];
function deposit(i,count,rnd){
  const map=imprint(i), bits=map.getContext('2d').getImageData(0,0,map.width,map.height).data;
  const cells=[];
  for(let j=0;j<bits.length;j+=4)if(bits[j+3]>90)cells.push(j/4);
  const paths=new Float32Array(count*4);
  for(let k=0,j=0;k<count;k++,j+=4){
    const n=cells[Math.floor(rnd()*cells.length)];
    const x=((n%map.width)+rnd()-152)*.31,y=(112-Math.floor(n/map.width)-rnd())*.31;
    paths[j]=x;paths[j+1]=y;
    const d=(rnd()-.5)*2;
    paths[j+2]=d*d*d*4.5+sin(x*.115)*cos(y*.17)*1.4;
    paths[j+3]=bits[4*n]<210||rnd()<.12||d<-.65?1:0;
  }
  return paths;
}
export function lineup(){
  const {scene,camera,world,stars,drift}=space('#1c0e34','#050211',2600);
  const count=12300,rnd=random(192);
  const deposits=hues.map((_,i)=>deposit(i,count,rnd));
  const dust=sparks(world,count);
  const particles=Array.from({length:count},()=>[tau*rnd(),rnd(),rnd(),rnd()]);
  const bands=Array.from({length:13},(_,i)=>stroke(world,224,
    [coral,blue,'#9562df'][i%3],i%4===0?.17:.077,{fadeTail:true}));
  const flame=flare(world,'#f29cff',135);
  flame.position.z=-14;
  const cursor=blocks(world);cursor(0,0,0,3.8,8.4,.6,mint);
  const wait=cursor.finish();wait.material.transparent=true;
  // Convergence times, placed at the beats in the speaker's list.
  const at=[0,1.02,2.47,3.95,5.44,6.99,8.55,10.1,15.65];
  function update(t){
    drift(t);
    const leave=ease(10.96,15.4,t),dim=ease(13.1,16.5,t);
    const k=Math.min(8,at.findLastIndex(a=>t>=a));
    const f=deposits[k],g=deposits[Math.min(8,k+1)];
    const m=k===8?1:ease(k===7?10.95:at[k+1]-.89,at[k+1],t);
    stars.material.uniforms.fade.value=.71*(1-dim);
    const pulse=sin(m*PI);
    world.rotation.set((1-leave)*.117*sin(t*2.36),(1-leave)*.26*sin(2.08*t),.063*sin(t*2)*(1-leave));
    camera.position.z=100+7*sin(.88*t)*(1-dim)-6*pulse;
    const ink=1-ease(14.55,15.8,t);
    for(let i=0,j=0;i<count;i++,j+=4){
      const [phi,r,q,u]=particles[i];
      const h=ease(.34*r,.66+.34*r,m);
      const x=mix(f[j],g[j],h),y=mix(f[j+1],g[j+1],h);
      const tr=sin(PI*h);
      const e=(1-dim)*(.26+2.85*u**8+tr*(8+25*q*q)*(1+leave*1.25));
      const a=phi+t*(.6+.28*q)+x*.047+y*.062+7*h;
      const radius=.123+.325*r*r+.37*(i%31===0);
      const inkIndex=h>q?Math.min(8,k+1):k;
      dust.set(i,x+e*cos(a),y+e*sin(a),mix(f[j+2],g[j+2],h)+e*(r-.5)*2.72,
        radius*(1-.68*dim),hues[inkIndex][h>q?g[j+3]:f[j+3]],ink*(.46+.39*q));
    }
    dust.commit();
    dust.mesh.visible=ink>0;
    flame.material.opacity=(.52+pulse*.29)*(1-dim);
    bands.forEach((s,i)=>{
      const f=i/13;
      s.trace((u,p)=>{
        const a=t*.39+u*5.9+i*.69;
        const r=44+17*f+7*sin(a*3+f*14+t)-32*leave;
        return p.set(r*cos(a),(32+f*20-21*leave)*sin(a+f*.54+t*.075),31*sin(a*2+f*3.01+t*.26)-14);
      },0,1,(1-dim)*(.34+.5*pulse));
    });
    wait.visible=t>14.8;
    wait.scale.setScalar(ease(14.8,15.67,t));
    wait.material.opacity=1-.96*ease(16.15,16.28,t)*(1-ease(16.61,16.76,t));
  }
  return {scene,camera,update};
}
