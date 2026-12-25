import {tools} from './project.js';

export const find=(s,el=document)=>el.querySelector(s);
export const all=(s,el=document)=>Array.from(el.querySelectorAll(s));
export const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export const pad=i=>String(i).padStart(2,'0');
const shapes={
  play:'<path fill="currentColor" stroke="none" d="M6 4v16a1 1 0 0 0 1.54.84L20 13a1.2 1.2 0 0 0 0-2L7.54 3.16A1 1 0 0 0 6 4Z"/>',
  next:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
  back:'<path d="M21 12H4m7 7-7-7 7-7"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  close:'<path d="m5 5 14 14m0-14L5 19"/>',
  pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  undo:'<path d="M9 4 3 10l6 6m-5-6h11a6 6 0 0 1 0 12h-4"/>',
  on:'<path d="M3 9v6h4l5 4V5L7 9zm13-1q4 4 0 8m3-11q7 7 0 14"/>',
  off:'<path d="M3 9v6h4l5 4V5L7 9zm13 0 6 6m0-6-6 6"/>',
  controller:'<path d="M7 6Q4 6 3 10l-2 7q1 5 5 1l2-3h8l2 3q4 4 5-1l-2-7q-1-4-4-4zM6 11h4m-2-2v4m7-2v.1m3-2v.1"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5"/>',
  share:'<path d="M12 16V3m5 5-5-5-5 5M6 12H3v9h18v-9h-3"/>',
  edit:'<path d="m15 5 2-2q1-1 2 0l2 2q1 1 0 2L8 20l-5 1 1-5zM14 6l4 4"/>',
  check:'<path d="m4 13 5 5L20 6"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',
  minus:'<path d="M4 12h16"/>',
  eye:'<path d="M2 12Q12-3 22 12 12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  help:'<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 4 3q-1 .3-1 2M12 17v.1"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
  save:'<path d="M4 3h12l4 4v14H4zM8 3v7h8V3M8 21v-7h8v7"/>',
  heart:'<path fill="#ff527a" stroke="none" d="M2 7h2V5h6v2h4V5h6v2h2v7h-2v2h-2v2h-2v2h-3v2h-2v-2H8v-2H6v-2H4v-2H2Z"/><path fill="#ff8b6e" stroke="none" d="M2 8h2V5h6v2h4V5h6v2h2v5H2z"/><path d="M5 10V8h3" stroke="#fff6af"/>',
  full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  arrow:'<path d="m7 10 5-5 5 5M7 17l5-5 5 5"/>',
  dive:'<path d="m6 6 6 6 6-6M3 17q2 3 5 0 2 3 5 0 2 3 5 0 2 3 4 0"/>',
  dash:'<path d="m9 5 7 7-7 7m7-14 6 7-6 7M2 9h4M1 15h5"/>',
  coast:'<path d="M3 9h18M3 15q2 3 5 0 2 3 5 0 2 3 5 0 2 3 4 0"/>',
  mail:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
};
export function icon(key){
  return `<svg class="icon ico-${key}" aria-hidden="true" viewBox="0 0 24 24">${shapes[key]||''}</svg>`;
}
export const btn=(key,label,css='',attrs='')=>`<button type="button" class="${css}" data-act="${esc(key)}" ${attrs}>${label}</button>`;
export const ico=(key,type,label,css='')=>btn(key,icon(type),'ico '+css,`aria-label="${esc(label)}" title="${esc(label)}"`);
export const go=(label='Keep',key='done',disabled=false)=>btn(key,label+icon('next'),'primary',disabled?'disabled':'');
export function mark(i){
  const paths=[
    'M6 9H4V7h2V5h3V2h6v3h3v2h2v2h-2v7h2v3h-3v-2h-3v2h-4v-2H7v2H4v-3h2zM9 9h6v5H9z',
    'M2 4h16v2H2zM2 6h2v11H2zM6 8h16v13H6zm2 3v8h12v-8zM9 15h3v2H9z',
    'M11 1h2v5h2v3h3v2h5v2h-5v2h-3v3h-2v5h-2v-5H9v-3H6v-2H1v-2h5V9h3V6h2z',
    'M4 2h16v18h2v2H2v-2h2zm2 2v16h2V6l7-2zm10 1v15h2V5zm-5 8h2v2h-2z',
    'M2 4h8v1h4V4h8v14h-8v2h-4v-2H2zm2 2v10h6v1h1V7h-1V6zm10 0v1h-1v10h1v-1h6V6z',
    'M8 2h8v6h-3v3h6v4h3v6h-8v-6h3v-2H7v2h3v6H2v-6h3v-4h6V8H8z',
    'M4 3h2v2h2v1h6V5h2V3h2v13h1v-5h3v7h-4v3h-4v-3H8v3H4V18H2v-4h2zm2 6v3h2V9zm7 0v3h2V9z',
    'M2 3h20v18H2zm2 3v13h16V6zm2 2h3v2h2v2H9v2H6v-2h2v-2H6zm6 6h6v2h-6z'
  ];
  return `<svg class="stamp" aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="${paths[i]}"/></svg>`;
}
export function toolNav(i,limit){
  return tools.map(([name],j)=>btn('tool-'+j,mark(j),j===i?'current':j<i?'done':'',
    `title="${name}" aria-label="${name}" ${j===i?'aria-current="step"':''} ${j>limit?'disabled':''}`)).join('');
}

