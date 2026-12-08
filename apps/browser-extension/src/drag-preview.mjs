// Use one native drag image, styled independently from the original tile.
export function dragPreview(event,node,label){
 const ghost=document.createElement('div');ghost.className='launchdeck-drag-preview';ghost.setAttribute('aria-hidden','true');
 const card=node.cloneNode(true);card.removeAttribute('id');card.removeAttribute('draggable');for(const child of card.querySelectorAll('[id]'))child.removeAttribute('id');
 ghost.append(card);ghost.style.width=node.offsetWidth+'px';ghost.style.left='-10000px';ghost.style.top='0';document.body.append(ghost);
 event.dataTransfer.setDragImage(ghost,Math.min(24,node.offsetWidth/2),Math.min(20,node.offsetHeight/2));
 requestAnimationFrame(()=>ghost.remove());
}
