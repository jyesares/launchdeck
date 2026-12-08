import {pointerDrag} from '../../drag-preview.mjs';
export function createQuickAccess({$,state,el,safeUrl,shortcut,getTopSites,getBookmarkTree,persist,moveBookmark}){
 let collection='Pinned',path=[],list=false,drag=null,busy=false;const targets=new WeakMap();
 let pinnedFolders=[];
 const folderKey='launchdeck.library.pinnedFolders';
 chrome.storage.local.get(folderKey).then(data=>{pinnedFolders=Array.isArray(data[folderKey])?data[folderKey].filter(x=>typeof x==='string'):[];render();}).catch(console.warn);
 function toggleFolder(id){pinnedFolders=pinnedFolders.includes(id)?pinnedFolders.filter(x=>x!==id):[...pinnedFolders,id];chrome.storage.local.set({[folderKey]:pinnedFolders}).catch(console.warn);render();}
 const preferenceKey='launchdeck.library.view';
 chrome.storage.local.get(preferenceKey).then(data=>{if(data[preferenceKey]==='list'){list=true;render();}}).catch(console.warn);
 const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const tabs=$('#qa-tabs'),crumb=$('#qa-path'),items=$('#qa-items'),tree=$('#qa-tree'),view=$('#qa-view');
 const paths={Pinned:'M16 3l5 5-4 2-3 5v3l-2 2-4-4-5 5 5-5-4-4 2-2h3l5-3z',Frequent:'M3 12a9 9 0 1 1 3 7 M3 5v7h7 M12 7v5l3 2',Recent:'M12 3a9 9 0 1 1-9 9 M12 7v5l4 2',Bookmarks:'M6 3h12v18l-6-4-6 4z',folder:'M3 6h7l2 3h9v11H3z',home:'M3 10l9-7 9 7v11h-7v-7h-4v7H3z'};
 function icon(key){const s=el('span','library-icon');s.setAttribute('aria-hidden','true');s.innerHTML='<svg viewBox="0 0 24 24"><path d="'+paths[key]+'"/></svg>';return s;}
 function button(label,fn,cls='library-button'){const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;}
 function animate(direction){if(!direction||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;items.animate?.([{opacity:.25,transform:'translateX('+direction*12+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:180,easing:'ease-out'});}
 function navigate(next){const direction=next.length<path.length?-1:1;path=next;render(direction);}
 function previewOrder(target,where){
  if(!drag||where==='folder')return;
  const tiles=[...items.children].filter(n=>!n.classList.contains('pointer-drag-ghost')),source=tiles.find(n=>n.dataset.libraryId===drag.id),dest=tiles.find(n=>n.dataset.libraryId===target.id);
  if(!source||!dest||source===dest)return;
  const next=tiles.filter(n=>n!==source);next.splice(next.indexOf(dest)+(where==='after'?1:0),0,source);
  if(next.every((n,i)=>n===tiles[i]))return;
  const before=new Map(tiles.map(n=>[n,n.getBoundingClientRect()]));
  const index=next.indexOf(source);
  for(const n of next.slice(0,index))items.insertBefore(n,source);
  for(const n of next.slice(index+1))items.append(n);
  drag.preview={target,where};
  if(!reduced())for(const n of next){if(n===source)continue;n.getAnimations().forEach(a=>a.cancel());const old=before.get(n),now=n.getBoundingClientRect(),x=old.left-now.left,y=old.top-now.top;if(Math.abs(x)+Math.abs(y)>1)n.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate(0,0)'}],{duration:180,easing:'cubic-bezier(.2,.8,.2,1)'});}
 }
 function clearDrag(){drag=null;document.querySelector('.library')?.classList.remove('is-sorting');for(const n of document.querySelectorAll('.library-dragging,.library-drop-before,.library-drop-after,.library-drop-folder'))n.classList.remove('library-dragging','library-drop-before','library-drop-after','library-drop-folder');}
 function bindDrop(node,target,folderOnly=false){
  function mode(e){if(folderOnly)return 'folder';const rect=node.getBoundingClientRect(),fraction=list?(e.clientY-rect.top)/rect.height:(e.clientX-rect.left)/rect.width;return !target.url&&fraction>.25&&fraction<.75?'folder':fraction<.5?'before':'after';}
  function allowed(e){return drag&&!busy&&drag.collection===collection&&drag.id!==target.id&&(collection==='Pinned'&&!folderOnly||collection==='Bookmarks'&&(target.parentId!=='0'||mode(e)==='folder')&&!target.unmodifiable);}
  targets.set(node,{over(e){if(!allowed(e))return false;node.classList.remove('library-drop-before','library-drop-after','library-drop-folder');const where=mode(e);node.classList.add('library-drop-'+where);if(where==='folder'){drag.folder={target,where};return true;}drag.folder=null;if(!folderOnly){const now=performance.now();if(now-(drag.lastPreview||0)>190){drag.lastPreview=now;previewOrder(target,where);}}return true;},
  async drop(e){if(!allowed(e))return false;const source=drag;let where=mode(e);const destination=where!=='folder'&&source.preview?source.preview.target:target;if(destination!==target)where=source.preview.where;else if(where!=='folder'&&source.preview)where=source.preview.where;clearDrag();busy=true;
   const before=new Map([...items.children].filter(n=>n.dataset.libraryId).map(n=>[n.dataset.libraryId,n.getBoundingClientRect()]));
   try{if(collection==='Pinned'){const from=state.pinned.findIndex(n=>n.id===source.id);if(from<0)return;const next=[...state.pinned],entry=next.splice(from,1)[0],to=next.findIndex(n=>n.id===destination.id);if(to<0)return;next.splice(to+(where==='after'?1:0),0,entry);state.pinned=next;persist();render();}
   else await moveBookmark(source.id,destination.id,where);
   if(!reduced())for(const n of items.children){const old=before.get(n.dataset.libraryId);if(!old)continue;const rect=n.getBoundingClientRect();n.animate?.([{transform:'translate('+(old.left-rect.left)+'px,'+(old.top-rect.top)+'px)'},{transform:'translate(0,0)'}],{duration:220,easing:'ease-out'});}
   }catch(error){window.alert(error.message||String(error));}finally{busy=false;render();}return true;
  }});
 }
 let previewTimer,previewPanel;
 function hidePreview(){clearTimeout(previewTimer);previewPanel?.remove();previewPanel=null;}
 function folderPreview(node,n){
  function schedule(){hidePreview();previewTimer=setTimeout(()=>{if(drag||busy||!node.isConnected||!node.getClientRects().length||document.querySelector('.library-context-menu'))return;const panel=el('div','library-folder-preview');panel.setAttribute('role','tooltip');const children=(n.children||[]).filter(x=>!x.url||safeUrl(x.url));const header=el('div','library-preview-header'),heading=el('div','library-preview-heading');heading.append(el('strong','',n.title||'Folder'),el('small','',children.length+' items'));header.append(icon('folder'),heading);panel.append(header);for(const child of children.slice(0,6)){const row=el('div','library-preview-row');const symbol=icon(child.url?'Bookmarks':'folder');symbol.classList.add(child.url?'preview-link-icon':'preview-folder-icon');row.append(symbol,el('span','',child.title||child.url||'Folder'));panel.append(row);}if(!children.length)panel.append(el('small','','Empty folder'));else if(children.length>6)panel.append(el('small','library-preview-footer','+'+(children.length-6)+' more items'));(node.closest('dialog')||document.body).append(panel);previewPanel=panel;const rect=node.getBoundingClientRect(),size=panel.getBoundingClientRect();panel.style.left=Math.max(8,Math.min(rect.left,innerWidth-size.width-8))+'px';panel.style.top=(rect.bottom+8+size.height<=innerHeight?rect.bottom+8:Math.max(8,rect.top-size.height-8))+'px';},450);}
  node.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')schedule();});node.addEventListener('pointerleave',hidePreview);node.addEventListener('pointerdown',hidePreview);node.addEventListener('contextmenu',hidePreview);node.addEventListener('focusin',schedule);node.addEventListener('focusout',hidePreview);node.addEventListener('keydown',e=>{if(e.key==='Escape')hidePreview();});
 }
 function contextMenu(node,n){node.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();document.querySelector('.library-context-menu')?.remove();const menu=el('div','library-context-menu');menu.setAttribute('role','menu');const host=node.closest('dialog')||document.body;function close(){menu.remove();document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',key,true);}function outside(ev){if(!menu.contains(ev.target))close();}function key(ev){if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();close();node.focus();}}function option(label,fn){const b=button(label,()=>{close();fn();},'library-context-option');b.setAttribute('role','menuitem');menu.append(b);}if(n.url){option('Open in new tab',()=>window.open(n.url,'_blank','noopener,noreferrer'));const pin=node.querySelector('.pin-toggle'),bookmark=node.querySelector('.bookmark-toggle');if(pin)option(pin.title,()=>pin.click());if(bookmark)option(bookmark.title,()=>bookmark.click());option('Copy link',()=>navigator.clipboard.writeText(n.url).catch(console.warn));}else{option('Open folder',()=>node.querySelector('.library-folder')?.click());option(pinnedFolders.includes(n.id)?'Unpin folder':'Pin folder',()=>toggleFolder(n.id));}host.append(menu);const rect=menu.getBoundingClientRect();menu.style.left=Math.max(4,Math.min(e.clientX,innerWidth-rect.width-4))+'px';menu.style.top=Math.max(4,Math.min(e.clientY,innerHeight-rect.height-4))+'px';document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',key,true);menu.firstElementChild?.focus();});}
 function bindTile(node,n){contextMenu(node,n);node.dataset.libraryId=n.id||'';if(collection==='Frequent'||collection==='Recent'||!n.id||n.unmodifiable)return;bindDrop(node,n);if(collection==='Bookmarks'&&n.parentId==='0')return;node.draggable=false;for(const a of node.querySelectorAll('a,img'))a.draggable=false;
 function targetAt(hit){for(let n=hit;n&&n!==panel;n=n.parentElement){if(targets.has(n))return targets.get(n);}return null;}
 pointerDrag(node,node,{ignore:e=>busy||!!e.target.closest('.pin-toggle,.bookmark-toggle'),
 start(){drag={id:n.id,collection};node.classList.add('library-dragging');panel.classList.add('is-sorting');},
 move(e,hit){for(const n of panel.querySelectorAll('.library-drop-before,.library-drop-after,.library-drop-folder'))n.classList.remove('library-drop-before','library-drop-after','library-drop-folder');targetAt(hit)?.over(e);},
 async end(e,hit){const target=targetAt(hit);if(target&&await target.drop(e))return;clearDrag();render();},
 cancel(){clearDrag();render();}
 });}
 function render(direction=0){hidePreview();
  tabs.replaceChildren();crumb.replaceChildren();items.replaceChildren();tree.replaceChildren();
  for(const name of ['Pinned','Frequent','Recent','Bookmarks']){
   const b=button('',()=>{if(collection!==name){collection=name;path=[];render(1);}},'library-tab');b.append(icon(name),el('span','',name));b.setAttribute('aria-pressed',String(collection===name));tabs.append(b);
  }
  for(const b of view.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.view===(list?'list':'grid')));
  const roots=getBookmarkTree().flatMap(n=>n.children||[]);
  function recent(entries){return entries.flatMap(n=>n.url?[n]:recent(n.children||[]));}
  function folders(entries,parent=[]){return entries.flatMap(n=>n.url?[]:[{...n,folderPath:[...parent,n.id]},...folders(n.children||[],[...parent,n.id])]);}
  const allFolders=folders(roots);
  let nodes=collection==='Pinned'?[...pinnedFolders.map(id=>allFolders.find(n=>n.id===id)).filter(Boolean),...state.pinned]:collection==='Frequent'?getTopSites():collection==='Recent'?recent(roots).filter(n=>safeUrl(n.url)&&n.dateAdded).sort((a,b)=>b.dateAdded-a.dateAdded).slice(0,30):roots;
  tree.hidden=crumb.hidden=collection!=='Bookmarks';
  if(collection==='Bookmarks'){
   const home=button('',()=>navigate([]),'library-crumb');home.append(icon('home'),el('span','','Bookmarks'));crumb.append(home);
   const valid=[];
   for(const id of path){const folder=nodes.find(n=>n.id===id&&!n.url);if(!folder)break;valid.push(id);nodes=folder.children||[];const target=[...valid];crumb.append(el('span','library-separator','›'),button(folder.title||'Folder',()=>navigate(target),'library-crumb'));}
   path=valid;crumb.lastElementChild?.setAttribute('aria-current','location');
   function branches(entries,parent=[]){for(const n of entries){if(n.url)continue;const target=[...parent,n.id],b=button('',()=>navigate(target),'library-tree-row');b.style.paddingLeft=(8+Math.min(parent.length,8)*12)+'px';b.append(icon('folder'),el('span','',n.title||'Folder'));b.setAttribute('aria-current',String(target.join('/')===path.join('/')));bindDrop(b,n,true);tree.append(b);if(path.slice(0,target.length).join('/')===target.join('/'))branches(n.children||[],target);}}
   branches(roots);
  }
  items.classList.toggle('qa-list',list);
  for(const n of nodes){
   if(n.url){if(safeUrl(n.url)){const tile=shortcut(n);bindTile(tile,n);items.append(tile);}}
   else if(collection==='Bookmarks'||collection==='Pinned'){const b=button('',()=>{if(collection==='Pinned'){collection='Bookmarks';navigate(n.folderPath);}else navigate([...path,n.id]);},'qa-folder library-folder');b.append(icon('folder'),el('strong','',n.title||'Folder'),el('small','',(n.children||[]).length+' items'));const wrap=el('div','library-folder-wrap');const pin=button('',()=>toggleFolder(n.id),'pin-toggle'+(pinnedFolders.includes(n.id)?' is-pinned':''));pin.append(icon('Pinned'));pin.title=pinnedFolders.includes(n.id)?'Unpin folder':'Pin folder';pin.setAttribute('aria-label',pin.title);pin.setAttribute('aria-pressed',String(pinnedFolders.includes(n.id)));wrap.append(b,pin);folderPreview(wrap,n);if(collection==='Bookmarks')bindTile(wrap,n);else contextMenu(wrap,n);items.append(wrap);}
  }
  if(!items.children.length)items.append(el('p','empty',collection==='Pinned'?'Pin a website from the launcher to see it here.':'No links in this collection.'));
  animate(direction);
 }
 // As in Customize, accept dragover across the container, including gaps.
 // Only explicit tile/folder targets actually commit a move.
 const panel=items.closest('.library');
 view.onclick=e=>{const b=e.target.closest('button[data-view]');if(!b)return;list=b.dataset.view==='list';chrome.storage.local.set({[preferenceKey]:list?'list':'grid'}).catch(console.warn);render(1);};
 render.openFolder=next=>{collection='Bookmarks';navigate(next);};
 return render;
}
