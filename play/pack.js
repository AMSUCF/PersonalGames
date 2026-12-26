// The same packer runs under Node and in the workshop. Editable editions
// carry their original modules, so another person can export their remix
// offline without nesting HTML files or adding dependencies.
import {storyData} from './map.js';
import {encode} from './project.js';

const runtime=['art','sea','creatures','helm','ui','project','faculty','mail','crossing','voyage','shell','lite'];
const workshop=['title','main','chart','testbed','maker','early','worlds','stories','agent','edition','pack','map'];
const modulePath=name=>'play/'+name+'.js';
const encoder=new TextEncoder(),decoder=new TextDecoder();
function b64(bytes){
  let data='';
  for(let i=0;i<bytes.length;i+=8192)data+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(data);
}
const dataURL=(type,bytes)=>'data:'+type+';base64,'+b64(bytes);

export async function collect(load){
  const paths=['play.html','play/game.css','fonts/OFL.txt','fonts/PixelifySans.woff2','fonts/Silkscreen.woff2',
    ...[...runtime,...workshop].map(modulePath)];
  const files=Object.fromEntries(await Promise.all(paths.map(async path=>[path,await load(path)])));
  const read=path=>decoder.decode(files[path]);
  const modules={};
  for(const name of [...runtime,...workshop]){
    const path=modulePath(name);
    const body=read(path).replace(/(from |import\()(['"])\.\//g,'$1$2play/');
    modules[path]=dataURL('text/javascript',encoder.encode(body));
  }
  const css=read('play/game.css').replace(/url\(\.\.\/(fonts\/[\w-]+\.woff2)\)/g,
    (all,path)=>'url('+dataURL('font/woff2',files[path])+')');
  return {template:read('play.html'),css,modules,licenses:read('fonts/OFL.txt')};
}
export function bundle(source,project=null,editable=true,sample=false){
  const {css,modules,template,licenses}=source;
  const game=project?encode(project,editable):'';
  const imports=editable?modules:Object.fromEntries(runtime.map(modulePath).map(path=>[path,modules[path]]));
  const main=modulePath(editable?'main':'lite');
  const shell=editable?b64(encoder.encode(template)):'';
  const scripts=[
    project&&editable?storyData(project):'',
    '<script id="licenses" type="text/plain">'+licenses+'</script>',
    shell?'<script id="game-shell" type="text/plain">'+shell+'</script>':'',
    '<script>window.offlineGame=true;window.giftGame="'+game+'";window.playOnly='+(!editable)+';window.sampleGame='+sample+'</script>',
    '<script type="importmap">'+JSON.stringify({imports})+'</script>',
    '<script type="module">import "'+main+'";</script>'
  ].join('\n');
  return template.replace('<link rel="stylesheet" href="play/game.css">',()=>'<style id="game-css">'+css+'</style>')
    .replace('<script type="module" src="play/main.js"></script>',()=>scripts);
}
function embedded(){
  const markup=atob(document.querySelector('#game-shell').textContent);
  return {
    template:decoder.decode(Uint8Array.from(markup,c=>c.charCodeAt(0))),
    css:document.querySelector('#game-css').textContent,
    licenses:document.querySelector('#licenses').textContent,
    modules:JSON.parse(document.querySelector('script[type=importmap]').textContent).imports
  };
}
let resources;
export async function downloadGame(project,editable){
  if(!resources){
    resources=window.offlineGame?Promise.resolve(embedded()):collect(async path=>{
      const r=await fetch(path,{credentials:'same-origin'});
      if(!r.ok)throw Error('Cannot open '+path);
      return new Uint8Array(await r.arrayBuffer());
    });
  }
  let source;
  try{source=await resources}catch(e){resources=null;throw e}
  const html=bundle(source,project,editable);
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  const save=document.createElement('a');
  save.href=url;save.download='Reply-Tomorrow'+(editable?'-Remix':'-Game')+'.html';
  document.body.append(save);save.click();save.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
