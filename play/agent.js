import {build,spared,allTools,copy,stock,clamp,tools,goals,shores,cats,skies} from './project.js';
import {btn,mark,go,esc,icon,find,all,canvasFor} from './ui.js';
import {box,oval,line,glow,seal,letter,cat,pixel,star,heart,sin,cos,round,mix,TAU} from './art.js';
import {island,boat,monster,foam,coast} from './sea.js';
import {height,airtime,probe,bounds,contact} from './crossing.js';
import {room} from './maker.js';

const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const accent=['#9fffe1','#fff0a0','#ff91c8','#ffb077','#98f488','#b6baff','#ff82a3'];
function artifact(c,i,p,t){
  const col=accent[i];
  box(c,'#0b0927',-17,-16,35,33);box(c,'#0b0927',-15,-18,31,37);
  box(c,col,-16,-15,33,31);box(c,col,-14,-17,29,35);
  box(c,'#181336',-15,-14,31,29);box(c,'#181336',-13,-16,27,33);
  switch(i){
    case 0:seal(c,0,0,11,p,col,t*.26);break;
    case 1:
      box(c,col,-10,-8,17,13);box(c,'#191735',-9,-7,15,11);
      box(c,col,-7,-5,18,13);box(c,'#191735',-6,-2,16,9);
      star(c,2,2,col);break;
    case 2:
      for(let j=0;j<=20;j+=2)box(c,col,j-10,6-.14*height(p.arc,p.apex,j*airtime/20));
      star(c,p.apex*.2-10,6-.14*p.arc,col,2);break;
    case 3:cat(c,-2,9,p.cat,t,1.3);break;
    case 4:
      for(const s of [-1,1]){
        box(c,col,s===1?1:-11,-7,11,14);box(c,col,s===1?1:-7,7,7,2);
        for(let n=0;n<3;n++)box(c,'#157050',s===1?3:-9,n*3-4,7);
      }
      break;
    case 5:
      line(c,col,0,-5,0,0);line(c,col,-8,0,8,0);
      for(const s of [-1,1]){
        line(c,col,8*s,0,8*s,5);
        box(c,col,8*s-3,4,7,6);
      }
      box(c,col,-4,-10,9,7);break;
    case 6:pixel(c,p.pixels,-8,-8,col,2);break;
  }
}

