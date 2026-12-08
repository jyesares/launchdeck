// Internal pointer drag: no OS drag session or native cursor badge.
export function pointerDrag(handle,card,{start,move,end,cancel,ignore=()=>false}){
 handle.addEventListener('dragstart',e=>e.preventDefault());
 handle.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||ignore(e))return;
  const id=e.pointerId,x=e.clientX,y=e.clientY;let ghost=null,active=false;
  function position(ev){ghost.style.left=(ev.clientX-24)+'px';ghost.style.top=(ev.clientY-20)+'px';}
  function cleanup(){for(const [type,fn] of [['pointermove',motion],['pointerup',up],['pointercancel',abort]])window.removeEventListener(type,fn,true);window.removeEventListener('blur',abort);window.removeEventListener('keydown',key,true);ghost?.remove();document.body.classList.remove('pointer-sorting');}
  function motion(ev){if(ev.pointerId!==id)return;if(!active){if(Math.hypot(ev.clientX-x,ev.clientY-y)<5)return;const rect=card.getBoundingClientRect();ghost=card.cloneNode(true);ghost.removeAttribute('id');ghost.removeAttribute('draggable');for(const n of ghost.querySelectorAll('[id]'))n.removeAttribute('id');ghost.classList.add('pointer-drag-ghost');ghost.setAttribute('aria-hidden','true');ghost.inert=true;Object.assign(ghost.style,{width:rect.width+'px',height:rect.height+'px'});card.parentElement.append(ghost);active=true;document.body.classList.add('pointer-sorting');start(ev);}
   ev.preventDefault();position(ev);move(ev,document.elementFromPoint(ev.clientX,ev.clientY));}
  function suppress(){const stop=ev=>{ev.preventDefault();ev.stopImmediatePropagation();};window.addEventListener('click',stop,{capture:true,once:true});setTimeout(()=>window.removeEventListener('click',stop,true),0);}
  function up(ev){if(ev.pointerId!==id)return;cleanup();if(active){ev.preventDefault();suppress();end(ev,document.elementFromPoint(ev.clientX,ev.clientY));}}
  function abort(ev){if(ev.pointerId!==undefined&&ev.pointerId!==id)return;cleanup();if(active)cancel();}
  function key(ev){if(ev.key==='Escape'){ev.preventDefault();ev.stopImmediatePropagation();abort(ev);}}
  window.addEventListener('pointermove',motion,{capture:true,passive:false});window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',abort,true);window.addEventListener('blur',abort);window.addEventListener('keydown',key,true);
 });
}
