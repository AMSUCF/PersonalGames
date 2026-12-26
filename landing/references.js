import {sources} from '../film/sources.js';
import {clock} from '../film/timeline.js';

// Use the player's primary sources, quotations and cue times, without loading the film.
const index=document.getElementById('topics');
const reading=document.getElementById('reading');
function add(parent,tag,text){
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  parent.append(el);
  return el;
}
function external(parent,title,url){
  const a=add(parent,'a',title);
  a.href=url;
  a.target='_blank';
  a.rel='noopener';
  return a;
}
for(const {name,items} of sources){
  const section=add(reading,'section');
  section.id=name.toLowerCase().replaceAll(' ','-');
  add(index,'a',name).href='#'+section.id;
  add(section,'h2',name);
  for(const {title,by,href,at,quote,more,cover} of items){
    const row=add(section,'article');
    if(cover){
      const image=add(row,'img');
      image.src='images/books/'+cover;
      image.alt='';
      image.loading='lazy';
    }
    const entry=add(row,'div');
    external(add(entry,'h3'),title,href);
    add(entry,'p',by);
    if(quote)add(entry,'blockquote','“'+quote+'”');
    if(more)external(entry,...more);
    const stamp=add(row,'a',clock(at));
    stamp.href='film.html#t='+at;
    stamp.className='stamp';
    stamp.setAttribute('aria-label','Go to '+clock(at)+' in the video for '+title);
  }
}
// A link to a section can arrive before the list is in the document.
if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