// Pull each artifact through the same event horizon. The circular motion
// accelerates as the radius falls, then reverses into the agent's draft.
function consume(c,p,t,age,draft){
  const x=176,y=137;
  const pull=ease((age-.13)/2.08);
  const eject=ease((age-2.38)/1.22);
  const surge=Math.max(0,sin(Math.PI*ease((age-1.9)/1.37)));
  const colors=['#953cff','#876fff','#75d1ff','#ff739f','#ffcc84'];
  c.clearRect(0,0,352,274);
  glow(c,x,y,147,'#4745a189');
  glow(c,x,y,82+36*surge,'#2fe6fe72');
  const spin=t*.4+pull*3;
  c.save();c.translate(x,y);c.rotate(-.28);
  for(let j=0;j<20;j++){
    const r=31+5*j;
    c.strokeStyle=colors[j%5]+'40';c.lineWidth=j%3===0?1.5:.76;
    const a=spin+j*15.34;
    c.beginPath();c.ellipse(0,0,r,r*.754,.07*j,a,a+2.21);c.stroke();
  }
  for(let i=0;i<420;i++){
    const d=(i*.611+10000-t*.073-pull*.63)%1;
    const a=spin+i*419+d*3.52;
    const r=29+(120+18*sin(i*5))*d*d;
    const u=r*cos(a),v=r*sin(a)*.714;
    box(c,colors[i%5]+(i%4?'98':'ef'),u,v,1+i%3,1);
    if(i%37===0)star(c,u,v,'#fff5ba');
  }
  const ring=52+13*pull-7*eject+sin(t*3)*2;
  oval(c,'#a5d9ff',0,0,ring,ring);oval(c,'#675ce2',0,0,ring-2);
  oval(c,'#07061c',0,0,ring-4);
  for(let i=0;i<70;i++){
    c.beginPath();
    const a=i*714.442+spin*(i%2===0?3:2);
    const r=49+(i%13)*3+pull*9;
    c.ellipse(0,0,r,r*(i%2?.247:.279),.02,a,a+1.71);
    c.strokeStyle=colors[i%5]+'bf';c.lineWidth=i%6===1?2:1;c.stroke();
  }
  c.restore();
  c.save();c.translate(x,y);
  if(eject<.76){
    c.globalAlpha=1-ease(eject/.76);
    const r=1-pull*.9;
    c.scale(r,r);
    boat(c,1,14+3*sin(2*t),1.48,t,p,.07*sin(2.24*t));
    c.globalAlpha=1;
  }
  c.restore();
  if(eject>0){
    c.save();c.translate(x,y);c.scale(eject,eject);
    for(let j=0;j<9;j++){
      const a=j/9*TAU-t*.23;
      const r=104+8*sin(j+t);
      c.save();c.translate(r*cos(a)*1.11,r*sin(a)*.93);c.rotate(.18*sin(j+t));
      if(j%3===1)monster(c,0,9,1.19,t+j);
      else letter(c,0,0,1.91,1);
      c.restore();
    }
    boat(c,0,19+2*sin(t*2.8),1.94,t,draft,.046*sin(t*3));
    c.restore();
  }
  for(let i=0;i<7;i++){
    const d=ease((age-i*.19)/1.22);
    if(d>=1)continue;
    const a=-1.57+i/7*TAU+t*.092+d*2.85;
    const r=(111+sin(t*1.38+i)*5)*(1-d);
    c.save();c.translate(round(x+r*1.23*cos(a)),round(y+r*.94*sin(a)));
    const k=(1-d)*1.06;
    c.scale(k,k);c.rotate(-d*1.25);
    glow(c,0,0,32,accent[i]+'42');artifact(c,i,p,t);c.restore();
  }
  if(surge){
    glow(c,x,y,140*surge,'#f3e2ffb5');
    star(c,x,y,'#fff8c9',round(surge*31));
    box(c,'#ffffdf',x-surge*78,y,156*surge,2);
  }
}

