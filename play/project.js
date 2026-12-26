import {terms,syllabus,readSyllabus,letterAt,facultyThreat} from './faculty.js';

// The things a writer can change. A project is data, never executable input.
export const tools=[
  ['Logo',1967,'turtle',24],['HyperCard',1987,'cards',54],
  ['Flash',1996,'spark',84],['Adventure Game Studio',1997,'door',122],
  ['Inform 7',2006,'book',154],['Twine',2009,'links',186],
  ['Bitsy',2017,'cat',218],['Agentic coding',2025,'agent',270]
];
const shores=['Lantern Point','Moon Bay','Starfall Pier'];
const campus=['Faculty Pier','Library Bay','Senate Quay'];
export const ports=p=>p.syllabus?campus:shores;
export const port=p=>ports(p)[p.shore];
export const cats=['Marmalade','Inkwell','Button'];
export const verbs=['Wonder','Hush','Gather'];
export const spells=['Turn monsters into letters','Sail through danger','Pull in nearby mail'];
export const goals=['Deliver your letter','Leave three unread','Catch every letter'];
export const skies=['Apricot','Moonlit','Seaglass'];
export const palettes=[
  ['#251442','#f57180','#fff4b0'],
  ['#101434','#9273e8','#a0ffff'],
  ['#102839','#1caf97','#fff8c1']
];
export const turns=[10,15,20,24,30,36,40,45,60,72];
export const sprites=['003c7edbff666699','0042667e5a7e2c24','0066ffff7e3c1800','183c7e3c18187eff'];
// Wave order is authored data. One character per slot keeps gift URLs short.
// Links made before the level editor retain their original 15-wave course.
export const legacyCourse='msmssmsmssmssms';
export const starterCourse='smrEmchmp';
export const sampleCourse=terms[0].course;
export const agentCourse='msmssmsms';
// Uppercase E is a high bolt from the same eel. The aim travels with its
// tile, like the subject line, even when the author moves it in the sea.
export const hazards=/^[sbrcpeE]$/;
export const brushes='sbrcpemh';
export const pieces={s:'Squid',b:'Giant',r:'Ray',c:'Crab',p:'Puffer',e:'Eel',E:'Eel',m:'Letter',h:'Heart'};
export const pieceName=kind=>kind==='E'?'Eel · high':kind==='e'?'Eel · low':pieces[kind];
export const shortSea=3,longSea=12;
export const isEel=k=>k==='E'||k==='e';
const letters=new Set(brushes+'E');
const goodCourse=s=>typeof s==='string'&&(s.length===15||s.length>=shortSea&&s.length<=longSea)&&[...s].every(k=>letters.has(k));
export const winds=['Gentle','Steady','Fast'];
const subjects=['Action required','Following up','Quick question','Overdue','One last thing',
  'Circling back','Reminder','Just checking in','Urgent'];
export function subject(p,i){
  const kind=p.course[i];
  if(kind==='m')return letterAt(p,i)?.title||'';
  if(!hazards.test(kind))return '';
  const threat=facultyThreat(p,i);
  if(threat)return threat[0];
  const index=[...p.course.slice(0,i)].filter(k=>hazards.test(k)).length;
  const calls={c:'Final notice',p:'Gentle reminder',r:'Looping you in',e:'Low priority',E:'High priority'};
  return p.messages?.[i]||calls[kind]||subjects[index%subjects.length];
}
export const mailCount=course=>course.split('m').length-1;
export const validGoal=(course,goal)=>mailCount(course)>=[0,3,1][goal];
// Each extra heart picked up on the pier pays for one more rescue.
export const treats=[[2,0],[4,1]];
export function saves(p){
  if(!spared(p,3)||p.cat<0)return 0;
  return 1+treats.filter(([col,row])=>p.walk[col]===row).length;
}
export const example={
  turn:30, repeat:12, to:'Pip', shore:0, arc:76, apex:50, cat:0, walk:[1,1,0,0,0,1,0],
  word:'Wonder', effect:0, question:'The lamp is still on. What will you say?',
  choices:[['Reply tonight','I saved you a seat by the window. The kettle’s on.'],
           ['Wait for morning','Sleep well. The sea will still be here tomorrow.']],
  pixels:sprites[1], palette:0, goal:0, hull:true, kept:127, course:starterCourse, ownSea:true, messages:[]
};

export function semester(index=0){
  const {course,ids,power,effect,question,choices}=terms[index];
  return copy({...example,course,syllabus:syllabus(course,ids),to:'Professor',
    arc:88,palette:index,cat:index,word:power,effect,question,choices});
}
export const sample=semester();
export const fresh=()=>({...semester(),course:starterCourse,syllabus:syllabus(starterCourse),
  repeat:8,shore:-1,arc:58,apex:45,walk:[],cat:-1});
