// Run with "node tools/check-crossing.mjs". No DOM or clock mocks needed.
import assert from 'node:assert/strict';
import {Crossing,airtime,bounds,height,probe} from '../play/crossing.js';
import {allTools,build,copy,decode,encode,example,fields,stock,validate} from '../play/project.js';

function solve(p,policy,extra={}){
  const run=new Crossing(p,{step:true,...extra});
  let moves=0;
  while(!run.done){
    run.tick(10);
    if(run.done)break;
    assert(run.waiting);
    const move=policy(run,run.next,moves++);
    assert(run.action(move),'Move should be legal at this step: '+move);
    assert(moves<=15,'Each obstacle is offered exactly once');
  }
  return run;
}
const every=()=>'jump';
const unread=(run,e)=>e.mail?'pass':'jump';

// Search the entire editable jump space. The author's arc and both
// collision settings must always permit a solution at the offered moment.
let count=0;
for(const hull of [true,false]){
  const results=probe(hull);
  assert.deepEqual(results.map(t=>t.hit),hull?[false,false,true]:[true,true,true]);
  for(let arc=55;arc<=100;arc++)for(let apex=30;apex<=70;apex++){
    const p={...example,arc,apex,hull,goal:2};
    assert.equal(height(arc,apex,airtime*apex/100),arc);
    assert.equal(height(arc,apex,0),0);
    assert.equal(height(arc,apex,airtime),0);
    const r=solve(p,every);
    assert(r.win&&r.caught===6&&!r.hits,JSON.stringify({arc,apex,hull,miss:r.firstMiss}));
    count++;
  }
}
assert.equal(count,3772);
for(const hull of [true,false]){
  const p={...example,hull};
  for(const [goal,whenCatching,whenPassing] of [[0,true,true],[1,false,true],[2,true,false]]){
    assert.equal(solve({...p,goal},every).win,whenCatching);
    assert.equal(solve({...p,goal},unread).win,whenPassing);
  }
  const three=solve({...p,goal:1},(r,e)=>e.mail&&r.unread<3?'pass':'jump');
  assert(three.win&&three.unread===3&&three.caught===3);
  const trial=solve(stock(),every,{trial:true});
  assert(trial.win&&trial.max===2&&trial.events.length===4);
}
const rescue=solve(example,(r,e,i)=>i<6?'pass':'jump');
assert(rescue.win&&rescue.saved&&rescue.life===1&&rescue.hits===3);
const loss=solve(stock(),()=>'pass');
assert(!loss.win&&!loss.life&&!loss.saved&&loss.hits===3);
assert(loss.firstMiss.x<bounds(false).time&&loss.firstMiss.x>bounds(true).time);
for(const [effect,outcome] of [[0,'star'],[1,'peace'],[2,'caught']]){
  let cast=false;
  const r=solve({...example,effect},(r,e)=>{
    if(!cast&&!!e.mail===(effect===2)){cast=true;return 'spell'}
    return 'jump';
  });
  assert(r.win&&!r.hits&&r.events[effect===2?0:1].out===outcome);
}
const real=new Crossing(example);
assert(real.action('jump')&&!real.action('jump'));
assert(real.action('spell')&&!real.action('spell'));
real.tick(38);
assert(real.done&&!real.win&&!real.life);

// A saved source may hold private drafts. Neither share mode may include
// discarded text. Decoding and rebuilding are stable for all 128 mixes.
const original={
  ...example,turn:10,repeat:36,arc:91,apex:33,cat:2,walk:[1,1,0,1,1,2,2],to:'Wren <&> 蓮',
  shore:2,word:'Rest 🌙',question:'What about the red door?',palette:2,
  choices:[['One','</script> Mail 🧡'],['Two','Other reply > 🔮']]
};
const prior=copy(original);
for(let kept=0;kept<=allTools;kept++){
  const p={...original,kept},built=build(p);
  assert.deepEqual(build(built),built);
  fields.forEach((keys,i)=>{
    const from=kept&(1<<i)?p:stock();
    for(const key of keys)assert.deepEqual(built[key],from[key],key+' in '+kept);
  });
  for(const editable of [true,false]){
    const payload=encode(p,editable);
    assert(/^[a-z0-9_-]+$/i.test(payload));
    const raw=Buffer.from(payload,'base64url').toString();
    assert.equal(raw.includes('Wren'),!!(kept&2));
    assert.equal(raw.includes('Other reply'),!!(kept&32));
    assert.deepEqual(decode(payload),{project:built,editable});
  }
}
assert.deepEqual(original,prior);
assert.throws(()=>decode('x'.repeat(10001)));
assert.throws(()=>decode('broken'));
assert.equal(validate({pixels:[example.pixels]}).pixels,example.pixels);
assert.deepEqual(validate({apex:-2,hull:null,to:{},word:{},pixels:'bad'}),{...example,walk:[]});
console.log(count+' jump and collision pairs, three goals, spell effects, rescue, both endings of a run and 256 gift variants passed.');
