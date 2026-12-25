import {tools,copy,validate} from './project.js';
import {find,pad,go} from './ui.js';
import {box,canvas,glow,rng,sin,cos,star,wash,floor} from './art.js';
import {logo,hypercard,flash} from './early.js';
import {adventure,inform} from './worlds.js';
import {twine,bitsy} from './stories.js';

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
export function tool(app,{i,returnTo}){
  const [name,year]=tools[i],p=copy(app.save.project);
  app.tools(i);
  let ok=false;
  const ui={
    app,p,
    layout({title,intro,stage,controls,done,css}){
      app.view.innerHTML=`<section class="desk ${css}" style="--accent:${colors[i][0]}">
        <header class="briefing">
          <div class="byline"><span>${pad(i+1)} / 08</span>${name} · ${year}</div>
          <h1>${title}</h1><p>${intro}</p>
        </header>
        <div class="work">${stage}</div>
        <div class="instruments">
          ${controls}
          <div class="next-step">${go(done,'done',true)}<span class="status" role="status"></span></div>
        </div>
      </section>`;
    },
    ready(done,message=''){
      const next=find('[data-act=done]'),status=find('.status');
      ok=!!done;next.disabled=!ok;status.classList.toggle('achieved',ok);
      status.textContent=message;
    }
  };
  const editor=lessons[i](ui);
  function act(key,button){
    if(key==='done'){
      if(!ok)return;
      editor.save?.();
      p.kept|=1<<i;
      app.finish(i,validate(p,true),returnTo);
    }else editor.act?.(key,button);
  }
  function key(k,e){
    if(editor.key?.(k,e))return true;
    if(k==='Enter'&&ok&&!e.repeat){act('done');return true}
  }
  return {index:i,background:(c,w,h)=>room(i,c,w,h),...editor,act,key};
}
