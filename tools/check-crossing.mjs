// Run with "node tools/check-crossing.mjs". No DOM or clock mocks needed.
import assert from 'node:assert/strict';
import {Crossing,moveFor,helmMin,helmMax,airtime,bounds,height,probe,castTime,canCross,waves} from '../play/crossing.js';
import {allTools,build,copy,decode,encode,example,fields,stock,validate,subject,legacyCourse,agentCourse,starterCourse,sample,semester,saves,validGoal} from '../play/project.js';
import {cases,terms,letterAt} from '../play/faculty.js';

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
const classic={...example,course:legacyCourse};
const every=()=>'jump';
const unread=(run,e)=>e.mail?'pass':'jump';

// Search the entire editable jump space. The author's arc and both
// collision settings must always permit a solution at the offered moment.
let count=0;
for(const hull of [true,false]){
  const results=probe(hull);
  assert.deepEqual(results.map(t=>t.hit),hull?[false,false,true]:[true,true,true]);
  for(let arc=55;arc<=100;arc++)for(let apex=30;apex<=70;apex++){
    const p={...classic,arc,apex,hull,goal:2};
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
  const p={...classic,hull};
  for(const [goal,whenCatching,whenPassing] of [[0,true,true],[1,false,true],[2,true,false]]){
    assert.equal(solve({...p,goal},every).win,whenCatching);
    assert.equal(solve({...p,goal},unread).win,whenPassing);
  }
  const three=solve({...p,goal:1},(r,e)=>e.mail&&r.unread<3?'pass':'jump');
  assert(three.win&&three.unread===3&&three.caught===3);
  const trial=solve(stock(),every,{trial:true});
  assert(trial.win&&trial.max===2&&trial.events.length===4);
}
const rescue=solve(classic,(r,e,i)=>i<6?'pass':'jump');
assert(rescue.win&&rescue.rescues===0&&rescue.life===2&&rescue.hits===3);
assert.equal(rescue.events[1].out,'rescue');
assert.equal(rescue.events[3].out,'rescue');
assert.equal(rescue.events[4].out,'hit');
const loss=solve(stock(),()=>'pass');
assert(!loss.win&&!loss.life&&!loss.rescues&&loss.hits===3);
assert(loss.firstMiss.x<bounds(false).time&&loss.firstMiss.x>bounds(true).time);
for(const [effect,outcome] of [[0,'star'],[1,'peace'],[2,'caught']]){
  let cast=false;
  const r=solve({...classic,effect},(r,e)=>{
    if(!cast&&!!e.mail===(effect===2)){cast=true;return 'spell'}
    return 'jump';
  });
  assert(r.win&&!r.hits&&r.events[effect===2?0:1].out===outcome);
}
// Even a spell that lasts across several waves must leave every step visible.
for(const effect of [0,1,2]){
  const trail={...example,turn:10,repeat:36,course:'bmsbmshms',shore:2,effect};
  const seen=[];
  solve(trail,(run,e)=>{seen.push(e.id);return e.id===0?'spell':e.mail?'pass':'jump'});
  assert.deepEqual(seen,[0,1,2,3,4,5,6,7,8]);
}
const real=new Crossing(classic);
assert(real.action('jump')&&!real.action('jump'));
assert(real.action('spell')&&!real.action('spell'));
real.tick(38);
assert(real.done&&!real.win&&!real.life);

// Move a wave, try it on its own, then compare the very same moment of a
// full playthrough. A different order of the same pieces can decide a run.
function tryOne(p,wave,move){
  const test=new Crossing(p,{step:true,wave});
  assert(test.waiting&&test.action(move));
  test.tick(2);
  return test;
}
const solo={...example,kept:119,arc:58,apex:45};
assert.deepEqual(waves(solo).map(e=>e.kind).join(''),starterCourse);
assert.equal(tryOne(solo,0,'jump').events[0].out,'passed');
assert.equal(tryOne(solo,1,'jump').events[0].out,'caught');
const giant={...solo,course:'smrbmchmp'};
assert.equal(tryOne(giant,3,'jump').events[0].out,'hit');
assert.equal(tryOne({...giant,arc:82},3,'jump').events[0].out,'passed');
assert.equal(tryOne(solo,6,'jump').events[0].out,'repair');
assert.equal(tryOne(solo,6,'pass').events[0].out,'drift');
assert.equal(tryOne(solo,3,'spell').events[0].out,'star');
assert.equal(tryOne({...solo,effect:1},3,'spell').events[0].out,'peace');
assert.equal(tryOne({...solo,effect:2},1,'spell').events[0].out,'caught');
assert.equal(tryOne({...solo,effect:2},3,'spell').events[0].out,'hit');
const actions=['jump','dive','dash','pass'];
const outcomes={
  s:['passed','hit','hit','hit'],b:['hit','hit','hit','hit'],
  r:['hit','passed','hit','hit'],c:['hit','hit','broken','hit'],
  p:['hit','hit','hit','passed'],e:['passed','hit','hit','hit'],E:['hit','passed','hit','hit']
};
for(const shore of [0,1,2]){
  // The same moves should have the same consequences at every port,
  // whether tried in isolation or against the entire authored sequence.
  const route={...solo,shore};
  const moves=['jump','jump','dive','dive','jump','dash','jump','jump','pass'];
  const run=solve(route,(_,e)=>moves[e.id]);
  assert(run.win&&!run.hits,'The starter can be sailed cleanly before making the shield');
  for(const e of run.events){
    // A single heart rehearsal deliberately starts with a damaged boat.
    const isolated=tryOne(route,e.id,moves[e.id]).events[0].out;
    if(e.heart){assert.equal(isolated,'repair');assert.equal(e.out,'full')}
    else assert.equal(e.out,isolated);
  }
  for(const [kind,expected] of Object.entries(outcomes)){
    const p={...route,course:kind+'mh'};
    assert.deepEqual(actions.map(a=>tryOne(p,0,a).events[0].out),expected,kind);
    assert.equal(tryOne(p,0,'spell').events[0].out,'star');
    assert.equal(tryOne({...p,effect:1},0,'spell').events[0].out,'peace');
    for(const hull of [true,false]){
      const course=kind.repeat(12);
      const all=solve({...p,course,arc:99,hull},moveFor);
      assert(all.win&&!all.hits,kind+' at '+shore);
    }
  }
  for(const goal of [0,1,2]){
    const good=solve({...sample,shore,goal,kept:119},moveFor);
    assert(good.win&&!good.hits);
  }
}
assert(!solve(solo,every).win,'Jumping at every creature should fail');
assert(solve({...solo,course:'smsbmshms'},every).win,'Former nine-wave links still play');
// Moving forward puts the same squid in reach sooner. A well-timed
// change of direction in mid-jump can slip beneath a ray.
function steer(direction,when){
  const run=new Crossing({...solo,course:'smm'});
  run.steer(direction);run.tick(when);run.steer(0);
  assert(run.action('jump'));run.tick(1.84);return run;
}
assert.equal(steer(0,2.16).events[0].out,'passed');
assert.equal(steer(1,2.16).events[0].out,'hit');
const early=steer(1,1.14);
assert.equal(early.helm,helmMax);assert.equal(early.events[0].out,'passed');
assert.equal(steer(-1,2.35).helm,helmMin);
const steerTouch=new Crossing({...solo,course:'rrr'});
steerTouch.steerTo(97);steerTouch.tick(1.5);
assert(Math.abs(steerTouch.helm-97)<.1);
steerTouch.steerTo(-555);steerTouch.tick(1.4);assert.equal(steerTouch.helm,helmMin);
const dodge=new Crossing({...solo,course:'rcm'});
dodge.tick(1.8);dodge.action('jump');dodge.tick(.34);
assert(dodge.airborne&&dodge.height>0&&dodge.action('dive'));
dodge.tick(.32);assert(dodge.diving&&dodge.height<0);
dodge.setStep(true);dodge.tick(4);
assert.equal(dodge.events[0].out,'passed');
assert(dodge.waiting&&dodge.next.kind==='c'&&!dodge.vertical);
assert(dodge.action('dash'));dodge.tick(.31);assert(dodge.offset>40);
dodge.tick(4);assert(dodge.waiting&&dodge.events[1].out==='broken');
dodge.setStep(false);dodge.tick(9);assert(dodge.done&&dodge.win);
for(const n of [3,7,9,11,12,15]){
  const course='Erpcbmsehsmpcrb'.slice(0,n);
  const p={...solo,course,messages:['Your words','','Keep this']};
  assert.equal(decode(encode(p)).project.course,course);
  assert.equal(subject(decode(encode(p)).project,2),'Keep this');
}

const easy={...solo,course:'bbhbmmmmm',effect:2};
const hard={...easy,course:'bbbhmmmmm'};
assert(solve(easy,every).win&&!solve(hard,every).win);
assert(canCross(easy)&&!canCross(hard)&&canCross({...hard,arc:99}));
assert(!canCross({...hard,course:'bbbbbbbbb'}));
assert(canCross({...hard,course:'bbbbbbbbb',arc:99,hull:false}));
assert(validGoal('mmmmmmmmm',2)&&validGoal('msmsmssss',1));
assert(!validGoal('mmsssssss',1)&&!validGoal('sssssssss',2));
assert.equal(build({...example,course:'sssssssss',goal:2}).goal,0);

// The seal, port and dock path change how many hazards can be survived.
const firstSpell=(run,e,i)=>i?'pass':'spell';
const shield={...solo,effect:1,course:'ssmmmmmmm',shore:1};
const short=solve({...shield,turn:72,repeat:5},firstSpell);
const long=solve({...shield,turn:10,repeat:36},firstSpell);
assert(castTime(short.p)<castTime(long.p)&&short.hits===1&&!long.hits);
const port=shore=>solve({...shield,turn:24,repeat:15,shore},firstSpell);
assert(port(0).duration>port(1).duration&&port(1).duration>port(2).duration);
assert(port(0).hits===1&&port(2).hits===0);
const oneSave={...example,course:'ssssmmmmm',walk:[1,1,2,2,1,2,2]};
const extraSave={...oneSave,walk:[1,1,0,0,1,2,2]};
assert.equal(saves(oneSave),2);assert.equal(saves(extraSave),3);
assert.equal(saves({...oneSave,walk:[1,1,2,1,0,1,1]}),1);
assert(solve(extraSave,()=>'pass').life>solve(oneSave,()=>'pass').life);

// A saved source may hold private drafts. Neither share mode may include
// discarded text. Decoding and rebuilding are stable for all 128 mixes.
const original={
  ...example,turn:10,repeat:36,arc:91,apex:33,cat:2,walk:[1,1,0,1,1,2,2],to:'Wren <&> 蓮',
  messages:['One last revision','', 'Old mail'],shore:2,word:'Rest 🌙',question:'What about the red door?',palette:2,
  choices:[['One','</script> Mail 🧡'],['Two','Other reply > 🔮']]
};
const prior=copy(original);
for(let kept=0;kept<=allTools;kept++)for(const ownSea of [true,false]){
  const p={...original,kept,ownSea},built=build(p);
  assert.equal(built.course,ownSea?starterCourse:agentCourse);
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
    assert.equal(raw.includes('One last revision'),ownSea);
    assert.equal(raw.includes('Other reply'),!!(kept&32));
    assert.deepEqual(decode(payload),{project:built,editable});
  }
}
assert.deepEqual(original,prior);
assert.equal(subject(original,0),'One last revision');
const removed=build({...original,course:'msmsshshm'});
assert(!JSON.stringify(removed).includes('One last revision'));
assert(!JSON.stringify(removed).includes('Old mail'));
assert.equal(subject(removed,0),'');
assert.throws(()=>decode('x'.repeat(10001)));
assert.throws(()=>decode('broken'));
assert.equal(validate({pixels:[example.pixels]}).pixels,example.pixels);
assert.deepEqual(validate({apex:-2,hull:null,to:{},word:{},pixels:'bad'}),{...classic,walk:[]});
for(const bad of ['zzzzzzzzz','ms','ms'.repeat(7),'s'.repeat(13),'bad',{},[],false,undefined]){
  assert.equal(validate({course:bad}).course,legacyCourse);
}
const v1=copy(classic);delete v1.course;delete v1.ownSea;
assert.deepEqual(decode(Buffer.from(JSON.stringify([1,1,v1])).toString('base64url')).project,classic);