export function local(key,data){
  try{
    const name='personal-games.reply.'+key;
    if(data===undefined)return JSON.parse(localStorage.getItem(name));
    if(data===null)localStorage.removeItem(name);
    else localStorage.setItem(name,JSON.stringify(data));
    return true;
  }catch{return false}
}
export function fieldPoint(e,el){
  const r=el.getBoundingClientRect();
  return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];
}
export function drag(el,move,up=()=>{}){
  let id;
  el.addEventListener('pointerdown',e=>{
    if(id!=null||e.button!==0)return;
    e.preventDefault();
    id=e.pointerId;el.setPointerCapture(id);
    el.focus({preventScroll:true});
    move(...fieldPoint(e,el),true,e);
  });
  el.addEventListener('pointermove',e=>{if(e.pointerId===id)move(...fieldPoint(e,el),false,e)});
  el.addEventListener('lostpointercapture',e=>{if(e.pointerId===id){id=null;up()}});
}
// Short foamy clicks, paper and surf. No music or network requests.
export function effects(){
  let audio,noise,enabled=local('sound')!==false;
  function activate(){
    if(!enabled||!window.AudioContext)return;
    try{
      if(!audio){
        audio=new AudioContext();
        noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      }
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }catch{}
  }
  function play(key='tap'){
    if(!enabled||!audio||!noise)return;
    const [freq,to,len,volume,rough]=({
      tap:[780,315,.058,.047,0],stamp:[181,48,.19,.20,0],draw:[820,2600,.085,.045,1],
      catch:[1130,1950,.13,.06,0],jump:[150,660,.23,.06,0],dive:[900,115,.36,.055,0],dash:[180,3650,.32,.17,1],break:[3980,380,.33,.22,1],land:[905,190,.22,.09,1],
      spell:[2660,290,.65,.11,1],splash:[3700,128,.54,.2,1],turn:[300,4900,.27,.09,1]
    })[key]||[660,550,.08,.04,0];
    const at=audio.currentTime,vol=audio.createGain();
    let source,tone;
    if(rough){
      source=audio.createBufferSource();source.buffer=noise;
      tone=audio.createBiquadFilter();tone.type='bandpass';tone.Q.value=.76;source.connect(tone);
    }else{
      source=tone=audio.createOscillator();tone.type='sine';
    }
    tone.frequency.setValueAtTime(freq,at);tone.frequency.exponentialRampToValueAtTime(to,at+len);
    vol.gain.setValueAtTime(.0001,at);vol.gain.exponentialRampToValueAtTime(volume,at+.006);
    vol.gain.exponentialRampToValueAtTime(.0001,at+len);
    tone.connect(vol);vol.connect(audio.destination);source.start(at);source.stop(at+len+.01);
  }
  return {activate,play,get on(){return enabled},toggle(){
    enabled=!enabled;local('sound',enabled);activate();play();
  }};
}

export function canvasFor(selector){
  const c=find(selector).getContext('2d');
  c.imageSmoothingEnabled=false;return c;
}
