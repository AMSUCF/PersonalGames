import {build,copy,goals,pieces,mailCount,validGoal,validate,subject} from './project.js';
import {btn,icon,find,all,go,ico,esc} from './ui.js';
import {canCross} from './crossing.js';
import {room,workInProgress} from './maker.js';
import {swatch} from './voyage.js';
import {field,rehearsal} from './testbed.js';

function goalError(p){
  if(validGoal(p.course,p.goal))return '';
  return p.goal===1?'Place at least three letters.':'Place at least one letter.';
}

const rules=['Reach shore','Leave three unread','Catch all letters'];
export function chart(app,{wave=app.wave}){
  const {next}=app.save;
  const start=next===0,complete=next===7,revisit=next===8;
  const p=copy(app.save.project),original=copy(p);
  const built=build(p);
  const changes=[];
  app.tools(-1,next);
  app.view.innerHTML=`<section class="bench designer" style="--accent:#8dffe0">
    <header class="briefing">
      <div class="byline">${start?'Reply Tomorrow':complete?'Your first build':'Level editor'}</div>
      <h1 dir="auto">${start?'Build your level':complete?'For '+esc(built.to):'Edit the sea'}</h1>
      <p class="how"></p>
    </header>
    <div class="sheet">
      <div class="edit-label"><b id="selected"></b>${ico('undoWave','undo','Undo wave edit')}</div>
      <div class="brushes">${Object.entries(pieces).map(([kind,label])=>btn('place'+kind,`<canvas width="46" height="40" aria-hidden="true"></canvas>${label}`,'chip')).join('')}</div>
      <div class="edit-label"><b>How do you win?</b><span id="mailTotal"></span></div>
      <div class="win-choices">${rules.map((rule,i)=>btn('goal'+i,rule,'chip',`title="${goals[i]}"`)).join('')}</div>
    </div>
    ${field(built,false,true)}
    <div class="chart-actions">
      <div class="chart-alert" role="status"></div>
      ${btn('lift','Raise jump to 99 px','chip','hidden')}
      <div class="row">
        ${complete?btn('play',icon('controller')+'Play mine','primary')+go('Try agent','agent')+btn('finish','Keep mine','quiet'):
          revisit?go('Save changes','commit')+btn('cancel','Cancel','quiet'):
          go(start?'Make a shield':'Keep making','workshop')}
      </div>
    </div>
  </section>`;
  const panel=rehearsal(app,{onSelect:selection});
  const buttons=all('.brushes .chip');
  buttons.forEach(b=>swatch(find('canvas',b).getContext('2d'),b.dataset.act.at(-1)));
  let valid=true;
  function selection(index,kind,whole){
    const hints={
      s:'Jump over the squid. Tap the pencil to give it a message.',
      b:'Try the same jump. A giant needs more height or a shield.',
      h:'Jump to catch this heart. It restores one lost life.',
      m:['Jump to collect the letter or let it drift past.',
        'Pass to leave this letter unread. Leave three unread to win.',
        'Jump to catch this letter. You need every one to win.'][p.goal]
    };
    find('.how').textContent=whole?'Choose a move at each wave. Tap any tile to edit it.':
      complete?'Play your crossing. Then see what an agent makes of it.':
      start&&index===0&&kind==='s'?'Jump over the squid. Swap in a giant and try the same jump.':hints[kind];
    find('#selected').textContent='Wave '+(index+1)+' · '+pieces[kind];
    buttons.forEach(b=>b.setAttribute('aria-pressed',kind===b.dataset.act.at(-1)));
  }
  function update(n=panel.wave){
    const game=workInProgress(p,next);
    const mail=mailCount(game.course);
    panel.ready(game,n);
    find('[data-act=undoWave]').disabled=!changes.length;
    find('#mailTotal').textContent=mail+(mail===1?' letter':' letters');
    all('.win-choices button').forEach((b,i)=>b.setAttribute('aria-pressed',p.goal===i));
    const missing=goalError(game);
    const stuck=next>=7&&!missing&&!canCross(game);
    valid=!missing&&!stuck;
    find('.chart-alert').textContent=missing||(stuck?'Too many giants for this jump. Swap a giant for a heart or raise the jump.':'');
    find('[data-act=lift]').hidden=!stuck;
    all('.chart-actions .primary').forEach(b=>b.disabled=!valid);
    const keep=find('[data-act=finish]');
    if(keep)keep.disabled=!valid;
    // The first build stays local until the author chooses to gift it.
    if(!revisit&&valid)app.persist(p,next);
  }
  function remember(i){
    changes.push({course:p.course,ownSea:p.ownSea,messages:[...p.messages],i});
    if(changes.length>40)changes.shift();
  }
  function writeSubject(){
    const i=panel.wave,game=build(p);
    const label=subject(game,i);
    if(!label)return;
    const fallback=subject({...game,messages:[]},i);
    app.dialog('What’s chasing you?',`<div class="write">
      <label>Wave ${i+1} · ${pieces[game.course[i]]}’s subject line
        <input id="subjectLine" value="${esc(label)}" placeholder="${esc(fallback)}" autocomplete="off" maxlength="22" dir="auto">
      </label>
      <p>The player will see this message above the monster.</p>
      ${btn('setLine',icon('check')+'Put it at sea','primary')}
    </div>`,key=>{
      if(key!=='setLine')return;
      const text=find('#subjectLine').value.trim();
      if(text!==label){
        remember(i);
        p.course=game.course;p.ownSea=true;p.messages=game.messages;
        while(p.messages.length<=i)p.messages.push('');
        p.messages[i]=text===fallback?'':text;
        update(i);
      }
      find('#panel').close();app.fx('stamp');
    });
    const input=find('#subjectLine');
    input.focus();input.select();
    input.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();find('[data-act=setLine]').click()}
    };
  }
  update(wave);
  function act(key){
    if(panel.act(key))return;
    if(key==='name')writeSubject();
    if(key.startsWith('place')){
      const i=panel.wave,kind=key.at(-1),source=build(p).course;
      if(source[i]===kind)return;
      remember(i);
      if(!p.ownSea)p.messages=[];
      if((kind==='m'||kind==='h')&&i<p.messages.length)p.messages[i]='';
      p.ownSea=true;
      p.course=source.slice(0,i)+kind+source.slice(i+1);
      app.fx('draw');update();
    }
    if(key==='undoWave'&&changes.length){
      const change=changes.pop();
      p.course=change.course;p.ownSea=change.ownSea;p.messages=change.messages;
      update(change.i);
    }
    if(key.startsWith('goal')){
      p.goal=Number(key.at(-1));update();
    }
    if(key==='lift'){
      p.arc=99;p.apex=32;p.kept|=4;update();
    }
    if(key==='cancel')app.show('edition');
    if(!valid)return;
    if(key==='play')app.show('gift',{project:p,original:true});
    if(key==='workshop')app.show('tool',{i:next});
    if(key==='agent')app.show('agent');
    if(key==='finish'||key==='commit'){
      if(revisit&&JSON.stringify(original)===JSON.stringify(p))app.show('edition');
      else app.finish(7,validate(p));
    }
  }
  return {index:-1,background:(c,w,h)=>room(0,c,w,h),act,key:panel.key,tick:panel.tick};
}
