import {turns,clamp,shores} from './project.js';
import {find,btn,ico,icon,esc,drag,canvasFor,all} from './ui.js';
import {line,box,glow,oval,star,seal,points,sprite,cos,sin,mix,round,floor,TAU} from './art.js';
import {coast,boat,island,monster,foam} from './sea.js';
import {airtime,height} from './crossing.js';

function turtle(c,x,y,a){
  c.save();c.translate(round(x),round(y));c.rotate(a+Math.PI/2);
  sprite(c,[
    '.......kkk.......',
    '......klllk......',
    '.....kmlmlmk.....',
    '..kk.kmlmlmk.kk..',
    '.klmkkmlllkkkmlk.',
    '.kmmgggggggggmmk.',
    '..kkglwwlllggkk..',
    '...kglmmmmmggk...',
    '...kgmmlllmmgk...',
    '...kggmlwlmggk...',
    '...kggmlllmggk...',
    '...kkggmmmggkk...',
    '..kmmkgggggkmmk..',
    '..kmkkgglggkkmk..',
    '..kk..kkgkk..kk..',
    '.......kgk.......',
    '........k........'
  ],{k:'#092a34',g:'#1b9486',l:'#caff76',w:'#ffffbd',m:'#64ec9b'},-8,-8);
  c.restore();
}
export function logo({p,app,layout,ready}){
  const adjust=(key,label)=>`<div class="stepper">
    ${ico(key+'-','minus','Decrease '+label)}
    <output id="${key}" aria-label="${label}"></output>
    ${ico(key+'+','plus','Increase '+label)}
  </div>`;
  layout({
    css:'logo',title:'Draw a seal',intro:'Turn a square into a flower. Repeat until the turtle has turned 360°.',
    stage:`<canvas id="flower" width="300" height="260" aria-hidden="true"></canvas>`,
    controls:`<div class="procedure">
      <div><span>TURN</span>${adjust('turn','turn angle')}</div>
      <div><span>REPEAT</span>${adjust('repeat','squares')}</div>
      <div class="code">[ SQUARE &nbsp; RT <span id="angle"></span> ]</div>
      <div class="loop"><i></i></div>
    </div><div class="row">${btn('run',icon('play')+'Run to 360°','chip')}${btn('clear','Start with one','quiet')}</div>`,
    done:'Stamp it'
  });
  const c=canvasFor('#flower');
  let drawn=0,path=[],target,flash=0,rest=0;
  const goal=()=>360/p.turn;
  function update(){
    const full=goal();
    p.repeat=clamp(p.repeat,1,full);
    find('#turn').value=p.turn+'°';
    find('#angle').textContent=p.turn;
    find('#repeat').value=p.repeat;
    find('[data-act="repeat-"]').disabled=p.repeat<=1;
    find('[data-act="repeat+"]').disabled=p.repeat>=full;
    find('[data-act=run]').disabled=p.repeat===full;
    find('.loop i').style.width=100*p.repeat/full+'%';
    find('[data-act=clear]').disabled=p.repeat===1;
    path=points(p.turn,p.repeat,70);
    target=path.length-1;
    if(app.quiet)drawn=target;
    else drawn=Math.min(target,drawn);
    rest=0;flash=0;
    ready(full===p.repeat,full===p.repeat?'360° · Seal complete':p.turn*p.repeat+'° · '+(full-p.repeat)+' more '+(full-p.repeat===1?'square':'squares'));
  }
  update();
  function act(key){
    if(key.startsWith('turn')){
      const j=turns.indexOf(p.turn)+(key==='turn+'?1:-1);
      p.turn=turns[(j+turns.length)%turns.length];
      drawn=0;
    }else if(key==='repeat-')p.repeat--;
    else if(key==='repeat+')p.repeat++;
    else if(key==='run')p.repeat=goal();
    else if(key==='clear'){p.repeat=1;drawn=0}
    else return;
    app.fx('draw');update();
  }
  function tick(elapsed,dt,t){
    const x=150,y=130;
    c.clearRect(0,0,300,260);
    glow(c,x,y,130,'#44f5c331');
    const before=drawn;
    drawn=Math.min(target,drawn+dt*Math.max(19,7*(target-drawn)));
    if(before<target&&drawn===target&&p.repeat===goal()){
      flash=1;app.fx('catch');
    }
    flash=Math.max(0,flash-1.28*dt);
    if(drawn===target)rest+=dt;
    for(let j=0;j<120;j++){
      const a=j*TAU/120;
      const on=j<120*p.turn*drawn/1440;
      const r=j%5===0?116:113;
      line(c,on?'#ffda82':'#70d8c359',x+110*cos(a),y+110*sin(a),x+r*cos(a),y+r*sin(a));
    }
    c.save();
    c.translate(x,y);
    const glowUp=target===drawn&&p.repeat===goal();
    if(glowUp)c.rotate(.045*sin(t*.91)*Math.min(1,rest));
    seal(c,0,0,99,{turn:p.turn,repeat:goal()},'#72efea20');
    const n=floor(drawn);
    c.beginPath();c.moveTo(0,0);
    for(let i=1;i<=n;i++)c.lineTo(...path[i]);
    const [u,v]=path[n],dest=path[n+1]||[70,-70];
    const tx=mix(u,dest[0],drawn-n),ty=mix(v,dest[1],drawn-n);
    c.lineTo(tx,ty);
    c.lineJoin='round';c.lineCap='round';
    c.lineWidth=4;c.strokeStyle=glowUp?'#ffd87323':'#00ffd226';c.stroke();
    c.lineWidth=1.25;c.strokeStyle=glowUp?'#ffe695':'#81ffdf';c.stroke();
    for(let j=0;j<n;j+=4){
      const [u,v]=path[j+2];
      if(j+2>drawn)break;
      if(glowUp)star(c,u,v,'#ffffba',1);
      else box(c,'#ecffee',u-1,v-1,3,3);
    }
    c.restore();
    if(flash>0){
      for(let j=0;j<26;j++){
        const r=100+(1-flash)*(10+18*(j%4)),a=j/26*TAU;
        c.globalAlpha=flash;
        star(c,x+cos(a)*r,y+sin(a)*r,'#ffffbe',1+j%2);
      }
      c.globalAlpha=1;
    }
    const theta=drawn===target?p.turn*p.repeat*TAU/360-TAU/8:Math.atan2(dest[1]-v,dest[0]-u);
    glow(c,x+tx,y+ty,23,'#59ffd3a1');
    turtle(c,x+tx,y+ty,theta+.05*sin(t*3));
  }
  return {act,tick,key(k){
    const op={ArrowDown:'repeat-',ArrowUp:'repeat+',ArrowLeft:'turn-',ArrowRight:'turn+',' ':'run'}[k];
    if(op){act(op);return true}
  }};
}

