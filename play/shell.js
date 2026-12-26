import {validate,copy,fresh,decode,tools,clamp} from './project.js';
import {find,btn,ico,icon,esc,toolNav,local,effects} from './ui.js';

const game=find('#game'),world=find('#world'),bar=find('#bar'),view=find('#view'),panel=find('#panel');
export const publicGame='https://anastasiasalter.net/PersonalGames/play.html';
const filmURL=location.protocol==='file:'||window.offlineGame?new URL('film.html',publicGame).href:'film.html';
const audio=effects();
export const sounds=()=>ico('sound',audio.on?'on':'off',audio.on?'Mute sound effects':'Enable sound effects');
export const watch=(time=0,label='Watch film')=>`<a class="control watch" href="${filmURL}${time?'#t='+time:''}" target="_blank" rel="noopener">${icon('play')}${esc(label)}</a>`;
function logo(){
  const name=icon('heart')+'<span>Personal Games?</span>';
  if(window.playOnly)return `<a href="${publicGame}" class="brand" target="_blank" rel="noopener">${name}</a>`;
  return btn('home',name,'brand','aria-label="Personal Games? Return to the game title"');
}
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
let toastTimer;
function announce(message){
  clearTimeout(toastTimer);
  find('#announce').textContent=message;
  toastTimer=setTimeout(()=>{find('#announce').textContent=''},3000);
}
function read(){
  const save=local('v1');
  if(save?.project&&Number.isInteger(save.next)&&save.next>=0&&save.next<=8){
    const project=validate(save.project,save.next<7);
    const wave=Number.isInteger(save.wave)?clamp(save.wave,0,project.course.length-1):0;
    return {project,next:save.next,wave};
  }
}
function dialog(title,content,onAct){
  panel.innerHTML=`<header><h2 id="panelTitle">${esc(title)}</h2>${ico('dismiss','close','Close')}</header><div class="dialogBody">${content}</div>`;
  panel.setAttribute('aria-labelledby','panelTitle');
  panel.onclick=e=>{
    const button=e.target.closest('[data-act]');
    if(button&&!button.disabled){
      audio.play();
      if(button.dataset.act==='dismiss')panel.close();
      else onAct?.(button.dataset.act,button);
    }
    if(e.target===panel){
      const r=panel.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
    }
  };
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
}
function size(){
  const r=game.getBoundingClientRect(),ratio=r.width/r.height;
  const h=Math.round(ratio<1.05?Math.min(660,Math.max(400,230/ratio)):Math.max(245,Math.min(330,488/ratio)));
  world.height=h;world.width=Math.round(h*ratio);
  return [world.getContext('2d'),world.width,h];
}
function loadGift(){
  const data=window.giftGame||location.hash.match(/^#game=(.*)$/)?.[1];
  return data?{...decode(data),sample:!!window.sampleGame}:null;
}

export function run(routes){
  let save=window.playOnly?null:read(),screen={},section,config,scene,elapsed=0,last=0,revisions=[],settings={step:local('comfort')?.step===true,hints:local('comfort')?.hints!==false};
  const look={x:0,y:0},aim={x:0,y:0};
  const app={
    view,world,dialog,announce,watch,settings,wave:save?.wave||0,
    get save(){return save},get quiet(){return reduce.matches},
    get gift(){return config},get section(){return section},
    fx:audio.play,show,
    bar(content='',right=''){
      bar.innerHTML=logo()+content+`<div class="actions">${right}${sounds()}</div>`;
    },
    persist(project,next){
      save={project:copy(project),next,wave:app.wave};
      if(!local('v1',save))announce('Storage unavailable. Keep this tab open while you work.');
    },
    start(p,remix=false){
      const begin=()=>{
        panel.close();revisions=[];app.wave=0;
        app.persist(p||fresh(),remix?8:0);
        if(location.hash.startsWith('#game='))window.history.replaceState(null,'',location.pathname+location.search);
        if(remix)show('edition',{remix:true});
        else show('chart');
      };
      if(!save)return begin();
      dialog(remix?'Remix this game?':'Start again?',
        '<p>This will replace the project saved on this device. You can keep your current project instead.</p><div class="stack">'+
        btn('yes',remix?'Make a remix':'Start fresh','primary')+btn('dismiss','Keep my project','chip')+'</div>',
        key=>{if(key==='yes')begin()});
    },
    finish(i,p,returnTo){
      if(save?.next>i||save?.next===7&&i===7){
        revisions.push(copy(save));if(revisions.length>12)revisions.shift();
      }
      app.persist(p,Math.max(save?.next||0,i+1));
      audio.play('stamp');
      if(returnTo)show(returnTo);
      else app.resume();
    },
    resume(){
      if(!save){app.start();return}
      if(save.next===0||save.next===7)show('chart');
      else if(save.next<7)show('tool',{i:save.next});
      else show('edition');
    },
    undo(){
      if(!revisions.length)return;
      const old=revisions.pop();
      app.wave=old.wave;app.persist(old.project,old.next);
      app.resume();
      announce('Last edit undone');
    },
    get canUndo(){return !!revisions.length},
    tools(i,limit=save?.next||0){
      app.bar(`<nav class="rail" aria-label="Tools">${toolNav(i,limit)}</nav>`,ico('menu','menu','Game menu'));
    },
    about
  };
  function about(){
    dialog('Reply Tomorrow',`<p>A playable essay by <strong>Anastasia Salter</strong>, University of Central Florida, for MLA 2027.</p>
      <p>Salter made <cite>The Unread Sea</cite>, the original inbox game, during the <a href="https://anastasiasalter.net/unmaking/workshop/" target="_blank" rel="noopener">critical making workshop</a> she and Emily K. Johnson led at the University of Virginia.</p>
      <p>It’s fall 2027. You teach the humanities, do research and serve on far too many committees. Jump for an email to answer it. Each reply sends something different over the horizon.</p>
      <p>Make your own semester for a colleague. Seven tools will shape it. Give it to the coding agent and see what happens to the people in your inbox.</p>
      <p>These are tiny interpretations of the tools. The coding agent is a local simulation. Nothing you write is sent to an AI service.</p>
      <p class="muted">Made with a coding agent. Artwork drawn in code. Pixelify Sans and Silkscreen are used under the SIL Open Font License.</p>
      <div class="stack">${watch(0,'Watch Personal Games? · 8:00')}<a href="${filmURL}#citations" target="_blank" rel="noopener">Books, projects and quotations ${icon('next')}</a></div>`);
  }
  function menu(){
    const chapter={inspect:337,spare:434,edition:414}[section]??tools[screen.index]?.[3];
    dialog('Your crossing',`<p>Each finished tool saves on this device. Return to a tool to change what it made.</p>
      <div class="stack">${btn('dismiss','Keep making','primary')}${chapter!=null?watch(chapter,'Watch this part of the film'):watch()}
      ${save&&section!=='chart'?btn('chart','Edit the sea','chip'):''}
      ${save?.next===8&&section!=='agent'?btn('revisit','Replay the agent sequence','chip'):''}
      ${btn('title','Return to title','chip')}${btn('about','About this project','chip')}</div>`,
      key=>{if(key==='chart')show('chart');if(key==='title')show('home');if(key==='about')about();if(key==='revisit')show('agent')});
  }
  function resize(){
    const [c,w,h]=size();c.imageSmoothingEnabled=false;
    scene=screen.background?.(c,w,h);screen.resize?.();
    draw(0);
  }
  function draw(dt){
    const t=reduce.matches?0:elapsed;
    scene?.(t,look);
    screen.tick?.(elapsed,dt,t);
  }
  function frame(now){
    requestAnimationFrame(frame);
    if(panel.open||document.hidden){last=now;return}
    if(now-last<(screen.fast?12:30))return;
    const dt=Math.min(.08,(now-last)/1000);last=now;
    elapsed+=dt;
    look.x+=(aim.x-look.x)*.06;look.y+=(aim.y-look.y)*.06;
    draw(dt);
  }
  function show(name,options={}){
    if(!routes[name])throw Error('Unknown game screen '+name);
    screen.leave?.();
    if(panel.open)panel.close();
    clearTimeout(toastTimer);find('#announce').textContent='';
    if(section&&!reduce.matches&&!options.instant){
      const curtain=find('#curtain');
      curtain.className='';void curtain.offsetHeight;curtain.className='wipe';
    }
    section=name;view.className=name;view.innerHTML='';bar.innerHTML='';bar.hidden=false;
    game.dataset.section=name;window.scrollTo(0,0);
    game.removeAttribute('style');
    screen=routes[name](app,options)||{};
    view.tabIndex=-1;view.focus({preventScroll:true});
    elapsed=0;last=performance.now();resize();
    screen.enter?.();
  }
  function dispatch(key,button){
    switch(key){
      case 'sound':
        audio.toggle();
        button.outerHTML=sounds();find('[data-act=sound]')?.focus({preventScroll:true});return;
      case 'menu':menu();return;
      case 'home':
        if(section!=='home'){
          if(location.hash.startsWith('#game='))window.history.replaceState(null,'',location.pathname+location.search);
          show('home');
        }
        return;
      case 'about':about();return;
    }
    if(key.startsWith('tool-')){
      const i=Number(key.slice(5));
      if(!save||i>save.next||i===screen.index)return;
      if(i===7)show(save.next>7?'spare':'agent');
      else show('tool',{i,returnTo:save.next===8?'edition':null});
      return;
    }
    screen.act?.(key,button);
  }
  function boot(){
    try{
      config=loadGift();
    }catch(e){
      if(!routes.home)throw e;
      config=null;show('home');
      dialog('This link is incomplete','<p>The saved game could not be opened. Try copying the whole link, or make a new game here.</p>');
      return;
    }
    if(config)show('gift',config);
    else show('home');
  }
  game.addEventListener('click',e=>{
    const button=e.target.closest('[data-act]');
    if(!button||button.disabled||panel.open)return;
    if(button.dataset.act!=='sound')audio.play('tap');
    dispatch(button.dataset.act,button);
  });
  document.addEventListener('pointerdown',audio.activate,{passive:true});
  document.addEventListener('pointermove',e=>{
    if(reduce.matches)return;
    aim.x=clamp(2*e.clientX/innerWidth-1,-1,1);
    aim.y=clamp(2*e.clientY/innerHeight-1,-1,1);
  },{passive:true});
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||panel.open)return;
    audio.activate();
    if(e.target.matches('input,textarea,select,[contenteditable]')&&e.key!=='Escape')return;
    if((e.key==='Enter'||e.key===' ')&&e.target.closest('button,a'))return;
    if(screen.key?.(e.key,e)){e.preventDefault();return}
    if(e.key==='Escape'&&screen.index!=null)menu();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)screen.hide?.();last=performance.now()});
  window.addEventListener('hashchange',boot);
  new ResizeObserver(resize).observe(game);
  boot();requestAnimationFrame(frame);
}
