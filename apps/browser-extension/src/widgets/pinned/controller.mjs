export function createPinned({$,state,el,safeUrl,shortcut,showModal,addPin}){
function renderPinned() {
  const root = $('#pinned'); root.replaceChildren();
  if (!state.pinned.length) root.append(el('p', 'empty', 'No pinned sites yet. Add the pages you use most.'));
  for (const site of state.pinned) if (safeUrl(site.url)) root.append(shortcut(site));
}
$('#add-pin').addEventListener('click',()=>showModal('Pin a site',[
  {key:'title',label:'Name',placeholder:'My dashboard'},
  {key:'url',label:'URL',placeholder:'https://example.com'}
],data=>addPin(data)));
return renderPinned;
}