// Every combination of replies uses the regular collision rules, including
// on a fast current. A reply can't cost mail credit or displace a later wave.
const tried=new Set();
for(const [index,term] of terms.entries()){
  const project=semester(index);
  assert.equal(project.syllabus.replaceAll('-',''),term.ids);
  assert.deepEqual(decode(encode(project,false)).project,project);
  assert(!build({...project,ownSea:false}).syllabus);
  for(const shore of [0,1,2])for(let branch=0;branch<8;branch++){
    const p={...project,shore,goal:2,cat:-1};
    const before=copy(p);
    let letters=0;
    const run=new Crossing(p,{step:true,emit(key,e){
      if(key!=='catch')return;
      const choice=(branch>>letters++)&1;
      const expected=letterAt(p,e.id).replies[choice];
      const position=run.fraction;
      assert(!run.reply(e,-1));
      const next=run.reply(e,choice);
      assert(!run.reply(e,choice));
      assert.equal(run.fraction,position);
      assert.equal(next,run.next);
      assert.equal(next.kind,expected[1]);
      const later=run.events[run.events.indexOf(next)+1];
      assert(!later||later.at-next.at>3.54);
      assert.equal(next.subject,expected[2]);
      tried.add(p.syllabus[e.id]+choice);
    }});
    while(!run.done){
      run.tick(10);
      if(!run.done)assert(run.action(moveFor(run)));
    }
    assert(run.win&&!run.hits,term.name+' replies '+branch);
    assert.equal(letters,3);
    assert.equal(run.max,run.caught);
    assert.equal(run.events.filter(e=>!e.follow).map(e=>e.kind).join(''),project.course);
    assert.deepEqual(p,before);
  }
}
assert.equal(tried.size,Object.keys(cases).length*2);
assert.equal(validate({...sample,syllabus:'<INVALID>'}).syllabus,sample.syllabus);
assert(!validate(example).syllabus);
console.log('Nine campus emails, 18 responses, three ports and all 72 semester paths passed.');
console.log(count+' jump and collision pairs, steering, dive reversals, six enemies, authored waves, three goals, spells, saves, port speeds, old links and 512 gift variants passed.');
