// A self-contained reading clock. It never starts the film or requests the
// score, graphics or a network connection to the projection computer.
import {chapterAt,chapters,clock,duration} from './timeline.js';
import {notes} from './notes.js';

const el=id=>document.getElementById(id);
const script=el('script'),picker=el('chapters'),slider=el('seek');
const counter=document.createElement('span');
counter.className='counter';
const playIcon=el('toggle').querySelector('path');
const playShape=playIcon.getAttribute('d');
let index=-1,seconds=0,anchor=0,timer=null,lock=null;
const running=()=>timer!==null;
const cues=notes.map(([start,words],i)=>{
  const row=document.createElement('button');
  row.className='cue';
  row.dataset.time=start;
  const meta=document.createElement('span');
  meta.className='cueMeta';
  const stamp=document.createElement('time');
  stamp.dateTime='PT'+start+'S';
  stamp.textContent=clock(start);
  const name=document.createElement('span');
  name.textContent=chapters[chapterAt(start)][1];
  meta.append(stamp,name);
  const copy=document.createElement('span');
  copy.className='copy';
  copy.textContent=words;
  row.append(meta,copy);
  row.onclick=()=>{if(i!==index||seconds===duration)seek(start);else focusCue()};
  script.append(row);
  return row;
});
const buttons=chapters.map(([start,name])=>{
  const row=document.createElement('button');
  row.className='chapter';
  const stamp=document.createElement('time');
  stamp.textContent=clock(start);
  row.append(stamp,name);
  row.onclick=()=>{picker.close();seek(start)};
  el('chapterList').append(row);
  return row;
});

function showChapters(){
  const current=chapterAt(seconds);
  for(const b of buttons)b.removeAttribute('aria-current');
  buttons[current].setAttribute('aria-current','true');
  picker.showModal();
  buttons[current].scrollIntoView({block:'center'});
}

function focusCue(){
  if(index<0)return;
  script.scrollTop=cues[index].offsetTop;
  showGuide();
}
function showGuide(){
  if(index<0)return;
  const row=cues[index];
  const away=script.scrollTop<row.offsetTop-12||
    script.scrollTop>row.offsetTop+12+Math.max(0,row.offsetHeight-script.clientHeight);
  el('return').hidden=!away;
  el('instruction').hidden=away;
}
function setText(node,content){
  if(node.textContent!==content)node.textContent=content;
}

function display(force=false){
  const next=notes.findLastIndex(([t])=>seconds>=t);
  const end=seconds===duration;
  if(next!==index||force){
    cues[index]?.removeAttribute('aria-current');
    index=next;
    const row=cues[index];
    row.setAttribute('aria-current','step');
    row.querySelector('.cueMeta').append(counter);
    el('prev').disabled=index===0&&seconds===0;
    el('next').disabled=end;
    // A refreshed tab reopens at this cue, with a stopped timer and fresh
    // copy from the same script module. Do not cache the script in storage.
    const hash=index>0?'#t='+(end?duration:notes[index][0]):'';
    if(location.hash!==hash){
      try{history.replaceState(null,'',location.pathname+location.search+hash)}catch{}
    }
    focusCue();
  }
  const left=Math.ceil((notes[index+1]?.[0]??duration)-seconds);
  setText(counter,end?'End':left+'s'+(running()?' left':''));
  setText(el('elapsed'),clock(seconds));
  const n=Math.round(seconds);
  if(+slider.value!==n)slider.value=n;
  slider.setAttribute('aria-valuetext',clock(seconds)+' of '+clock(duration));
  el('rail').style.setProperty('--fraction',100*seconds/duration+'%');
  const hint=seconds===0&&!running()?'Start this timer with the film or step through by hand.':
    end?'End of talk · 8:00':('Cue '+(index+1)+' of '+notes.length+'  ·  '+(running()?clock(Math.ceil(duration-seconds))+' remaining':'Timer paused'));
  setText(el('instruction'),hint);
  el('backSecond').hidden=el('aheadSecond').hidden=!running();
  setText(el('toggle').lastElementChild,running()?'Pause':end?'Replay':seconds?'Resume':'Start timer');
  playIcon.setAttribute('d',running()?'M5 4h5v16H5zM14 4h5v16h-5z':playShape);
}

