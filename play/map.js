// A second, independent way to read the editable gift. Twine 2 imports
// the inert tw-storydata element in the very same HTML file. Only the
// letter belongs in Twine. The ocean and the workshops remain browser code.
import {build} from './project.js';
import {esc} from './ui.js';

// Keep text literal in the Harlowe source. Markup characters become
// character references, then the whole passage is escaped for HTML.
const literal=s=>s.replace(/[^\p{L}\p{N}\p{M}\p{Zs}.,?!…’“”]/gu,c=>'&#'+c.codePointAt(0)+';');
function id(){
  // A fresh story ID for each export lets two remixes coexist in Twine.
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  return Array.from(bytes,(n,i)=>([4,6,8,10].includes(i)?'-':'')+
    n.toString(16).padStart(2,'0')).join('').toUpperCase();
}
function passage(pid,name,x,y,body){
  return `<tw-passagedata pid="${pid}" name="${name}" tags="" position="${x},${y}" size="100,100">${esc(body)}</tw-passagedata>`;
}
export function storyData(project){
  const p=build(project);
  const links=p.choices.map(([label],i)=>'[['+literal(label)+'->Reply '+(i+1)+']]');
  const start='For '+literal(p.to)+',\n\n'+literal(p.question)+'\n\n'+links.join('\n');
  return [
    `<tw-storydata name="${esc('Reply Tomorrow for '+p.to)}" startnode="1" creator="Reply Tomorrow" creator-version="1.0" format="Harlowe" format-version="3.3.9" ifid="${id()}" zoom="1" options="" hidden>`,
    '<style role="stylesheet" id="twine-user-stylesheet" type="text/twine-css"></style>',
    '<script role="script" id="twine-user-script" type="text/twine-javascript"></script>',
    passage(1,'Arrival',300,100,start),
    ...p.choices.map(([,text],i)=>passage(i+2,'Reply '+(i+1),175+i*250,275,
      literal(text)+'\n\n[[Other reply->Arrival]]')),
    '</tw-storydata>'
  ].join('\n');
}
