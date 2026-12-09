export function createHoverPreview({delay=450}={}){
 let panel,anchor,showTimer,hideTimer;
 function hide(){clearTimeout(showTimer);clearTimeout(hideTimer);panel?.remove();panel=null;anchor=null;}
 function leave(){clearTimeout(showTimer);clearTimeout(hideTimer);hideTimer=setTimeout(hide,220);}
 function bind(target,content){
  function show(){hide();anchor=target;showTimer=setTimeout(()=>{if(!target.isConnected||!target.getClientRects().length){hide();return;}panel=document.createElement('aside');panel.className='ui-hover-preview';panel.setAttribute('aria-label','Preview');panel.append(content());(target.closest('dialog')||document.body).append(panel);const rect=target.getBoundingClientRect(),width=panel.offsetWidth,height=panel.offsetHeight;let x=rect.right+8;if(x+width>innerWidth-8)x=rect.left-width-8;if(x<8)x=Math.max(8,Math.min(rect.left,innerWidth-width-8));let y=Math.max(8,Math.min(rect.top,innerHeight-height-8));if(x<rect.right&&x+width>rect.left){y=rect.bottom+8;if(y+height>innerHeight-8)y=Math.max(8,rect.top-height-8);}panel.style.left=x+'px';panel.style.top=y+'px';panel.onpointerenter=()=>clearTimeout(hideTimer);panel.onpointerleave=leave;},delay);}
  target.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show();});target.addEventListener('pointerleave',()=>{if(anchor===target)leave();});target.addEventListener('pointerdown',hide);target.addEventListener('focusin',()=>{if(target.matches(':focus-visible'))show();});target.addEventListener('focusout',()=>{if(anchor===target)leave();});
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide();});document.addEventListener('pointerdown',e=>{if(panel&&!panel.contains(e.target))hide();});window.addEventListener('resize',hide);window.addEventListener('blur',hide);window.addEventListener('pagehide',hide);
 return {bind,hide};
}
