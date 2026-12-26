import {build,encode,spared,goals,port} from './project.js';
import {all,find,esc,icon,btn} from './ui.js';
import {star,seal,box,glow,heart,letter,sin,cos,round} from './art.js';
import {coast,island,boat,foam} from './sea.js';
import {canCross} from './crossing.js';
import {publicGame} from './shell.js';
import {downloadGame} from './pack.js';

function deliver(app,project){
  let editable=true;
  const value=()=>publicGame+'#game='+encode(project,editable);
  app.dialog('Who gets the tools?',`<div class="delivery">
    <p>Send the game on its own, or let the next person change it.</p>
    <div class="forms">
      ${btn('open',icon('edit')+'Game + tools','chip')}
      ${btn('sealed',icon('controller')+'Game only','chip')}
    </div>
    <p class="included"></p>
    <label class="sr" for="giftURL">Shareable game link</label>
    <input type="text" readonly class="deliveryLink" id="giftURL" spellcheck="false">
    <p class="muted">Anyone with the link or file can read the included text. Changes you make later stay on this device.</p>
    <div class="deliveryActions">
      ${btn('copy',icon('share')+'Copy link','primary')}
      ${btn('download',icon('download')+'Save HTML','secondary')}
    </div>
    <div class="receipt" role="status"></div>
  </div>`,async key=>{
    const address=find('#giftURL'),receipt=find('.receipt');
    if(key==='open'||key==='sealed'){
      editable=key==='open';update();
    }else if(key==='copy'){
      const gameURL=value();
      try{
        await navigator.clipboard.writeText(gameURL);
        if(address.value===gameURL)receipt.textContent='Copied. Paste your link into a message.';
      }catch{
        address.focus();address.select();address.setSelectionRange(0,address.value.length);
        receipt.textContent='The whole link is selected. Use Copy to save it.';
      }
    }else if(key==='download'){
      const download=find('[data-act=download]'),buttons=all('.forms button');
      download.disabled=true;buttons.forEach(b=>b.disabled=true);
      receipt.textContent='Packing the game and its artwork…';
      try{
        await downloadGame(project,editable);
        receipt.textContent='Open the HTML file in a browser to play offline.';
      }catch{
        receipt.textContent='The game files didn’t load. Reconnect and try again, or use Copy link.';
      }finally{
        download.disabled=false;buttons.forEach(b=>b.disabled=false);
      }
    }
  });
  const input=find('#giftURL');
  input.addEventListener('click',()=>input.select());
  function update(){
    find('[data-act=open]').setAttribute('aria-pressed',editable);
    find('[data-act=sealed]').setAttribute('aria-pressed',!editable);
    find('.included').textContent=editable?'Remix the game here, or import the saved HTML into Twine 2 to edit the three ending passages.':'Plays the crossing and both endings. No built-in editor.';
    input.value=value();find('.receipt').textContent='';
  }
  update();
}

function keepsake(c,w,h,p){
  const tall=w/h<1.05;
  const k=Math.min(1.46,w/(tall?228:399),h/(tall?410:227));
  const sky=coast(w,h,p.palette,tall?.73:.675,tall?.28:.638,k);
  return (t,look)=>{
    const shore=sky(c,t,.02*t,look.x*1.64);
    const float=sin(t*2.5);
    const x=w*(tall?.4:.661),y=shore+34*k+float*1.7;
    island(c,w*(tall?.842:.874),shore+4,k*(tall?.8:1.15),p.shore,t,p.syllabus);
    foam(c,x-14*k,y+3*k,30*k,t,k);
    boat(c,x,y,k*(tall?1.36:1.56),t,p,float*.08);
    foam(c,x+32*k,y+7*k,17*k,t,k,false);
    for(let i=0;i<6;i++){
      const a=t*.17+i*.6;
      const d=(t*.136+i*.39)%1;
      const u=x+k*(cos(a)*64+sin(i*85)*12),v=y-24*k-95*k*d;
      c.globalAlpha=sin(d*Math.PI);
      star(c,u-5,v-2,'#fff3a9',1);
      if(i%2===1)heart(c,u,v,1);
      c.globalAlpha=1;
    }
    // Fly a stamped envelope through the sky.
    const ux=w*(tall?.51:.704),uy=h*(tall?.57:.362)+5*sin(t*1.48);
    const size=k*(tall?.68:1);
    c.save();c.translate(round(ux),round(uy));c.rotate(-.16+.06*cos(t*1.5));
    c.scale(size,size);
    glow(c,0,0,60,'#ff964aaa');
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        const length=17-j*4;
        for(let q=0;q<length;q++){
          const v=-5+6*j-q*(.24+.31*sin(t*4+j*.4));
          const u=s*(26+q);
          box(c,'#642744',u,v-1,1,7);
          box(c,'#f6976a',u,v,1,5);
          box(c,'#fff8d8',u,v,1,3);
        }
      }
    }
    letter(c,-1,-1,3.45);
    seal(c,16,-11,5,p,'#d65156');
    star(c,24,-16+sin(t*4),'#ffffcc',2);star(c,-21,13,'#fffbea',1);
    c.restore();
  };
}

export function edition(app,{give=false,remix=false}){
  const project=app.save.project,p=build(project);
  const possible=canCross(p);
  app.tools(-1,8);
  all('.rail button').forEach((b,i)=>{
    if(i===7||spared(p,i))b.classList.add('done');
    else b.classList.add('eaten');
  });
  app.view.innerHTML=`<div class="voyage-intro finish">
    <div class="brief">
      <div class="kicker">${remix?'Your remix':p.kept||p.ownSea?'Your game is ready':'Agent edition'}</div>
      <h1 dir="auto">${p.kept||p.ownSea?'For '+esc(p.to):'Inbox Zero'}</h1>
      <p>${esc(port(p))} &nbsp;·&nbsp; ${goals[p.goal]}</p>
      <div class="setout">
        ${btn('play',icon('controller')+'Play game','primary')}
        ${possible?btn('give',icon('share')+'Give game','secondary'):btn('fix','Fix crossing','secondary')}
      </div>
      <div class="edit-row">
        ${btn('sea',icon('controller')+'Edit sea','chip')}
        ${btn('edit',icon('edit')+'Change rules','chip')}
        ${app.canUndo?btn('undo',icon('undo')+'Undo','chip'):''}
      </div>
      <p class="edit-note">${possible?'Choose a tool above to change what it made.':'Too many giants for this jump. Edit your waves or raise the jump before gifting.'}</p>
    </div>
    <div class="bottom-note">${app.watch(414,'What survives?')}</div>
  </div>`;
  return {background:(c,w,h)=>keepsake(c,w,h,p),enter(){
    if(give&&possible)deliver(app,project);
  },act(key){
    if(key==='play')app.show('gift',{project,made:true});
    if(key==='give'&&possible)deliver(app,project);
    if(key==='sea'||key==='fix')app.show('chart');
    if(key==='edit')app.show('spare');
    if(key==='undo')app.undo();
  }};
}