function heading(){return '<div class="byline"><span>08 / 08</span> Agentic coding · 2025</div>'}
const setRail=(n=0,kept=allTools)=>{
  all('.rail button').slice(0,7).forEach((button,i)=>{
    const gone=i<n||!(kept&(1<<i));
    button.classList.toggle('eaten',gone);
    button.classList.toggle('done',!gone);
  });
};
export function agent(app,{resume}){
  app.tools(7);
  const p=app.save.project,draft=stock();
  app.view.innerHTML=`<section class="desk intake">
    <header class="briefing">${heading()}<h1>One prompt</h1>
      <blockquote>“Make me a game about evading ocean monsters.”</blockquote>
    </header>
    <div class="work"><canvas width="352" height="274" aria-hidden="true"></canvas></div>
    <div class="instruments">
      <ol class="cycles">${['Read','Write','Run','Check'].map(w=>`<li>${w}</li>`).join('')}</ol>
      <p class="activity" role="status"></p>
      <div class="row">${go('Run agent','invoke')}${btn('skip','Skip animation','chip','hidden')}
        ${btn('try',icon('controller')+'Try draft','primary','hidden')}
        ${btn('inspect','Inspect it','chip','hidden')}</div>
      <span class="local-label">Simulated locally · no AI service</span>
    </div></section>`;
  const c=canvasFor('.work canvas'),words=all('.cycles li');
  let at=0,began=null,phase=-2;
  const prompts=[
    'You made a game for '+p.to+'. Hand it to the agent.',
    'Reading seven tools and a letter…',
    'Writing a rule for every message…',
    'Running a game called Inbox Zero…',
    probe(draft.hull).filter(r=>r.hit!==r.expected).length+' collision tests failed.',
    'The agent replaced your letter with a score. Now you have to clear the inbox.'
  ];
  function setPhase(n){
    if(phase===n)return;
    phase=n;
    setRail(n<0?0:n===0?1:n===1?4:7);
    words.forEach((li,i)=>{
      li.classList.toggle('running',i===n);li.classList.toggle('passed',n>i);
    });
    find('.intake .activity').textContent=prompts[n+1];
    find('.briefing h1').textContent=n===4?'Inbox Zero':'One prompt';
    find('.briefing blockquote').textContent=n===4?'“Catch every letter. Leave nothing unread.”':'“Make me a game about evading ocean monsters.”';
    find('[data-act=invoke]').hidden=n>=0;
    find('[data-act=skip]').hidden=n<0||n>=4;
    find('[data-act=try]').hidden=find('[data-act=inspect]').hidden=n<4;
    if(n>=0&&!resume)app.fx(['turn','draw','splash','stamp','catch'][n]);
  }
  if(resume)began=-5;
  setPhase(resume?4:-1);
  function act(key){
    if(key==='invoke')began=at-(app.quiet?5:0);
    if(key==='skip')began=at-5;
    if(key==='try')app.show('gift',{project:draft,trial:true});
    if(key==='inspect')app.show('inspect');
  }
  return {index:7,act,background:(c,w,h)=>room(7,c,w,h),tick(now,dt,t){
    at=now;
    const age=began===null?-1:now-began;
    setPhase(age<0?-1:age<.94?0:age<2.17?1:age<3.35?2:age<4.32?3:4);
    consume(c,p,t,age,draft);
  }};
}

function diagram(c,t,p,probeTest,fit){
  const {x:time,y:rise}=probeTest;
  const u=123,x=round(u+time*145),surface=103,v=surface-rise;
  const a=bounds(false),b=bounds(true);
  // In the simulation the contact test operates on the sum of the two
  // widths and heights. Show the boat and squid's contributions separately.
  const half=mix(a.time,b.time,fit)*145-11,depth=mix(a.rise,b.rise,fit)-18;
  const ink=probeTest.hit?'#ff6285':'#70f3cb';
  box(c,'#0b0e27',0,0,288,144);
  for(let i=0;i<288;i+=8)box(c,'#98b1ff13',i,0,1,144);
  for(let j=0;j<144;j+=8)box(c,'#98b1ff13',0,j,288,1);
  for(let j=0;j<7;j++){
    for(let i=0;i<288;i+=3){
      const y=surface+j*7+3*sin(i*.11-t*2.1+j)+sin(i*.25+t*4);
      box(c,j%2?'#1b2145':'#13183e',i,y,3,9);
      if(i%13>6)box(c,j%2?'#273463':'#454470',i,y,3);
    }
  }
  for(const x0 of [u,x]){
    line(c,'#c4bdff42',x0,3,x0,144);
    glow(c,x0,surface-15,52,ink+'28');
  }
  boat(c,u,v,1,t,p);
  monster(c,x,surface+2,1.18,t);
  function frame(x,y,w,h){
    const X=round(x),Y=round(y),W=round(w),H=round(h);
    box(c,ink+'24',X,Y,W,H);
    c.strokeStyle=ink;c.lineWidth=1;c.strokeRect(X+.5,Y+.5,W,H);
    for(const h of [0,H])for(const w of [0,W])box(c,'#fdf4ce',X+w-1,Y+h-1,3,3);
  }
  frame(u-half,v-13,2*half,13+depth);
  frame(x-11,surface-18,22,18);
  if(probeTest.hit!==probeTest.expected){
    const left=Math.max(u-half,x-11),right=Math.min(u+half,x+11);
    const top=Math.max(v-13,surface-18),bottom=Math.min(v+depth,surface);
    box(c,'#ff718265',left,top,Math.max(0,right-left),Math.max(0,bottom-top));
  }
  const limit=half;
  line(c,'#8896c9',u-limit,19,u+limit,19);
  for(const s of [-1,1])line(c,ink,u+s*limit,16,u+s*limit,22);
  for(let i=0;i<34;i++)box(c,'#a9b5dc70',7+8*i,131,1,i%5?3:6);
}

