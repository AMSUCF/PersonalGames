const share=document.querySelector('.share'),panel=document.querySelector('#share');
const copy=document.getElementById('copy');
const link=panel.querySelector('a');
share.hidden=false;
share.onclick=()=>panel.showModal();
panel.onclick=e=>{
  if(e.target!==panel)return;
  const {left,top,right,bottom}=panel.getBoundingClientRect();
  if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)panel.close();
};
panel.onclose=()=>copy.lastElementChild.textContent='Copy link';
copy.onclick=async()=>{
  try{
    await navigator.clipboard.writeText(link.href);
    copy.lastElementChild.textContent='Link copied';
  }catch{
    const range=document.createRange();
    range.selectNodeContents(link);
    const selection=window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copy.lastElementChild.textContent='Select and copy the address';
  }
};
