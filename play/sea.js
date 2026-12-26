import {spared,palettes} from './project.js';
import {box,oval,line,wash,glow,star,canvas,cat,pixel,sprite,rng,round,floor,abs,sin,cos,TAU} from './art.js';

// Sky, cloud banks, three ridges and sea have separate depth and clocks.
// Store the detailed ridges and the island as small, reusable pixel layers.
const colors=[
  {sky:['#131338','#372063','#783279','#e05583','#ff9370','#ffce79'],
   sea:['#f7798a','#ad4487','#48418c','#253b76','#12244d','#0b1537'],
   cloud:['#693578','#b34685','#ff8978','#ffb57d'],sun:['#ffdf65','#fff5b1','#ffa549'],
   hill:['#c44d7c','#853d81','#513273','#31245a'],
   foam:['#783a83','#68469d','#4973bf','#55d2e5','#ffd48a','#ff8172']},
  {sky:['#070d32','#19194e','#3e3693','#7754c1','#be89dd','#fad1cf'],
   sea:['#9f75db','#514cad','#2a4391','#222c6a','#171944','#0b0f2b'],
   cloud:['#2d2c73','#504691','#9165c1','#fca4e6'],sun:['#8ad8ff','#fff6d8','#fce3ff'],
   hill:['#986cc7','#4e4a99','#353576','#242456'],
   foam:['#373d89','#4853a7','#4274cc','#60e0ff','#d3faff','#c695ec']},
  {sky:['#111839','#163366','#205c81','#399695','#f2bd87','#fff5a2'],
   sea:['#6ac1aa','#268593','#195777','#123d63','#0c2c46','#0b1633'],
   cloud:['#265077','#318195','#70c8a4','#fcde93'],sun:['#ffed92','#fffce1','#f9dd70'],
   hill:['#66b8a3','#377e84','#315577','#183454'],
   foam:['#1b6d90','#2381a1','#23acaf','#6cead7','#fff4af','#ffbc74']}
];
const ink='#201339';
// Draw the model once in its own integer coordinate system. Transform the
// whole sprite so neighbouring pixels share edges as a vessel rolls.
const surfaces=new Map();
export function stamp(c,shape,w,h,x0,y0,x,y,k,angle,paint){
  if(!surfaces.has(shape))surfaces.set(shape,canvas(w,h));
  const local=surfaces.get(shape);
  local.clearRect(0,0,w,h);
  local.save();local.translate(x0,y0);paint(local);local.restore();
  c.save();c.translate(round(x),round(y));c.rotate(angle);c.imageSmoothingEnabled=false;
  c.scale(k,k);c.drawImage(local.canvas,-x0,-y0);c.restore();
}