export function inspect(app,{report,revision}){
  app.tools(7);
  const p=copy(revision||app.save.project);
  if(!revision){p.kept=0;p.goal=2;p.hull=false}
  const played=report?`You caught ${report.caught} of ${report.max} letters and took ${report.hits} ${report.hits===1?'hit':'hits'}. `:'';
  const boatDraft=build(p),miss=report?.miss;
  let sample=0,fit=Number(p.hull);
  app.view.innerHTML=`<section class="desk debugger">
    <header class="briefing">${heading()}<h1>Was that<br> a hit?</h1>
      <p>${played}The agent counts a hit when these boxes touch. Try shrinking the boat’s box.</p>
    </header>
    <div class="work">
      <div class="scope"><div class="readout"><span>Collision test</span><strong></strong></div>
        <canvas width="288" height="144" aria-hidden="true"></canvas>
        <div class="testStrip">${[miss?'Your hit':'Beside','Above','Direct hit'].map((text,i)=>btn('case'+i,`<i></i>${text}`)).join('')}</div>
      </div>
      <p class="result" role="status"></p>
    </div>
    <div class="instruments">
      <div class="testScore" role="status"></div>
      <div class="row">${btn('fit','','chip')}</div>
      <div class="next-step">${go('Choose rules','rules')}${btn('retry','Replay draft','quiet',revision?'hidden':'')}</div>
    </div></section>`;
  const c=canvasFor('.scope canvas');
  let checks;
  function update(){
    checks=probe(p.hull);
    // The first probe can replay the frame in which this player lost a
    // life. Only the collision rule changes between the two runs.
    if(miss){
      const {x,y}=miss;
      checks[0]={x,y,expected:contact(x,y,true),hit:contact(x,y,p.hull)};
    }
    find('.readout span').textContent=miss&&sample===0?'Your run · '+(miss.at-miss.x).toFixed(2)+' s':'Collision test';
    const n=checks.filter(r=>r.hit===r.expected).length;
    const pass=n===checks.length,trial=checks[sample];
    find('.testScore').innerHTML=`<b>${n} / 3</b> tests passed`;
    find('.testScore').classList.toggle('green',pass);
    find('.scope').classList.toggle('clear',!trial.hit);
    find('.readout strong').textContent=trial.hit?'Hit':'Clear';
    find('.result').textContent=trial.expected?'The boat and monster overlap. A real hit.':
      trial.hit?'Your hull is clear. The boxes overlap.':'The boxes are apart. The boat is safe.';
    all('.testStrip button').forEach((b,j)=>{
      b.classList.toggle('pass',checks[j].hit===checks[j].expected);
      b.setAttribute('aria-pressed',sample===j);
    });
    find('[data-act=fit]').innerHTML=p.hull?icon('undo')+'Restore agent’s box':icon('full')+'Shrink it & retest';
    setRail(0,p.kept);
  }
  update();
  return {index:7,background:(c,w,h)=>room(7,c,w,h),act(key){
    if(key==='fit'){p.hull=!p.hull;app.fx(p.hull?'catch':'draw');update()}
    if(key.startsWith('case')){sample=Number(key.slice(-1));update()}
    if(key==='rules')app.show('spare',{draft:p,report});
    if(key==='retry')app.show('gift',{project:stock(),trial:true});
  },tick(now,dt,t){
    fit=app.quiet?Number(p.hull):mix(fit,Number(p.hull),Math.min(1,dt*14));
    diagram(c,t,boatDraft,checks[sample],fit);
  }};
}