// A tiny one-bit Mac paint surface. Four shades come from a 4x4 dither.
function monochrome(c){
  const {width:w,height:h}=c.canvas;
  const img=c.getImageData(0,0,w,h),a=img.data;
  const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const n=4*(y*w+x),l=a[n]*.26+a[n+1]*.56+a[n+2]*.18;
    const light=l>28+bayer[(y%4)*4+x%4]*11.25;
    a[n]=light?255:31;a[n+1]=light?249:23;a[n+2]=light?218:45;
  }
  c.putImageData(img,0,0);
}
function cardScene(c,id,p){
  const w=c.canvas.width,h=c.canvas.height;
  const sea=coast(w,h,0,.72,.7,.6);
  const y=sea(c,.9);
  if(id<0){
    for(let j=0;j<3;j++)island(c,round(w*(j+.5)/3),y+8,.79,j,1.5);
  }else{
    island(c,round(w*.62),y+10,1.15,id,2);
    boat(c,round(w*.22),y+20,1.1,1,p);
    foam(c,41,y+19,21,0,1);
  }
  monochrome(c);
}
export function hypercard({p,app,layout,ready}){
  layout({
    css:'hypercard',title:'Link the cards',intro:'Address the letter, then tap a port to link its card.',
    stage:`<section class="mac">
      <div class="mac-title"><i></i><b id="cardTitle"></b><i></i></div>
      <div class="mac-body">
        <canvas width="300" height="135" aria-hidden="true"></canvas>
        <div class="hotspots">${shores.map((s,i)=>btn('card'+i,esc(s))).join('')}</div>
        <div class="postscript" hidden><span></span>${btn('map',icon('back')+'Map')}</div>
      </div><div class="mac-page"></div>
    </section>`,
    controls:`<label class="field">For <input type="text" value="${esc(p.to)}" id="addressee" maxlength="24" autocomplete="off" placeholder="Name or nickname" dir="auto"></label>
    <div class="handler">on mouseUp<br>&nbsp;&nbsp;go to card <b></b><br>end mouseUp</div>`,
    done:'Keep card'
  });
  const field=find('#addressee'),c=canvasFor('.mac canvas');
  function update(){
    p.to=field.value.trim();
    const chosen=p.shore!==-1;
    find('.postscript span').textContent='For '+(p.to||'…');
    find('.handler b').textContent=chosen?'"'+shores[p.shore]+'"':'…';
    ready(chosen&&p.to,chosen?(p.to?'Bound for '+shores[p.shore]:'Write a name'):'Pick a port');
  }
  function turn(){
    const chosen=p.shore!==-1;
    find('#cardTitle').textContent=chosen?shores[p.shore]:'The Unread Sea';
    find('.mac-page').textContent='Card '+(2+p.shore)+' of 4';
    find('.hotspots').hidden=chosen;
    find('.postscript').hidden=!chosen;
    cardScene(c,p.shore,p);
    update();
  }
  field.oninput=update;
  turn();
  return {act(key){
    if(key==='map')p.shore=-1;
    else if(key.startsWith('card'))p.shore=Number(key.slice(-1));
    else return;
    turn();app.fx('turn');
    if(!app.quiet)find('.mac-body').animate([{opacity:0,transform:'translateX(25px)'},{opacity:1,transform:'none'}],{duration:235});
  }};
}

