import * as T from '../js/vendor/three.module.js';
import {random,ease,clamp,blocks,group,plane,surface} from './shared.js';
import {text,space,mint,blue,gold,cream} from './field.js';
import {sparks,stroke,flare} from './radiance.js';
import {typewater} from './typewater.js';
import {foundry,model,mailpiece} from './vessel.js';

const {sin,cos,PI}=Math,tau=2*PI;

// Type fragments settle above the ocean. Every letter has its own flight
// path out again. The waves underneath are made from the same alphabet.
function typeset(parent){
  const lines=['Make a game about','evading ocean monsters.','The ocean is my inbox.'];
  const rnd=random(47),letters=[],glyphs=new Map();
  const line=group(parent);
  const b=blocks(line);b(0,0,0,3.8,8.35,.63,mint);
  const cursor=b.finish(),light=flare(cursor,'#41eac8',19);
  light.position.z=-.53;
  lines.forEach((s,j)=>[...s].forEach((ch,i)=>{
    const start=[.8,2.88,5.92][j]+i*[.106,.106,.116][j];
    const key=ch+':'+(j===2);
    if(!glyphs.has(key))glyphs.set(key,surface(128,176,c=>{
      c.font='154px "VT323"';c.textAlign='center';c.textBaseline='middle';
      c.fillStyle=j===2?gold:cream;c.fillText(ch,64,87);
    }));
    const ink=plane(line,9.05,12.44,glyphs.get(key));
    letters.push({ink,start,j,i,order:rnd(),phi:rnd()*tau});
  }));
  const x=(j,i)=>(i-(lines[j].length-1)/2)*4.28;
  return t=>{
    const up=ease(2.47,3.42,t),punch=ease(5.41,6.58,t);
    const last=ease(9.49,11.91,t);
    line.visible=t<12.43;
    line.rotation.set(-.048+.043*cos(t*.39),-.14*sin(t*.54),0);
    line.position.y=6*up+8*punch+4.16*ease(0,3.14,t);
    line.position.z=-6*punch;
    cursor.position.set((x(0,0)-.4)*ease(.09,.79,t),0,0);
    cursor.visible=t<9.79&&(t<8.49||t%1<.54);
    light.material.opacity=.66+.18*cos(22*t);
    for(const {ink,start,j,i,order,phi} of letters){
      const n=t-start,drop=ease(0,.21,n),u=ease(9.1+1.24*order,11.15+1.15*order,t);
      const xx=x(j,i),yy=-j*10.77;
      if(n>=0)cursor.position.set(xx+4.04,yy,.33);
      ink.visible=n>=0&&u<1;
      if(!ink.visible)continue;
      const r=sin(u*PI),a=phi+tau*u;
      ink.position.set(xx*(1-u)+r*44*cos(a),yy*(1-u)-3*(1-drop)+r*25*sin(a)-24*u,
        r*23*cos(a*2.5)-31*u+1.88*(1-drop));
      ink.rotation.set(.31*(1-drop)+r*phi,.25*r*sin(a*2),r*a);
      ink.material.opacity=(1-u)*(.5+.5*drop);
    }
    cursor.scale.setScalar(1-last);
  };
}

