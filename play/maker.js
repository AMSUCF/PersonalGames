import {tools,copy,validate,build} from './project.js';
import {find,pad,go} from './ui.js';
import {box,canvas,glow,rng,sin,cos,star,wash,floor} from './art.js';
import {logo,hypercard,flash} from './early.js';
import {adventure,inform} from './worlds.js';
import {twine,bitsy} from './stories.js';
import {field,rehearsal} from './testbed.js';

const lessons=[logo,hypercard,flash,adventure,inform,twine,bitsy];
const colors=[
  ['#8affd5','#192f47','#0c1627','#153847','#091123'],
  ['#ffdb87','#30234d','#2a2448','#633859','#17132f'],
  ['#ffa6c4','#281443','#2d1748','#7346aa','#150e2b'],
  ['#ffc879','#261a35','#2e162d','#82414b','#18122a'],
  ['#aaffa4','#142738','#142330','#246062','#0e1226'],
  ['#b3c9ff','#231f50','#151431','#443f8a','#171031'],
  ['#ffacb4','#331636','#221738','#6f2e60','#190e31'],
  ['#9fe6fc','#17162e','#131529','#2c4060','#0c0d21']
];
// A new space for each tool. Draw the slow light and texture once.
export function room(i,c,w,h){
  const [light,top,mid,halo,bottom]=colors[i];
  const bg=canvas(w,h),r=rng(594+i);
  const x=w*(w>h*1.05?.7:.5),y=h*(w>h*1.05?.48:.39);
  wash(bg,w,h,[top,mid,bottom]);
  glow(bg,x,y,Math.max(h*.63,w*.44),halo);
  for(let j=0;j<w*h*.019;j++)box(bg,r()<.5?'#ffe2ff07':'#0b0a210a',w*r(),h*r());
  if(i===0||i===2||i===5||i===7){
    const spacing=i===0?12:10;
    for(let u=0;u<w;u+=spacing)for(let v=0;v<h;v+=spacing){
      if(w>h*1.05)bg.globalAlpha=Math.min(1,Math.max(0,(u/w-.22)*3.4));
      if(i===5)box(bg,light+'39',u,v);
      else{
        box(bg,light+'0c',u,v,spacing);
        box(bg,light+'0c',u,v,1,spacing);
      }
    }
  }
  const dust=Array.from({length:floor(w*h/1300)},()=>[r()*w,r()*h,r()*10]);
  return (t,look)=>{
    c.drawImage(bg.canvas,0,0);
    for(const [px,py,q] of dust){
      const u=px+look.x*q*.35+sin(t*.39+q)*3;
      const v=py+look.y*q*.35+cos(t*.41+q)*3;
      if(q>9.42&&sin(t*2+q*9)>.35)star(c,u,v,light+'88');
      else box(c,light+(q>8.6?'88':'33'),u,v);
    }
  };
}
// Don't give a new hull the player's future cat, flag, recipient or word.
// A draft shows the current edit immediately, even before the Keep button.
export function workInProgress(project,reached,i=-1){
  const p=build(project);p.goal=project.goal;
  if(i===0){p.turn=project.turn;p.repeat=project.repeat;p.locked=p.turn*p.repeat!==360}
  if(i===1)p.to=project.to;
  if(i===2){p.arc=project.arc;p.apex=project.apex}
  if(i===3)p.cat=project.cat;
  if(i===4)p.word=project.word;
  if(i===6)p.pixels=project.pixels;
  if(reached<=0&&i<0)p.noPower=true;
  if(reached<=1&&i!==1)p.to='';
  if(reached<=3&&i!==3)p.cat=-1;
  if(reached<=4&&i!==4){p.effect=1;p.word='Shield'}
  if(reached<=6&&i!==6)p.pixels='0000000000000000';
  return p;
}

export function tool(app,{i,returnTo}){
  const [name,year]=tools[i],p=copy(app.save.project);
  p.kept|=1<<i;
  app.tools(i);
  let ok=false,panel,editor;
  const reached=app.save.next;
  let focus=true,testing=false;
  function reset(){
    if(!panel)return;
    const game=workInProgress(p,reached,i);
    // Keep the same obstacle (and its author's words) in view as each
    // new mechanic arrives. Only move if a tool needs a different target.
    let n=focus?app.wave:panel.wave;
    const target=i===2&&game.course.includes('b')?/b/:i===4&&p.effect===2?/m/:
      (i===0||i===2||i===3||i===4)?/[sb]/:null;
    if(focus&&target&&!target.test(game.course[n])&&game.course.search(target)>=0)n=game.course.search(target);
    panel.ready(game,n);
    focus=false;
  }
  const ui={
    app,p,
    layout({title,intro,stage='',controls,done,css}){
      app.view.innerHTML=`<section class="bench ${css}" style="--accent:${colors[i][0]}">
        <header class="briefing">
          <div class="byline"><span>${pad(i+1)} / 08</span>${name} · ${year}</div>
          <h1>${title}</h1><p>${intro}</p>
        </header>
        <div class="sheet">
          ${stage?`<div class="work">${stage}</div>`:''}
          <div class="instruments">${controls}</div>
        </div>
        ${i===5?'<div class="readPath" aria-label="Your arrival letter"></div>':field(build(p),i===2)}
        <div class="next-step"><span class="status" role="status"></span>${go(done,'done',true)}</div>
      </section>`;
      if(i!==5)panel=rehearsal(app,{onCast(){
        if(i!==4)return;
        testing=true;editor.act('test');testing=false;
      }});
    },
    ready(done,message=''){
      const next=find('[data-act=done]'),status=find('.status');
      ok=!!done;next.disabled=!ok;status.classList.toggle('achieved',ok);
      status.textContent=message;
      if(!testing)reset();
    },
    refocus(){focus=true},
    tryMove(move){panel.play(move)}
  };
  editor=lessons[i](ui);
  function act(key,button){
    if(key==='done'){
      if(!ok)return;
      editor.save?.();
      app.finish(i,validate(p,true),returnTo);
    }else if(!panel?.act(key))editor.act?.(key,button);
  }
  function key(k,e){
    if(editor.key?.(k,e)||panel?.key(k,e))return true;
    if(k==='Enter'&&ok&&!e.repeat){act('done');return true}
  }
  return {index:i,background:(c,w,h)=>room(i,c,w,h),...editor,act,key,
    tick(now,dt,t){editor.tick?.(now,dt,t);panel?.tick(now,dt,t)}};
}
