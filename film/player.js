import {duration,chapters,chapterAt,clock,publicNotesURL,publicGameURL} from './timeline.js';
import {notes} from './notes.js';
import {showSources,showCode} from './resources.js';
import {prepare,studio} from './studio.js';

const $=id=>document.getElementById(id);
const panel=$('notes'), screen=$('screen'), menu=$('chapters'), player=$('player');
const score=new Audio();
let audio=score;  // The transport follows either the score or a local screening copy.
let coverStep=-1, playTicket=0;
const mediaPicker=document.createElement('input');
mediaPicker.type='file';mediaPicker.accept='video/mp4';
const screening=()=>audio!==score;
let movie,time=0,playing=false,chapter=-1,hideTimer,drawId,anchor,wasPlaying=false,popup,refreshPopup;
let software=false,soundReady=false,usingSound=false;
const icons={
  play:'M6 3.8Q6 2 7.7 3L21 11q1.5 1 0 2L7.7 21Q6 22 6 20.2Z',
  pause:'M5 4h5v16H5zM14 4h5v16h-5z',
  replay:'M5 7a9 9 0 1 1-1 9l3-1a6 6 0 1 0 1-6l3 3H2V3Z'
};
function buildNotes(panel,detached=false){
  const byId=id=>panel.querySelector('#'+id);
  panel.innerHTML='<div class="heading"><strong>Speaker notes</strong>'+
    (detached?'':'<button id="pop" title="Open in a separate window">Pop out</button>')+
    '<button id="close" aria-label="Close notes">✕</button></div>'+
    '<div class="share"><a id="phone" target="_blank" rel="noopener">'+
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>'+
    'Phone notes<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M7 6h11v11"/></svg></a>'+
    '<button id="qr" aria-haspopup="dialog">QR code</button>'+
    '<button id="notesSources" aria-haspopup="dialog">Citations</button></div><section></section>'+
    '<div class="remote"><button id="remotePlay">Play</button><span id="pace"></span><button id="follow">Follow cue</button></div>';
  const doc=panel.ownerDocument;
  byId('phone').href=window.filmAssets?publicNotesURL:new URL('notes.html',document.baseURI);
  byId('qr').onclick=()=>showCode(doc);
  byId('notesSources').onclick=()=>citations(doc);
  const section=panel.querySelector('section');
  let previous=-1;
  for(const [t,words] of notes){
    const index=chapterAt(t);
    if(index!==previous)section.append(Object.assign(document.createElement('h2'),{textContent:chapters[index][1]}));
    previous=index;
    const b=document.createElement('button');
    b.dataset.time=t;
    b.append(Object.assign(document.createElement('small'),{textContent:clock(t)}),words);
    b.onclick=()=>seek(t);section.append(b);
  }
  byId('remotePlay').onclick=toggle;
  byId('follow').onclick=()=>panel.querySelector('.active')?.scrollIntoView({block:'center'});
  byId('close').onclick=()=>detached?popup.close():showNotes(false);
  if(!detached)byId('pop').onclick=openNotes;
  const countdown=document.createElement('span');
  countdown.className='remaining';
  countdown.setAttribute('aria-hidden','true');
  const buttons=section.querySelectorAll('button');
  let lastCue=-1;
  return function refresh(force=false){
    if(panel.hidden)return;
    setLabel(byId('remotePlay'),playing?'Pause':time===duration?'Replay':'Play');
    setLabel(byId('pace'),clock(time)+' / 8:00');
    const i=notes.findLastIndex(([s])=>time>=s);
    const active=buttons[i],next=notes[i+1]?.[0]??duration;
    if(i!==lastCue||force){
      buttons[lastCue]?.classList.remove('active');
      active.prepend(countdown);
      active.classList.add('active');active.scrollIntoView({block:'center'});
      lastCue=i;
    }
    setLabel(countdown,time>=duration?'End':Math.ceil(next-time)+'s left');
    active.style.setProperty('--cue',((time-notes[i][0])/(next-notes[i][0])).toFixed(3));
  };
}
function citations(doc){
  if(playing)pause();
  showSources(doc,seek);
}
function audience(){
  if(playing)pause();
  if(!$('audienceCode'))showCode(document,true);
}
function connectGame(){
  const link=$('gameLink');
  link.addEventListener('click',()=>{if(playing)pause()});
  $('gameCode').onclick=audience;
  if(window.filmAssets){
    // Optional companion bundled with the screening file. A blob opens in
    // its own tab, so the paused film and live notes keep their places.
    const data=window.filmAssets['play.html'];
    if(data){
      const bytes=Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0));
      link.href=URL.createObjectURL(new Blob([bytes],{type:'text/html;charset=utf-8'}));
    }else link.href=publicGameURL;
  }
}
function setLabel(el,label){
  if(el.textContent!==label)el.textContent=label;
}
// Keep control of the same film clock, even when presenting from an offline file.
function openNotes(){
  popup=window.open('','mla-speaker','width=680,height=850');
  if(!popup)return;
  const doc=popup.document;
  doc.title='Speaker notes · Personal Games?';
  doc.documentElement.lang='en';
  doc.head.append(document.querySelector('link[rel=stylesheet],style').cloneNode(true));
  doc.body.className='detached';
  const pane=doc.createElement('aside');
  doc.body.replaceChildren(pane);
  refreshPopup=buildNotes(pane,true);
  doc.addEventListener('keydown',keys);
  popup.addEventListener('pagehide',()=>{refreshPopup=null},{once:true});
  showNotes(false);
  refreshPopup();
}
function showNotes(open){
  if(open&&popup&&!popup.closed){popup.focus();return}
  panel.hidden=!open;
  $('script').setAttribute('aria-expanded',open);
  if(open){showMenu(false);refreshNotes(true)}
  wake();
}
function showMenu(open){
  menu.hidden=!open;$('list').setAttribute('aria-expanded',open);
  if(open)menu.querySelector('.active')?.scrollIntoView({block:'center'});
  wake();
}
function wake(delay=1900){
  // Remote cue changes and the end of the film should leave a clean frame
  // on the projector. A pointer or keyboard focus still brings controls back.
  if(document.fullscreenElement&&menu.hidden&&typeof delay==='number'&&player.classList.contains('quiet'))return;
  player.classList.remove('quiet');
  clearTimeout(hideTimer);
  if((playing||document.fullscreenElement)&&menu.hidden)
    hideTimer=setTimeout(()=>player.classList.add('quiet'),typeof delay==='number'?delay:1900);
}
function update(){
  const i=chapterAt(time);
  // Close and open the matte while the machine is alone in the frame.
  const fit=Math.min(1,Math.max(0,(time-13.4)/7.25),Math.max(0,(468.7-time)/7.31));
  const step=Math.round(36*fit*fit*(3-2*fit));
  if(coverStep!==step){coverStep=step;resize()}
  if(chapter!==i){
    chapter=i;
    $('now').textContent=chapters[i][1];
    Array.from(menu.children).forEach((b,j)=>b.classList.toggle('active',j===i));
    Array.from($('rail').children).forEach((seg,j)=>seg.style.setProperty('--p',j<i?'100%':'0%'));
  }
  $('seek').value=time;
  const display=clock(time);
  if($('clock').firstElementChild.textContent!==display||!$('seek').hasAttribute('aria-valuetext')){
    $('seek').setAttribute('aria-valuetext',display+' of 8:00');
    $('clock').firstElementChild.textContent=display;
  }
  const percent=time/duration*100;
  $('dot').style.left=percent+'%';
  const p=(time-chapters[i][0])/((chapters[i+1]?.[0]??duration)-chapters[i][0]);
  $('rail').children[i].style.setProperty('--p',p*100+'%');
  const label=playing?'Pause':time===duration?'Replay':'Play';
  if($('play').getAttribute('aria-label')!==label){
    $('play').querySelector('path').setAttribute('d',icons[label.toLowerCase()]);
    $('play').setAttribute('aria-label',label);$('play').title=label+' (Space)';
  }
  refreshNotes();
  if(popup&&!popup.closed)refreshPopup?.();
  // Pause, frame stepping, note jumps and the offline render use exactly
  // the same clock, including during a transition.
  if(!screening())movie?.draw(time).catch(fail);
}
function resize(){
  if(!movie||screening())return;
  const w=player.clientWidth,h=player.clientHeight;
  if(!w||!h)return;
  const wide=Math.min(w,h*16/9),matte=Math.max(coverStep,0)/36;
  const width=w+matte*(wide-w),height=h+matte*(wide*9/16-h);
  screen.style.width=width+'px';screen.style.height=height+'px';
  const d=Math.min(devicePixelRatio,(playing&&software?790:1920)/Math.max(width,height));
  movie.resize(Math.round(width*d),Math.round(height*d));
}
// Keep the media clock in charge of both picture and sound. A busy
// audio device can fall a few milliseconds behind per second, enough
// for the phone to be on the next paragraph after eight minutes.
// Catch up gently without skipping media. Ignore long stalls.
let catchingUp=false;
function normalSpeed(){
  if(catchingUp)audio.playbackRate=1;
  catchingUp=false;
}
function matchClock(){
  if(audio.paused||audio.seeking)return;
  const now=performance.now(),lag=now-anchor-time*1000;
  if(lag>4000||lag < -120){
    anchor=now-time*1000;
    normalSpeed();
  }else if(lag<45&&catchingUp){
    normalSpeed();
  }else if(lag>150&&(catchingUp||audio.playbackRate===1)){
    // Hold the correction until the clocks agree to about one frame.
    const rate=lag>650?1.02:1.01;
    if(audio.playbackRate<rate)audio.playbackRate=rate;
    catchingUp=true;
  }
}
function tick(){
  if(!playing)return;
  time=Math.min(duration,usingSound?audio.ended?duration:audio.currentTime:(performance.now()-anchor)/1000);
  if(time>=duration){pause();return}
  if(usingSound)matchClock();
  update();drawId=requestAnimationFrame(tick);
}
function pause(){
  playing=false;playTicket++;audio.pause();normalSpeed();usingSound=false;cancelAnimationFrame(drawId);resize();
  update();wake();
}
function attachAudio(){
  if(!playing||!soundReady)return;
  audio.currentTime=time;
  const id=++playTicket;
  audio.play().then(()=>{if(id===playTicket)usingSound=playing}).catch(()=>{
    if(id!==playTicket)return;
    usingSound=false;
    if(screening())pause();
  });
}
function toggle(){
  if(playing){pause();return}
  if(time>=duration)time=0;
  playing=true;resize();
  anchor=performance.now()-time*1000;
  attachAudio();tick();wake(680);
}
function seek(t){
  if(!Number.isFinite(t))return;
  time=Math.max(0,Math.min(duration,t));
  anchor=performance.now()-time*1000;
  normalSpeed();
  if(soundReady)audio.currentTime=time;
  if(time===duration){pause();return}
  update();wake();
}
function jump(i){seek(chapters[i]?.[0]??(i<0?0:duration))}
function fullscreen(){
  if(document.fullscreenElement)document.exitFullscreen();
  else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen();
  else player.classList.toggle('quiet');
}
function mute(){
  audio.muted=!audio.muted;
  $('waves').setAttribute('d',audio.muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14');
  const label=audio.muted?'Unmute':'Mute';
  $('sound').setAttribute('aria-label',label);$('sound').title=label+' (M)';
}
function keys(e){
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.target.closest?.('dialog'))return;
  if(e.target.tagName==='BUTTON'&&e.key==='Enter')return;
  const commands={' ':toggle,k:toggle,ArrowRight:()=>seek(time+5),ArrowLeft:()=>seek(time-5),
    Home:()=>seek(0),End:()=>seek(duration),f:fullscreen,n:()=>showNotes(panel.hidden),
    m:mute,g:audience,v:()=>mediaPicker.click(),c:()=>showMenu(menu.hidden),Escape:()=>{showMenu(false);showNotes(false)}};
  const cmd=commands[e.key.length===1?e.key.toLowerCase():e.key];
  if(cmd){e.preventDefault();cmd()}
}
// Local MP4 fallback for a projection computer without hardware WebGL.
// Nothing is uploaded. Keep the same remote notes, cue positions and keys.
function warning(message){
  const target=$('message');
  target.textContent=message;
  const open=document.createElement('button');
  open.textContent='Load the MP4';
  open.onclick=()=>mediaPicker.click();
  target.append(open);
  if(movie||screening()){
    const close=document.createElement('button');
    close.className='dismiss';close.textContent='Dismiss';
    close.onclick=()=>target.replaceChildren();
    target.append(close);
  }
}
function screeningCopy(file){
  if(!file)return;
  const v=document.createElement('video');
  const url=URL.createObjectURL(file);
  v.playsInline=true;v.preload='auto';v.setAttribute('aria-label',screen.getAttribute('aria-label'));
  v.onerror=()=>{
    URL.revokeObjectURL(url);
    if(v===audio)pause();
    warning('This video could not be opened.');
  };
  v.onloadedmetadata=()=>{
    if(!Number.isFinite(v.duration)||Math.abs(v.duration-duration)>.05||!v.videoWidth){
      v.onerror=null;v.removeAttribute('src');URL.revokeObjectURL(url);
      warning('Choose the eight-minute screening copy of “Personal Games?”');
      return;
    }
    const resume=playing;
    pause();
    const prev=audio;
    $('message').replaceChildren();
    v.muted=prev.muted;
    v.volume=.7;
    v.currentTime=time;
    v.onclick=toggle;
    v.onended=finish;
    audio=v;soundReady=true;
    screen.hidden=true;
    screen.after(v);
    $('sound').disabled=false;
    if(prev!==score){URL.revokeObjectURL(prev.src);prev.remove()}
    if(resume)toggle();else update();
  };
  v.src=url;
}
function finish(e){
  if(e.target===audio&&playing){time=duration;pause()}
}
function controls(){
  mediaPicker.onchange=()=>{screeningCopy(mediaPicker.files[0]);mediaPicker.value=''};
  player.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='copy'});
  player.addEventListener('drop',e=>{e.preventDefault();screeningCopy(e.dataTransfer.files[0])});
  for(const [i,[t,name]] of chapters.entries()){
    const seg=document.createElement('div');
    seg.style.left=t/duration*100+'%';
    seg.style.right='calc('+(1-(chapters[i+1]?.[0]??duration)/duration)*100+'% + var(--gap))';
    $('rail').append(seg);
    const b=document.createElement('button');
    b.append(Object.assign(document.createElement('span'),{textContent:clock(t)}),name);
    b.onclick=()=>{jump(i);showMenu(false)};menu.append(b);
  }
  window.addEventListener('pagehide',()=>{if(popup&&!popup.closed)popup.close()});
  $('script').onclick=()=>showNotes(panel.hidden);
  $('sources').onclick=()=>citations(document);
  connectGame();
  const linkedResource=()=>{
    if(location.hash==='#citations'&&!$('citations'))citations(document);
    const seconds=location.hash.match(/^#t=(\d{1,3}(?:\.\d+)?)$/);
    if(seconds)seek(Number(seconds[1]));
  };
  window.addEventListener('hashchange',linkedResource);
  linkedResource();
  $('list').onclick=()=>showMenu(menu.hidden);
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('nav,#list'))showMenu(false)});
  $('prev').onclick=()=>jump(time-chapters[chapter][0]>3?chapter:chapter-1);
  $('next').onclick=()=>jump(chapter+1);
  $('play').onclick=toggle;$('sound').onclick=mute;$('expand').onclick=fullscreen;
  screen.onclick=toggle;
  $('seek').oninput=e=>seek(+e.target.value);
  $('seek').onpointerdown=()=>{wasPlaying=playing;if(playing)pause()};
  function resume(){if(wasPlaying&&!playing&&time<duration)toggle();wasPlaying=false}
  document.addEventListener('pointerup',resume);
  document.addEventListener('pointercancel',resume);
  $('seek').onpointermove=e=>{
    const b=e.target.getBoundingClientRect(),x=Math.min(b.width,Math.max(0,e.clientX-b.left));
    const t=x/b.width*duration;
    const hint=$('hint');hint.hidden=false;
    hint.textContent=clock(t)+' · '+chapters[chapterAt(t)][1];
    const r=hint.offsetWidth/2;
    hint.style.left=Math.max(r,Math.min(x,b.width-r))+'px';
  };
  $('seek').onpointerleave=()=>$('hint').hidden=true;
  player.addEventListener('pointermove',wake);
  player.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')wake(e)});
  player.addEventListener('focusin',wake);
  document.addEventListener('fullscreenchange',()=>{
    clearTimeout(hideTimer);
    if(document.fullscreenElement&&menu.hidden)player.classList.add('quiet');
    else wake();
  });
  document.addEventListener('keydown',keys);
  new ResizeObserver(()=>{resize();update()}).observe(player);
}
function fail(error){
  console.error(error);
  if(screening())return;
  playing=false;audio.pause();
  warning('This browser needs WebGL 2 and hardware acceleration for the live animation.');
}
async function start(){
  window.film={seek,toggle,keys,get time(){return time},get playing(){return playing},get screening(){return screening()}};
  controls();
  fetch(window.filmAssets?.['film/score.m4a']??'film/score.m4a').then(r=>r.blob()).then(blob=>{
    score.onloadedmetadata=()=>{if(!screening()){soundReady=true;attachAudio()}};
    score.onended=finish;
    score.onerror=()=>{if(!screening())$('sound').disabled=true};
    score.volume=.7;score.src=URL.createObjectURL(blob);score.preload='auto';
  }).catch(()=>{if(!screening())$('sound').disabled=true});
  await prepare();
  const probe=document.createElement('canvas').getContext('webgl2');
  if(!probe){warning('This browser needs WebGL 2 for the live animation.');return}
  const info=probe?.getExtension('WEBGL_debug_renderer_info');
  software=info&&/SwiftShader|llvmpipe/i.test(probe.getParameter(info.UNMASKED_RENDERER_WEBGL));
  probe?.getExtension('WEBGL_lose_context')?.loseContext();
  movie=studio(screen,!software);
  resize();update();
}
const refreshNotes=buildNotes(panel);
start().catch(fail);