function cloud(c,x,y,w,h,p,rand){
  const lobes=Array.from({length:13},()=>[rand(),rand()*.18+.055,rand()*.75+.25]);
  for(let i=0;i<w;i+=2){
    const a=i/w;
    const u=Math.max(...lobes.map(([mid,r,v])=>v*Math.sqrt(Math.max(0,1-((a-mid)/r)**2))));
    const dy=round(Math.sqrt(sin(a*Math.PI))*u*h/1.5)*1.5;
    const col=p.cloud;
    if(dy>=1){
      box(c,col[3],x+i,y-dy-1,2,dy+1);
      box(c,col[2],x+i,y-dy,2,dy);
      box(c,col[1],x+i,y-dy*.81+1,2,dy*.8);
      if(dy>4)box(c,col[0],x+i,y-dy*.57,2,dy*.59);
    }
  }
  for(let j=0;j<7;j++)box(c,p.cloud[j%3+1],x+rand()*w*.86,y+rand()*6,w*(.05+rand()*.15));
}
function firmament(w,h,sx,sy,r,palette){
  const c=canvas(w,h+1),p=colors[palette],rand=rng(2158);
  wash(c,w,h+1,p.sky);
  glow(c,sx,sy,r*3.6,p.sun[0]+'77');
  glow(c,sx,sy,r*1.37,p.sun[0]+'ac');
  // Tiny bright gaps in the solar disk let the sky show through.
  for(let j=-r;j<=r;j++){
    if(j>1&&(j%6===0||j>r*.48&&j%6===1))continue;
    const dw=round(Math.sqrt(r*r-j*j));
    box(c,j>r*.45?p.sun[2]:j>r*.05?p.sun[0]:p.sun[1],sx-dw,sy+j,dw*2+1);
  }
  if(palette===1){
    for(let i=0;i<13;i++){
      const a=rand()*TAU,d=r*(.4+.39*rand());
      oval(c,'#dabcfc55',sx+cos(a)*d,sy+sin(a)*d,r*rand()*.13);
    }
  }
  for(let i=0;i<w*h/270;i++){
    const x=rand()*w,y=rand()*h*.73;
    if(abs(x-sx)<r&&abs(y-sy)<r)continue;
    box(c,['#decde766','#c4b8ee88','#ffcca7','#ffd6e4','#9cacff'][i%5],x,y);
  }
  for(let j=0;j<8;j++){
    const y=rand()*h*.36+h*.56;
    box(c,p.cloud[3]+'99',rand()*w,y,rand()*w*.19+3);
  }
  return c.canvas;
}
function banks(w,h,p){
  const c=canvas(w*2,h),rand=rng(4453);
  for(let i=0;i<w/30;i++){
    const x=i*30-25,y=h*(.3+rand()*.6);
    c.globalAlpha=Math.min(.9,.13+(y/h)**2);
    const cl=canvas(148,42);
    cloud(cl,0,34,35+round(100*rand()),2+rand()*22,p,rand);
    c.drawImage(cl.canvas,x,round(y)-34);
    c.drawImage(cl.canvas,x+w,round(y)-34);
    c.drawImage(cl.canvas,x-w,round(y)-34);
  }
  return c.canvas;
}
function pine(c,x,y,h,body,edge){
  box(c,body,x-1,y-h,2,h+2);
  for(let j=0;j<h-2;j++){
    const r=round((.45+(j%(h*.24))/(h*.45))*(1+j*.245));
    box(c,body,x-r,y-h+j,r*2+1);
    if(j%3)box(c,edge,x-r,y-h+j,1);
  }
}
function ridge(w,h,p,layer){
  const c=canvas(w*2,h),rand=rng(81*layer+12);
  const col=p.hill[layer];
  for(let x=0;x<w;x++){
    const angle=x/w*TAU;
    const shape=.46+.23*sin(angle*3+layer)+.18*cos(angle*5+layer*3)+.1*sin(angle*13)+.06*sin(angle*27+layer);
    const y=h-round(shape*h*.87+rand()*2);
    for(const u of [x,x+w]){
      box(c,col,u,y,1,h-y+1);
      if(x%5<2)box(c,'#17134814',u,y+4,1,Math.max(0,h-y-4));
      if(layer===2&&x%4===0)pine(c,u,y+1,(x*79%11)+5,col,p.hill[1]);
      if(layer===1&&x%61<21){
        const height=2+round((1+sin(floor(x/4)*7)) *3.4);
        box(c,col,u,y-height,1,height+2);
        if(x%4===1)box(c,'#ffbea5',u,y-height+1,1);
      }
    }
  }
  return c.canvas;
}
export function house(c,x,y,k=1,variant=0){
  c.save();c.translate(round(x),round(y));c.scale(k,k);
  const b=(ink,x,y,w,h)=>box(c,ink,x,y,w,h);
  const dark='#392044',warm='#fa8a5a',wall=['#ffbd75','#aee3ea','#f9805d'][variant];
  b(dark,-13,-14,27,15);b(wall,-12,-13,24,13);b('#a64a5c',-1,-13,13,13);
  b('#713150',5,-24,5,10);b('#e47658',5,-23,2,10);
  b(dark,4,-25,7,3);b(warm,4,-25,7,1);
  for(let i=0;i<10;i++){
    b(dark,-15+i,-12-i,31-i*2,1);
    b('#9f3046',-13+i,-13-i,27-i*2,1);
    if(i%3)b('#ce4652',-13+i,-13-i,17-i,1);
    b('#f8804c',-14+i,-13-i,4,1);
    b('#ffe499',-15+i,-13-i,2,1);
  }
  b('#2e1d42',-5,-11,8,11);b('#fe9760',-4,-10,6,10);b('#fff9a9',-3,-9,4,6);
  for(const u of [-10,5]){
    b(dark,u,-10,5,6);b('#ffdd68',u+1,-9,3,4);b('#fff8b1',u+1,-9,1,3);
    b(dark,u-1,-5,7,1);
  }
  b('#ffd274',-6,-1,10,1);
  glow(c,-2,-5,18,'#ff9f432e');
  c.restore();
}
export function tower(c,x,y,k=1){
  c.save();c.translate(round(x),round(y));c.scale(k,k);
  for(let j=0;j<52;j++){
    const r=5+floor(j/10),stripe=(j>8&&j<17)||(j>29&&j<38);
    box(c,'#311c46',-r-1,j-52,2*r+3);
    box(c,stripe?'#b12d54':'#bd7793',-r,j-52,2*r+1);
    box(c,stripe?'#ed4750':'#ffcf92',-r,j-52,r+3);
    box(c,stripe?'#ff9577':'#fff3b5',-r,j-52,round(r*.54));
  }
  for(let j=0;j<3;j++){
    box(c,'#381b44',-2,j*12-47,3,5);
    box(c,'#ffaf54',-1,j*12-46,1,3);
  }
  box(c,'#301a40',-3,-8,6,8);box(c,'#ff9556',-2,-7,4,7);
  box(c,'#3a2046',-9,-55,19,4);
  box(c,'#ff8257',-9,-55,19);
  for(let j=-8;j<=8;j+=4)box(c,'#281943',j,-59,1,4);
  box(c,'#39204f',-9,-59,19);
  box(c,'#291636',-5,-65,11,10);
  box(c,'#ff9e39',-4,-64,9,8);
  box(c,'#fffbb3',-3,-64,7,8);
  box(c,'#281943',-7,-67,15,3);
  for(let j=0;j<6;j++)box(c,j>4?'#261742':'#c03751',-6+j,-67-j,13-2*j);
  box(c,'#ff9a5d',-6,-67,8);box(c,'#ffdd78',-1,-72,2,3);
  box(c,ink,0,-78,1,7);box(c,'#ffda75',-1,-78,3,2);
  c.restore();
}

