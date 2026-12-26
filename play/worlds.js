import {cats,spells,verbs,clamp,treats,saves} from './project.js';
import {terms} from './faculty.js';
import {find,all,btn,ico,esc,drag,canvasFor} from './ui.js';
import {line,box,canvas,glow,oval,star,letter,cat,heart,sprite,rng,cos,sin,mix,round,floor,TAU} from './art.js';
import {coast,monster,island} from './sea.js';
import {spell} from './voyage.js';

// A little paintable walk-behind scene, viewed from above the dock.
const wood='#4d2240',edge='#271632',dark='#150e27';
function pier(){
  const c=canvas(298,205),sky=coast(298,145,0,.55,.68,.7),rand=rng(163);
  const rect=(ink,x,y,w,h)=>box(c,ink,x,y,w,h);
  sky(c,1.4);island(c,85,80,.57,1,1);
  for(let i=0;i<10;i++){
    rect(edge,i*32-4,0,6,65);rect('#823749',i*32-3,0,3,65);
    rect('#fe8253',i*32,0,1,65);
    rect(edge,i*32-4,44,36,3);rect('#e76247',i*32-2,44,31,1);
    rect(wood,i*32-4,48,36,14);
  }
  for(let i=0;i<5;i++){
    const y=5+i*10;
    rect('#bc514c',0,y+54,298,2);
    rect('#2d1231',0,y+57,298,2);
  }
  rect(wood,0,62,298,143);
  for(let row=0;row<20;row++){
    const y=63+row*7;
    for(let x=-floor(rand()*47);x<298;){
      const l=round(25+rand()*55);
      rect(['#874050','#733148','#853448','#8b354b'][row%4],x,y,l-1,6);
      rect('#d85f4e',x,y,l-1,1);
      rect('#652748',x,y+6,l,1);
      for(let j=0;j<6;j++)rect(j%2?'#55203d70':'#e7795d43',x+rand()*(l-11),y+1+rand()*4,3+rand()*8,1);
      rect('#371a35',x+2,y+3,1,1);rect('#ef7958',x+2,y+4,1,1);
      x+=l;
    }
  }
  for(let j=0;j<3;j++){
    const x=j*108+14;
    rect(edge,x,3,11,65);rect('#8c3546',x+1,4,6,61);rect('#e56c4f',x+2,7,1,55);
    rect('#301329',x-1,27,13,5);rect('#ff8e5a',x+1,28,4,2);
    rect('#301329',x-2,60,15,7);rect('#ce5a49',x-1,60,12,2);
    for(let k=0;k<2;k++){
      line(c,edge,x+3,33,x+(k?28:-24),5,4);
      line(c,'#a14a4a',x+4,33,x+(k?28:-24),5,1);
    }
  }
  for(let x=0;x<298;x+=7){
    rect(edge,x,0,7,14);rect(wood,x,0,6,11);rect('#bb5447',x,9,5,2);
  }
  for(let i=0;i<217;i++){
    const h=round(13+12*sin((i%108)*Math.PI/108)),x=19+i;
    rect(edge,x,h,1,1);
    if(i%13===6){
      rect(edge,x-1,h+1,3,5);rect('#ffad4a',x-1,h+3,3,3);
      rect('#fff6a8',x,h+3,1,2);glow(c,x,h+5,12,'#ffac408c');
    }
  }
  for(const x of [37,145,214]){
    rect(edge,x,6,1,21);rect(edge,x-4,26,9,14);rect('#ffa332',x-3,28,7,10);
    rect('#fff8a0',x-2,29,4,8);rect('#ef5d32',x,28,1,10);glow(c,x,32,24,'#ff7214ad');
  }
  for(let i=0;i<5;i++){
    rect(edge,i*72,189,7,16);rect('#9f4147',i*72,190,4,15);
    rect('#cf6954',i*72,190,6,2);rect(edge,i*72,195,76,6);rect('#a6424a',i*72,195,76,2);
  }
  return c.canvas;
}
function crate(c,x,y){
  oval(c,'#32112e91',x,y+10,14,5);
  box(c,edge,x-12,y-10,25,21);box(c,'#bb5a39',x-11,y-9,23,19);
  for(let i=0;i<4;i++)box(c,'#732d3d',x-8+i*5,y-8,3,17);
  for(let s of [-1,1]){
    line(c,wood,x+8*s,y-8,x-8*s,y+8,3);
    line(c,'#ed8849',x+8*s,y-8,x-8*s,y+8,2);
    box(c,'#e87748',x+10*s-1,y-9,3,19);
    box(c,'#ffa856',x+10*s-1,y-9,1,18);
  }
  box(c,'#ffbb5b',x-11,y-9,23,2);
}
function door(c,id,open,t,y){
  const x=270;
  const light=['#ffac56','#ac8cef','#fdf4db'][id];
  box(c,edge,x-16,y-27,32,40);box(c,'#e26449',x-14,y-26,28,38);
  box(c,wood,x-12,y-24,24,36);
  box(c,dark,x-10,y-23,20,34);
  if(!open){
    box(c,'#6d2941',x-10,y-22,20,33);
    for(let i=-9;i<10;i+=5)box(c,'#ad4743',x+i,y-22,4,32);
    box(c,wood,x-10,y-18,20,13);box(c,dark,x-8,y-16,16,9);
    for(const s of [-1,1]){
      box(c,light,x+s*4-1,y-13,3,3);box(c,edge,x+s*4,y-12,1,2);
    }
    box(c,edge,x-9,y-5,5,6);box(c,'#ffc954',x-8,y-4,3,3);
  }else{
    glow(c,x,y-7,24,light+'62');
    box(c,'#a83447',x+9,y-22,9,34);
    box(c,'#ee7955',x+10,y-22,3,32);
    cat(c,x,y+8,id,t,1.32);
  }
  box(c,edge,x-17,y+11,34,3);box(c,light,x-15,y+11,30);
}
function courier(c,x,y,walk,t){
  const k={k:'#21112d',r:'#f33c47',p:'#ff995a',s:'#863449',w:'#ffdb90',b:'#2c4979',v:'#5ab1c9',a:'#fff7bd'};
  oval(c,'#2911349f',x,y,10,3);
  const flip=walk&&sin(t*24)>0;
  sprite(c,[
    '.....kkkkkkkk....',
    '....kppprrrrrk...',
    '...kprrrrrrrssk..',
    '...krsskkkkkkkkk.',
    '...ksskwawwwkkk..',
    '...kkskwwwwwkwk..',
    '....kskwwwpwkwk..',
    '.....kkpwwwwwk...',
    '....krrrrrrrk....',
    '...krkkrrrkkk....',
    '..krrkbvvbkbk....',
    '...rkkbvbbkwwk...',
    '....kbbbbbbkk....',
    '....kbbvbbbk.....',
    '....kkkkkkkk.....',
    flip?'....kwk..kwk.....':'.....kwwkwk......',
    flip?'...kkkk..kkkk....':'.....kkkkkkk.....'
  ],k,round(x)-8,round(y)-17+(flip?1:0));
  letter(c,x+6,y-7,.6);
}
const blocked=(col,row)=>(col===2&&row===1)||(col===4&&row===2)||(col===5&&row===0);
const plankX=j=>48+30*j,plankY=r=>84+43*r;
export function adventure({p,app,layout,ready,refocus,testRescue}){
  const allowed=(a,i,r)=>r>=0&&r<=2&&!blocked(i,r)&&Math.abs((a[i-1]??1)-r)<=1;
  let path=[];
  for(const r of p.walk){
    if(!allowed(path,path.length,r))break;
    path.push(r);
  }
  if(!path.length)path=[1,1];
  layout({
    css:'adventure',title:p.syllabus?'Hire a dean':'Bring a lifeguard',intro:p.syllabus?'Draw a path to the faculty cat. One rescue per heart, plus one for tenure.':'Paint a path to a cat. It saves you once, plus once for each heart along the way.',
    stage:`<div class="dock">
      <canvas id="pier" width="298" height="205" role="img" aria-label="A dock with three doors and a path between crates."></canvas>
    </div>`,
    controls:`<div class="maskKey"><i></i><span>Path</span><b></b></div>
    <div class="row walkOptions">${['High','Middle','Low'].map((label,i)=>btn('lane'+i,label,'chip')).join('')}
      ${ico('undo','undo','Step back','chip')}</div>`,
    done:'Bring cat'
  });
  const pierCanvas=find('#pier'),c=canvasFor('#pier'),base=pier();
  let pos=path.length-1,first=true;
  function update(){
    const complete=path.length===7;
    p.walk=[...path];p.cat=complete?path[6]:-1;
    find('.maskKey b').textContent=path.length+' / 7';
    for(let i=0;i<3;i++)find('[data-act=lane'+i+']').disabled=complete||!allowed(path,path.length,i);
    find('[data-act=undo]').disabled=!path.length;
    const extra=treats.filter(([i,j])=>path[i]===j).length;
    if(complete)refocus();
    ready(complete,complete?cats[p.cat]+' · '+saves(p)+(saves(p)===1?' save':' saves'):extra?'+'+extra+' extra '+(extra===1?'save':'saves'):'Pick a lit plank');
    if(complete&&!first){app.fx('catch');testRescue()}
    first=false;
  }
  update();
  function lay(col,row){
    if(col<0||col>=7||!allowed(path,col,row)||col>path.length||path[col]===row)return;
    path=path.slice(0,col);path.push(row);app.fx('draw');update();
  }
  drag(pierCanvas,(x,y,first)=>{
    const col=round((x*298-48)/30),r=round((y*205-84)/43);
    if(col===7&&path.length>=6)lay(6,r);
    else if(first||col>=path.length-1)lay(col,r);
  });
  function act(key){
    if(key==='undo'&&path.length){path.pop();update()}
    if(key.startsWith('lane'))lay(path.length,Number(key.slice(-1)));
  }
  function tick(elapsed,dt,t){
    const end=path.length-1;
    pos=app.quiet?end:Math.min(end,pos+dt*5.25);
    c.drawImage(base,0,0);
    for(let i=0;i<7;i++)for(let j=0;j<3;j++){
      const x=plankX(i),y=plankY(j);
      if(blocked(i,j)){crate(c,x,y);continue}
      if(path[i]===j){
        box(c,'#323249be',x-14,y-16,29,32);
        box(c,'#55dfc49e',x-13,y-15,27,30);
        box(c,'#99f3b9',x-13,y-15,27);
        if(path[i+1]!=null){
          line(c,'#aaffea',x,y,x+15,(y+plankY(path[i+1]))/2,2);
        }
        if(i)line(c,'#aaffea',x,y,x-15,(y+plankY(path[i-1]))/2,2);
        oval(c,'#ffe689',x,y,2);
      }else if(i===path.length&&allowed(path,i,j)){
        glow(c,x,y,23,'#ffc44185');box(c,'#ffce6e4f',x-13,y-15,27,31);
        c.strokeStyle='#ffeb98';c.setLineDash([2,2]);c.strokeRect(x-13.5,y-15.5,27,31);c.setLineDash([]);
        star(c,x,y+sin(t*4+j)*2,'#fff2a5',2);
      }else{
        for(let q=0;q<3;q++)box(c,'#ffc47742',x-2+q*3,y);
      }
    }
    for(const [i,j] of treats){
      const x=plankX(i),y=plankY(j)-9;
      if(path[i]===j){
        heart(c,x-4,y-11);
      }else{
        glow(c,x,y,15,'#ff6845d0');heart(c,x-8,y+3*sin(t*3),2);
      }
    }
    for(let j=0;j<3;j++)door(c,j,j===p.cat&&pos>=6,t,plankY(j));
    const at=floor(pos);
    const y=mix(plankY(path[at]??1),plankY(path[at+1]??path[at]??1),pos-at);
    courier(c,plankX(pos),y+5,Math.abs(pos-end)>.06,t);
    if(pos>=6){
      heart(c,245,y-16+sin(t*3)*2);
      glow(c,249,y-13,12,'#ff685378');
    }
    for(let j=0;j<15;j++){
      const x=54+j*11+sin(t+j*12)*8,y=20+sin(t*1.2+j*77)*15;
      box(c,'#ffeabc',x,y);
    }
  }
  return {tick,act,key(k,e){
    const op={ArrowUp:'lane0',ArrowRight:'lane1',ArrowDown:'lane2',ArrowLeft:'undo',Backspace:'undo'}[k];
    if(op){if(!e.repeat)act(op);return true}
  }};
}

