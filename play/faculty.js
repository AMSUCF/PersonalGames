// Each letter carries a stable, one-character case ID in the shared level.
// Its answer comes from the player, never from the author or a model.
export const cases={
  a:{
    title:'Beowulf, 99% AI',from:'Academic integrity',
    body:'Professor, our AI detector flagged Beowulf. Could you ask the author for an earlier draft?',
    replies:[
      ['Appeal with the manuscript','c','Form 9B, in triplicate','Beowulf acquitted!'],
      ['Offer office hours','p','Waiting for Anonymous','Still anonymous.']
    ]
  },
  b:{
    title:'Is this still my voice?',from:'Writing seminar',
    body:'I asked a chatbot to polish my memoir. It calls my grandma “a key stakeholder.” What do I turn in?',
    replies:[
      ['Bring both drafts','r','Track changes','Voice restored!'],
      ['Ask Grandma to edit','e','Red pen incoming','Grandma cut the jargon.']
    ]
  },
  c:{
    title:'Six lines short',from:'Grading pilot',
    body:'The AI grader gave every sonnet 14 out of 20. Apparently six lines are missing.',
    replies:[
      ['Grade them together','s','Rubric revolt','Fourteen is plenty.'],
      ['Give the bot a poetry lesson','E','Extra credit?','It learned to count.']
    ]
  },
  d:{
    title:'A very rare essay',from:'Reference desk',
    body:'AI search recommends Virginia Woolf’s “A Zoom of One’s Own” (1929). Do you have a page number?',
    replies:[
      ['Check the catalogue','r','Page 404','Citation withdrawn.'],
      ['Try interlibrary loan','p','Due back in 1929','Time travel denied.']
    ]
  },
  e:{
    title:'Consent, forever',from:'Oral history lab',
    body:'The transcription bot wants training rights to 43 private interviews. The narrators agreed to a podcast.',
    replies:[
      ['Record new consent','c','Terms have changed','The narrators decide.'],
      ['Transcribe offline','h','Headphones on','Your tapes stay local.']
    ]
  },
  f:{
    title:'Lost in transcription',from:'Research assistant',
    body:'The AI transcript “fixed” every switch between Spanish and English. Our article is about the switches.',
    replies:[
      ['Annotate the recording','e','Rewind again','Both languages heard.'],
      ['Budget for a bilingual editor','s','Grant amendment','Editor paid!']
    ]
  },
  g:{
    title:'Congratulations, Chair',from:'Faculty senate',
    body:'According to the AI minutes, you volunteered to chair the committee on reducing committee work.',
    replies:[
      ['Correct the minutes','c','Motion to amend','Motion carried!'],
      ['Nominate the bot','p','Quorum pending','Meeting adjourned.']
    ]
  },
  h:{
    title:'Free until midterms',from:'Procurement',
    body:'The AI tutor is free for two weeks. Then students pay by the paragraph. What can everyone use?',
    replies:[
      ['Fund peer tutors','h','Paid office hours','Tutors on the payroll!'],
      ['Test a campus model','E','IT ticket #2027','No paywall!']
    ]
  },
  i:{
    title:'A greener campus',from:'Sustainability office',
    body:'Our AI dashboard has booked the entire server room to recommend turning off the lights.',
    replies:[
      ['Ask for the power bill','r','Peak usage','The meter speaks.'],
      ['Switch off the dashboard','e','One last update','A quieter campus.']
    ]
  }
};

// Teaching, research and service are three playable versions of the same
// semester. A remix keeps its actual letters, even if the waves are reordered.
export const terms=[
  {name:'Teaching',ids:'abc',course:'smrcmphEmebs',power:'Cite',effect:0,
    hook:'The detector flagged Beowulf. Your AI grader has opinions about sonnets.',
    question:'The chatbot attended every seminar. Does it get course credit?',
    choices:[['Ask for a reflection','“I learned a great deal,” it says, citing a class you never taught.'],
      ['Ask the class','They give it a group grade and leave its name off the paper.']]},
  {name:'Research',ids:'def',course:'rmecmhbsmEps',power:'Redact',effect:1,
    hook:'A chatbot found a lost Woolf essay. The library would like to know where.',
    question:'Reviewer 2 asks how you used AI in the article. Your reply?',
    choices:[['Attach the error log','The appendix is longer than the article. Reviewer 2 requests a summary.'],
      ['Credit the archivist','The archivist finds your missing page. It was filed under “Miscellaneous.”']]},
  {name:'Service',ids:'ghi',course:'cmpEmrhsmbes',power:'Reply all',effect:2,
    hook:'The AI took minutes. Somehow you’re chairing three more committees.',
    question:'It’s Friday at 4:59. The dean’s bot wants a quick call.',
    choices:[['Send my office hours','The bot books every slot. Your cat takes the first meeting.'],
      ['Reply tomorrow','Out of office. For urgent matters, please reread the word “urgent.”']]}
];
export function syllabus(course,ids='abcdefghi'){
  let i=0;
  return Array.from(course,kind=>kind==='m'?ids[i++%ids.length]:'-').join('');
}
export function readSyllabus(course,value){
  const defaults=syllabus(course);
  return Array.from(defaults,(code,i)=>code!=='-'&&Object.hasOwn(cases,value[i])?value[i]:code).join('');
}
export function letterAt(p,i){
  return p.course[i]==='m'?cases[p.syllabus?.[i]]:undefined;
}
// Short enough for a speech bubble on a phone. Custom subjects take priority.
const hazards={
  s:[['Chatbot footnotes','Sources checked!'],['Kafka on TikTok, 1912','Wrong century!']],
  b:[['Mandatory AI pilot','Pilot postponed!']],
  r:[['AI detector, 104%','False alarm!']],
  c:[['Accept all cookies?','Consent declined!']],
  p:[['AI meeting recap','Nobody hit Reply All.']],
  e:[['Free trial expired','Still on the free tier!']],
  E:[['Upload every paper','Drafts kept private!']]
};
export function facultyThreat(p,i){
  const kind=p.course[i],lines=hazards[kind];
  if(!p.syllabus||!lines||p.messages?.[i])return;
  const n=p.course.slice(0,i).split(kind).length-1;
  return lines[n%lines.length];
}