// Faculty Pier, minutes to the deadline. Windows light up floor by
// floor and the minute hand sweeps while the boat waits at the dock.
function college(c,t){
  const trim='#ffb772',light='#fff5b1',brick='#b54e58',shade='#753757';
  const b=(color,x,y,w,h)=>box(c,color,x,y,w,h);
  function roof(x,y,r,h){
    for(let j=h-1;j>=0;j--){
      const d=round(r*(1-j/h));
      b(ink,x-d-2,y-j,2*d+5);
      b(j%3?'#364371':'#293054',x-d,y-j,2*d+1);
      b(j%3?'#287286':'#235776',x-d,y-j,d+1);
      b('#82d5b9',x-d,y-j,2);
    }
    b(ink,x-r-2,y+1,2*r+5,2);b(trim,x-r-1,y+1,2*r+3);
  }
  // Behind the pediment, two wings of reading rooms.
  for(const x of [-34,11]){
    b(ink,x,-36,24,27);b(shade,x+1,-34,22,22);b(brick,x+1,-34,15,22);
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      const u=x+3+7*i,v=-32+10*j;
      const on=sin(x+13*i+21*j+.45*t)>-.67;
      b(ink,u,v,5,9);b(on?'#fa9452':'#414178',u+1,v+1,3,6);
      b(on?light:'#9490af',u+1,v+1,2,3);b(trim,u-1,v+8,6);
    }
    roof(x+12,-38,14,8);
  }
  // Cupola and illuminated clock.
  b(ink,-10,-67,21,39);b(brick,-9,-64,18,30);b(shade,4,-64,5,30);
  for(const x of [-9,7])b(trim,x,-64,2,29);
  b(ink,-7,-77,15,12);b(trim,-6,-76,12,11);
  for(const x of [-4,0,4]){b(ink,x-1,-74,3,8);b(light,x-1,-73,1,5)}
  roof(0,-78,9,10);
  b(ink,0,-97,1,10);b(light,-1,-97,3,2);
  for(let j=0;j<12;j++){
    const y=-96+round(sin(t*3-j*.47));
    b('#e23a5d',j+1,y,1,7-floor(j*.45));b('#ffaf63',j+1,y);
  }
  for(const y of [-66,-48]){b(ink,-12,y,25,3);b(trim,-12,y,25);b(light,-11,y,15)}
  glow(c,0,-56,23,'#ffbf557a');
  oval(c,ink,0,-56,7);oval(c,'#ffbd5a',0,-56,6);oval(c,light,0,-56,5);
  for(const d of [-1,1]){b(shade,5*d,-56);b(shade,0,-56+5*d)}
  const angle=t*.38-.55;
  line(c,ink,0,-56,sin(angle)*4,-56-cos(angle)*4);line(c,ink,0,-56,2,-54);
  b('#e66254',0,-56);
  // The portico and steps down to the water.
  b(ink,-15,-34,31,22);
  b('#ba5356',-12,-32,25,19);b(ink,-5,-30,11,17);b('#f88a48',-4,-29,9,16);
  b(light,-3,-28,3,11);b(light,1,-28,3,11);
  for(const x of [-14,-8,6,12]){
    b('#c86b57',x,-33,4,19);b('#ffde97',x,-32,2,17);
    b(light,x-1,-33,6,2);b(trim,x-1,-17,6,2);
  }
  roof(0,-36,18,10);
  for(let i=0;i<4;i++){b(ink,-15-i,-16+2*i,31+2*i,2);b(trim,-15-i,-16+2*i,31+2*i)}
  glow(c,0,-22,15,'#ffaa503e');
}
export function island(c,x,y,s=1,which=0,clock=0,campus=false){
  stamp(c,'port',286,129,140,122,x,y,s,0,v=>harbor(v,0,0,1,which,clock,campus));
}
function harbor(c,x,y,s=1,which=0,clock=0,campus=false){
  c.save();c.translate(round(x),round(y));c.scale(s,s);
  const rand=rng(190);
  // The roofs appear behind the trees on the way into port.
  for(let i=0;i<13;i++){
    const x=round(rand()*63)-28;
    pine(c,x,-11,8+round(rand()*31),'#262248','#905072');
  }
  if(which===0&&campus){
    college(c,clock);
  }else if(which===0){
    tower(c,10,-15);
    house(c,-10,-12,1);
  }else if(which===1){
    house(c,11,-17,1.58,1);
    house(c,-16,-14,1.08,0);
    for(let j=0;j<5;j++)box(c,'#f7cd9b',-30+j*12,-45+3*sin(j),2,2);
    for(let j=0;j<3;j++)box(c,'#f5b38e88',24+sin(j-clock),-61-j*4,2+j,2);
  }else{
    house(c,-8,-13,1.3,2);
    box(c,'#251f4d',20,-56,2,45);
    for(let i=0;i<11;i++)box(c,i<5?'#ffcb6a':'#e95272',22,-56+i,3+round((10-i)*1.37));
    star(c,26,-52,'#fff6b2',1);
  }
  for(let i=0;i<13;i++){
    const x=-41+7*i,w=9+rand()*5,h=round(2+rand()*5+(1-abs(i-6)/6)*12);
    box(c,'#261b40',x-w*.5,-h+3,w,h);
    box(c,'#5b325f',x-w*.5,-h,w,h*.5+1);
    box(c,'#df6671',x-w*.5,-h,w,2);
    box(c,'#ffb172',x-w*.5,-h,round(w*.5),1);
    box(c,'#35204b',x,-h+2,w*.4,Math.max(h-2,1));
    box(c,'#ff957d',x,-1,w*.5);
  }
  for(let j=0;j<6;j++){
    const x=-32-j*5;
    box(c,'#291840',x,-9,2,11);
    box(c,'#fd9652',x,-10,2);
  }
  box(c,'#472041',-57,-8,32,2);box(c,'#ffb674',-57,-9,32);
  if(which===0&&!campus){
    const beam=sin(clock*.47-.9);
    const end=10+beam*125;
    const grad=c.createLinearGradient(10,-75,end,-73);
    grad.addColorStop(0,'#fffabf83');grad.addColorStop(1,'#fffabf00');
    c.beginPath();c.moveTo(10,-77);c.lineTo(end,-90);c.lineTo(end,-57);c.lineTo(10,-74);
    c.fillStyle=grad;c.fill();
    glow(c,10,-75,25,'#fff98fc4');glow(c,10,-75,10,'#fffdda');
    star(c,10,-75,'#fffff9',2);
  }
  c.restore();
}