function preview(c,p){
  const w=292,h=126;
  const sky=coast(w,h,p.palette,.68,.65,.68);
  return t=>{
    const y=sky(c,t,t*5);
    island(c,241,y+7,.83,p.shore,t);
    const x=79,v=y+13;
    const u=clamp((t%5.5-3.3)/airtime,0,1);
    const z=.55*height(p.arc,p.apex,u*airtime);
    if(z===0)foam(c,x-15,v+3,34,t);
    boat(c,x,v-z+sin(t*3),1.2,t,p,z?(u-.5)*.55:.044*sin(t*2));
    if(spared(p,0)){
      glow(c,155,37,30,'#ffd86f80');seal(c,155,37,22,p,'#fff29c',.11*t);
    }
    letter(c,155,38+sin(t*3),1.14);
    if(spared(p,5)){
      for(let j=0;j<2;j++){
        line(c,'#fff6c898',155,47,146+18*j,55);
        heart(c,142+j*18,55);
      }
    }
  };
}

export function spare(app,{draft,report}){
  const p=copy(draft||app.save.project);
  app.tools(7);
  const descriptions=[p.repeat+' squares',p.to,p.arc+' px',cats[p.cat],p.word,p.choices[0][0],skies[p.palette]];
  const labels=['Seal','Letter to','Jump','Cat','Verb','Story','Flag'];
  app.view.innerHTML=`<section class="salvage">
    <header class="briefing">${heading()}<h1>What will you spare?</h1>
      <p>Bring back what matters. Choose what it means to win.</p></header>
    <div class="restore">
      <div class="pick-tools">
        ${labels.map((text,i)=>btn('spare'+i,`${mark(i)}<span>${text}<b dir="auto">${esc(descriptions[i])}</b></span>${icon('check')}`,'tool-choice',`title="${esc(tools[i][0]+' · '+descriptions[i])}"`)).join('')}
        ${btn('all','Spare all','every')}
      </div>
      <div class="revision">${btn('debug',icon('edit')+'<span>Collision box · '+(p.hull?'Fits hull':'Oversized')+'</span>','chip')}</div>
    </div>
    <div class="choice-preview">
      <canvas width="292" height="126" aria-hidden="true"></canvas>
      <div class="version"></div>
      <div class="goal-list">${[2,1,0].map(j=>btn('goal'+j,goals[j],'chip')).join('')}</div>
      <div class="apply">${go('Build game','build')}</div>
    </div>
  </section>`;
  const c=canvasFor('.choice-preview canvas');
  let draw;
  function update(){
    setRail(0,p.kept);
    all('.pick-tools .tool-choice').forEach((b,i)=>b.setAttribute('aria-pressed',spared(p,i)));
    find('[data-act=all]').textContent=p.kept===allTools?'Use template':'Spare all';
    const values=build(p);
    find('.version').textContent=values.kept?'For '+values.to+' · '+shores[values.shore]+' · '+values.word:'Inbox Zero · Agent template';
    draw=preview(c,values);
    for(let i=0;i<3;i++)find('[data-act=goal'+i+']').setAttribute('aria-pressed',p.goal===i);
  }
  update();
  return {index:7,background:(c,w,h)=>room(7,c,w,h),act(key){
    if(key==='build'){app.finish(7,p);return}
    if(key==='debug'){app.show('inspect',{report,revision:p});return}
    if(key==='all'){p.kept=p.kept===allTools?0:allTools;app.fx('turn')}
    if(key.startsWith('spare')){p.kept^=1<<Number(key.slice(-1));app.fx('draw')}
    if(key.startsWith('goal'))p.goal=Number(key.slice(-1));
    update();
  },tick(now,dt,t){draw(t)}};
}
export const finale={agent,inspect,spare};