// The garden grows out of an open book. The robot has three possible
// interpretations of a word, just like the boat's action key.
function garden(){
  const c=canvas(290,175),rand=rng(103);
  const d='#11152e';
  glow(c,152,88,90,'#ffef8844');
  for(const k of [-1,1]){
    c.save();c.translate(145,135);c.scale(k,1);
    for(let i=0;i<131;i++){
      const y=-10*sin(i*.027)-i*.033;
      const l=round(8+i*.084);
      box(c,'#170e28',i,y,1,l+8);
      box(c,'#7b2847',i,y,1,l+5);
      box(c,'#e0514b',i,y+2,1,l+1);
      box(c,'#ffab58',i,y+l,1,2);
      if(i<126){
        box(c,d,i,y-5,1,l+4);
        box(c,'#fff1b9',i,y-4,1,l+1);
        for(let j=0;j<=4;j++)box(c,['#ba7160','#d98c64','#ffc376'][j%3],i,y-2+l-2*j);
      }
      if(i<123)box(c,'#fffbb2',i,y-9,1,11);
      if(i<74)box(c,'#df855376',i,y-4);
    }
    for(let i=0;i<92;i++){
      const x=i+2,y=-16-sin(Math.PI*i/89)*12;
      box(c,'#244252',x,y,1,round(5-y-x*.12));
      box(c,'#2c866f',x,y+3,1,6);
      box(c,'#9edb6b',x,y+1,1,4);
    }
    for(let j=0;j<75;j++){
      const x=round(rand()*99),y=-19-sin(x*.036)*9+rand()*12;
      const r=1+rand()*4;
      oval(c,['#1d5e65','#238878','#62ba68','#daec75'][j%4],x,y,r,r*.74);
      if(j%4===0)box(c,'#fff7a6',x,y-r*.5,2);
    }
    c.restore();
  }
  for(const [x,y,s] of [[66,108,27],[88,93,17],[212,105,26],[235,106,22]]){
    for(let j=0;j<s;j++){
      const k=sin(j*.12)*4;
      box(c,d,x+k-3,y-j,5);
      box(c,'#9c4750',x+k-2,y-j,3);
    }
    for(let j=0;j<26;j++){
      const u=rand()*TAU,r=rand()*s*.91,v=x+cos(u)*r,z=y-s-7+sin(u)*r*.68;
      const size=s*(.18+rand()*.38);
      oval(c,d,v,z,size+1);oval(c,'#155061',v,z,size);
      oval(c,['#58c87a','#25a878','#7fe771'][j%3],v,z-3,size*.79);
      box(c,'#ccf890',v-1,z-6,3);
      if(j%6===2)oval(c,'#ff7851',v+2,z-2,2);
    }
  }
  for(let i=0;i<25;i++){
    const x=41+round(rand()*203),y=112-round(6*sin(i));
    const h=rand()*10+7;
    line(c,'#45904f',x,y,x+1,y-h);
    box(c,'#beed63',x-2,y-h*.6,3,2);
    oval(c,['#ff7765','#ffd368','#ffc8e0'][i%3],x,y-h,2);
    box(c,'#fffbc4',x,y-h);
  }
  return c.canvas;
}
function robot(c,x,y,t,active){
  const k={k:'#1c1a3d',s:'#546391',g:'#96bbca',l:'#e1f7d0',w:'#fffac2',r:'#fd8f5b',m:'#81ffc5'};
  const eye=active?'m':'w';
  const face=t%4>3.81?'...kggkkkkkkkkkkggk...':'...kggkk'+eye+eye+'kk'+eye+eye+'kkggk...';
  sprite(c,[
    '........kkk...........',
    '.......krwrk..........',
    '........krk...........',
    '.........k............',
    '....kkkkkkkkkkkkkk....',
    '...klllllllllllllgk...',
    '...klggggggggggggsk...',
    '..kkggkkkkkkkkkkggkk..',
    '.kskggkkkkkkkkkkggksk.',
    '.kgkggkkkkkkkkkkggkgk.',
    face,
    face,
    '.kskggkkkkkkkkkkggksk.',
    '..kkgsrrrrrrrrrrsgkk..',
    '...kssssssssssssssk...',
    '....kkkkkkkkkkkkkk....',
    '.......ksggggsk.......',
    '...kkkkkkkkkkkkkkkk...',
    '..klgkllggggggglkgsk..',
    '..ksgkggwkkkrgggkgsk..',
    '..kskkgggkkrrgsgkksk..',
    '..kggksgggggggsskggk..',
    '...kkkkkkkkkkkkkkkk...',
    '......ksgk..ksgk......',
    '......kgsk..kgsk......',
    '.....kggsk..ksggk.....',
    '.....kkkkk..kkkkk.....'
  ],k,x-15,y-39,1.5);
  glow(c,x-1,y-37,8,active?'#99ff9a8c':'#ff977782');
}
function demo(c,p,t,age,bg){
  c.clearRect(0,0,290,175);
  c.drawImage(bg,0,0);
  for(let i=0;i<44;i++){
    const x=145+114*sin(i*221.47+t*.12),y=66+sin(i*147.33+t*.6)*44;
    const a=sin(i+t*2.11);
    if(a>.54){glow(c,x,y,6,'#ffed8377');box(c,'#ffff9f',x,y)}
    if(a>.96)star(c,x,y,'#fffbbf');
  }
  const active=age!==null,progress=active?clamp(age/.84,0,1):0;
  const x=138,y=110-2*sin(t*2.8);
  if(active){
    spell(c,x,87,Math.min(31,17+progress*16),t,p);
    for(let i=0;i<12;i++){
      const a=i*TAU/12+t*1.16,r=23+progress*(i%4+1)*5;
      star(c,x+r*cos(a),86+r*sin(a),'#fff8b1');
    }
  }
  const float=sin(2*t)*3;
  const mx=183,my=103+float;
  if(!active||p.effect!==0){
    monster(c,mx,my,1.19,t,active&&p.effect===1);
  }else{
    if(progress<.58)monster(c,mx,my,1.19*(1-progress),t,true);
    else{glow(c,mx,my-15,15,'#ffae49cc');letter(c,mx,my-15,1.56)}
  }
  if(p.effect===2||!active){
    for(let i=0;i<3;i++){
      const y=47+9*sin(t+i*3),x=87+i*55;
      const a=p.effect===2?progress:0;
      letter(c,mix(x,118+17*i,a),mix(y,66+i%2*5,a),1);
    }
  }
  robot(c,x,y,t,active);
  if(!active)star(c,x-1,y-45+sin(t*4),'#ffed93',1);
}
export function inform({p,app,layout,ready,refocus}){
  let cast=null,elapsed=0;
  const names=p.syllabus?terms.map(t=>t.power):verbs;
  layout({
    css:'inform',title:'Invent a verb',intro:p.syllabus?'Cite, Redact or Reply all? Pick a rule, name your power and test it at sea.':'Name your power. Pick its rule, then press your new button at sea.',
    stage:`<div class="garden"><canvas width="290" height="175" aria-hidden="true"></canvas></div>`,
    controls:`<label class="field">To <input id="verb" value="${esc(p.word)}" maxlength="14" placeholder="A new verb" autocomplete="off" dir="auto"> is to</label>
      <div class="rules">${spells.map((s,i)=>btn('spell'+i,s.toLowerCase(),'chip')).join('')}</div>`,
    done:'Teach it'
  });
  const field=find('#verb'),c=canvasFor('.garden canvas'),bg=garden();
  function update(){
    cast=null;p.word=field.value.trim();
    all('.rules button').forEach((b,i)=>b.setAttribute('aria-pressed',p.effect===i));
    ready(false,p.word?'Press “'+p.word+'”':'Give the verb a name');
  }
  update();field.oninput=update;
  return {act(key){
    if(key.startsWith('spell')){
      const j=Number(key.slice(-1));
      if(names.includes(field.value))field.value=names[j];
      p.effect=j;refocus();update();
    }
    if(key==='test'&&p.word){
      cast=elapsed;
      ready(true,'“'+p.word+'” works!');
    }
  },tick(now,dt,t){
    elapsed=now;
    if(c.canvas.clientWidth)demo(c,p,t,cast===null?null:app.quiet?1:elapsed-cast,bg);
  }};
}
