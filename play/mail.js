import {cases,terms,letterAt} from './faculty.js';
import {pieceName} from './project.js';
import {swatch} from './creatures.js';
import {find,all,icon,btn,esc,pad} from './ui.js';

const moves={s:'Jump',p:'Coast',c:'Dash',r:'Dive',e:'Jump',E:'Dive',h:'Jump for a heart'};

function message(note,preview,step=false){
  const options=note.replies.map(([line,kind],i)=>{
    const tile=`<canvas width="46" height="40" data-foe="${kind}" aria-hidden="true"></canvas>`;
    const move=step&&kind==='p'?'Pass':moves[kind];
    const action=kind==='h'?move:pieceName(kind)+' · '+move;
    const body=tile+`<span><b>${esc(line)}</b><small>${action}</small></span>`;
    return preview?`<div class="replyPick">${body}</div>`:
      btn('reply'+i,body+`<kbd>${i+1}</kbd>`,'replyPick');
  }).join('');
  return `<div class="facultyMail">
    <div class="sender">${icon('mail')}${esc(note.from)}</div>
    <h3>${esc(note.title)}</h3>
    <p>${esc(note.body)}</p>
    <div class="replyLead">${preview?'Possible replies':'Send a reply'}</div>
    <div class="replyOptions">${options}</div>
  </div>`;
}
function illustrate(){
  all('.replyPick canvas').forEach(el=>swatch(el.getContext('2d'),el.dataset.foe));
}

// The shell suspends the crossing clock while the envelope is open.
// Close or Escape files the letter for tomorrow without sending a reply.
export function campusMail(app,note,id,step,onReply){
  app.dialog('Week '+pad(id+1)+' · Fall 2027',
    message(note,false,step)+btn('dismiss','Reply tomorrow','laterMail'),key=>{
      if(key!=='reply0'&&key!=='reply1')return;
      find('#panel').close();
      onReply(Number(key.at(-1)));
    });
  illustrate();
  const panel=find('#panel');
  // Holding Space for a jump must not also activate the close button.
  const heading=find('#panelTitle',panel);
  heading.tabIndex=-1;
  heading.focus({preventScroll:true});
  const shortcut=e=>{
    if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&(e.key==='1'||e.key==='2')){
      e.preventDefault();find('[data-act=reply'+(e.key-1)+']',panel)?.click();
    }
  };
  panel.addEventListener('keydown',shortcut);
  panel.addEventListener('close',()=>panel.removeEventListener('keydown',shortcut),{once:true});
}

// The editor previews the same words and opponents that the player gets.
export function chooseLetter(app,id,current,onSave){
  const groups=terms.map(({name,ids})=>`<optgroup label="${name}">${[...ids].map(code=>
    `<option value="${code}" ${current===code?'selected':''}>${esc(cases[code].title)}</option>`).join('')}</optgroup>`).join('');
  app.dialog('Week '+pad(id+1)+' · Campus mail',`<label class="pickMail">Pick an email
    <select id="mailTopic">${groups}</select></label>
    <div id="previewMail"></div>
    ${btn('setMail',icon('check')+'Use this email','primary')}`,key=>{
      if(key==='setMail'){
        find('#panel').close();
        onSave(find('#mailTopic').value);
      }
    });
  const picker=find('#mailTopic');
  function preview(){
    find('#previewMail').innerHTML=message(cases[picker.value],true);
    illustrate();
  }
  picker.onchange=preview;
  preview();
}

export function transcript(p,events){
  if(!p.syllabus)return [];
  return events.flatMap((e,i)=>{
    if(!e.mail||!e.out)return [];
    const note=letterAt(p,e.id);
    const reply=note.replies[e.choice];
    const follow=events[i+1];
    const status=e.out==='unread'?'Left unread':'Reply tomorrow';
    let result='';
    if(reply){
      result=follow.out==='hit'?'Cost one heart.':follow.out==='rescue'?'The cat covered for you.':
        follow.out==='drift'?'Let a heart drift by.':follow.out?reply[3]:'Reply sent.';
    }
    return [{week:e.id+1,title:note.title,answer:reply?.[0]||status,result}];
  });
}
export function reportButton(tally){
  return tally?.mail?.length?btn('report',icon('mail')+'Semester report','chip'):'';
}
export function report(app,mail){
  const rows=mail.map(row=>`<li>
    <small>Week ${pad(row.week)}</small><strong>${esc(row.title)}</strong>
    <span>${esc(row.answer)}${row.result?' · '+esc(row.result):''}</span>
  </li>`).join('');
  app.dialog('Semester report',`<ol class="gradeBook">${rows}</ol>
    <p class="paperTrail">Please retain this report for seven years or until the next AI policy, whichever comes first.</p>
    ${btn('dismiss','File it','primary')}`);
}
