import {skies,palettes,sprites,clamp,setPixel} from './project.js';
import {find,all,btn,ico,icon,esc,drag,canvasFor} from './ui.js';
import {box,pixel,sin,round,floor} from './art.js';

export function twine({p,app,layout,ready}){
  layout({
    css:'twine',title:'Branch the story',intro:'Follow a [[link]] to read an ending. Use the pencil to rewrite it.',
    stage:`<div class="passages">
      <div class="rootNode">
        ${btn('edit0',`<b>${icon('mail')} Arrival ${icon('edit')}</b><span id="prompt"></span>`,'passage')}
        <div class="links">${btn('link0','')+btn('link1','')}</div>
      </div>
      <svg class="threads" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M200 0 V12 C200 40 96 14 96 52 V60"/><path d="M200 0 V12 C200 40 304 14 304 52 V60"/>
      </svg>
      <div class="leaves">${[0,1].map(i=>btn('edit'+(i+1),`<b><span id="name${i}"></span>${icon('edit')}</b><span id="response${i}"></span>`,'passage')).join('')}</div>
    </div>`,
    controls:`<div class="readPath" role="status"></div>
      <div class="row">${btn('write',icon('edit')+'Edit story','chip')}${btn('return',icon('back')+'Start passage','chip','hidden')}</div>`,
    done:'Keep story'
  });
  const reader=find('.readPath');
  function render(){
    find('#prompt').textContent=p.question;
    p.choices.forEach(([label,content],i)=>{
      find('#name'+i).textContent=label;
      find('#response'+i).textContent=content;
      find('[data-act=link'+i+']').textContent='[['+label+']]';
    });
    follow(-1);
  }
  function follow(selected){
    find('[data-act=return]').hidden=selected<0;
    all('.leaves button').forEach((b,i)=>b.classList.toggle('followed',selected===i));
    all('.threads path').forEach((path,i)=>path.classList.toggle('on',selected===i));
    all('.links button').forEach((b,i)=>b.setAttribute('aria-pressed',selected===i));
    reader.innerHTML=`<b>For ${esc(p.to)},</b><p dir="auto">${esc(selected<0?p.question:p.choices[selected][1])}</p>`;
    ready(selected>=0,selected>=0?'A path to the ending':'Follow one link');
  }
  function write(n){
    const input=(id,label,value,max)=>`<label>${label}${max>24?
      `<textarea id="${id}" dir="auto" rows="3" maxlength="${max}">${esc(value)}</textarea>`:
      `<input id="${id}" dir="auto" maxlength="${max}" value="${esc(value)}" autocomplete="off">`}</label>`;
    app.dialog('Write the ending',`<div class="write">
      ${input('question','Opening question',p.question,68)}
      ${p.choices.map(([link,body],i)=>`<fieldset><legend>Passage ${i+1}</legend>
        ${input('label'+i,'Link text',link,24)}${input('body'+i,'Reply',body,140)}</fieldset>`).join('')}
      <p class="validation" role="status"></p>
      ${btn('save',icon('check')+'Update map','primary')}
    </div>`,key=>{
      if(key!=='save')return;
      const value=id=>find('#'+id).value.trim().replace(/[\r\n]+/g,' ');
      const question=value('question');
      const choices=[0,1].map(i=>[value('label'+i),value('body'+i)]);
      if(!question||choices.some(a=>a.some(v=>!v))){
        find('.validation').textContent='Fill in the question, both links and both replies.';
        return;
      }
      if(choices[0][0]===choices[1][0]){
        find('.validation').textContent='Use different names for the two links.';return;
      }
      p.question=question;p.choices=choices;
      find('#panel').close();render();app.fx('turn');
    });
    const el=find(n?'#body'+(n-1):'#question');
    el.focus();el.select();
  }
  render();
  return {act(key){
    if(key==='write')write(0);
    if(key.startsWith('edit'))write(Number(key.slice(-1)));
    if(key.startsWith('link')){app.fx('turn');follow(Number(key.slice(-1)))}
    if(key==='return')follow(-1);
  }};
}