// A book open on the wheelhouse, a loose page and a glint on round glasses.
function professor(c,t){
  const key={k:ink,b:'#513458',f:'#a86368',s:'#f1a56d',l:'#ffdb92',
    w:'#fffbc9',v:'#7256b3',c:'#6bebe5',r:'#e63754',g:'#ffbe48'};
  sprite(c,[
    '..kkkk..........',
    '.kbbbbkkk.......',
    '.kbfbbbbkkkkk...',
    '.kbbkkffbbbbbk..',
    '..kkbffbbbbbkbk.',
    '..kbbbbbkklkklk.',
    '..kbbbklsllsllk.',
    '..kbbkkkkkkkkkkk',
    '..kfbkwcckskwcck',
    '..ksskccwkskccwk',
    '...kfskkkssskkk.',
    '...kbksslkkllk..',
    '....kffsssslkk..',
    '...kkvgkwwkkgk..',
    '..kbvvggwwgkvk..',
    '..kvkvcgggckbk..',
    '..kbkkvvgvvkkk..',
    '..kkkvvvvvvkk...'
  ],key,-4,-42);
  const page=sin(t*1.86);
  sprite(c,[
    'kwwww..wwwwk',
    'krllwwwwllrk',
    'krrrgwwgrrrk',
    'ksrrrkkrrrsk',
    '.kkrrggrrkk.',
    '...kkkkkk...'
  ],key,2,-30);
  if(page>.64)line(c,key.w,7,-29,7+cos(t*1.86)*6,-32);
  if(sin(t*2.53)>.94)star(c,10,-34,'#fffce2',1);
}
export function boat(c,x,y,size,t,p,tilt=0,look=1){
  stamp(c,'ship',80,65,42,56,x,y,size,tilt,v=>craft(v,0,0,1,t,p,0,look));
}
function craft(c,x,y,size,t,p,tilt,look){
  const grey=!spared(p,6);
  const sun=grey?'#b3c6d9':'#fff187', gold=grey?'#7991b1':'#ffbf29', hull=grey?'#465779':'#fa7d23';
  const keel=grey?'#233250':'#cc3855',window='#56d5e3', pale='#fffbd9';
  c.save();c.translate(round(x),round(y));c.scale(size*look,size);c.rotate(tilt);
  // Pennant and wheelhouse.
  const b=(v,u,y,w,h=1)=>box(c,v,u,y,w,h);
  b(ink,-18,-49,2,40);
  b(gold,-19,-50,4,3);
  if(!grey&&p.pixels!=='0000000000000000'){
    const [cloth,trim,stitch]=palettes[p.palette];
    const v=-47+round(sin(t*3));
    // The full 8 × 8 drawing flies at double size, with a waving hem.
    b(ink,-40,v,23,21);b(trim,-39,v+1,21,19);
    b(cloth,-38,v+2,19,17);
    for(let j=0;j<4;j++)b(j<3?trim:ink,-41,v+j*5,2+round(sin(j+t*4)),5);
    pixel(c,p.pixels,-37,v+2,stitch,2);
  }else{
    for(let j=0;j<18;j++){
      const d=sin(j*.38+t*4);
      b(ink,-35+j,-47+d,1,13);b(j>4?keel:'#d9586b',-35+j,-46+d,1,11);
      b(j>4?'#ff7654':'#ffb44d',-35+j,-46+d,1,2);
    }
  }
  b(ink,-9,-32,6,15);b(keel,-8,-31,4,11);b(pale,-8,-30,3,3);
  b(ink,-11,-33,10,3);b(keel,-10,-33,7,2);b('#ff9f50',-10,-33,3,1);
  for(let j=0;j<4;j++){
    const v=(t*.62+j*.27)%1;
    oval(c,'#f4c8bd77',-6-v*9,-34-11*v,1+v*2,1+v);
  }
  b(ink,-13,-23,24,15);b(gold,-12,-21,22,14);
  b(hull,-12,-19,20,13);
  b(ink,-14,-23,26,4);
  b(sun,-12,-24,22,2);b(gold,-13,-22,24,2);
  b(ink,-10,-18,19,8);
  for(let i=0;i<3;i++){
    const x=-9+6*i;
    b('#29769b',x,-17,5,6);b(window,x,-16,4,5);b(pale,x,-17,2,2);
    b('#aad9d5',x+3,-12,1);
  }
  // Winking lights between the flagpole and the wheelhouse.
  line(c,'#4d2345',-18,-31,-13,-27);line(c,ink,-13,-27,0,-25);
  for(let i=0;i<5;i++)b(i%2?sun:'#ff655f',-17+3*i,-28+Math.sqrt(i)*2,2,2);
  // Cat, rails and a particularly big life ring.
  if(p.syllabus)professor(c,t);
  if(spared(p,3)&&p.cat>=0)cat(c,18,-11,p.cat,t,1);
  b(ink,11,-14,2,6);b(ink,23,-14,2,6);b(ink,11,-14,14);
  b(sun,11,-14,6);
  for(let j=0;j<16;j++){
    const i=Math.max(0,j-6),left=-27+floor(.7*i),right=29-round(i*.9);
    b(ink,left-1,j-11,right-left+3);
    if(j>0&&j<15)b(j<3?sun:j<8?gold:j===8?pale:j<13?hull:keel,left,j-11,right-left);
    if(j>=2&&j<15)b(j<8?hull:keel,left,j-11,6-j*.14);
    if(j>10)b(keel,right-9,j-11,8);
  }
  b(gold,-24,-12,47);b(sun,-23,-12,31);
  for(const q of [-10,-1,8,17]){
    oval(c,ink,q,-5,3);oval(c,'#235772',q,-5,2);b(window,q-1,-6,2,2);b(pale,q-1,-7,2);
  }
  oval(c,ink,-19,-8,5);
  oval(c,'#ff5360',-19,-8,4);
  b(pale,-23,-9,9,2);b(pale,-20,-12,2,9);
  oval(c,ink,-19,-8,2);
  b(pale,20,-10,8);b(gold,24,-9,5);
  c.restore();
}

