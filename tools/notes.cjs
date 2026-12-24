// Create a paper backup from the same cues used in the presenter window.
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');

(async()=>{
  const {notes,references}=await import('../film/notes.js');
  const {chapters,chapterAt,duration,clock}=await import('../film/timeline.js');
  const pages=[0,84,154,218,291,373,434,duration];
  const font=readFileSync(join(__dirname,'../fonts/PixelifySans.woff2')).toString('base64');
  const esc=str=>str.replaceAll('&','&amp;').replaceAll('<','&lt;');
  const html=pages.map((start,i)=>{
    const end=pages[i+1],range=end?clock(start)+' – '+clock(end):'Sources';
    const rows=notes.filter(([t])=>t>=start&&t<end).map(([t,s],j)=>{
      const [cue,title,,,year]=chapters[chapterAt(t)];
      const head=t===cue||!j?'<h2>'+esc(title)+(year?' <em>'+year+'</em>':'')+'</h2>':'';
      return head+'<p><time>'+clock(t)+'</time>'+esc(s)+'</p>';
    }).join('');
    const refs=end?'':'<h2>Links</h2>'+references.map(([s,href],j)=>
      (j===3?'<h2>Works mentioned</h2>':'')+'<div class="ref">'+esc(s)+
      (href?'<br><a href="'+href+'">'+href+'</a>':'')+'</div>').join('');
    return '<article><header><strong>Personal Games</strong><b>'+range+'</b></header>'+
      '<section>'+rows+refs+'</section><footer>Anastasia Salter · MLA<span>'+ (i+1)+' / '+pages.length+'</span></footer></article>';
  }).join('');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
  try{
    const page=await browser.newPage();
    await page.setContent(`<!doctype html><meta charset="utf-8"><title>Personal Games · Speaker notes · Anastasia Salter</title>
    <style>
    @font-face{font-family:Pixel;src:url(data:font/woff2;base64,${font})}
    @page{size:Letter;margin:0}
    *{box-sizing:border-box}
    body{margin:0;color:#221d39;font:16pt/1.32 Arial,sans-serif}
    article{height:11in;display:flex;flex-direction:column;padding:.48in .64in;break-after:page}
    article:last-child{break-after:auto}
    header,footer{display:flex;justify-content:space-between;align-items:center}
    header{border-bottom:2pt solid #412e6d;padding-bottom:7pt}
    header strong{font:26pt Pixel}
    header b,time{font:bold 13pt monospace;color:#ac3630}
    h2{font:bold 13pt Arial;margin:16pt 0 5pt 54pt;color:#574784}
    em{font:11pt monospace}
    p{margin:0 0 10pt 54pt;position:relative}
    time{position:absolute;left:-54pt;top:.23em}
    footer{margin-top:auto;color:#584b74;padding-top:7pt;border-top:1pt solid #c6bed4;font:11pt Arial}
    article:last-child h2,.ref{margin-left:0}
    .ref{font:14pt/1.32 Arial;margin-bottom:15pt}
    a{font:12pt Arial;color:#534284}
    </style>${html}`);
    await page.evaluate(async()=>{
      await document.fonts.ready;
      for(const sheet of document.querySelectorAll('article')){
        const section=sheet.querySelector('section');
        let n=17;
        section.style.fontSize=n+'pt';
        while(sheet.scrollHeight>sheet.clientHeight&&n>12){
          n-=.25;section.style.fontSize=n+'pt';
        }
        if(sheet.scrollHeight>sheet.clientHeight)throw Error('Notes overflow');
      }
    });
    await page.pdf({path:process.argv[2],preferCSSPageSize:true,printBackground:true});
  }finally{await browser.close()}
})();