// Drawings, tests and the crossed-out scoring system on different stocks.
// Each sheet bends across its width as it passes the lens.
function draft(index){
  const rnd=random(22+index);
  return surface(528,672,c=>{
    const blue=index===1,ink=blue?'#b9fff9':'#171c3e',accent=blue?'#ffbd5c':'#df4a4e';
    c.fillStyle=blue?'#1d4588':index===2?'#f6c37f':'#edd9b5';c.fillRect(0,0,528,672);
    c.fillStyle=blue?'#aafcff2b':'#486c862d';
    for(let i=0;i<26;i++){
      c.fillRect(24,32+i*24,480,1);
      if(blue)c.fillRect(i*24,32,1,600);
    }
    c.fillStyle=blue?'#c6eaff':'#b7ae8f';
    for(let i=0;i<3;i++)c.fillRect(35,98+232*i,12,12);
    c.lineJoin=c.lineCap='round';
    function mark(points,w=5,col=ink){
      c.beginPath();c.moveTo(...points[0]);
      for(const p of points.slice(1))c.lineTo(...p);
      c.lineWidth=w;c.strokeStyle=col;c.stroke();
    }
    function oval(x,y,w,h,col=ink,fill=false){
      c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=c.strokeStyle=col;c.lineWidth=5;
      if(fill)c.fill();else c.stroke();
    }
    function label(words,x,y,k=40,col=ink){
      c.save();c.translate(x,y);c.rotate(-.03);c.fillStyle=col;
      c.font=k+'px "VT323"';c.fillText(words,0,0);c.restore();
    }
    function letter(x,y){
      c.strokeStyle=ink;c.lineWidth=5;c.strokeRect(x-43,y-27,86,54);
      mark([[x-43,y-28],[x,y+4],[x+43,y-28]]);
      oval(x,y+2,7,7,accent,true);
    }
    if(index===0){
      label('01 / inbox',72,90,48);
      for(let j=0;j<4;j++)mark(Array.from({length:78},(_,i)=>[72+5.3*i,403+j*17+7*cos(i*.48+j)]),3);
      oval(263,299,130,80);mark([[202,224],[202,156],[306,151],[306,220]]);
      mark([[233,153],[230,112],[263,112]],13);
      for(let i=0;i<4;i++){oval(180+55*i,294,18,18);oval(176+55*i,291,4,4,accent,true);}
      mark([[133,289],[91,259],[91,332],[133,315]]);
      mark([[378,237],[449,236],[428,216],[450,236],[430,254]],6,accent);
      letter(158,552);letter(283,552);letter(407,552);
    }else if(index===1){
      label('02 / evade',73,91,48);
      oval(258,291,118,94);
      for(const d of [-1,1]){
        oval(258+43*d,280,25,29);
        oval(258+41*d,287,9,11,accent,true);
      }
      for(let i=0;i<7;i++){
        const a=(i-3)*.38;
        mark(Array.from({length:34},(_,j)=>{
          const r=106+j*4.7;
          return [258+(120+j*1.9)*sin(a)+j*.73*sin(.31*j+a*6),278+r*cos(a)];
        }),9);
      }
      letter(111,160);letter(409,164);
      mark([[70,563],[179,562],[216,530],[343,533],[453,552],[415,524],[451,553],[409,568]],8,accent);
    }else if(index===2){
      label('03 / rules',72,96,48);letter(274,189);
      label('+100',162,347,119);
      mark([[125,376],[391,250]],14,accent);mark([[129,240],[411,385]],9,accent);
      label('no points',151,493,55,accent);
      mark([[127,510],[364,497]],5,accent);
    }else{
      label('04 / test',72,96,48);
      ['if (hit(ship, mail)) {','  ship.damage();','}', '','ship.dive();', 'mail.followUp();'].forEach((l,i)=>label(l,73,199+42*i,40));
      letter(115,530);letter(382,514);
      mark([[182,523],[304,522],[288,504],[307,524],[286,538]],6,accent);
    }
    for(let i=0;i<1200;i++){
      c.fillStyle=rnd()<.5?'#140e270e':'#ffffea15';c.fillRect(rnd()*528,rnd()*672,5,4);
    }
  });
}
function tempest(parent){
  const rnd=random(306),stock=Array.from({length:4},(_,i)=>draft(i));
  const pages=Array.from({length:39},(_,i)=>{
    const g=new T.PlaneGeometry(30,38.18,17,8);
    const mat=new T.MeshBasicMaterial({map:stock[i%4],side:T.DoubleSide});
    const paper=new T.Mesh(g,mat);parent.add(paper);
    const pos=g.attributes.position;
    return {paper,pos,start:pos.array.slice(),r:rnd(),q:rnd(),s:rnd()};
  });
  const letters=Array.from({length:19},()=>model(parent,mailpiece));
  return t=>{
    parent.visible=t>8.1&&t<22.94;
    if(!parent.visible)return;
    const fall=ease(16.2,21.4,t);
    pages.forEach(({paper,pos,start,r,q,s},i)=>{
      const end=ease(17.21+q*1.3,21.07+q*1.08,t);
      const f=ease(8.12+q*2,11+r*1.6,t);
      let size=.25+.45*r;
      if(i<4){
        const a=t-(11.37+i*2.03);
        const u=ease(-2.36,2.22,a),turn=sin(u*PI);
        paper.position.set(-89+186*u,39-96*u+6*turn,-61+73*turn);
        paper.rotation.set(-.22*sin(t)+.12,.24*sin(t)+1.2*(1-2*u),.17*cos(t)+.68*(2*u-1));
        size=1.28*ease(-2.28,-1.38,a)*(1-ease(1.49,2.26,a));
        paper.visible=size>.005;
      }else{
        const a=i*1.74+t*(.67+r*.14)+end*5;
        const radius=(51+r*46)*(1.57-f*.57)*(1-end);
        paper.position.set(radius*cos(a),radius*(.35+.37*q)*sin(a*1.15+i),
          (radius*sin(a)-(60+25*r)*(1-fall))*(1-end));
        paper.rotation.set(.71*sin(a*2),a+q,.31*sin(a)+s*.73);
        size*=f*(1-end);
        paper.visible=size>.004;
      }
      if(!paper.visible)return;
      paper.scale.setScalar(size);
      for(let j=0;j<start.length;j+=3){
        const x=start[j],y=start[j+1];
        pos.array[j+2]=x*x*.012*sin(t*2.91+r*10)+sin(y*.144+t*2.4+i)*(1.15+.09*x)+x*y*.009;
      }
      pos.needsUpdate=true;
    });
    letters.forEach((l,i)=>{
      const f=ease(8.2+i*.17,10.9+i*.23,t),end=ease(18.12+i*.08,21.2+i*.09,t);
      const a=t*1.17+i*3.9+end*4.56;
      l.position.set((61+13*cos(i))*cos(a),(24+9*sin(i))*sin(a+.46*i),48*sin(a*.89+i)-7);
      l.position.multiplyScalar((1-end)*(1.9-f*.9));
      l.rotation.set(.33*sin(a),a*.69+.4*cos(1.24*t),.5*cos(a));
      l.scale.setScalar((3+1.42*cos(i))*f*(1-end));
    });
  };
}
function cycle(parent){
  const filaments=Array.from({length:21},(_,i)=>stroke(parent,148,[gold,mint,blue][i%3],i%6===0?.57:.19,{fadeTail:true}));
  const verbs=['read','write','run','check'].map((word,i)=>text(parent,word,15,0,0,0,i%2?gold:cream,'VT323'));
  const {figure,form}=foundry(parent);
  const spark=flare(parent,'#ff7e38',55,true);
  const fire=sparks(parent,4100),head=flare(parent,'#ffc266',13,true);
  const rnd=random(121);
  const sample=new T.Vector3();
  const grains=Array.from({length:4100},()=>[rnd(),rnd(),rnd(),rnd()]);
  return t=>{
    parent.visible=t>16;
    if(!parent.visible)return;
    const spin=ease(16,21.53,t),sail=ease(24.1,27.96,t),end=ease(26.43,27.96,t);
    const lift=ease(18,21.39,t);
    const rad=47+56*(1-spin)-26*sail;
    const angle=(t-20)*1.82;
    const twirl=.31*cos(.91*t)*(1-sail);
    function route(f,u,p){
      const a=angle+tau*(u-1)+f*.41;
      const k=rad+f*6+4*cos(a*2+t*2.1+f*.97);
      const x=k*cos(a),y=(.5-.36*sail)*k*sin(a+twirl)+f*4;
      return p.set(x,y+(1-end)*.15*x*cos(.99*t)+sin(a*3+t*2)*1.65-6*sail,
        k*sin(a)*.71+f*9);
    }
    filaments.forEach((s,i)=>{
      s.trace((u,p)=>route((i-10)/10,u,p),0,1,(.29+.39*(i%4===1))*spin*(1-end));
    });
    const tmp=sample;
    head.material.opacity=spin*(1-end);head.scale.setScalar(20+8*cos(3*t));
    spark.material.opacity=(.58+.28*cos(t*4))*lift*(1-end);
    spark.position.set(0,0,-3);
    spark.scale.setScalar(100-65*sail);
    grains.forEach(([u,q,d,r],i)=>{
      const v=(t*.06+u)%1;
      route((q-.5)*2.73,v,tmp);
      const e=24*(1-spin)+2+6*r;
      fire.set(i,tmp.x+e*cos(88*d),tmp.y+e*sin(75*q),tmp.z+23*(d-.5),r**3*.59+.14,
        i%5===0?mint:i%4?gold:'#ffac64',(.25+v*.59)*lift*(1-end));
    });
    fire.commit();
    route(0,1,head.position);
    const scale=5+3.26*sail;
    figure.scale.setScalar(scale);
    figure.rotation.set(.08*sin(2*t),-3.7*(1-ease(21,24.78,t))-.32-.51*sail,
      .1*sin(2.84*t)+.11*end);
    figure.position.set(-4*sail,-11+.82*cos(t*3.9)-1.3*sail+4.1*end,8*sail);
    form(clamp((t-20.96)/4.69));
    verbs.forEach((v,i)=>{
      const u=t-21.2-1.35*i;
      const show=ease(-.32,.01,u)*(1-ease(.92,1.4,u));
      v.visible=show>0;
      v.material.opacity=show;
      const phase=(u-.53)*.52;
      v.position.set(9*phase,17+sin(phase)*4,3+phase*25);
      v.rotation.y=-phase;
      v.rotation.z=.062*sin(t*2);
    });
  };
}

export function prompt(){
  const {scene,camera,world,stars,drift}=space('#121135','#030310');
  const wave=typewater(world),type=typeset(world),blow=tempest(group(world)),build=cycle(group(world));
  const horizon=flare(world,'#3583c9',290);
  horizon.position.set(0,-27,-102);
  const sun=flare(world,'#f8632b',135);
  sun.position.set(39,22,-105);
  return {scene,camera,update(t){
    drift(t);
    const arc=ease(9,11.59,t)*(1-ease(17.47,21.23,t));
    const dive=ease(16.48,21.28,t),set=ease(24.84,28,t);
    stars.material.uniforms.fade.value=ease(.17,4.4,t)*.54;
    const alive=ease(.29,6.62,t);
    horizon.material.opacity=alive*(.8-.51*arc);
    sun.material.opacity=set*.99;
    wave(t,-26+8*dive+4*set,alive*(1+arc*.6),alive*(.92-.68*arc));
    type(t);blow(t);build(t);
    camera.position.set(4.11*sin(t*.66)*arc,7*arc,100-6*sin(PI*t/11)*(1-dive)-29*set);
    camera.lookAt(0,0,0);
    camera.rotateZ(.062*sin(.99*t)*arc);
  }};
}