export function copy(o){return JSON.parse(JSON.stringify(o))}
export const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));

function text(raw,max,alt){
  if(typeof raw!=='string')return alt;
  const cleaned=raw.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim();
  return Array.from(cleaned).slice(0,max).join('')||alt;
}
const num=(v,lo,hi,d)=>Number.isInteger(v)&&v>=lo&&v<=hi?v:d;
// Only carry these fields over a share link, into a gift or out of storage.
export function validate(raw,draft=false){
  const o=raw||{},d=example;
  const turn=turns.includes(o.turn)?o.turn:d.turn;
  const course=goodCourse(o.course)?o.course:legacyCourse;
  const messages=Array.isArray(o.messages)?Array.from(o.messages.slice(0,course.length),value=>text(value,22,'')):[];
  while(messages.length&&!messages.at(-1))messages.pop();
  return {
    turn,repeat:draft?num(o.repeat,1,36,8):360/turn,
    to:text(o.to,24,d.to),shore:num(o.shore,draft?-1:0,2,d.shore),
    arc:num(o.arc,draft?20:55,100,d.arc),apex:num(o.apex,30,70,50),
    cat:num(o.cat,draft?-1:0,2,d.cat),
    walk:Array.isArray(o.walk)?o.walk.slice(0,7).map(n=>num(n,-1,2,-1)):[],
    word:text(o.word,14,d.word),effect:num(o.effect,0,2,0),
    question:text(o.question,68,d.question),
    choices:d.choices.map((row,i)=>row.map((alt,j)=>text(o.choices?.[i]?.[j],j?140:24,alt))),
    pixels:typeof o.pixels==='string'&&/^[a-f0-9]{16}$/.test(o.pixels)&&o.pixels!=='0000000000000000'?o.pixels:d.pixels,
    palette:num(o.palette,0,2,0),goal:num(o.goal,0,2,0),
    hull:o.hull!==false,kept:num(o.kept,0,127,127),course,ownSea:o.ownSea!==false,messages,
    // Old saves have ordinary mail. Only an authored syllabus adds decisions.
    ...(typeof o.syllabus==='string'?{syllabus:readSyllabus(course,o.syllabus)}:{})
  };
}
// Each bit belongs to one tool. Keep the complete original ONLY in local
// work in progress. A gift (even one with an editor) omits any rejected text.
export const allTools=127;
export const spared=(p,i)=>!!(p.kept&(1<<i));
export const fields=[
  ['turn','repeat'],['to','shore'],['arc','apex'],['cat','walk'],
  ['word','effect'],['question','choices'],['pixels','palette']
];
export const stock=()=>({...copy(example),kept:0,course:agentCourse,ownSea:false,to:'Player',shore:1,palette:1,turn:72,repeat:5,
  word:'Shield',effect:1,pixels:sprites[0],goal:2,hull:false,
  question:'All messages processed. What next?',
  choices:[['Archive','Your inbox has been archived.'],['Dismiss','All notifications cleared.']]});
export function build(project){
  const p=validate(project),draft=stock();
  fields.forEach((keys,i)=>{
    if(!spared(p,i))for(const key of keys)p[key]=draft[key];
  });
  if(!p.ownSea){p.course=draft.course;p.messages=[];delete p.syllabus}
  // A deleted monster must never leave a private subject in the link.
  p.messages=p.messages.map((value,i)=>hazards.test(p.course[i])?value:'');
  while(p.messages.length&&!p.messages.at(-1))p.messages.pop();
  if(!validGoal(p.course,p.goal))p.goal=0;
  return p;
}

export function encode(project,editable=true){
  const body=JSON.stringify([1,editable?1:0,build(project)]);
  const data=new TextEncoder().encode(body);
  return btoa(String.fromCharCode(...data)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
export function decode(data){
  if(!data||data.length>10000)throw Error('Invalid game link');
  const bytes=Uint8Array.from(atob(data.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0));
  const [version,editable,p]=JSON.parse(new TextDecoder().decode(bytes));
  if(version!==1||typeof p!=='object'||!p||!Array.isArray(p.choices))throw Error('Invalid game version');
  return {editable:editable===1,project:validate(p)};
}
export function eachPixel(hex,f){
  for(let r=0;r<8;r++){
    const row=parseInt(hex.slice(2*r,2*r+2),16);
    for(let x=0;x<8;x++)if(row&(128>>x))f(x,r);
  }
}
export function setPixel(hex,x,y,ink){
  const rows=hex.match(/../g);
  const c=parseInt(rows[y],16),b=128>>x;
  rows[y]=(ink?c|b:c&~b).toString(16).padStart(2,'0');
  return rows.join('');
}
