import {clock,publicNotesURL,publicGameURL} from './timeline.js';
import {sources} from './sources.js';

// Create the dialog in whichever window requested it. A QR code opened on
// the laptop must never land on the projector.
function dialogFor(doc,id,title){
  const pane=doc.createElement('dialog');
  pane.id=id;
  pane.setAttribute('aria-labelledby','resourceTitle');
  pane.innerHTML='<div class="modalTop"><h2 id="resourceTitle"></h2>'+
    '<button class="dismiss" aria-label="Close" autofocus>✕</button></div>';
  pane.querySelector('h2').textContent=title;
  pane.querySelector('button').onclick=()=>pane.close();
  pane.onclick=e=>{if(e.target===pane)pane.close()};
  pane.onclose=()=>pane.remove();
  doc.body.append(pane);
  return pane;
}

function link(doc,text,href){
  const a=doc.createElement('a');
  Object.assign(a,{textContent:text,href,rel:'noopener',target:'_blank'});
  return a;
}

export function showCode(doc,game=false){
  const pane=game?dialogFor(doc,'audienceCode','Play Reply Tomorrow'):dialogFor(doc,'phoneCode','Phone notes');
  const address=game?publicGameURL:publicNotesURL;
  const src=game?'images/play-qr.svg':'images/notes-qr.svg';
  const box=doc.createElement('div');
  const url=link(doc,address.replace('https://',''),address);
  const img=doc.createElement('img');
  img.src=window.filmAssets?.[src]??new URL(src,document.baseURI);
  img.alt=game?'Scan to play Reply Tomorrow':'Scan to open the speaker notes on your phone';
  url.prepend(img);
  const hint=doc.createElement('p');
  hint.textContent=game?'Play a humanities professor tackling AI in 2027. Jump for emails to choose your replies.':'Advance by hand, or start the phone timer when you start the film.';
  box.append(url,hint);pane.append(box);
  pane.showModal();
}

export function showSources(doc,seek){
  const pane=dialogFor(doc,'citations','Citations');
  const list=doc.createElement('div');
  list.className='sourceList';
  for(const {name,items} of sources){
    const heading=doc.createElement('h3');
    heading.textContent=name;
    list.append(heading);
    for(const {at,title,href,by,quote,more} of items){
      const row=doc.createElement('article'),stamp=doc.createElement('button');
      stamp.textContent=clock(at);
      stamp.title='Go to '+clock(at);
      stamp.setAttribute('aria-label',stamp.title+' in the film');
      stamp.onclick=()=>{pane.close();seek(at)};
      const entry=doc.createElement('div'),credit=doc.createElement('p');
      credit.textContent=by;
      entry.append(link(doc,title,href),credit);
      if(quote){
        const words=doc.createElement('blockquote');
        words.textContent='“'+quote+'”';
        entry.append(words);
      }
      if(more)entry.append(link(doc,...more));
      row.append(stamp,entry);
      list.append(row);
    }
  }
  pane.append(list);
  pane.showModal();
}
