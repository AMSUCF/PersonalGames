export const duration=480;
export const publicNotesURL='https://anastasiasalter.net/PersonalGames/notes.html';
export const publicGameURL=new URL('play.html',publicNotesURL).href;
export const chapters=[
  [0,'Opening','home','home'],
  [24,'Logo','early','logo',1967],
  [54,'HyperCard','early','hypercard',1987],
  [84,'Flash','middle','flash',1996],
  [122,'Adventure Game Studio','middle','ags',1997],
  [154,'Inform 7','late','inform',2006],
  [186,'Twine','late','twine',2009],
  [218,'Bitsy','late','bitsy',2017],
  [252,'The author, seven ways','constellations','lineup'],
  [270,'Agentic coding','prompt','prompt',2025],
  [298,'The Unread Sea','sea','sea'],
  [312,'Distant coding','distant','distant'],
  [350,'Defaults & intention','defaults','defaults'],
  [373,'Personal games','personal','gallery'],
  [414,'What survives?','archive','files'],
  [434,'Critical making','critical','critical'],
  [458,'A creative voice of one','home','home']
];
export const chapterAt=t=>chapters.findLastIndex(([start])=>t>=start);
export const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