export function monster(c,x,y,k,t,happy=false){
  stamp(c,'beast',48,29,24,24,x,y,k,0,v=>squid(v,0,0,1,t,happy));
}
function squid(c,x,y,k,t,happy=false){
  c.save();c.translate(round(x),round(y));c.scale(k,k);
  const red=happy?'#9767ce':'#e9386e',shade=happy?'#4b357e':'#921757',
    pink=happy?'#d488f1':'#ff7993';
  const key={k:ink,p:pink,r:red,s:shade,y:'#ffc3a0',w:'#fff3ce'};
  const stamp=['.......kkkkkkkk.......','.....kkppppppppkk.....','....kpprrrrrrrrppk....',
    '...kpyrppprrrrppprk...','..kpyrrrrrrrrrrrrrsk..','..kprrrrrrrrrrrrrrsk..','..krrrpprrrrrrpprrsk..',
    '.ksrrrrrrrrrrrrrrrrsk.','.krrrkkkkrrrrkkkkrrsk.','.krrkwwwwkrrkwwwwkrsk.','.krrkwwwwkrrkwwwwkrsk.',
    '.krrkwwwwkrrkwwwwkrsk.','.ksrrkkkkrrrrkkkkrssk.','.ksrrpprrrrrrrrpprssk.','..ksrrrrkkkkrrrrrssk..',
    '..kssrrrkyykrrrrsssk..','...kssssskksssssssk...'];
  sprite(c,stamp,key,-11,-19);
  const blink=t%3.4>3.24;
  for(const s of [-1,1]){
    const dx=s*5;
    if(happy||blink){
      box(c,red,dx-3,-11,6,5);line(c,ink,dx-2,-9,dx,-10);line(c,ink,dx,-10,dx+2,-9);
    }else{
      box(c,ink,dx-1,-10,2,3);box(c,'#fff8be',dx-1,-10);
      line(c,ink,dx-s*3,-10,dx+s*3,-13,2);
    }
    for(let j=0;j<11;j++){
      const u=s*(8+j),v=-4+round(sin(j*.49+t*3)*2-j*j*.092-1);
      oval(c,shade,u,v,2);oval(c,red,u,v-1,1);
      if(j%3===1)box(c,'#ffb193',u-1,v,2,1);
    }
  }
  c.restore();
}
// Tall and narrow, with a crown above the tentacles. Its head reaches
// the height of the giant collision box at the centre of a jump.
export function giant(c,x,y,k,t,happy=false){
  c.save();c.translate(round(x),round(y));c.scale(k,k);
  for(const s of [-1,1]){
    for(let j=0;j<21;j++){
      const u=s*(11+sin(t*3+j*.32)*3+j*.73),v=2-j*1.93;
      oval(c,ink,u,v,4);
      oval(c,j%6>4?'#ffab61':happy?'#9054ad':'#db3476',u,v,2);
    }
  }
  monster(c,0,1,2.35,t,happy);
  // A bright gold, three-pointed crown.
  sprite(c,[
    '.......kkk.......','......kywyk......','kkk....kyk....kkk',
    'kwyk..kyyyk..kywk','.kyykkkyyykkkyyk.','.kyyyywwwwwyyyyk.',
    '..kyyyyyryyyyyk..','..kwyyyrwryyywk..','..kyyyyyryyyyyk..',
    '..koddoddoddodk..','..kyyyyyyyyyyyk..','...kkkkkkkkkkk...'
  ],{k:ink,w:'#fffccb',y:'#ffcc38',o:'#fd9360',r:'#ff5166',d:'#b25142'},-13,-59,1.5);
  star(c,1,-60,'#fffaad',1+round(1+sin(t*3)));
  c.restore();
}
export function foam(c,x,y,width,t,k=1,trail=true){
  for(let i=0;i<width*1.1;i++){
    const s=i*144.39,u=(i*28.2+t*53)%(width*2),a=u-width*.3;
    const v=sin(i*2.4+t*6);
    const xt=trail?x-a:x+cos(s)*u*.4;
    const d=trail?Math.max(0,1-u/(width*2)):1;
    box(c,['#fffad5','#78dff0','#aebfff','#fce9d6'][i%4],xt,y+v*k*2+2*abs(cos(s))-(i%5===0?8*d*k:0),1+round(abs(sin(i))*k*2),1);
  }
}
function gull(c,x,y,i,t){
  const d=sin(t*5+i)*1.7;
  for(const s of [-1,1]){
    line(c,'#2b2054',x,y,x+2*s,y-1+d);
    line(c,'#ffdaab',x+1*s,y-1,x+2*s,y-2+d);
    box(c,'#2b2054',x+3*s,y-1+d);
  }
}

