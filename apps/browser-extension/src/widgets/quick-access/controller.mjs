export function createQuickAccess({$,state,el,safeUrl,shortcut,getTopSites,getBookmarkTree}){
 let collection='Pinned',path=[],list=false;
 const tabs=$('#qa-tabs'),crumb=$('#qa-path'),items=$('#qa-items'),tree=$('#qa-tree'),view=$('#qa-view');
 const paths={Pinned:'M16 3l5 5-4 2-3 5v3l-2 2-4-4-5 5 5-5-4-4 2-2h3l5-3z',Frequent:'M3 12a9 9 0 1 1 3 7 M3 5v7h7 M12 7v5l3 2',Bookmarks:'M6 3h12v18l-6-4-6 4z',folder:'M3 6h7l2 3h9v11H3z',home:'M3 10l9-7 9 7v11h-7v-7h-4v7H3z'};
 function icon(key){const s=el('span','library-icon');s.setAttribute('aria-hidden','true');s.innerHTML='<svg viewBox="0 0 24 24"><path d="'+paths[key]+'"/></svg>';return s;}
 function button(label,fn,cls='library-button'){const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;}
 function animate(direction){if(!direction||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;items.animate?.([{opacity:.25,transform:'translateX('+direction*12+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:180,easing:'ease-out'});}
 function navigate(next){const direction=next.length<path.length?-1:1;path=next;render(direction);}
 function render(direction=0){
  tabs.replaceChildren();crumb.replaceChildren();items.replaceChildren();tree.replaceChildren();
  for(const name of ['Pinned','Frequent','Bookmarks']){
   const b=button('',()=>{if(collection!==name){collection=name;path=[];render(1);}},'library-tab');b.append(icon(name),el('span','',name));b.setAttribute('aria-pressed',String(collection===name));tabs.append(b);
  }
  for(const b of view.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.view===(list?'list':'grid')));
  const roots=getBookmarkTree().flatMap(n=>n.children||[]);
  let nodes=collection==='Pinned'?state.pinned:collection==='Frequent'?getTopSites():roots;
  tree.hidden=crumb.hidden=collection!=='Bookmarks';
  if(collection==='Bookmarks'){
   const home=button('',()=>navigate([]),'library-crumb');home.append(icon('home'),el('span','','Bookmarks'));crumb.append(home);
   const valid=[];
   for(const id of path){const folder=nodes.find(n=>n.id===id&&!n.url);if(!folder)break;valid.push(id);nodes=folder.children||[];const target=[...valid];crumb.append(el('span','library-separator','›'),button(folder.title||'Folder',()=>navigate(target),'library-crumb'));}
   path=valid;crumb.lastElementChild?.setAttribute('aria-current','location');
   function branches(entries,parent=[]){for(const n of entries){if(n.url)continue;const target=[...parent,n.id],b=button('',()=>navigate(target),'library-tree-row');b.style.paddingLeft=(8+Math.min(parent.length,8)*12)+'px';b.append(icon('folder'),el('span','',n.title||'Folder'));b.setAttribute('aria-current',String(target.join('/')===path.join('/')));tree.append(b);if(path.slice(0,target.length).join('/')===target.join('/'))branches(n.children||[],target);}}
   branches(roots);
  }
  items.classList.toggle('qa-list',list);
  for(const n of nodes){
   if(n.url){if(safeUrl(n.url))items.append(shortcut(n));}
   else if(collection==='Bookmarks'){const b=button('',()=>navigate([...path,n.id]),'qa-folder library-folder');b.append(icon('folder'),el('strong','',n.title||'Folder'),el('small','',(n.children||[]).length+' items'));items.append(b);}
  }
  if(!items.children.length)items.append(el('p','empty',collection==='Pinned'?'Pin a website from the launcher to see it here.':'No links in this collection.'));
  animate(direction);
 }
 view.onclick=e=>{const b=e.target.closest('button[data-view]');if(!b)return;list=b.dataset.view==='list';render(1);};
 return render;
}