// The editor and the tiny room both use the same 8 bytes. Step through a
// 16 × 16 tile map, with exactly the three colours chosen for the room.
const roomMap=[
  '................','.........*......','..*..........*..','......*.........',
  '................','..t..t....tt..t.','.tt..t..t..t..t.','################',
  '####..::#..::::#','##o..:::::..:::#','##..::##::....o#','##o.::...::....#',
  '##...o...:::.o.#','#####......:.###',':::::#########::','::::::::::::::::'
];
const components={
  t:'183c187e3cff1818','#':'ffffefbbfffdb7ff',o:'003c7e667e3c1800',':':'0000440000110000',
  '*':'0010187e18100000',boat:'101e10103078ff7e',heart:'0066ffff7e3c1800'
};
function scene(c,p,pos,t,found){
  const [ink,pink,gold]=palettes[p.palette];
  box(c,ink,0,0,128,128);
  const d=(x,y,ch,color=pink)=>pixel(c,components[ch],x*8,y*8,color);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const ch=roomMap[y][x];
    if(ch==='*'&&sin(t+x*y)<-.6)box(c,gold,x*8+4,y*8+4);
    else if(ch!=='.')d(x,y,ch===':'&&sin(t+x*.9)>0?'*':ch,ch==='*'?gold:pink);
  }
  for(let x=0;x<16;x++)for(let y=0;y<16;y++){
    if(!canWalk(x,y)&&roomMap[y][x]==='#'){
      box(c,pink,x*8,y*8,8,8);
      if(y===7){box(c,gold,x*8,y*8,8,1);box(c,ink,x*8+1,y*8+3,2)}
    }
  }
  pixel(c,'1c38707070723c18',75,9,gold,3);
  // Cabin built from tiles, a cat by the door, small boat offshore.
  for(let i=0;i<5;i++)box(c,pink,6+i*3,47-i*3,34-i*6,3);
  box(c,pink,10,50,26,7);box(c,ink,20,51,5,5);
  for(let j=0;j<2;j++)box(c,gold,13+j*16,51,3,3);
  d(12,12,'boat',gold);
  if(!found){d(12,10,'heart',sin(t*4)>0?gold:pink)}
  else pixel(c,p.pixels,96,86,gold);
  if(pos[0]===12&&pos[1]===12)return;
  pixel(c,p.pixels,pos[0]*8,pos[1]*8+round(sin(t*5)*.7),gold);
}
function canWalk(x,y){
  return x>=0&&y>=8&&x<16&&y<=13&&!['#','o'].includes(roomMap[y][x]);
}
function route(from,x,y){
  const seen=new Set(),queue=[[from]];
  while(queue.length){
    const path=queue.shift(),[a,b]=path[path.length-1];
    if(a===x&&b===y)return path.slice(1);
    if(seen.has(a+','+b))continue;
    seen.add(a+','+b);
    for(const [i,j] of [[1,0],[0,-1],[-1,0],[0,1]]){
      if(canWalk(a+i,b+j))queue.push([...path,[a+i,b+j]]);
    }
  }
  return [];
}