// The same horizon appears on the title, inside the cards and at sea.
export function coast(w,h,palette=0,ratio=.63,sunX=.65,scale=1){
  const p=colors[palette],horizon=round(h*ratio),sy=horizon-round(29*scale),sx=round(w*sunX);
  const sky=firmament(w,horizon,sx,sy,round(Math.min(37*scale,horizon*.31)),palette);
  const clouds=banks(w,horizon,p);
  const layers=[0,1,2].map(i=>ridge(w,Math.ceil((39-i*6)*scale),p,i));
  const water=canvas(w,h-horizon);
  wash(water,w,h-horizon,p.sea);
  const rand=rng(101),wave=Array.from({length:Math.floor(w*(h-horizon)/38)},()=>[rand()*w,rand(),rand(),rand(),rand()]);
  const sparks=Array.from({length:62},()=>[rand()*w,rand()*horizon*.68,rand()*12]);
  const swash=Array.from({length:220},()=>[rand(),rand(),rand()]);
  return (c,t,move=0,offset=0)=>{
    c.imageSmoothingEnabled=false;
    c.drawImage(sky,0,0);
    for(const [x,y,r] of sparks){
      const a=cos(r+t*1.2);
      if(a>.92)star(c,x,y,'#ffe3ae',r>10?2:1);
      else if(a>.43)box(c,'#e3bcff',x,y);
    }
    c.drawImage(clouds,-floor((t*1.55+move*.031)%w),0);
    for(let j=0;j<8;j++){
      const x=(w*.73+j*13+sin(j)*25-t*3.3-move*.045+w*100) % (w+44)-12;
      gull(c,x,horizon-(45+sin(j*4.2)*17)*scale+cos(j+t)*2,j,t);
    }
    layers.forEach((layer,i)=>{
      const scroll=round((move*(.03+.055*i)+offset*(i+1))%w);
      const y=round(horizon-layer.height*(.84-i*.17));
      c.drawImage(layer,-((scroll+w)%w),y);
    });
    c.drawImage(water.canvas,0,horizon);
    for(const [u,v,r,a,k] of wave){
      const x=(u-t*(3+r*5)-move*(.17+.37*v)+w*100)%(w+2)-1;
      const y=horizon+1+round(v*(h-horizon));
      const pulse=sin(t*1.9+11*k+v*31);
      if(pulse<-.58)continue;
      const i=v<.27?0:v<.63?1:2;
      box(c,p.foam[i+(a>.94?1:0)]+(r>.5?'88':'54'),x,y,1+r*(8+v*12)*(.65+pulse*.51),a>.9?2:1);
    }
    for(const [r,u,v] of swash){
      const y=horizon+round(r*(h-horizon)*.77);
      const x=sx+(u-.5)*(r*92+59)*scale+sin(5*r+t*1.6+v*22)*5;
      const alpha=sin(t*3+r*20+v*14);
      if(alpha<-.28+r*.75)continue;
      box(c,p.foam[v>.48?4:5],x,y,1+v*10*alpha+2);
      if(v>.94&&alpha>.7)star(c,x,y,p.sun[1]);
    }
    return horizon;
  };
}
