import {build,brushes,isEel,shortSea,longSea,copy,goals,pieces,mailCount,validGoal,validate,subject} from './project.js';
import {btn,icon,find,all,go,ico,esc} from './ui.js';
import {canCross} from './crossing.js';
import {room,workInProgress} from './maker.js';
import {swatch} from './creatures.js';
import {readSyllabus,facultyThreat} from './faculty.js';
import {chooseLetter} from './mail.js';
import {field,rehearsal} from './testbed.js';

function goalError(p){
  if(validGoal(p.course,p.goal))return '';
  return p.goal===1?'Place at least three letters.':'Place at least one letter.';
}

// The arrow buttons and direct manipulation use the same edit and undo.
// Capture the source so a quick drop cannot also click the destination.
function dragWaves(editor,drop){
  let grab,dragged=false;
  editor.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    dragged=false;
    const source=e.target.closest('.brushes button,.tile');
    if(!source)return;
    grab={source,id:e.pointerId,x:e.clientX,y:e.clientY};
    source.setPointerCapture(e.pointerId);
  });
  function point(e){
    const x=e.clientX,y=e.clientY;
    if(!dragged){
      if(Math.hypot(x-grab.x,y-grab.y)<9)return;
      dragged=true;
      const art=find('canvas',grab.source);
      grab.ghost=art.cloneNode();
      grab.ghost.className='carried';
      grab.ghost.getContext('2d').drawImage(art,0,0);
      editor.append(grab.ghost);
      grab.source.classList.add('carrying');
    }
    grab.ghost.style.transform=`translate(${x}px,${y}px)`;
    const target=document.elementFromPoint(x,y)?.closest('.designer .tile,.designer .glass');
    if(grab.target!==target){
      grab.target?.classList.remove('drop-here');
      target?.classList.add('drop-here');
      grab.target=target;
    }
  }
  editor.addEventListener('pointermove',e=>{if(e.pointerId===grab?.id)point(e)});
  // A touch drag is an edit, even when released with enough speed for
  // a browser fling. Leave the very next tap free to start the crossing.
  editor.addEventListener('touchmove',e=>{
    if(grab&&e.cancelable)e.preventDefault();
  },{passive:false});
  function release(e){
    if(e.pointerId!==grab?.id)return;
    const commit=e.type==='pointerup';
    if(commit)point(e);
    const {target,source,ghost}=grab;
    grab=null;
    ghost?.remove();
    source.classList.remove('carrying');
    target?.classList.remove('drop-here');
    if(commit&&target)drop(source.dataset.act,target.dataset.act);
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])editor.addEventListener(type,release);
  editor.addEventListener('click',e=>{if(dragged&&e.detail)e.stopPropagation()});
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
      <div class="byline">${built.syllabus?'Humanities · Fall 2027':start?'Reply Tomorrow':complete?'Your first build':'Level editor'}</div>
      <h1 dir="auto">${start?(built.syllabus?'Build a semester':'Build your level'):complete?'For '+esc(built.to):'Edit the sea'}</h1>
      <p class="how"></p>
    </header>
    <div class="sheet">
      <div class="edit-label">
        <div class="wave-id"><b id="selected"></b>${btn('aim','Bolt ↓','chip','hidden')}</div>
        <div class="wave-tools">
          ${ico('earlier','back','Move this wave earlier')}
          ${ico('later','next','Move this wave later')}
          ${ico('insert','plus','Add a wave after this one')}
          ${ico('remove','minus','Remove this wave')}
          ${ico('undoWave','undo','Undo wave edit')}
        </div>
      </div>
      <div class="brushes">${[...brushes].map(kind=>btn('place'+kind,`<canvas width="46" height="40" aria-hidden="true"></canvas>${built.syllabus&&kind==='m'?'Email':pieces[kind]}`,'chip')).join('')}</div>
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
          btn('pilot',icon('controller')+'Play level','primary')+go(start?'Make a shield':'Keep making','workshop')}
      </div>
    </div>
  </section>`;
  const panel=rehearsal(app,{onSelect:selection});
  const buttons=all('.brushes .chip');
  buttons.forEach(b=>{
    swatch(find('canvas',b).getContext('2d'),b.dataset.act.at(-1));
    b.title='Place on the selected wave or drag to another wave';
  });
  dragWaves(find('.designer'),(source,target)=>{
    const from=source.startsWith('wave');
    const to=target?Number(target.slice(4)):panel.wave;
    if(from&&!target){panel.act(source);return}
    if(from)change('move',Number(source.slice(4)),to);
    else change(source,to);
  });
  let valid=true;
  function selection(index,kind,whole){
    const hints={
      s:'Jump over the squid. Tap the pencil to give it a message.',
      b:'Try the same jump. A giant needs more height or a shield.',
      r:'Dive as the ray swoops. Your boat folds into a submarine.',
      c:'Dash into the crab to break its guard.',
      p:'The puffer follows sudden moves. Pass quietly while it sleeps.',
      e:'Jump over the low bolt. Tap Bolt to aim it high.',
      E:'Dive under the high bolt. Tap Bolt to aim it low.',
      h:'Jump to catch this heart. It restores one lost life.',
      m:['Jump to collect the letter or let it drift past.',
        'Pass to leave this letter unread. Leave three unread to win.',
        'Jump to catch this letter. You need every one to win.'][p.goal]
    };
    if(built.syllabus){
      const goal=['Jump to answer the email or pass to leave it unread.',
        'Pass to leave this email unread. Leave three unread to win.',
        'Jump for this email. Catch every email to win.'][p.goal];
      hints.m=whole?goal:'Tap the pencil to pick an AI dilemma. '+goal;
    }
    find('.how').textContent=whole?hints[kind]:
      complete&&index===wave?'Play your crossing. Then see what an agent makes of it.':
      start&&index===0&&kind==='s'&&built.syllabus?'Jump the squid. Pick an envelope to edit the AI dilemma inside.':
      start&&index===0&&kind==='s'?'Jump over the squid. Swap in a giant and try the same jump.':hints[kind];
    const count=build(p).course.length;
    find('#selected').innerHTML='Wave '+(index+1)+'<span> · '+pieces[kind]+'</span>';
    const aim=find('[data-act=aim]');
    aim.hidden=!isEel(kind);
    aim.textContent=kind==='E'?'Bolt ↑':'Bolt ↓';
    aim.title=kind==='E'?'Aim the bolt low':'Aim the bolt high';
    aim.setAttribute('aria-label',aim.title);
    find('[data-act=earlier]').disabled=index===0;
    find('[data-act=later]').disabled=index===count-1;
    find('[data-act=insert]').disabled=count>=longSea;
    find('[data-act=remove]').disabled=count<=shortSea||count>longSea;
    buttons.forEach(b=>b.setAttribute('aria-pressed',kind.toLowerCase()===b.dataset.act.at(-1)));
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
    changes.push({course:p.course,ownSea:p.ownSea,messages:[...p.messages],syllabus:p.syllabus,i});
    if(changes.length>40)changes.shift();
  }
  // Keep each subject attached to its monster when an author rearranges
  // the course. The undo entry restores both the text and the selection.
  function change(key,i=panel.wave,to=i){
    const game=build(p);
    const rows=[...game.course].map((kind,j)=>({kind,line:game.messages[j]||'',code:game.syllabus?.[j]}));
    const row=rows[i];
    let n=i;
    if(key==='earlier'||key==='later'||key==='move'){
      n=key==='move'?to:i+(key==='earlier'?-1:1);
      if(!rows[n])return;
      if(i===n){panel.act('wave'+n);return}
      rows.splice(i,1);rows.splice(n,0,row);
    }else if(key==='insert'&&rows.length<longSea){
      rows.splice(++n,0,{kind:row.kind,line:''});
    }else if(key==='remove'&&rows.length>shortSea&&rows.length<=longSea){
      rows.splice(i,1);n=Math.min(i,rows.length-1);
    }else if(key==='aim'&&isEel(row.kind)){
      row.kind=row.kind==='E'?'e':'E';
    }else if(key.startsWith('place')){
      const kind=key.at(-1);
      if(row.kind.toLowerCase()===kind){panel.act('wave'+i);return}
      row.kind=kind;
      if(kind==='h'||kind==='m')row.line='';
    }else return;
    remember(panel.wave);
    p.course=rows.map(r=>r.kind).join('');
    if(p.syllabus)p.syllabus=readSyllabus(p.course,rows.map(r=>r.code||'-').join(''));
    p.messages=rows.map(r=>r.line);
    while(p.messages.length&&!p.messages.at(-1))p.messages.pop();
    p.ownSea=true;
    app.fx('draw');update(n);
  }
  function writeSubject(){
    const i=panel.wave,game=build(p);
    if(game.syllabus&&game.course[i]==='m'){
      return chooseLetter(app,i,game.syllabus[i],code=>{
        if(code!==game.syllabus[i]){
          remember(i);
          p.syllabus=game.syllabus.slice(0,i)+code+game.syllabus.slice(i+1);
          update(i);app.fx('stamp');
        }
      });
    }
    const label=subject(game,i);
    if(!label)return;
    const fallback=subject({...game,messages:[]},i);
    app.dialog('What’s chasing you?',`<div class="write">
      <label>Wave ${i+1} · ${pieces[game.course[i]]}’s subject line
        <input id="subjectLine" value="${esc(label)}" placeholder="${esc(fallback)}" autocomplete="off" maxlength="22" dir="auto">
      </label>
      ${game.syllabus?`<div class="suggestions">${[facultyThreat({...game,messages:[]},i)[0],
        'AI plan due yesterday','DeanBot is typing…','Peer Reviewer 2.0','Unpaid AI training'].map(s=>btn('suggest',esc(s),'chip')).join('')}</div>`:
        '<p>The player will see this message above the monster.</p>'}
      ${btn('setLine',icon('check')+'Put it at sea','primary')}
    </div>`,(key,b)=>{
      if(key==='suggest'){input.value=b.textContent;input.focus();input.select();return}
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
    if(key.startsWith('place')||['earlier','later','insert','remove','aim'].includes(key))return change(key);
    if(key==='undoWave'&&changes.length){
      const change=changes.pop();
      p.course=change.course;p.ownSea=change.ownSea;p.messages=change.messages;p.syllabus=change.syllabus;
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
    if(key==='pilot')app.show('voyage',{project:workInProgress(p,next),practice:true});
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
