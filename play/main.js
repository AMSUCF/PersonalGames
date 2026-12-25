import {edition} from './edition.js';
import {finale} from './agent.js';
import {tool} from './maker.js';
import {chart} from './chart.js';
import {icon,find,btn} from './ui.js';
import {sample,copy,tools,build} from './project.js';
import {titleScene,titleSign} from './title.js';
import {run} from './shell.js';
import {playing} from './voyage.js';

function home(app){
  const resume=!!app.save,n=app.save?.next;
  const art=n===8?build(app.save.project):sample;
  app.bar('',app.watch());
  app.view.innerHTML=`<section class="sign">
    <h1><span class="sr">Reply Tomorrow</span><canvas width="270" height="121" aria-hidden="true"></canvas></h1>
    <p>${resume?(n===8?'Your game is ready to sail.':n===7?'Your crossing is ready to test.':n===0?'Your sea is waiting.':'Continue with '+tools[n][0]+'.'):'Make a little game for someone you miss.'}</p>
    <div class="playButtons">
      ${btn('begin',(resume?(n===8?'My game':'Continue'):'Make & play')+icon('next'),'primary')}
      ${btn('sample',icon('controller')+'Play sample','secondary')}
    </div>
    ${resume?btn('new','Start over','startOver'):''}
  </section>
  <footer class="credits"><div>By <strong>Anastasia Salter</strong><span class="event"> &nbsp;·&nbsp; MLA 2027</span></div>
    ${btn('about',icon('help')+'About & credits')}</footer>`;
  titleSign(find('.sign canvas').getContext('2d'));
  const act=key=>{
    if(key==='begin')app.resume();
    if(key==='new')app.start();
    if(key==='sample')app.show('gift',{project:copy(sample),editable:true,sample:true});
  };
  return {background:(c,w,h)=>titleScene(c,w,h,art),act,key(k){
    if(k==='Enter'||k===' '){act('begin');return true}
  }};
}
run({home,chart,tool,edition,...finale,...playing});