// Losing visibility releases the browser's screen lock. A delayed response
// must not reacquire it after the presenter has already paused.
async function keepAwake(){
  if(!navigator.wakeLock||document.hidden||lock||!running())return;
  try{
    const held=await navigator.wakeLock.request('screen');
    if(!running()||document.hidden||lock){await held.release();return}
    lock=held;
    held.addEventListener('release',()=>{if(lock===held)lock=null},{once:true});
  }catch{} // A blocked lock must never stop cue changes.
}
function tick(){
  // Use elapsed wall time, including any period when a phone suspended
  // this tab. Repeated timer callbacks are not a reliable stopwatch.
  if(!running())return;
  seconds=Math.max(0,Math.min(duration,(Date.now()-anchor)/1000));
  if(seconds===duration)pause();
  else display();
}
function pause(){
  clearInterval(timer);timer=null;
  lock?.release().catch(()=>{});lock=null;
  display(true);
}
function toggle(){
  if(running()){tick();if(running())pause();return}
  if(seconds===duration)seconds=0;
  anchor=Date.now()-seconds*1000;
  timer=setInterval(tick,100);
  display(true);
  keepAwake();
}
function seek(t){
  if(!Number.isFinite(t))return;
  seconds=Math.max(0,Math.min(t,duration));
  anchor=Date.now()-seconds*1000;
  if(seconds===duration)pause();
  else display(true);
}
function step(delta){
  const i=seconds===duration?notes.length:index;
  seek(notes[i+delta]?.[0]??(delta<0?0:duration));
}

let adjustment=0;
function resize(change){
  adjustment=Math.max(-4,Math.min(10,change));
  el('smaller').disabled=adjustment===-4;
  el('larger').disabled=adjustment===10;
  document.documentElement.style.setProperty('--adjust',adjustment+'px');
  try{localStorage.setItem('personal-games.type',String(adjustment))}catch{}
  focusCue();
}
try{adjustment=Number(localStorage.getItem('personal-games.type'))||0}catch{}
resize(adjustment);

el('smaller').onclick=()=>resize(adjustment-2);
el('larger').onclick=()=>resize(adjustment+2);
el('toggle').onclick=toggle;
el('jump').onclick=showChapters;
el('dismiss').onclick=()=>picker.close();
picker.onclick=e=>{if(e.target===picker)picker.close()};
el('prev').onclick=()=>step(-1);
el('next').onclick=()=>step(1);
el('backSecond').onclick=()=>seek(seconds-1);
el('aheadSecond').onclick=()=>seek(seconds+1);
el('return').onclick=focusCue;
slider.oninput=()=>seek(+slider.value);
script.addEventListener('scroll',showGuide,{passive:true});
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){tick();keepAwake()}
});
window.addEventListener('pageshow',()=>{tick();keepAwake()});
new ResizeObserver(focusCue).observe(script);
document.addEventListener('keydown',e=>{
  if(picker.open||e.altKey||e.metaKey||e.ctrlKey||e.target===slider)return;
  if(e.key===' '&&e.target.closest('button'))return;
  const key=e.key.length===1?e.key.toLowerCase():e.key;
  const command={ArrowLeft:()=>step(-1),ArrowRight:()=>step(1),' ':toggle,k:toggle,
    c:showChapters,Home:()=>seek(0),End:()=>seek(duration)}[key];
  if(command){e.preventDefault();command()}
});
function fromURL(){
  const t=Number(new URLSearchParams(location.hash.slice(1)).get('t'));
  seek(Number.isFinite(t)?t:0);
}
window.addEventListener('hashchange',fromURL);
fromURL();
