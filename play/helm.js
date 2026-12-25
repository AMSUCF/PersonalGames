// One surface supports a tap, a vertical flick, a horizontal drag and a
// second thumb on the action buttons. Releasing the helm holds position.
const names={
  ArrowUp:'jump',w:'jump',' ':'jump',ArrowDown:'dive',s:'dive',
  Shift:'dash',z:'dash',x:'spell',e:'spell',v:'pass',Enter:'pass',
  p:'pause',Escape:'pause'
};
const axes={ArrowLeft:-1,a:-1,ArrowRight:1,d:1};
const normalize=k=>k.length===1?k.toLowerCase():k;
export function helm(view,run,act,scale){
  const held=new Set();
  let finger;
  function sync(){
    let dir=0;
    for(const code of held)dir+=axes[code];
    run.steer(Math.sign(dir));
  }
  function key(k,e){
    const code=normalize(k);
    if(axes[code]){
      if(!e.repeat){held.add(code);sync()}
      return true;
    }
    if(!names[code])return;
    if(!e.repeat)act(names[code]);
    return true;
  }
  function up(e){
    if(held.delete(normalize(e.key)))sync();
  }
  function down(e){
    if(e.button!==0)return;
    const button=e.target.closest('button');
    e.preventDefault();
    if(button){
      if(!button.disabled)act(button.dataset.act);
      return;
    }
    if(finger)return;
    finger={id:e.pointerId,x:e.clientX,y:e.clientY,start:run.helm,drag:false,flick:false};
    view.setPointerCapture(e.pointerId);
  }
  function move(e){
    if(!finger||finger.id!==e.pointerId)return;
    const dx=e.clientX-finger.x,dy=e.clientY-finger.y;
    if(!finger.drag&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy))finger.drag=true;
    if(finger.drag&&!run.step)run.steerTo(finger.start+dx/scale());
    if(Math.abs(dy)>Math.max(22,innerHeight*.043)&&(!finger.flick||Math.sign(dy)!==finger.flick)){
      finger.flick=Math.sign(dy);
      finger.y=e.clientY;act(dy<0?'jump':'dive');
    }
    // Measure a reversal from the furthest point, even on a long swipe.
    if(Math.sign(dy)===finger.flick)finger.y=e.clientY;
  }
  function release(e){
    if(!finger||finger.id!==e.pointerId)return;
    if(e.type==='pointerup'&&!finger.drag&&!finger.flick)act('jump');
    // An entire flick can land between frames. Finish gliding to the
    // released position unless a held key or cancellation takes over.
    const glide=e.type==='pointerup'&&finger.drag&&!held.size;
    finger=null;
    if(!glide)sync();
  }
  function clear(){
    finger=null;held.clear();sync();
  }
  // Pointer actions happen on press. Leave keyboard and assistive clicks
  // to the shell so a long press can never fire twice.
  function click(e){if(e.detail>0)e.stopPropagation()}
  const cancel=new AbortController();
  const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:cancel.signal});
  listen(view,'pointerdown',down);listen(view,'pointermove',move);
  listen(view,'pointerup',release);listen(view,'pointercancel',release);
  listen(view,'lostpointercapture',release);listen(view,'click',click);
  listen(document,'keyup',up);listen(window,'blur',clear);
  return {key,clear,leave(){clear();cancel.abort()}};
}
