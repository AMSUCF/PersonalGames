import {turns,clamp,ports,winds,build} from './project.js';
import {find,btn,ico,icon,esc,drag,canvasFor,all} from './ui.js';
import {line,box,glow,star,seal,points,sprite,cos,sin,mix,round,floor,TAU} from './art.js';
import {coast,boat,island,foam} from './sea.js';
import {airtime,castTime,waves} from './crossing.js';
import {geometry} from './voyage.js';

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
export function logo({p,app,layout,ready,tryMove}){
  const adjust=(key,label)=>`<div class="stepper">
    ${ico(key+'-','minus','Decrease '+label)}
    <output id="${key}" aria-label="${label}"></output>
    ${ico(key+'+','plus','Increase '+label)}
  </div>`;
  layout({
    css:'logo',title:'Draw a spell',intro:'Repeat a square to 360°. Smaller turns make more squares and a longer spell.',
    stage:`<canvas id="flower" width="300" height="260" aria-hidden="true"></canvas>`,
    controls:`<div class="procedure">
      <div><span>TURN</span>${adjust('turn','turn angle')}</div>
      <div><span>REPEAT</span>${adjust('repeat','squares')}</div>
      <div class="code">[ SQUARE &nbsp; RT <span id="angle"></span> ]</div>
      <div class="loop"><i></i></div>
    </div><div class="row">${btn('run',icon('play')+'Run to 360°','chip')}${btn('clear','Start with one','quiet')}</div>`,
    done:'Keep seal'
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
    ready(full===p.repeat,full===p.repeat?'360° · '+castTime(p).toFixed(1)+' s of magic':p.turn*p.repeat+'° · '+(full-p.repeat)+' more '+(full-p.repeat===1?'square':'squares'));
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
    if(p.repeat===goal())tryMove('spell');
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
    for(let j=0;j<3;j++)island(c,round(w*(j+.5)/3),y+8,.79,j,1.5,p.syllabus);
  }else{
    island(c,round(w*.62),y+10,1.15,id,2,p.syllabus);
    boat(c,round(w*.22),y+20,1.1,1,p);
    foam(c,41,y+19,21,0,1);
  }
  monochrome(c);
}
export function hypercard({p,app,layout,ready}){
  const shores=ports(p);
  layout({
    css:'hypercard',title:'Pick a port',intro:p.syllabus?'Address the final email. Link a campus stop to set the speed of the semester.':'Address the letter. Link to a port to set the current for the whole game.',
    stage:`<section class="mac">
      <div class="mac-title"><i></i><b id="cardTitle"></b><i></i></div>
      <div class="mac-body">
        <canvas width="300" height="135" aria-hidden="true"></canvas>
        <div class="hotspots">${shores.map((s,i)=>btn('card'+i,esc(s)+'<b>'+winds[i]+'</b>')).join('')}</div>
        <div class="postscript" hidden><span></span>${btn('map',icon('back')+'Map')}</div>
      </div><div class="mac-page"></div>
    </section>`,
    controls:`<label class="field">For <input type="text" value="${esc(p.to)}" id="addressee" maxlength="24" autocomplete="off" placeholder="Name or nickname" dir="auto"></label>`,
    done:'Link card'
  });
  const field=find('#addressee'),c=canvasFor('.mac canvas');
  function update(){
    p.to=field.value.trim();
    const chosen=p.shore!==-1;
    find('.postscript span').textContent='For '+(p.to||'…');
    const seconds=Math.round(waves(build(p)).at(-1).at+2.87);
    ready(chosen&&p.to,chosen?(p.to?winds[p.shore]+' · '+seconds+' s crossing':'Write a name'):'Choose a card');
  }
  function turn(){
    const chosen=p.shore!==-1;
    find('#cardTitle').textContent=chosen?shores[p.shore]:'The Unread Sea';
    find('.mac-page').textContent=chosen?'go to card "'+shores[p.shore]+'"':'on mouseUp …';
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

export function flash({p,app,layout,ready,tryMove}){
  layout({
    css:'flash',title:'Shape the jump',intro:'Drag the gold keyframe on the sea. Try Skim, then Spring, to feel the difference.',
    controls:`<div class="keyframe"><div>Height <b id="height"></b></div><div>Peak <b id="peak"></b></div></div>
      <div class="timeline"><i></i><b></b><span></span></div>
      <div class="row">${btn('low','Skim','chip')}${btn('float','Float','chip')}${btn('spring','Spring','chip')}</div>`,
    done:'Set jump'
  });
  const el=find('#tween'),{x0,waterY,rate}=geometry(build(p),el.width,el.height,true);
  function update(arc,apex){
    p.arc=clamp(round(arc),20,100);p.apex=clamp(round(apex),30,70);
    find('#height').textContent=p.arc+' px';
    find('#peak').textContent=p.apex+'%';
    find('.timeline b').style.left=p.apex+'%';
    const match=p.arc===58&&p.apex===45?'low':p.arc===82&&p.apex===50?'float':p.arc===99&&p.apex===32?'spring':'';
    all('.flash .chip').forEach(b=>b.setAttribute('aria-pressed',match===b.dataset.act));
    el.setAttribute('aria-description','Height '+p.arc+' pixels. Peak '+p.apex+' percent. Minimum height 55.');
    ready(p.arc>=55,p.arc>=55?'Jump lasts '+airtime+' s':'Lift to 55 px');
  }
  update(p.arc,p.apex);
  drag(el,(x,v,first)=>{
    update(waterY-v*el.height,(x*el.width-x0)/(rate*airtime)*100);
    if(first)app.fx('draw');
  },()=>tryMove('jump'));
  return {act(key){
    const preset={low:[58,45],float:[82,50],spring:[99,32]}[key];
    if(preset){update(...preset);tryMove('jump')}
  },key(k){
    const d={ArrowLeft:[0,-2],ArrowRight:[0,2],ArrowUp:[5,0],ArrowDown:[-5,0]}[k];
    if(d){update(p.arc+d[0],p.apex+d[1]);return true}
  }};
}