export function bitsy({p,app,layout,ready}){
  layout({
    css:'bitsy',title:'Draw yourself',intro:'Paint your character. Tap the boat or walk there with the arrow keys to raise your flag.',
    stage:`<div class="bitPair"><div><b>8 × 8</b>
      <canvas id="paint" width="160" height="160" tabindex="0" role="application" aria-label="Pixel grid. Move with arrows, toggle a pixel with Space."></canvas>
      </div><div><b>16 × 16</b><canvas id="tiny" width="128" height="128" tabindex="0" role="application" aria-label="Walk to the boat. Use arrow keys or the Board button."></canvas>
      </div></div>`,
    controls:`<div class="row presets">${sprites.map((s,i)=>btn('sprite'+i,`<canvas width="8" height="8"></canvas>`,'chip',`aria-label="Use ${['squid','cat','heart','lantern'][i]} drawing"`)).join('')}
       ${ico('undo','undo','Undo drawing','chip')}${btn('clear','Clear','chip')}</div>
      <div class="row palette">${palettes.map(([a,b,c],i)=>btn('color'+i,`<i style="--a:${a};--b:${b};--c:${c}"></i>${skies[i]}`,'chip')).join('')}</div>
      <div class="row boardRow">${btn('board',icon('arrow')+'Board','cream small')}</div>`,
    done:'Raise flag'
  });
  const el=find('#paint'),c=canvasFor('#paint'),tiny=canvasFor('#tiny'),undo=[];
  let pos=[3,12],queue=[],ink=false,u=3,v=3,found=false,timer=0;
  const empty=()=>p.pixels==='0000000000000000';
  function update(){
    all('.palette button').forEach((b,i)=>b.setAttribute('aria-pressed',p.palette===i));
    all('.presets canvas').forEach((el,i)=>{
      pixel(el.getContext('2d'),sprites[i],0,0,palettes[p.palette][2]);
    });
    const colors=palettes[p.palette],pair=find('.bitPair');
    pair.style.setProperty('--col',colors[1]);pair.style.setProperty('--shine',colors[2]);
    find('[data-act=undo]').disabled=!undo.length;
    find('[data-act=board]').disabled=found||empty()||queue.length>0;
    find('[data-act=clear]').disabled=empty();
    ready(found&&!empty(),empty()?'Draw at least one pixel':found?'All aboard!':'Walk to the boat');
  }
  function store(){undo.push(p.pixels);if(undo.length>45)undo.shift()}
  function filled(x,y){return !!(parseInt(p.pixels.slice(y*2,y*2+2),16)&(128>>x))}
  function touch(x,y,first){
    if(first){store();ink=!filled(x,y)}
    u=x;v=y;
    if(filled(x,y)===ink)return;
    p.pixels=setPixel(p.pixels,x,y,ink);app.fx('draw');update();
  }
  drag(el,(x,y,first)=>touch(clamp(floor(x*8),0,7),clamp(floor(y*8),0,7),first));
  function step(x,y){
    if(!canWalk(x,y)||empty())return;
    pos=[x,y];app.fx('tap');
    if(x===12&&y===12){found=true;app.fx('catch')}
    update();
  }
  function travel(x,y){
    if(empty())return;
    queue=route(pos,x,y);
    if(queue.length&&app.quiet){queue=[];step(x,y)}
    update();
  }
  drag(tiny.canvas,(x,y,first)=>{
    if(!first)return;
    const a=floor(x*16),b=floor(y*16);
    if(a>=10&&a<=13&&b>=9&&b<=13)travel(12,12);
    else if(canWalk(a,b))travel(a,b);
  });
  function tick(elapsed,dt,t){
    if(queue.length){
      timer-=dt;
      if(timer<=0){timer=.11;step(...queue.shift())}
    }
    const [bg,color,gold]=palettes[p.palette];
    box(c,bg,0,0,160,160);pixel(c,p.pixels,0,0,gold,20);
    for(let j=0;j<=8;j++){
      box(c,color,20*j,0,1,160);box(c,color,0,20*j,160);
    }
    if(el.matches(':focus-visible')){
      c.strokeStyle=color;c.lineWidth=4;c.strokeRect(20*u+2,20*v+2,16,16);
    }
    scene(tiny,p,pos,t,found);
  }
  update();
  return {tick,act(key){
    if(key==='clear'){store();p.pixels='0000000000000000'}
    if(key==='undo'&&undo.length)p.pixels=undo.pop();
    if(key.startsWith('sprite')){store();p.pixels=sprites[Number(key.slice(-1))]}
    if(key.startsWith('color'))p.palette=Number(key.slice(-1));
    if(key==='board')travel(12,12);
    update();
  },key(k,e){
    const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0],ArrowLeft:[-1,0]}[k];
    if(e.target===el){
      if(k===' '){touch(u,v,true);return true}
      if(delta){u=clamp(u+delta[0],0,7);v=clamp(v+delta[1],0,7);return true}
    }
    if(delta){queue=[];step(pos[0]+delta[0],pos[1]+delta[1]);return true}
  }};
}
