// Print from the same timed script and citations as the web presentation.
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');

(async()=>{
  const {notes}=await import('../film/notes.js');
  const {sources}=await import('../film/sources.js');
  const {chapters,chapterAt,duration,clock,publicNotesURL}=await import('../film/timeline.js');
  const font=readFileSync(join(__dirname,'../fonts/PixelifySans.woff2')).toString('base64');
  const qr=readFileSync(join(__dirname,'../images/notes-qr.svg')).toString('base64');
  const esc=str=>str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const link=(text,url)=>'<a href="'+esc(url)+'">'+esc(text)+'</a>';
  const sheets=[];
  // Page turns fall between complete cues. Leave the final question and
  // the four critical-making verbs together on the last speaking page.
  const breaks=[0,84,154,218,288,350,414,duration];
  for(const [i,start] of breaks.slice(0,-1).entries()){
    const end=breaks[i+1];
    let last=-1;
    const content=notes.filter(([t])=>t>=start&&t<end).map(([t,words])=>{
      const index=chapterAt(t),[,title,,,year]=chapters[index];
      const head=index===last?'':'<h2>'+esc(title)+(year?' <em>'+year+'</em>':'')+'</h2>';
      last=index;
      return head+'<p><time>'+clock(t)+'</time>'+esc(words)+'</p>';
    }).join('');
    sheets.push({label:clock(start)+' – '+clock(end),content});
  }
  for(let j=0;j<sources.length;j+=2){
    const content=sources.slice(j,j+2).map(group=>'<h2>'+esc(group.name)+'</h2>'+
      group.items.map(({at,title,by,href,quote,more})=>
        '<p><time>'+clock(at)+'</time><strong>'+link(title,href)+'</strong> · '+esc(by)+
        (quote?' <span>“'+esc(quote)+'”</span>':'')+
        (more?' '+link(...more):'')+'</p>').join('')).join('');
    sheets.push({label:'Citations',content,refs:true});
  }
  const html=sheets.map(({label,content,refs},i)=>
    '<article class="'+(refs?'refs':'spoken')+'"><header><div><strong>Personal Games?</strong>'+
    '<div class="byline">Anastasia Salter · University of Central Florida · MLA 2027</div></div>'+
    '<b>'+label+'</b></header><section>'+content+'</section>'+
    '<footer><a class="phone" href="'+publicNotesURL+'">'+
    (i===0||i===sheets.length-1?'<img src="data:image/svg+xml;base64,'+qr+'" alt="Scan to read on your phone">':'')+
    '<div><strong>Phone notes</strong> '+publicNotesURL.replace('https://','')+'</div></a>'+
    '<b>'+(i+1)+' / '+sheets.length+'</b></footer></article>').join('');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
  try{
    const page=await browser.newPage();
    await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8">
    <title>Personal Games? · Speaker notes · Anastasia Salter · MLA 2027</title>
    <style>
    @font-face{font-family:Pixel;src:url(data:font/woff2;base64,${font})}
    @page{size:Letter;margin:0}
    *{box-sizing:border-box}
    body{margin:0;color:#221d39;font:16pt/1.29 Arial,sans-serif}
    article{height:11in;display:flex;flex-direction:column;padding:.44in .59in;break-after:page}
    article:last-child{break-after:auto}
    section,header,footer{flex-shrink:0}
    header,footer{display:flex;justify-content:space-between;align-items:center}
    header{border-bottom:2pt solid #412e6d;padding-bottom:8pt}
    header strong{font:25pt Pixel}
    .byline{color:#5b5273;font:10pt Arial;margin-top:2pt}
    header b,time{font:bold 13pt monospace;color:#aa343f}
    h2{font:bold 13pt Arial;margin:12pt 0 5pt 51pt;color:#574784}
    em{font:11pt monospace;margin-left:4pt}
    p{margin:0 0 .48em 51pt;position:relative}
    time{position:absolute;left:-51pt;top:.15em}
    footer{margin-top:auto;color:#584b74;padding-top:7pt;border-top:1pt solid #c6bed4;font:10pt Arial}
    footer b{font:11pt monospace}
    a{color:#493a85;text-underline-offset:1.6pt}
    .phone{display:flex;align-items:center;gap:9pt;text-decoration:none}
    .phone strong{margin-right:6pt}
    .phone img{width:90pt;height:90pt}
    .refs p{line-height:1.32;margin:0 0 .7em 44pt}
    .refs h2{margin-left:44pt}
    .refs time{font-size:10pt;left:-44pt}
    .refs span{font-style:italic}
    </style>${html}</html>`);
    const sizes=await page.evaluate(async()=>{
      await document.fonts.ready;
      return [...document.querySelectorAll('article')].map((sheet,i)=>{
        const section=sheet.querySelector('section'),refs=sheet.classList.contains('refs');
        let size=refs?12:17;
        section.style.fontSize=size+'pt';
        while(sheet.scrollHeight>sheet.clientHeight&&size>(refs?9.5:13)){
          size-=.25;section.style.fontSize=size+'pt';
        }
        if(sheet.scrollHeight>sheet.clientHeight)throw Error('Notes overflow on page '+(i+1));
        return size;
      });
    });
    console.log(sizes.length+' pages. Body sizes (pt): '+sizes.join(', '));
    await page.pdf({path:process.argv[2],preferCSSPageSize:true,printBackground:true,tagged:true});
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