export function flash({p,app,layout,ready}){
  layout({
    css:'flash',title:'Make it jump',intro:'Drag the gold keyframe above the line. Flash fills in the motion between frames.',
    stage:`<div class="reel">
      <canvas width="312" height="184" id="tween" tabindex="0" role="application" aria-label="Jump editor. Move the keyframe with the arrow keys."></canvas>
      <div class="timeline"><i></i><b></b><span></span></div>
    </div>`,
    controls:`<div class="keyframe"><div>Height <b id="height"></b></div><div>Peak <b id="peak"></b></div></div>
    <div class="row">${btn('low','Skim','chip')}${btn('float','Float','chip')}${btn('spring','Spring','chip')}</div>`,
    done:'Set jump'
  });
  const el=find('#tween'),c=canvasFor('#tween'),w=312,h=184,x0=32,dx=w-64,y=144;
  const sky=coast(w,h,1,.707,.71,.72),scrub=find('.timeline i');
  let holding=false,time=0;
  function update(arc,apex){
    p.arc=clamp(round(arc),20,100);p.apex=clamp(round(apex),30,70);
    find('#height').textContent=p.arc+' px';
    find('#peak').textContent=p.apex+'%';
    find('.timeline b').style.left=p.apex+'%';
    const match=p.arc===58&&p.apex===45?'low':p.arc===82&&p.apex===50?'float':p.arc===99&&p.apex===32?'spring':'';
    all('.flash .chip').forEach(b=>b.setAttribute('aria-pressed',match===b.dataset.act));
    el.setAttribute('aria-description','Height '+p.arc+' pixels. Peak '+p.apex+' percent. Minimum height 55.');
    ready(p.arc>=55,p.arc>=55?'Ready for takeoff':'Lift to 55 px');
  }
  update(p.arc,p.apex);
  drag(el,(x,v,first)=>{
    holding=true;update(y-v*h,(x*w-x0)/dx*100);
    if(first)app.fx('draw');
  },()=>{holding=false;time=0;app.fx('jump')});
  function tick(elapsed,dt,t){
    if(!holding)time+=dt;
    const u=holding||app.quiet?p.apex*.01:clamp((time%2.7-.42)/airtime,0,1);
    scrub.style.width=u*100+'%';
    sky(c,t);
    for(let i=0;i<w;i+=5)box(c,p.arc>=55?'#9dffcc':'#ffc5dd',i,y-55,3,1);
    const x=x0+dx*u;
    monster(c,x0+dx*.5,y+2,1.28,t,p.arc>=55);
    for(let i=0;i<=32;i++){
      const a=i/32,v=y-height(p.arc,p.apex,a*airtime);
      if(i%8===0){
        c.globalAlpha=.21;boat(c,x0+dx*a,v,.85,t,p);c.globalAlpha=1;
      }
      oval(c,'#301942',x0+dx*a,v,1.7);
      box(c,i%4?'#fff8db':'#f083bc',x0+dx*a-1,v-1,2,2);
    }
    const v=y-height(p.arc,p.apex,u*airtime);
    oval(c,'#120c3a61',x,y+3,20,3);
    if(u===0||u===1)foam(c,x,y+1,15,t);
    boat(c,x,v,.96,t,p,(u===0||u===1)?0:(u-.5)*.6);
    const px=x0+dx*p.apex*.01,py=y-p.arc;
    glow(c,px,py,25,'#ffb135a6');
    for(const sign of [-1,1]){
      const d=13+sign*Math.max(0,sin(t*4));
      for(let j=-3;j<=3;j++)box(c,'#fffce3',px+j,py+sign*(d+3-Math.abs(j)),1,2);
    }
    c.save();c.translate(round(px),round(py));c.rotate(Math.PI/4);
    box(c,'#341238',-8,-8,16,16);box(c,'#ffbb45',-6,-6,12,12);
    box(c,'#ffffa9',-4,-4,8,8);c.restore();
    star(c,px,py,'#ffb351');
  }
  return {tick,act(key){
    const preset={low:[58,45],float:[82,50],spring:[99,32]}[key];
    if(preset){update(...preset);time=.32;app.fx('jump')}
  },key(k){
    const d={ArrowLeft:[0,-2],ArrowRight:[0,2],ArrowUp:[5,0],ArrowDown:[-5,0]}[k];
    if(d){update(p.arc+d[0],p.apex+d[1]);return true}
  }};
}
