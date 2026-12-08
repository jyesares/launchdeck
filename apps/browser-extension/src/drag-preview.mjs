// Replace the browser's large drag preview with a compact custom floating card.
export function dragPreview(event,node,label){
 const ghost=document.createElement('div');ghost.className='launchdeck-drag-preview';ghost.textContent=label||'Moving item';document.body.append(ghost);
 const pixel=document.createElement('canvas');pixel.width=pixel.height=1;event.dataTransfer.setDragImage(pixel,0,0);
 function move(e){if(e.clientX||e.clientY){ghost.style.left=(e.clientX+14)+'px';ghost.style.top=(e.clientY+14)+'px';}}
 move(event);document.addEventListener('dragover',move,true);
 function cleanup(){ghost.remove();document.removeEventListener('dragover',move,true);document.removeEventListener('dragend',cleanup,true);document.removeEventListener('drop',cleanup,true);}
 document.addEventListener('dragend',cleanup,true);document.addEventListener('drop',cleanup,true);
}
